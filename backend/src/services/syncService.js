import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { pointRepository } from '../repositories/pointRepository.js';
import { reportRepository } from '../repositories/reportRepository.js';
import { measurementRepository } from '../repositories/measurementRepository.js';
import { listReportLinks, downloadPdf } from '../scraper/sourceScraper.js';
import { extractText } from '../scraper/pdfExtractor.js';
import { parseReport } from '../scraper/reportParser.js';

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
  }
}

async function processLink(link, points) {
  const buffer = await downloadPdf(link.url);
  const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');

  if (await reportRepository.findByHash(fileHash)) return 'duplicated';

  const filePath = await storePdf(buffer, fileHash);
  const report = await reportRepository.create({
    title: link.title,
    sourceUrl: link.url,
    fileHash,
    filePath,
  });

  try {
    const text = await extractText(buffer);
    const { issuedAt, results } = parseReport(text, points);
    const pointsByCode = new Map(points.map((p) => [p.code, p._id]));

    await measurementRepository.bulkUpsert(
      results.map((r) => ({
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
      resultsCount: results.length,
    });
    return 'processed';
  } catch (err) {
    await reportRepository.update(report._id, { status: 'failed', error: err.message });
    throw err;
  }
}

async function storePdf(buffer, hash) {
  await fs.mkdir(env.STORAGE_DIR, { recursive: true });
  const filePath = path.join(env.STORAGE_DIR, `${hash}.pdf`);
  await fs.writeFile(filePath, buffer);
  return filePath;
}
