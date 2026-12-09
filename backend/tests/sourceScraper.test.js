import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  extractReportLinks,
  parseReportTitle,
  toDownloadUrl,
} from '../src/scraper/sourceScraper.js';

const BASE = 'https://www.sema.ma.gov.br/laudos-de-balneabilidade';
const day = (d) => d?.toISOString().slice(0, 10) ?? null;

// Trechos reais de https://www.sema.ma.gov.br/laudos-de-balneabilidade
const HTML = `
<nav><a href="/fiscalizacao">Fiscalização</a></nav>
<section class="h-entry__e-content e-content">
  <h3><a href="/uploads/sema/docs/Laudo_de_Balneabilidade_02_02_2026.pdf"><strong>2026</strong></a></h3>
  <p><a href="/uploads/sema/docs/laudo_de_balneabilidade_30_11_2026.pdf">Laudo nº 251/26: Monitoramento de 03/11/2026 a 30/11/2026</a></p>
  <p><a href="/uploads/sema/docs/Laudo_de_Balneabilidade_06_10_2026.pdf">Laudo nº 243/26: Monitoramento de 09</a><a href="/uploads/sema/docs/Laudo_de_Balneabilidade_06_10_2026.pdf">/09/2026 a 06/10/2026</a><br><br>
     <a href="/uploads/sema/docs/Laudo_de_Balneabilidade_13_07_2026.pdf">Laudo nº 231/26: Monitoramento de </a><a href="/uploads/sema/docs/Laudo_de_Balneabilidade_13_07_2026.pdf">15/06/2026 a 13/07/2026</a></p>
  <p><a href="/uploads/sema/docs/Laudo_de_Balneabilidade_02_02_2026.pdf">Laudo nº 208/26: Monitoramento de 05/01/2026 a 02/02/2026</a></p>
  <h3><strong>2025</strong></h3>
  <p><strong>Laudo nº 204/25:</strong> O monitoramento foi realizado no período de &nbsp;01/12/20250 a 30/12/2025&nbsp;</p>
  <p><a href="/uploads/sema/docs/Laudo_de_Balneabilidade_22_12_2025.pdf"><strong>clique e confira</strong></a></p>
  <p><strong>Laudo nº 138/24:</strong> O monitoramento foi realizado no período de 26/08/2024 a 23/09/2024.</p>
  <p><a href="file:///C:/Users/x/Downloads/Laudo.pdf"><strong>clique e confira</strong></a></p>
  <p><strong>Laudo nº 72/23:</strong> O monitoramento foi realizado no período de &nbsp;22/05/2023 a 19/06/2023.</p>
  <p><a href="https://drive.google.com/file/d/1Usxr0kZKJAkkRiRAVJesV_WjmL-Dy9r2/view?usp=sharing"><strong>clique e confira!</strong></a></p>
  <p><strong>Laudo nº 15/22: </strong>O monitoramento foi realizado no período de <span>21/03/2022 a 18/04/2022</span>.<br><a href="https://www.sema.ma.gov.br/uploads/sema/docs/Laudo_de_Balneabilidade_18_04_2022_%281%29.pdf"><strong>Clique aqui e confira!</strong></a></p>
</section>`;

test('parseReportTitle lê os dois formatos de título', () => {
  const novo = parseReportTitle('Laudo nº 251/26: Monitoramento de 03/11/2026 a 30/11/2026');
  assert.deepEqual([novo.number, day(novo.periodStart), day(novo.periodEnd)], ['251/26', '2026-11-03', '2026-11-30']);

  const antigo = parseReportTitle('Laudo nº 84/23: O monitoramento foi realizado no período de 14/08/23 a 11/09/23.');
  assert.deepEqual([antigo.number, day(antigo.periodStart), day(antigo.periodEnd)], ['84/23', '2023-08-14', '2023-09-11']);

  assert.equal(parseReportTitle('clique e confira'), null);
});

test('parseReportTitle tolera erros de digitação do site', () => {
  assert.equal(day(parseReportTitle('Laudo nº 204/25: período de 01/12/20250 a 30/12/2025').periodStart), '2025-12-01');
  assert.equal(parseReportTitle('Laudo nº 164/25: período de e 24/02/2025 a 24/03/202.').periodEnd, null);
});

test('toDownloadUrl resolve relativos, converte Google Drive e descarta file://', () => {
  assert.equal(toDownloadUrl('/uploads/sema/docs/a.pdf', BASE), 'https://www.sema.ma.gov.br/uploads/sema/docs/a.pdf');
  assert.equal(
    toDownloadUrl('https://drive.google.com/file/d/1Usxr0kZ/view?usp=sharing', BASE),
    'https://drive.google.com/uc?export=download&id=1Usxr0kZ',
  );
  assert.equal(toDownloadUrl('file:///C:/Users/x/a.pdf', BASE), null);
});

test('extractReportLinks entende todos os layouts da página', () => {
  const links = extractReportLinks(HTML, BASE);
  const summary = links.map((l) => [l.number, day(l.periodEnd), l.url.split('/').pop()]);

  assert.deepEqual(summary, [
    ['251/26', '2026-11-30', 'laudo_de_balneabilidade_30_11_2026.pdf'],
    ['243/26', '2026-10-06', 'Laudo_de_Balneabilidade_06_10_2026.pdf'],
    ['231/26', '2026-07-13', 'Laudo_de_Balneabilidade_13_07_2026.pdf'],
    ['208/26', '2026-02-02', 'Laudo_de_Balneabilidade_02_02_2026.pdf'],
    ['204/25', '2025-12-30', 'Laudo_de_Balneabilidade_22_12_2025.pdf'],
    ['72/23', '2023-06-19', 'uc?export=download&id=1Usxr0kZKJAkkRiRAVJesV_WjmL-Dy9r2'],
    ['15/22', '2022-04-18', 'Laudo_de_Balneabilidade_18_04_2022_%281%29.pdf'],
  ]);
  assert.equal(links[1].title, 'Laudo nº 243/26: Monitoramento de 09/09/2026 a 06/10/2026');
});

test('metaFromFileName tira a data do nome do arquivo baixado', async () => {
  const { metaFromFileName } = await import('../src/scraper/sourceScraper.js');
  assert.equal(day(metaFromFileName('Laudo_de_Balneabilidade_30_11_2026.pdf').periodEnd), '2026-11-30');
  assert.equal(day(metaFromFileName('Laudo-de-Balneabilidade_04_01_2022.pdf').periodEnd), '2022-01-04');
  assert.equal(day(metaFromFileName('Laudo_de_Balneabilidade-09-10-2023.pdf').periodEnd), '2023-10-09');
  assert.equal(metaFromFileName('7C80EB0F-D716-4CB4-9468-E6C636E06F4C.pdf').periodEnd, null);
});

test('metaFromFileName usa o título completo quando ele está no nome', async () => {
  const { metaFromFileName } = await import('../src/scraper/sourceScraper.js');
  const meta = metaFromFileName('Laudo nº 251-26 Monitoramento de 03-11-2026 a 30-11-2026.pdf');
  assert.deepEqual([meta.number, day(meta.periodStart), day(meta.periodEnd)], ['251/26', '2026-11-03', '2026-11-30']);
});
