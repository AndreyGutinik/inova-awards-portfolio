import { describe, it, expect } from 'vitest';
import { isolines, contourLines, toPathD, contourPaths } from '../src/lib/contours.js';

const OPTS = { seed: 7, width: 400, height: 250, levels: 8, cell: 10 };

/** Um monte gaussiano no centro de uma grade cols × rows (1 unidade por célula). */
function bump(cols, rows, sigma) {
  const cx = (cols - 1) / 2;
  const cy = (rows - 1) / 2;
  const grid = new Float64Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      grid[j * cols + i] = Math.exp(-((i - cx) ** 2 + (j - cy) ** 2) / (2 * sigma * sigma));
    }
  }
  return { grid, cx, cy };
}

describe('isolines', () => {
  it('um monte só, no centro, dá uma volta fechada quase redonda', () => {
    const cols = 41;
    const rows = 41;
    const sigma = 6;
    const { grid, cx, cy } = bump(cols, rows, sigma);
    const lines = isolines(grid, cols, rows, 0.5);
    expect(lines).toHaveLength(1);
    expect(lines[0].closed).toBe(true);
    const expected = sigma * Math.sqrt(2 * Math.log(2));
    for (const [x, y] of lines[0].points) {
      expect(Math.abs(Math.hypot(x - cx, y - cy) - expected)).toBeLessThan(0.25);
    }
  });

  it('nível acima do campo inteiro não dá linha nenhuma', () => {
    const { grid } = bump(21, 21, 4);
    expect(isolines(grid, 21, 21, 1.5)).toEqual([]);
  });
});

describe('contourLines', () => {
  it('a mesma semente dá o mesmo desenho', () => {
    expect(contourLines(OPTS)).toEqual(contourLines(OPTS));
  });

  it('sementes diferentes dão desenhos diferentes', () => {
    expect(contourLines({ ...OPTS, seed: 8 })).not.toEqual(contourLines(OPTS));
  });

  it('periodic: o desenho emenda nas bordas (cada ponta numa borda tem par na borda oposta)', () => {
    const opts = { ...OPTS, periodic: true };
    const ends = contourLines(opts)
      .filter((line) => !line.closed)
      .flatMap((line) => [line.points[0], line.points[line.points.length - 1]]);
    const on = (v, edge) => Math.abs(v - edge) < 1e-6;
    const left = ends.filter(([x]) => on(x, 0));
    const right = ends.filter(([x]) => on(x, opts.width));
    const top = ends.filter(([, y]) => on(y, 0));
    const bottom = ends.filter(([, y]) => on(y, opts.height));
    expect(left.length + top.length).toBeGreaterThan(0);
    expect(right).toHaveLength(left.length);
    expect(bottom).toHaveLength(top.length);
    for (const [, y] of left) expect(right.some(([, y2]) => Math.abs(y2 - y) <= 0.2)).toBe(true);
    for (const [x] of top) expect(bottom.some(([x2]) => Math.abs(x2 - x) <= 0.2)).toBe(true);
  });

  it('periodic pede largura e altura múltiplas de cell (senão a emenda não fecha)', () => {
    expect(() => contourLines({ ...OPTS, width: 405, periodic: true })).toThrow(RangeError);
  });

  it('todo ponto fica dentro do quadro e cada linha tem pelo menos 2 pontos', () => {
    const lines = contourLines(OPTS);
    expect(lines.length).toBeGreaterThan(OPTS.levels);
    for (const line of lines) {
      expect(line.points.length).toBeGreaterThanOrEqual(2);
      for (const [x, y] of line.points) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(OPTS.width);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(OPTS.height);
      }
    }
  });
});

describe('toPathD', () => {
  it('linha aberta: M e uma curva C por trecho, sem fechar', () => {
    const d = toPathD({ points: [[0, 0], [10, 0], [20, 5], [30, 5]], closed: false }, { width: 40, height: 40 });
    expect(d.startsWith('M0 0')).toBe(true);
    expect(d.match(/C/g)).toHaveLength(3);
    expect(d.endsWith('Z')).toBe(false);
  });

  it('volta fechada: uma curva por ponto e Z no fim', () => {
    const d = toPathD({ points: [[10, 10], [20, 10], [20, 20], [10, 20]], closed: true }, { width: 40, height: 40 });
    expect(d.match(/C/g)).toHaveLength(4);
    expect(d.endsWith('Z')).toBe(true);
  });

  it('pontos de controle nunca saem do quadro', () => {
    const d = toPathD({ points: [[0, 0], [40, 0], [0, 40], [40, 40]], closed: false }, { width: 40, height: 40 });
    for (const n of d.match(/-?\d+(\.\d+)?/g).map(Number)) {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThanOrEqual(40);
    }
  });
});

describe('contourPaths', () => {
  it('devolve um d de SVG por linha', () => {
    const paths = contourPaths(OPTS);
    expect(paths).toHaveLength(contourLines(OPTS).length);
    for (const d of paths) expect(d).toMatch(/^M[\d.]+ [\d.]+C/);
  });
});
