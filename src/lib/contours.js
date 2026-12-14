// Linhas de contorno (curvas de nível de um "relevo" inventado) para o fundo das seções.
// Campo suave de montes gaussianos com semente → marching squares em vários níveis →
// segmentos unidos em linhas → curvas suaves (Catmull-Rom em Bézier).
// Roda no build (scripts/build-contours.mjs); o site só carrega o SVG pronto.

/** PRNG pequeno e determinístico (mulberry32): a mesma semente dá sempre o mesmo desenho. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Marching squares: para cada caso (cantos acima do nível: sup. esq. 8, sup. dir. 4, inf. dir. 2,
// inf. esq. 1), os pares de arestas cruzadas. Arestas: 0 = topo, 1 = direita, 2 = base, 3 = esquerda.
// Os casos 5 e 10 (sela) dependem do centro da célula e são resolvidos no laço.
const CASES = [
  [], [[3, 2]], [[2, 1]], [[3, 1]], [[0, 1]], null, [[0, 2]], [[3, 0]],
  [[3, 0]], [[0, 2]], null, [[0, 1]], [[3, 1]], [[2, 1]], [[3, 2]], [],
];

/**
 * Linhas onde o campo vale `level`, em coordenadas da grade (x de 0 a cols-1, y de 0 a rows-1).
 * @param {ArrayLike<number>} grid valores linha a linha (índice j * cols + i)
 * @returns {{ points: [number, number][], closed: boolean }[]}
 */
export function isolines(grid, cols, rows, level) {
  const H = rows * (cols - 1); // arestas horizontais vêm antes das verticais
  const val = (i, j) => grid[j * cols + i];
  const pos = new Map();
  const adj = new Map();

  const edgeId = (i, j, side) => {
    if (side === 0) return j * (cols - 1) + i;
    if (side === 2) return (j + 1) * (cols - 1) + i;
    if (side === 3) return H + j * cols + i;
    return H + j * cols + i + 1;
  };
  const point = (id) => {
    let p = pos.get(id);
    if (p) return p;
    if (id < H) {
      const j = Math.floor(id / (cols - 1));
      const i = id - j * (cols - 1);
      const a = val(i, j);
      p = [i + (level - a) / (val(i + 1, j) - a), j];
    } else {
      const k = id - H;
      const j = Math.floor(k / cols);
      const i = k - j * cols;
      const a = val(i, j);
      p = [i, j + (level - a) / (val(i, j + 1) - a)];
    }
    pos.set(id, p);
    return p;
  };
  const link = (a, b) => {
    point(a);
    point(b);
    if (!adj.has(a)) adj.set(a, []);
    if (!adj.has(b)) adj.set(b, []);
    adj.get(a).push(b);
    adj.get(b).push(a);
  };

  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const tl = val(i, j);
      const tr = val(i + 1, j);
      const br = val(i + 1, j + 1);
      const bl = val(i, j + 1);
      const c = (tl >= level) * 8 + (tr >= level) * 4 + (br >= level) * 2 + (bl >= level);
      let pairs = CASES[c];
      if (pairs === null) {
        const centerUp = (tl + tr + br + bl) / 4 >= level;
        if (c === 5) pairs = centerUp ? [[3, 0], [2, 1]] : [[0, 1], [3, 2]];
        else pairs = centerUp ? [[0, 1], [3, 2]] : [[3, 0], [2, 1]];
      }
      for (const [s1, s2] of pairs) link(edgeId(i, j, s1), edgeId(i, j, s2));
    }
  }

  const visited = new Set();
  const walk = (start) => {
    const ids = [start];
    visited.add(start);
    let cur = start;
    for (;;) {
      const next = adj.get(cur).find((n) => !visited.has(n));
      if (next === undefined) break;
      visited.add(next);
      ids.push(next);
      cur = next;
    }
    const closed = ids.length > 2 && adj.get(cur).includes(start);
    return { points: ids.map((id) => pos.get(id)), closed };
  };

  const lines = [];
  // Primeiro as linhas abertas (começam numa ponta, na borda da grade), depois as voltas fechadas.
  for (const [id, ns] of adj) if (ns.length === 1 && !visited.has(id)) lines.push(walk(id));
  for (const id of adj.keys()) if (!visited.has(id)) lines.push(walk(id));
  return lines;
}

/** Ramer–Douglas–Peucker: tira os pontos que quase não mudam a forma. */
function simplify(points, epsilon) {
  if (points.length < 3) return points;
  const [ax, ay] = points[0];
  const [bx, by] = points[points.length - 1];
  const len = Math.hypot(bx - ax, by - ay) || 1;
  let far = 0;
  let index = 0;
  for (let k = 1; k < points.length - 1; k++) {
    const [px, py] = points[k];
    const d = Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / len;
    if (d > far) {
      far = d;
      index = k;
    }
  }
  if (far <= epsilon) return [points[0], points[points.length - 1]];
  return [...simplify(points.slice(0, index + 1), epsilon).slice(0, -1), ...simplify(points.slice(index), epsilon)];
}

