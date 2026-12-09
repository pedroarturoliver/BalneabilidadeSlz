import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { pointRepository } from '../repositories/pointRepository.js';
import { reportRepository } from '../repositories/reportRepository.js';
import { measurementRepository } from '../repositories/measurementRepository.js';
import { listReportLinks, downloadPdf, metaFromFileName } from '../scraper/sourceScraper.js';
import { extractText } from '../scraper/pdfExtractor.js';
import { parseReport } from '../scraper/reportParser.js';
import { readTableByOcr, closeOcr } from '../scraper/ocrTableReader.js';

let running = false;

/**
 * Pipeline completo: lista PDFs → baixa → deduplica por hash → extrai texto
 * → interpreta → grava laudo e medições.
 */
export async function syncReports({ limit = 10 } = {}) {
  if (running) {
    logger.warn('Sincronização já em andamento, ignorando nova chamada');
    return { skipped: true };
  }
  running = true;

  const summary = { found: 0, processed: 0, duplicated: 0, failed: 0 };

  try {
    const links = (await listReportLinks(env.SOURCE_URL)).slice(0, limit);
    summary.found = links.length;
    const points = await pointRepository.findAllActive();

    for (const link of links) {
      try {
        const outcome = await processLink(link, points);
        summary[outcome] += 1;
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

async function processLink(link, points) {
  const buffer = await downloadPdf(link.url);
  return processPdf(buffer, link, points);
}

/**
 * Importa PDFs já salvos numa pasta (alternativa ao download pelo site).
 * Número e período vêm do nome do arquivo quando possível
 * (ex.: "Laudo_de_Balneabilidade_30_11_2026.pdf" → fim do período 30/11/2026).
 */
export async function importLocalReports(dir) {
  const files = (await fs.readdir(dir)).filter((f) => /\.pdf$/i.test(f)).sort();
  const summary = { found: files.length, processed: 0, duplicated: 0, failed: 0 };
  const points = await pointRepository.findAllActive();

  try {
    await importFiles(dir, files, points, summary);
  } finally {
    await closeOcr();
  }

  logger.info(summary, 'Importação concluída');
  return summary;
}

async function importFiles(dir, files, points, summary) {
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
}

async function processPdf(buffer, link, points) {
  const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');

  const existing = await reportRepository.findByHash(fileHash);
  if (existing?.status === 'processed') return 'duplicated';

  const filePath = await storePdf(buffer, fileHash);
  const data = {
    title: link.title,
    number: link.number,
    periodStart: link.periodStart,
    periodEnd: link.periodEnd,
    sourceUrl: link.url,
    fileHash,
    filePath,
    status: 'pending',
    error: null,
  };
  // Laudo que falhou antes (ex.: pontos ainda não cadastrados) é processado de novo
  const report = existing
    ? await reportRepository.update(existing._id, data)
    : await reportRepository.create(data);

  try {
    const { results, issuedAt } = await readResults(buffer, link, points);
    const pointsByCode = new Map(points.map((p) => [p.code, p._id]));
    const known = results.filter((r) => pointsByCode.has(r.code));
    if (known.length < results.length) {
      const unknown = results.filter((r) => !pointsByCode.has(r.code)).map((r) => r.code);
      logger.warn({ unknown, url: link.url }, 'Pontos do laudo não cadastrados (rode npm run seed)');
    }
    if (known.length === 0) throw new Error('Nenhum resultado reconhecido no laudo');

    await measurementRepository.bulkUpsert(
      known.map((r) => ({
        point: pointsByCode.get(r.code),
        report: report._id,
        status: r.status,
        sampledAt: issuedAt,
        rawText: r.rawText,
      })),
    );

    await reportRepository.update(report._id, {
      status: 'processed',
      issuedAt,
      resultsCount: known.length,
    });
    return 'processed';
  } catch (err) {
    await reportRepository.update(report._id, { status: 'failed', error: err.message });
    throw err;
  }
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

  return { results, issuedAt: issuedAt ?? link.periodEnd ?? link.periodStart ?? null };
}

async function storePdf(buffer, hash) {
  await fs.mkdir(env.STORAGE_DIR, { recursive: true });
  const filePath = path.join(env.STORAGE_DIR, `${hash}.pdf`);
  await fs.writeFile(filePath, buffer);
  return filePath;
}
