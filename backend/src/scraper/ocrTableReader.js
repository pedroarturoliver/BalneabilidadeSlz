import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { PNG } from 'pngjs';
import { createWorker } from 'tesseract.js';
import { logger } from '../config/logger.js';
import { detectTableGrid } from './tableGrid.js';
import { assignCodes, detectStatus } from './reportParser.js';
import { normalize, parseBrDate } from '../utils/text.js';

/**
 * Lê a tabela de um laudo cujo conteúdo é IMAGEM (os laudos da SEMA são
 * escaneados: o pdf-parse não encontra texto nenhum na tabela).
 *
 * 1. tira a imagem da 1ª página de dentro do PDF (pdfjs-dist);
 * 2. acha a grade da tabela pelas bordas (tableGrid.js);
 * 3. faz OCR (tesseract.js) célula por célula: código na 1ª coluna, condição na última.
 */

const SCALE = 2; // imagens de ~150 dpi: ampliar 2x melhora muito o OCR
const require = createRequire(import.meta.url);
let pdfjsPromise;
let workerPromise;

function loadPdfjs() {
  pdfjsPromise ??= import(pathToFileURL(require.resolve('pdfjs-dist/legacy/build/pdf.mjs')).href);
  return pdfjsPromise;
}

function getWorker() {
  // Modelo de português instalado pelo npm (@tesseract.js-data/por):
  // o OCR funciona sem internet (o download do CDN falha atrás de proxy/firewall).
  const langPath = path.join(
    path.dirname(require.resolve('@tesseract.js-data/por/package.json')),
    '4.0.0_best_int',
  );
  workerPromise ??= createWorker('por', 1, {
    langPath,
    gzip: true,
    cacheMethod: 'none',
    // Sem isso, um erro interno do OCR derruba o processo inteiro
    errorHandler: (err) => logger.error({ err }, 'Erro no OCR'),
  });
  return workerPromise;
}

/** Libera o OCR (chame ao terminar uma sincronização/importação). */
export async function closeOcr() {
  if (!workerPromise) return;
  const worker = await workerPromise;
  workerPromise = undefined;
  await worker.terminate();
}

/** Maior imagem da 1ª página, em tons de cinza. */
export async function extractFirstPageImage(buffer) {
  const pdfjs = await loadPdfjs();
  const task = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    isEvalSupported: false,
    verbosity: 0,
  });
  const doc = await task.promise;

  try {
    const page = await doc.getPage(1);
    const ops = await page.getOperatorList();
    let best = null;

    for (let i = 0; i < ops.fnArray.length; i++) {
      if (ops.fnArray[i] !== pdfjs.OPS.paintImageXObject) continue;
      const img = await new Promise((resolve) => page.objs.get(ops.argsArray[i][0], resolve));
      if (img?.data && (!best || img.width * img.height > best.width * best.height)) best = img;
    }
    return best ? toGray(best, pdfjs.ImageKind) : null;
  } finally {
    await task.destroy();
  }
}

function toGray({ width, height, data, kind }, ImageKind) {
  const gray = new Uint8Array(width * height);
  if (kind === ImageKind.GRAYSCALE_1BPP) {
    const rowBytes = (width + 7) >> 3;
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++)
        gray[y * width + x] = (data[y * rowBytes + (x >> 3)] >> (7 - (x & 7))) & 1 ? 255 : 0;
  } else {
    const channels = kind === ImageKind.RGBA_32BPP ? 4 : 3;
    for (let p = 0; p < width * height; p++) {
      const i = p * channels;
      gray[p] = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    }
  }
  return { width, height, gray };
}

/** Amplia (interpolação bilinear) e codifica em PNG para o tesseract. */
function toScaledPng({ width, height, gray }) {
  const W = width * SCALE;
  const H = height * SCALE;
  const png = new PNG({ width: W, height: H });
  for (let y = 0; y < H; y++) {
    const fy = Math.min(y / SCALE, height - 1.001);
    const y0 = Math.floor(fy), dy = fy - y0;
    for (let x = 0; x < W; x++) {
      const fx = Math.min(x / SCALE, width - 1.001);
      const x0 = Math.floor(fx), dx = fx - x0;
      const a = gray[y0 * width + x0], b = gray[y0 * width + x0 + 1];
      const c = gray[(y0 + 1) * width + x0], d = gray[(y0 + 1) * width + x0 + 1];
      const v = a * (1 - dx) * (1 - dy) + b * dx * (1 - dy) + c * (1 - dx) * dy + d * dx * dy;
      const i = (y * W + x) * 4;
      png.data[i] = png.data[i + 1] = png.data[i + 2] = v;
      png.data[i + 3] = 255;
    }
  }
  return PNG.sync.write(png);
}

async function ocrCell(worker, png, { x0, x1, y0, y1 }, whitelist) {
  const pad = 3;
  await worker.setParameters({
    tessedit_pageseg_mode: '6', // bloco de texto uniforme
    tessedit_char_whitelist: whitelist ?? '',
  });
  const rectangle = {
    left: (x0 + pad) * SCALE,
    top: (y0 + pad) * SCALE,
    width: (x1 - x0 - 2 * pad) * SCALE,
    height: (y1 - y0 - 2 * pad) * SCALE,
  };
  const { data } = await worker.recognize(png, { rectangle });
  return data.text.replace(/\s+/g, ' ').trim();
}

/**
 * @returns {Promise<{ collectedAt: Date|null, results: Array<{code:string,status:string,rawText:string}> } | null>}
 *   null quando o PDF não tem imagem ou a tabela não foi encontrada.
 */
export async function readTableByOcr(buffer) {
  const image = await extractFirstPageImage(buffer);
  if (!image) return null;

  const grid = detectTableGrid(image);
  if (!grid || grid.columns.length < 2 || grid.rows.length === 0) return null;

  const png = toScaledPng(image);
  const worker = await getWorker();
  const codeCol = grid.columns[0];
  const statusCol = grid.columns.at(-1);

  // Data da última coleta: no cabeçalho, acima das linhas, na coluna da condição
  const headerText = await ocrCell(worker, png, {
    x0: statusCol.x0,
    x1: statusCol.x1,
    y0: Math.max(0, grid.rows[0].y0 - 160),
    y1: grid.rows[0].y0,
  });
  const collectedAt = parseBrDate(headerText);

  const rows = [];
  for (const [index, row] of grid.rows.entries()) {
    const codeText = await ocrCell(worker, png, { ...codeCol, ...row }, 'P0123456789');
    const statusText = await ocrCell(worker, png, { ...statusCol, ...row }, 'PROÓIMAÁÇÃDEUNSRT');
    rows.push({ index, codeText, statusText, status: detectStatus(normalize(statusText)) });
  }

  return { collectedAt, results: assignCodes(rows) };
}
