import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectTableGrid } from '../src/scraper/tableGrid.js';
import { assignCodes } from '../src/scraper/reportParser.js';

/** Desenha uma tabela parecida com a dos laudos: moldura, cabeçalho e 3 linhas. */
function drawTable() {
  const width = 400, height = 300;
  const gray = new Uint8Array(width * height).fill(255);
  const hline = (y, x0, x1) => { for (let x = x0; x <= x1; x++) gray[y * width + x] = 0; };
  const vline = (x, y0, y1) => { for (let y = y0; y <= y1; y++) gray[y * width + x] = 0; };

  vline(5, 5, 295); vline(395, 5, 295); hline(5, 5, 395); hline(295, 5, 395); // moldura da página
  vline(20, 40, 260); vline(380, 40, 260); hline(40, 20, 380);                // borda da tabela
  for (const x of [60, 150, 300]) vline(x, 80, 260);                         // divisórias das colunas
  hline(80, 20, 380); hline(100, 20, 380);                                   // cabeçalho das colunas
  hline(150, 150, 380);                                                       // linha com célula mesclada
  hline(200, 20, 380); hline(260, 20, 380);
  return { width, height, gray };
}

test('detectTableGrid acha colunas e linhas, inclusive com célula mesclada', () => {
  const grid = detectTableGrid(drawTable());
  assert.deepEqual(grid.columns, [
    { x0: 20, x1: 60 }, { x0: 60, x1: 150 }, { x0: 150, x1: 300 }, { x0: 300, x1: 380 },
  ]);
  assert.deepEqual(grid.rows, [
    { y0: 80, y1: 100 }, { y0: 100, y1: 150 }, { y0: 150, y1: 200 }, { y0: 200, y1: 260 },
  ]);
});

test('detectTableGrid devolve null sem tabela', () => {
  const blank = { width: 50, height: 50, gray: new Uint8Array(2500).fill(255) };
  assert.equal(detectTableGrid(blank), null);
});

test('assignCodes ignora o cabeçalho e corrige código mal lido pela posição', () => {
  const rows = [
    { codeText: '', statusText: 'CONDIÇÃO', status: null },
    { codeText: 'P01', statusText: 'PRÓPRIO', status: 'PROPRIA' },
    { codeText: 'P0', statusText: 'IMPRÓPRIO', status: 'IMPROPRIA' },
    { codeText: 'P03', statusText: 'PRÓPRIO', status: 'PROPRIA' },
  ];
  assert.deepEqual(
    assignCodes(rows).map(({ code, status }) => [code, status]),
    [['P01', 'PROPRIA'], ['P02', 'IMPROPRIA'], ['P03', 'PROPRIA']],
  );
});
