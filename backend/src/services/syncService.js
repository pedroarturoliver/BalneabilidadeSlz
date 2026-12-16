import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { pointRepository } from '../repositories/pointRepository.js';
import { reportRepository } from '../repositories/reportRepository.js';
import { measurementRepository } from '../repositories/measurementRepository.js';
import {
  listReportLinks,
  downloadPdf,
  metaFromFileName,
  reportYear,
} from '../scraper/sourceScraper.js';
import { extractText } from '../scraper/pdfExtractor.js';
import { parseReport } from '../scraper/reportParser.js';
import { readTableByOcr, closeOcr } from '../scraper/ocrTableReader.js';
import { renderReportMarkdown, sameReportContent } from '../archive/reportMarkdown.js';

let running = false;

/**
 * Pipeline: lista os laudos do site → pula os que já estão no banco (mesmo link
 * ou número) → baixa o PDF dos outros → extrai os pontos e gera o Markdown
 * → compara com o Markdown guardado no banco → grava só se for novo ou mudou.
 * O PDF não é guardado.
 *
 * @param {{ limit?: number, year?: number, reprocess?: boolean }} options
 *   year: todos os laudos daquele ano; reprocess: baixa de novo os já processados
 *   para conferir se algo mudou
 */
export async function syncReports({ limit = 30, year, reprocess = false } = {}) {
  if (running) {
    logger.warn('Sincronização já em andamento, ignorando nova chamada');
    return { skipped: true };
  }
  running = true;

  const summary = {
    found: 0,
    alreadyProcessed: 0,
    processed: 0,
    updated: 0,
    unchanged: 0,
    duplicated: 0,
    failed: 0,
  };

  try {
    const all = await listReportLinks(env.SOURCE_URL);
    const links = year ? all.filter((l) => reportYear(l) === year) : all.slice(0, limit);
    summary.found = links.length;

    const known = await reportRepository.findProcessedKeys(links);
    const isKnown = (l) => known.urls.has(l.url) || (l.number && known.numbers.has(l.number));
    const toDownload = reprocess ? links : links.filter((l) => !isKnown(l));
    summary.alreadyProcessed = links.length - toDownload.length;

    if (toDownload.length === 0) {
      logger.info(summary, 'Nenhum laudo novo');
      return summary;
    }
    logger.info({ laudos: toDownload.map((l) => l.number) }, 'Laudos para baixar');

    const points = await pointRepository.findAllActive();
    for (const link of toDownload) {
      try {
        const buffer = await downloadPdf(link.url);
        summary[await processPdf(buffer, link, points, { reprocess })] += 1;
      } catch (err) {
        summary.failed += 1;
        logger.error({ err, url: link.url }, 'Falha ao processar laudo');
      }
    }

    logger.info(summary, 'Sincronização concluída');
    return summary;
  } finally {
    running = false;
    await closeOcr();
  }
}

/**
 * Importa PDFs já salvos numa pasta (alternativa ao download pelo site).
 * Número e período vêm do nome do arquivo quando possível
 * (ex.: "Laudo_de_Balneabilidade_30_11_2026.pdf" → fim do período 30/11/2026).
 */
export async function importLocalReports(dir) {
  const files = (await fs.readdir(dir)).filter((f) => /\.pdf$/i.test(f)).sort();
  const summary = {
    found: files.length,
    processed: 0,
    updated: 0,
    unchanged: 0,
    duplicated: 0,
    failed: 0,
  };
  const points = await pointRepository.findAllActive();

  try {
    for (const file of files) {
      try {
        const buffer = await fs.readFile(path.join(dir, file));
        if (buffer.subarray(0, 1024).indexOf('%PDF') === -1) throw new Error('Arquivo não é PDF');
        const meta = { title: file, url: `arquivo-local:${file}`, ...metaFromFileName(file) };
        summary[await processPdf(buffer, meta, points)] += 1;
      } catch (err) {
        summary.failed += 1;
        logger.error({ err, file }, 'Falha ao importar laudo');
      }
    }
  } finally {
    await closeOcr();
  }

  logger.info(summary, 'Importação concluída');
  return summary;
}

/**
 * Lê o PDF (em memória), gera o Markdown e compara com o laudo do banco.
 * @returns {'processed'|'updated'|'unchanged'|'duplicated'}
 */
