import axios from 'axios';
import * as cheerio from 'cheerio';

const http = axios.create({
  timeout: 30_000,
  headers: { 'User-Agent': 'BalneabilidadeSLZ/0.1 (+painel de consulta publica)' },
});

/**
 * Lê a página de origem e devolve os links de PDF encontrados.
 * Ajuste o seletor/filtro depois de inspecionar o HTML real do site.
 *
 * @returns {Promise<Array<{ url: string, title: string }>>}
 */
export async function listReportLinks(sourceUrl) {
  const { data: html } = await http.get(sourceUrl);
  const $ = cheerio.load(html);
  const links = new Map();

  $('a[href]').each((_, el) => {
    const href = $(el).attr('href');
    if (!href || !/\.pdf($|\?)/i.test(href)) return;

    const url = new URL(href, sourceUrl).toString();
    const title = $(el).text().replace(/\s+/g, ' ').trim() || url.split('/').pop();

    // Filtra só laudos de balneabilidade (evita outros PDFs da página)
    if (!/balneab/i.test(`${title} ${url}`)) return;

    links.set(url, { url, title });
  });

  return [...links.values()];
}

/** Baixa um PDF e devolve o conteúdo em Buffer. */
export async function downloadPdf(url) {
  const { data } = await http.get(url, { responseType: 'arraybuffer' });
  return Buffer.from(data);
}
