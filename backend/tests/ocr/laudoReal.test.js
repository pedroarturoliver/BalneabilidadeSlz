/**
 * Teste de ponta a ponta com um laudo real (tabela em imagem → OCR).
 * Lento (~20 s): npm run test:ocr
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

process.env.MONGODB_URI ??= 'mongodb://localhost/test';
process.env.SOURCE_URL ??= 'https://www.sema.ma.gov.br/laudos-de-balneabilidade';
process.env.ADMIN_API_KEY ??= 'chave-de-teste';
process.env.STORAGE_DIR ??= './storage/pdfs';

const { readTableByOcr, closeOcr } = await import('../../src/scraper/ocrTableReader.js');
after(closeOcr);

test('Laudo nº 251/26: lê os 22 pontos e a data de coleta', { timeout: 180_000 }, async () => {
  const pdf = fs.readFileSync(new URL('../fixtures/laudo_251_26.pdf', import.meta.url));
  const { collectedAt, results } = await readTableByOcr(pdf);

  assert.equal(collectedAt.toISOString().slice(0, 10), '2026-11-30');
  assert.equal(results.length, 22);
  assert.deepEqual(results.map((r) => r.code), Array.from({ length: 22 }, (_, i) => `P${String(i + 1).padStart(2, '0')}`));

  const improprios = results.filter((r) => r.status === 'IMPROPRIA').map((r) => r.code);
  assert.deepEqual(improprios, ['P07', 'P08']);
});