async function processPdf(buffer, link, points, { reprocess = false } = {}) {
  const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');
  const report = {
    title: link.title,
    number: link.number,
    periodStart: link.periodStart,
    periodEnd: link.periodEnd,
    sourceUrl: link.url,
    fileHash,
  };

  const existing = await reportRepository.findMatch(report);
  // Mesmo arquivo já lido: só lê de novo se pediram para reprocessar
  if (existing?.fileHash === fileHash && !reprocess) return 'duplicated';

  let results;
  let issuedAt;
  try {
    ({ results, issuedAt } = await readResults(buffer, link, points));
  } catch (err) {
    // Fica registrado como falha (se ainda não houver versão boa no banco);
    // na próxima sincronização é baixado de novo
    if (!existing) {
      await reportRepository.upsertByHash(fileHash, {
        ...report,
        status: 'failed',
        error: err.message,
      });
    }
    throw err;
  }

  const markdown = renderReportMarkdown(
    { ...report, issuedAt },
    results,
    new Map(points.map((p) => [p.code, p])),
  );

  if (existing?.markdown && sameReportContent(existing.markdown, markdown)) {
    // Mesmo conteúdo: só atualiza o link, se o arquivo mudou de endereço
    if (existing.sourceUrl !== report.sourceUrl) {
      await reportRepository.update(existing._id, { sourceUrl: report.sourceUrl });
    }
    return 'unchanged';
  }

  if (existing) {
    logger.info({ laudo: report.number ?? report.sourceUrl }, 'Laudo mudou: atualizando o banco');
  }
  await saveToDatabase({ ...report, issuedAt, results, markdown }, points, existing?._id);
  return existing ? 'updated' : 'processed';
}

/** Grava laudo (com o Markdown) e medições no banco. */
async function saveToDatabase(data, points, existingId) {
  const pointsByCode = new Map(points.map((p) => [p.code, p._id]));
  const known = data.results.filter((r) => pointsByCode.has(r.code));
  if (known.length < data.results.length) {
    const unknown = data.results.filter((r) => !pointsByCode.has(r.code)).map((r) => r.code);
    logger.warn(
      { unknown, url: data.sourceUrl },
      'Pontos do laudo não cadastrados (rode npm run seed)',
    );
  }
  if (known.length === 0) throw new Error('Nenhum resultado reconhecido no laudo');

  const fields = {
    title: data.title,
    number: data.number,
    periodStart: data.periodStart,
    periodEnd: data.periodEnd,
    issuedAt: data.issuedAt,
    sourceUrl: data.sourceUrl,
    fileHash: data.fileHash,
    markdown: data.markdown,
    status: 'processed',
    error: null,
    resultsCount: known.length,
  };

  let report;
  if (existingId) {
    await reportRepository.removeFailedByHash(data.fileHash, existingId);
    report = await reportRepository.update(existingId, fields);
    // Pontos que saíram do laudo não podem ficar com o resultado antigo
    await measurementRepository.removeFromReport(
      existingId,
      known.map((r) => pointsByCode.get(r.code)),
    );
  } else {
    report = await reportRepository.upsertByHash(data.fileHash, fields);
  }

  await measurementRepository.bulkUpsert(
    known.map((r) => ({
      point: pointsByCode.get(r.code),
      report: report._id,
      status: r.status,
      sampledAt: data.issuedAt,
      rawText: r.rawText,
    })),
  );
}

/**
 * Tenta primeiro o texto do PDF; se a tabela for imagem (caso dos laudos da SEMA),
 * usa OCR. Data: coleta informada no laudo → fim do período do link/arquivo.
 */
async function readResults(buffer, link, points) {
  const parsed = parseReport(await extractText(buffer), points);
  let { results, issuedAt } = parsed;

  if (results.length === 0) {
    const ocr = await readTableByOcr(buffer);
    if (ocr) {
      results = ocr.results;
      issuedAt = ocr.collectedAt;
    }
  }

  if (results.length === 0) throw new Error('Nenhum resultado reconhecido no laudo');
  return { results, issuedAt: issuedAt ?? link.periodEnd ?? link.periodStart ?? null };
}
