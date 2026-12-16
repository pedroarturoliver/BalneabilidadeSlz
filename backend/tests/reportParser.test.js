import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseReport, detectStatus } from '../src/scraper/reportParser.js';

const points = [
  { code: 'P01', aliases: ["Ponta d'Areia"] },
  { code: 'P03', aliases: ['Calhau'] },
  { code: 'P05', aliases: ["Olho d'Água"] },
];

test('detectStatus diferencia própria de imprópria', () => {
  assert.equal(detectStatus('PRAIA DO CALHAU IMPROPRIA'), 'IMPROPRIA');
  assert.equal(detectStatus('PRAIA DO CALHAU PROPRIA'), 'PROPRIA');
  assert.equal(detectStatus('PRAIA DO CALHAU'), null);
});

test('parseReport extrai data e status por ponto', () => {
  const text = `
    LAUDO DE BALNEABILIDADE
    Data de emissão: 24/11/2026
    P01 - Ponta d'Areia    Própria
    Praia do Calhau        Imprópria
    Olho d'Água (P05)      PRÓPRIA
  `;

  const { issuedAt, results } = parseReport(text, points);

  assert.equal(issuedAt.toISOString().slice(0, 10), '2026-11-24');
  assert.deepEqual(
    results.map(({ code, status }) => ({ code, status })),
    [
      { code: 'P01', status: 'PROPRIA' },
      { code: 'P03', status: 'IMPROPRIA' },
      { code: 'P05', status: 'PROPRIA' },
    ],
  );
});

test('parseReport lê laudo em que código e condição ficam em linhas separadas', () => {
  // Trecho do texto extraído do laudo 250/26 (PDF gerado pelo Word)
  const text = `
    Balneabilidade das Praias da Região Metropolitana de São Luís
    Data da
    última coleta
    23/11/2026
    PONTOS COORDENADAS LOCALIZAÇÃO REFERÊNCIA CONDIÇÃO
    P01
    02º30’01.08”S
    44º19’11.30”O
    Praia Ponta d’Areia
    Ao lado do Espigão Ponta D’ Areia
    PRÓPRIO
    P03
    02º29’39.50”S
    Em frente ao Centro de Atendimento ao Banhista na Praça do
    Sol
    IMPRÓPRIO
    O monitoramento foi realizado no período de 27/10/2026 a 23/11/2026
  `;

  const { issuedAt, results } = parseReport(text, [{ code: 'P01' }, { code: 'P03' }]);

  assert.equal(issuedAt.toISOString().slice(0, 10), '2026-11-23');
  assert.deepEqual(
    results.map(({ code, status }) => ({ code, status })),
    [
      { code: 'P01', status: 'PROPRIA' },
      { code: 'P03', status: 'IMPROPRIA' },
    ],
  );
});
