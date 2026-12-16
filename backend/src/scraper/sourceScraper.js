import axios from 'axios';
import * as cheerio from 'cheerio';

const http = axios.create({
  timeout: 30_000,
  headers: { 'User-Agent': 'BalneabilidadeSLZ/0.1 (+painel de consulta publica)' },
});

// Formatos encontrados em https://www.sema.ma.gov.br/laudos-de-balneabilidade:
//   2026:  "Laudo nº 251/26: Monitoramento de 03/11/2026 a 30/11/2026"
//   antes: "Laudo nº 204/25: O monitoramento foi realizado no período de 01/12/2025 a 30/12/2025"
const NUMBER_RE = /Laudo\s+n\S*\s*(\d+)\s*\/\s*(\d{2,4})/i;
const DATE_RE = /(\d{1,2})\/(\d{1,2})\/(\d{2,5})/g;

/**
 * Converte datas do site, tolerando os erros de digitação que aparecem lá
 * ("20250", "23" com dois dígitos). Ano inválido ("202.") → null.
 */
function parseLooseDate(d, m, y) {
  let year;
  if (y.length === 2) year = 2000 + Number(y);
  else if (y.length >= 4) year = Number(y.slice(0, 4));
  else return null;

  const date = new Date(Date.UTC(year, Number(m) - 1, Number(d)));
  return date.getUTCDate() === Number(d) ? date : null;
}

/**
 * Extrai número e período do texto de um laudo. Função pura (testável).
 * @returns {{ number: string, periodStart: Date|null, periodEnd: Date|null } | null}
 */
export function parseReportTitle(text) {
  const clean = (text ?? '').replace(/\s+/g, ' ');
  const numberMatch = NUMBER_RE.exec(clean);
  if (!numberMatch) return null;

  const afterNumber = clean.slice(numberMatch.index + numberMatch[0].length);
  const dates = [...afterNumber.matchAll(DATE_RE)].slice(0, 2);
  const [start, end] = dates.map(([, d, m, y]) => parseLooseDate(d, m, y));

  return {
    number: `${numberMatch[1]}/${numberMatch[2]}`,
    periodStart: start ?? null,
    periodEnd: end ?? null,
  };
}

/** Ano do laudo: sufixo do número ("252/26" → 2026) ou fim do período. */
export function reportYear(link) {
  const suffix = /\/(\d{2,4})$/.exec(link.number ?? '')?.[1];
  if (suffix) return suffix.length === 2 ? 2000 + Number(suffix) : Number(suffix);
  return (link.periodEnd ?? link.periodStart)?.getUTCFullYear() ?? null;
}

/**
 * Tira a data do nome do arquivo do laudo, que é o fim do período monitorado
 * (ex.: "Laudo_de_Balneabilidade_30_11_2026.pdf", "Laudo-de-Balneabilidade_04_01_2022.pdf").
 * Se o nome tiver o título completo ("Laudo nº 251-26 ..."), usa o título.
 */
export function metaFromFileName(fileName) {
  const base = fileName.replace(/\.pdf$/i, '');
  const fromTitle = parseReportTitle(
    base
      .replace(/\b(\d+)-(\d{2})\b(?![-_.]\d)/, '$1/$2')
      .replace(/(\d{2})[-_.](\d{2})[-_.](\d{4})/g, '$1/$2/$3'),
  );
  if (fromTitle) return fromTitle;

  const match = /(\d{2})[-_.](\d{2})[-_.](\d{4})(?!.*\d{2}[-_.]\d{2}[-_.]\d{4})/.exec(base);
  return { periodEnd: match ? parseLooseDate(match[1], match[2], match[3]) : null };
}

/**
 * Normaliza o endereço do arquivo. Links do Google Drive ("/file/d/<id>/view")
 * viram o link de download direto. Devolve null para links inúteis (file://, mailto:...).
 */
export function toDownloadUrl(href, baseUrl) {
  let url;
  try {
    url = new URL(href.trim(), baseUrl);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol)) return null;

  const drive = /drive\.google\.com\/file\/d\/([\w-]+)/.exec(url.href);
  if (drive) return `https://drive.google.com/uc?export=download&id=${drive[1]}`;

  return url.href;
}

/**
 * Lê o HTML da página de laudos e devolve um item por arquivo. Função pura.
 *
 * O título de cada laudo pode estar:
 *  1. no texto do próprio link (2026), às vezes dividido em dois <a> com o mesmo href;
 *  2. no mesmo <p> do link, antes de um <br> (2022);
 *  3. no <p> anterior ao link "clique e confira" (2022–2025).
 *
 * @returns {Array<{ url: string, title: string, number: string, periodStart: Date|null, periodEnd: Date|null }>}
 */
export function extractReportLinks(html, baseUrl) {
  const $ = cheerio.load(html);
  const content = $('section.e-content').first();
  const root = content.length ? content : $('body');

  // Agrupa por arquivo: links divididos em vários <a> são juntados
  const groups = new Map();
  root.find('a[href]').each((_, el) => {
    const url = toDownloadUrl($(el).attr('href'), baseUrl);
    if (!url) return;

    const group = groups.get(url) ?? { url, anchorText: '', contexts: [] };
    group.anchorText += $(el).text();

    const paragraph = $(el).closest('p');
    group.contexts.push(paragraph.text(), paragraph.prev('p').text());
    groups.set(url, group);
  });

  const reports = [];
  for (const { url, anchorText, contexts } of groups.values()) {
    const candidates = [anchorText, ...contexts].map((t) => t.replace(/\s+/g, ' ').trim());
    for (const text of candidates) {
      const meta = parseReportTitle(text);
      if (meta) {
        const title = text.slice(text.search(NUMBER_RE)).replace(/\s*clique.*$/i, '');
        reports.push({ url, title, ...meta });
        break;
      }
    }
  }

  // Mais recentes primeiro (a ordem do HTML não é confiável)
  const sortKey = (r) => (r.periodEnd ?? r.periodStart)?.getTime() ?? 0;
  return reports.sort((a, b) => sortKey(b) - sortKey(a));
}

/** Busca a página de origem e devolve os laudos encontrados. */
export async function listReportLinks(sourceUrl) {
  const { data: html } = await http.get(sourceUrl);
  return extractReportLinks(html, sourceUrl);
}

/** Baixa um PDF e devolve o conteúdo em Buffer. Falha se o arquivo não for PDF. */
export async function downloadPdf(url) {
  const { data } = await http.get(url, { responseType: 'arraybuffer', maxRedirects: 5 });
  const buffer = Buffer.from(data);

  // Todo PDF começa com "%PDF". Se vier HTML (ex.: aviso do Google Drive
  // ou página de erro), o arquivo não é processado.
  if (buffer.subarray(0, 1024).indexOf('%PDF') === -1) {
    throw new Error(`O conteúdo baixado não é um PDF: ${url}`);
  }
  return buffer;
}