const round = (v) => Math.round(v * 10) / 10;

// Deslocamento "mais curto" num eixo que dá a volta (período p): fica em [-p/2, p/2].
const wrap = (d, p) => d - p * Math.round(d / p);
const IMAGES = [-1, 0, 1];

/**
 * As linhas de contorno do quadro width × height, em pixels do desenho.
 * Com `periodic`, o relevo dá a volta nas bordas: o desenho emenda consigo mesmo quando repetido
 * lado a lado (ladrilho), para cobrir seções de qualquer altura sem esticar as linhas.
 * @param {{ seed: number, width: number, height: number, levels: number, cell?: number, bumps?: number, periodic?: boolean }} options
 * @returns {{ points: [number, number][], closed: boolean }[]}
 */
export function contourLines({ seed, width, height, levels, cell = 12, bumps = 9, periodic = false }) {
  if (periodic && (width % cell || height % cell)) {
    throw new RangeError(`periodic: largura e altura precisam ser múltiplas de cell (${cell}).`);
  }
  const random = rng(seed);
  const cols = Math.floor(width / cell) + 1;
  const rows = Math.floor(height / cell) + 1;
  const size = Math.min(width, height);
  const hills = Array.from({ length: bumps }, () => ({
    x: (periodic ? random() : random() * 1.4 - 0.2) * width,
    y: (periodic ? random() : random() * 1.4 - 0.2) * height,
    s: (0.12 + random() * 0.26) * size,
    a: random() * 2 - 0.8,
  }));

  // Sem volta: distância direta. Com volta: distância pelo lado mais curto, somando as cópias vizinhas.
  const height2 = (dx, dy, h) => h.a * Math.exp(-(dx * dx + dy * dy) / (2 * h.s * h.s));
  const field = periodic
    ? (x, y, h) => {
        const dx = wrap(x - h.x, width);
        const dy = wrap(y - h.y, height);
        let v = 0;
        for (const kx of IMAGES) for (const ky of IMAGES) v += height2(dx + kx * width, dy + ky * height, h);
        return v;
      }
    : (x, y, h) => height2(x - h.x, y - h.y, h);

  const grid = new Float64Array(cols * rows);
  let min = Infinity;
  let max = -Infinity;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = i * cell;
      const y = j * cell;
      let v = 0;
      for (const h of hills) v += field(x, y, h);
      grid[j * cols + i] = v;
      if (v < min) min = v;
      if (v > max) max = v;
    }
  }
  const span = max - min || 1;
  for (let k = 0; k < grid.length; k++) grid[k] = (grid[k] - min) / span;

  const lines = [];
  for (let n = 1; n <= levels; n++) {
    for (const line of isolines(grid, cols, rows, n / (levels + 1))) {
      const scaled = line.points.map(([x, y]) => [
        round(Math.min(width, Math.max(0, x * cell))),
        round(Math.min(height, Math.max(0, y * cell))),
      ]);
      const points = simplify(scaled, cell * 0.12);
      if (points.length < 2) continue;
      if (line.closed && points.length < 4) continue;
      lines.push({ points, closed: line.closed });
    }
  }
  return lines;
}

/**
 * Uma linha como `d` de SVG, suavizada (Catmull-Rom → Bézier cúbica), com os pontos de controle
 * presos ao quadro.
 */
export function toPathD({ points, closed }, { width, height }) {
  const n = points.length;
  const at = (k) => (closed ? points[(k + n) % n] : points[Math.min(n - 1, Math.max(0, k))]);
  const clampX = (v) => round(Math.min(width, Math.max(0, v)));
  const clampY = (v) => round(Math.min(height, Math.max(0, v)));
  let d = `M${round(points[0][0])} ${round(points[0][1])}`;
  const segments = closed ? n : n - 1;
  for (let k = 0; k < segments; k++) {
    const p0 = at(k - 1);
    const p1 = at(k);
    const p2 = at(k + 1);
    const p3 = at(k + 2);
    const c1x = clampX(p1[0] + (p2[0] - p0[0]) / 6);
    const c1y = clampY(p1[1] + (p2[1] - p0[1]) / 6);
    const c2x = clampX(p2[0] - (p3[0] - p1[0]) / 6);
    const c2y = clampY(p2[1] - (p3[1] - p1[1]) / 6);
    d += `C${c1x} ${c1y} ${c2x} ${c2y} ${round(p2[0])} ${round(p2[1])}`;
  }
  return closed ? `${d}Z` : d;
}

/** Os `d` de SVG de todas as linhas de contorno do quadro. */
export function contourPaths(options) {
  return contourLines(options).map((line) => toPathD(line, options));
}
