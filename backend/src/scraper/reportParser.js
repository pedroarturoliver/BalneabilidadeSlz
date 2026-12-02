import { BATHING_STATUS } from '../models/Measurement.js';
import { escapeRegex, normalize, parseBrDate } from '../utils/text.js';

/**
 * Converte o texto de um laudo em resultados por ponto.
 *
 * Função PURA (sem banco, sem rede): fácil de testar com trechos reais dos PDFs.
 * A heurística abaixo procura, linha a linha, um ponto conhecido (código ou apelido)
 * e o status "PRÓPRIA"/"IMPRÓPRIA" na mesma linha. Depois de baixar alguns PDFs reais,
 * adapte-a ao layout do documento (ex.: tabelas em que o status fica na linha seguinte).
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
  }));

  const results = new Map();

  for (const line of lines) {
    const status = detectStatus(line);
    if (!status) continue;

    const match = matchers.find((m) => m.regex.test(line));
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
  const preferred = lines.find((l) => /(EMISSAO|EMITIDO|DATA|PERIODO)/.test(l) && parseBrDate(l));
  const any = preferred ?? lines.find((l) => parseBrDate(l));
  return any ? parseBrDate(any) : null;
}
