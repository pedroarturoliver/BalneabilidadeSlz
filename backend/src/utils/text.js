/** Remove acentos, espaços duplicados e converte para maiúsculas. */
export function normalize(text = '') {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
}

/** Converte "dd/mm/aaaa" em Date (UTC). Retorna null se inválida. */
export function parseBrDate(value) {
  const match = /(\d{2})\/(\d{2})\/(\d{4})/.exec(value ?? '');
  if (!match) return null;
  const [, d, m, y] = match.map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
