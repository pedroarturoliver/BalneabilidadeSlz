/**
 * Encontra a grade de uma tabela com bordas numa imagem em tons de cinza.
 * Função PURA (sem OCR): só procura linhas escuras retas.
 *
 * Feita para os laudos da SEMA, em que a tabela é uma imagem:
 *   | PONTOS | COORDENADAS | LOCALIZAÇÃO | REFERÊNCIA | CONDIÇÃO |
 * A coluna LOCALIZAÇÃO tem células mescladas, por isso as linhas horizontais
 * são procuradas só dentro da última coluna (CONDIÇÃO), que nunca é mesclada.
 *
 * @param {{ width: number, height: number, gray: Uint8Array }} image  gray: 0 = preto, 255 = branco
 * @returns {{ columns: Array<{x0:number,x1:number}>, rows: Array<{y0:number,y1:number}> } | null}
 */
export function detectTableGrid({ width, height, gray }, { darkThreshold = 140 } = {}) {
  const isDark = (x, y) => gray[y * width + x] < darkThreshold;

  // 1. Linhas verticais: maior sequência contínua de pixels escuros em cada x
  const verticals = clusterLines(
    longestRuns(width, height, (x, y) => isDark(x, y)).filter((r) => r.length > height * 0.2),
  );
  if (verticals.length < 3) return null;

  // As divisórias internas das colunas começam todas na mesma altura (logo abaixo
  // do cabeçalho geral); a moldura da página e a borda da tabela começam antes.
  const startCounts = new Map();
  for (const v of verticals) {
    const key = Math.round(v.from / 4);
    startCounts.set(key, (startCounts.get(key) ?? 0) + 1);
  }
  const [bodyKey] = [...startCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  const inner = verticals.filter((v) => Math.abs(Math.round(v.from / 4) - bodyKey) <= 1);
  if (inner.length < 2) return null;

  const firstInner = inner[0];
  const lastInner = inner.at(-1);
  const left = verticals.filter((v) => v.pos < firstInner.pos).at(-1);
  const right = verticals.find((v) => v.pos > lastInner.pos);
  if (!left || !right) return null;

  const xs = [left, ...inner, right].map((v) => v.pos);
  const columns = xs.slice(0, -1).map((x0, i) => ({ x0, x1: xs[i + 1] }));

  // 2. Linhas horizontais dentro da última coluna, na altura do corpo da tabela
  const last = columns.at(-1);
  const bodyTop = firstInner.from - 3;
  const bodyBottom = firstInner.to + 3;
  const span = last.x1 - last.x0 - 6;
  const horizontals = [];
  for (let y = Math.max(0, bodyTop); y <= Math.min(height - 1, bodyBottom); y++) {
    let count = 0;
    for (let x = last.x0 + 3; x < last.x1 - 3; x++) if (isDark(x, y)) count++;
    if (count >= span * 0.9) horizontals.push({ pos: y });
  }
  const ys = mergeAdjacent(horizontals.map((h) => h.pos));
  const rows = ys.slice(0, -1).map((y0, i) => ({ y0, y1: ys[i + 1] })).filter((r) => r.y1 - r.y0 > 8);

  return { columns, rows };
}

function longestRuns(len, other, get) {
  const out = [];
  for (let a = 0; a < len; a++) {
    let best = 0, from = 0, cur = 0, start = 0;
    for (let b = 0; b < other; b++) {
      if (get(a, b)) {
        if (cur === 0) start = b;
        cur++;
        if (cur > best) { best = cur; from = start; }
      } else cur = 0;
    }
    out.push({ pos: a, length: best, from, to: from + best });
  }
  return out;
}

/** Junta linhas vizinhas (uma borda de 2–3 px de espessura vira uma linha só). */
function clusterLines(lines) {
  const groups = [];
  for (const l of lines) {
    const g = groups.at(-1);
    if (g && l.pos - g.last <= 2) {
      g.last = l.pos;
      if (l.length > g.length) Object.assign(g, { length: l.length, from: l.from, to: l.to });
    } else groups.push({ first: l.pos, last: l.pos, length: l.length, from: l.from, to: l.to });
  }
  return groups.map((g) => ({ pos: Math.round((g.first + g.last) / 2), length: g.length, from: g.from, to: g.to }));
}

function mergeAdjacent(values) {
  const out = [];
  let group = [];
  for (const v of values) {
    if (group.length && v - group.at(-1) > 2) {
      out.push(Math.round((group[0] + group.at(-1)) / 2));
      group = [];
    }
    group.push(v);
  }
  if (group.length) out.push(Math.round((group[0] + group.at(-1)) / 2));
  return out;
}
