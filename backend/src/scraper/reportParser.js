import { BATHING_STATUS } from '../models/Measurement.js';
import { escapeRegex, normalize, parseBrDate } from '../utils/text.js';

/**
 * Converte o texto de um laudo em resultados por ponto.
 *
 * Função PURA (sem banco, sem rede): fácil de testar com trechos reais dos PDFs.
 * Procura, linha a linha, um ponto conhecido (código ou apelido) e o status
 * "PRÓPRIA"/"IMPRÓPRIA". Se o status vier sem ponto na linha (laudos gerados pelo Word,
 * em que cada célula da tabela vira uma linha), vale o último código de ponto visto.
 *
 * @param {string} text Texto extraído do PDF
 * @param {Array<{ code: string, aliases?: string[] }>} points Pontos cadastrados
 */
export function parseReport(text, points) {
  const lines = text.split(/\r?\n/).map(normalize).filter(Boolean);
  const matchers = points.map((p) => ({
    code: p.code,
    regex: new RegExp(
      `\\b(${[p.code, ...(p.aliases ?? [])].map((a) => escapeRegex(normalize(a))).join('|')})\\b`,
    ),
    codeRegex: new RegExp(`\\b${escapeRegex(normalize(p.code))}\\b`),
  }));

  const results = new Map();
  let current = null; // último ponto citado (pelo código) ainda sem status

  for (const line of lines) {
    const status = detectStatus(line);
    if (!status) {
      current = matchers.find((m) => m.codeRegex.test(line)) ?? current;
      continue;
    }

    const match = matchers.find((m) => m.regex.test(line)) ?? current;
    current = null;
    if (match && !results.has(match.code)) {
      results.set(match.code, { code: match.code, status, rawText: line });
    }
  }

  return {
    issuedAt: findIssueDate(lines),
    results: [...results.values()],
  };
}

export function detectStatus(line) {
  // "IMPROPRIA" contém "PROPRIA": testar a negativa primeiro
  if (/\bIMPROPRI[AO]\b/.test(line)) return BATHING_STATUS.IMPROPRIA;
  if (/\bPROPRI[AO]\b/.test(line)) return BATHING_STATUS.PROPRIA;
  return null;
}

function findIssueDate(lines) {
  // "Data da última coleta" com a data na mesma linha ou logo abaixo
  const collect = lines.findIndex((l) => /COLETA/.test(l));
  if (collect !== -1) {
    const near = lines.slice(collect, collect + 3).find((l) => parseBrDate(l));
    if (near) return parseBrDate(near);
  }

  const preferred = lines.find((l) => /(EMISSAO|EMITIDO|DATA|PERIODO)/.test(l) && parseBrDate(l));
  const any = preferred ?? lines.find((l) => parseBrDate(l));
  return any ? parseBrDate(any) : null;
}

/**
 * Junta código e condição de cada linha. Se o OCR errar um código (ex.: "P0"),
 * mas a numeração das outras linhas for sequencial (P01, P02...), usa a posição.
 */
export function assignCodes(rows) {
  const dataRows = rows.filter((r) => r.status);
  const parsed = dataRows.map((r) => {
    const m = /P\s*0*(\d{1,3})/.exec(r.codeText ?? '');
    return m ? Number(m[1]) : null;
  });

  // Deslocamento entre posição e número (normalmente 1: linha 0 → P01)
  const offsets = parsed.map((n, i) => (n == null ? null : n - i)).filter((o) => o != null);
  const offset = mostCommon(offsets);

  return dataRows
    .map((r, i) => {
      let n = parsed[i];
      if ((n == null || n - i !== offset) && offset != null) n = i + offset;
      if (n == null) return null;
      return {
        code: `P${String(n).padStart(2, '0')}`,
        status: r.status,
        rawText: `${r.codeText} | ${r.statusText}`,
      };
    })
    .filter(Boolean);
}

function mostCommon(values) {
  const counts = new Map();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best = null;
  for (const [v, c] of counts) if (best == null || c > counts.get(best)) best = v;
  return best;
}
