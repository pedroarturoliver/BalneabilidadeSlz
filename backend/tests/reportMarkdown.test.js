import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseReportMarkdown,
  renderReportMarkdown,
  sameReportContent,
} from '../src/archive/reportMarkdown.js';
import { reportYear } from '../src/scraper/sourceScraper.js';

const report = {
  title: 'Laudo nº 252/26: Monitoramento de 09/11/2026 a 09/12/2026',
  number: '252/26',
  periodStart: new Date('2026-11-09T00:00:00Z'),
  periodEnd: new Date('2026-12-09T00:00:00Z'),
  issuedAt: new Date('2026-12-09T00:00:00Z'),
  sourceUrl: 'https://www.sema.ma.gov.br/uploads/sema/docs/laudo_09_12_2026.pdf',
  fileHash: 'a'.repeat(64),
};

const points = new Map([
  ['P01', { beach: "Praia Ponta d'Areia", city: 'São Luís', description: 'Ao lado do Espigão' }],
  ['P07', { beach: 'Praia de São Marcos', city: 'São Luís', description: 'Prédio | verde' }],
]);

test('Markdown do laudo volta com os mesmos dados', () => {
  const results = [
    { code: 'P07', status: 'IMPROPRIA' },
    { code: 'P01', status: 'PROPRIA' },
  ];
  const md = renderReportMarkdown(report, results, points);

  assert.match(md, /# Laudo nº 252\/26/);
  assert.match(md, /Período de monitoramento:\*\* 09\/11\/2026 a 09\/12\/2026/);
  assert.match(md, /Pontos impróprios:\*\* P07/);

  const parsed = parseReportMarkdown(md);
  assert.equal(parsed.number, '252/26');
  assert.equal(parsed.title, report.title);
  assert.equal(parsed.sourceUrl, report.sourceUrl);
  assert.equal(parsed.fileHash, report.fileHash);
  assert.equal(parsed.periodStart.toISOString(), report.periodStart.toISOString());
  assert.equal(parsed.issuedAt.toISOString(), report.issuedAt.toISOString());
  assert.deepEqual(
    parsed.results.map(({ code, status }) => ({ code, status })),
    [
      { code: 'P01', status: 'PROPRIA' },
      { code: 'P07', status: 'IMPROPRIA' },
    ],
  );
});

test('comparação considera só o conteúdo do laudo', () => {
  const results = [
    { code: 'P01', status: 'PROPRIA' },
    { code: 'P07', status: 'IMPROPRIA' },
  ];
  const base = renderReportMarkdown(report, results, points);

  // Mesmo laudo republicado em outro arquivo, pontos em outra ordem: mesmo conteúdo
  const republished = renderReportMarkdown(
    { ...report, sourceUrl: 'https://outro.endereco/laudo.pdf', fileHash: 'b'.repeat(64) },
    [...results].reverse(),
    new Map(),
  );
  assert.equal(sameReportContent(base, republished), true);

  // Condição de um ponto mudou: conteúdo diferente
  const changed = renderReportMarkdown(
    report,
    [results[0], { code: 'P07', status: 'PROPRIA' }],
    points,
  );
  assert.equal(sameReportContent(base, changed), false);

  // Data de coleta corrigida: conteúdo diferente
  const redated = renderReportMarkdown(
    { ...report, issuedAt: new Date('2026-12-08T00:00:00Z') },
    results,
    points,
  );
  assert.equal(sameReportContent(base, redated), false);
});

test('ano do laudo', () => {
  assert.equal(reportYear({ number: '252/26' }), 2026);
  assert.equal(reportYear({ number: '204/25' }), 2025);
  assert.equal(reportYear({ periodEnd: new Date('2026-03-01T00:00:00Z') }), 2026);
});
