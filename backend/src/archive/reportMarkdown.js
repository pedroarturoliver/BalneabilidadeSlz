/**
 * Markdown de um laudo: gerado a partir do PDF baixado e guardado no banco
 * (campo `markdown` do laudo). Quando um laudo é baixado de novo, o Markdown
 * novo é comparado com o do banco para saber se algo mudou.
 *
 * O cabeçalho (front matter) guarda número, período, fonte e SHA-256 do PDF;
 * a tabela, a condição de cada ponto. Os valores do cabeçalho são JSON, para que
 * títulos com ":" ou aspas sejam lidos de volta sem ambiguidade.
 */

const STATUS_LABEL = { PROPRIA: 'Própria', IMPROPRIA: 'Imprópria' };
const LABEL_STATUS = { PROPRIA: 'PROPRIA', IMPROPRIA: 'IMPROPRIA' };

const day = (date) => (date ? new Date(date).toISOString().slice(0, 10) : null);
const brDate = (date) => (date ? day(date).split('-').reverse().join('/') : '—');
const cell = (value) =>
  String(value ?? '—')
    .replace(/\|/g, '/')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Monta o Markdown de um laudo. Função pura.
 * @param {object} report title, number, periodStart, periodEnd, issuedAt, sourceUrl, fileHash
 * @param {Array<{ code: string, status: string }>} results
 * @param {Map<string, { beach: string, city: string, description?: string }>} pointsByCode
 */
export function renderReportMarkdown(report, results, pointsByCode = new Map()) {
  const meta = {
    numero: report.number ?? null,
    titulo: report.title ?? null,
    periodo_inicio: day(report.periodStart),
    periodo_fim: day(report.periodEnd),
    data_coleta: day(report.issuedAt),
    fonte: report.sourceUrl,
    sha256: report.fileHash,
  };

  const rows = [...results]
    .sort((a, b) => a.code.localeCompare(b.code, 'pt-BR', { numeric: true }))
    .map(({ code, status }) => {
      const point = pointsByCode.get(code);
      return `| ${code} | ${cell(point?.beach)} | ${cell(point?.city)} | ${cell(point?.description)} | ${STATUS_LABEL[status] ?? status} |`;
    });

  const improper = results.filter((r) => r.status === 'IMPROPRIA').map((r) => r.code);
  const period =
    report.periodStart && report.periodEnd
      ? `${brDate(report.periodStart)} a ${brDate(report.periodEnd)}`
      : brDate(report.periodEnd ?? report.periodStart);

  return [
    '---',
    ...Object.entries(meta).map(([key, value]) => `${key}: ${JSON.stringify(value)}`),
    '---',
    '',
    `# ${report.number ? `Laudo nº ${report.number}` : (report.title ?? 'Laudo de balneabilidade')}`,
    '',
    `- **Período de monitoramento:** ${period}`,
    `- **Data da coleta:** ${brDate(report.issuedAt)}`,
    `- **Pontos próprios:** ${results.length - improper.length} de ${results.length}`,
    `- **Pontos impróprios:** ${improper.length ? improper.join(', ') : 'nenhum'}`,
    `- **Fonte:** ${report.sourceUrl}`,
    '',
    '| Ponto | Praia | Município | Referência | Condição |',
    '| ----- | ----- | --------- | ---------- | -------- |',
    ...rows,
    '',
  ].join('\n');
}

/** Lê de volta um Markdown gerado por renderReportMarkdown. Função pura. */
export function parseReportMarkdown(text) {
  const front = /^---\n([\s\S]*?)\n---/.exec(text);
  if (!front) throw new Error('Markdown de laudo sem cabeçalho');

  const meta = {};
  for (const line of front[1].split('\n')) {
    const match = /^(\w+):\s*(.*)$/.exec(line);
    if (match) meta[match[1]] = JSON.parse(match[2]);
  }

  const results = [];
  for (const line of text.slice(front[0].length).split('\n')) {
    const columns = line.split('|').map((c) => c.trim());
    // ["", ponto, praia, município, referência, condição, ""]
    if (columns.length < 7 || !/^P\d+$/i.test(columns[1])) continue;
    const label = columns[5]
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toUpperCase();
    const status = LABEL_STATUS[label];
    if (status) results.push({ code: columns[1].toUpperCase(), status, rawText: line });
  }

  const date = (value) => (value ? new Date(`${value}T00:00:00Z`) : null);
  return {
    number: meta.numero,
    title: meta.titulo,
    periodStart: date(meta.periodo_inicio),
    periodEnd: date(meta.periodo_fim),
    issuedAt: date(meta.data_coleta),
    sourceUrl: meta.fonte,
    fileHash: meta.sha256,
    results,
  };
}

/**
 * O que importa num laudo: período, data da coleta e condição de cada ponto.
 * Link e hash do PDF ficam de fora: o mesmo laudo pode ser republicado em outro arquivo.
 */
export function reportContent(markdown) {
  const r = parseReportMarkdown(markdown);
  return {
    number: r.number ?? null,
    periodStart: day(r.periodStart),
    periodEnd: day(r.periodEnd),
    issuedAt: day(r.issuedAt),
    results: r.results
      .map(({ code, status }) => `${code}:${status}`)
      .sort((a, b) => a.localeCompare(b, 'en', { numeric: true })),
  };
}

/** Os dois Markdown descrevem o mesmo resultado? */
export function sameReportContent(a, b) {
  return JSON.stringify(reportContent(a)) === JSON.stringify(reportContent(b));
}
