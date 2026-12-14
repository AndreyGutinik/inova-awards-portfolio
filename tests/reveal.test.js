import { describe, it, expect } from 'vitest';
import { revealTarget, wanderPoint, introRadius } from '../src/ui/hero3d/reveal.js';

const W = 1440;
const H = 900;

// Roda quadros de 16 ms e devolve todas as posições.
function run({ frames, start = 0, state = null, input }) {
  const out = [];
  let s = state;
  for (let i = 0; i < frames; i++) {
    const now = start + i * 16;
    const r = revealTarget(s, { now, w: W, h: H, coarse: false, pointer: null, lastMoveAt: null, ...input(now) });
    s = r.state;
    out.push({ ...r, now });
  }
  return out;
}

describe('wanderPoint', () => {
  it('passeia em volta do centro, ±28% em x e ±18% em y', () => {
    let maxX = 0;
    let maxY = 0;
    for (let t = 0; t < 9000; t += 10) {
      const p = wanderPoint(t, W, H);
      maxX = Math.max(maxX, Math.abs(p.x - W / 2));
      maxY = Math.max(maxY, Math.abs(p.y - H / 2));
    }
    expect(maxX).toBeCloseTo(0.28 * W, 0);
    expect(maxY).toBeCloseTo(0.18 * H, 0);
  });

  it('tem período de 9 s', () => {
    for (const t of [0, 1234, 5000]) {
      const a = wanderPoint(t, W, H);
      const b = wanderPoint(t + 9000, W, H);
      expect(b.x).toBeCloseTo(a.x, 6);
      expect(b.y).toBeCloseTo(a.y, 6);
    }
  });
});

describe('revealTarget', () => {
  it('segue o ponteiro movido há menos de 1500 ms, com raio 0,27·min(w,h)', () => {
    const frames = run({ frames: 120, input: (now) => ({ pointer: { x: 300, y: 200 }, lastMoveAt: now - 100 }) });
    const last = frames.at(-1);
    expect(last.x).toBeCloseTo(300, 0);
    expect(last.y).toBeCloseTo(200, 0);
    expect(last.r).toBeCloseTo(0.27 * Math.min(W, H), 9);
  });

  it('sem ponteiro, passeia (perto do Lissajous)', () => {
    const frames = run({ frames: 300, input: () => ({}) });
    for (const f of frames.slice(150)) {
      const p = wanderPoint(f.now, W, H);
      expect(Math.hypot(f.x - p.x, f.y - p.y)).toBeLessThan(0.08 * W);
    }
  });

  it('com o ponteiro parado há mais de 1500 ms, volta a passear', () => {
    const frames = run({ frames: 400, input: () => ({ pointer: { x: 100, y: 100 }, lastMoveAt: -2000 }) });
    const f = frames.at(-1);
    const p = wanderPoint(f.now, W, H);
    expect(Math.hypot(f.x - p.x, f.y - p.y)).toBeLessThan(0.08 * W);
  });

  it('no toque (coarse) sem dedo na tela, também passeia', () => {
    const frames = run({ frames: 300, input: () => ({ coarse: true }) });
    const f = frames.at(-1);
    const p = wanderPoint(f.now, W, H);
    expect(Math.hypot(f.x - p.x, f.y - p.y)).toBeLessThan(0.08 * W);
  });

  it('o centro nunca sai da tela, mesmo com o ponteiro fora', () => {
    const frames = run({ frames: 200, input: (now) => ({ pointer: { x: -500, y: 5000 }, lastMoveAt: now }) });
    for (const f of frames) {
      expect(f.x).toBeGreaterThanOrEqual(0);
      expect(f.x).toBeLessThanOrEqual(W);
      expect(f.y).toBeGreaterThanOrEqual(0);
      expect(f.y).toBeLessThanOrEqual(H);
    }
  });

  it('troca suave entre seguir e passear: no máximo 40 px por quadro de 16 ms', () => {
    // 0–1,6 s segue um canto; 1,6–5 s o ponteiro fica parado (vira passeio); depois aparece no canto oposto.
    const input = (now) => {
      if (now < 1600) return { pointer: { x: 20, y: 20 }, lastMoveAt: now };
      if (now < 5000) return { pointer: { x: 20, y: 20 }, lastMoveAt: 1600 };
      return { pointer: { x: W - 10, y: H - 10 }, lastMoveAt: now };
    };
    const frames = run({ frames: 600, input });
    for (let i = 1; i < frames.length; i++) {
      const d = Math.hypot(frames[i].x - frames[i - 1].x, frames[i].y - frames[i - 1].y);
      expect(d).toBeLessThanOrEqual(40 + 1e-9);
    }
    expect(frames.at(-1).x).toBeCloseTo(W - 10, 0);
  });
});

describe('introRadius', () => {
  const base = { r: 120, w: 400, h: 300, delay: 900, duration: 1300 };
  const full = Math.hypot(400, 300);

  it('antes de o canvas aparecer (start null), o ouro cobre o troféu inteiro', () => {
    expect(introRadius({ ...base, now: 5000, start: null })).toBe(full);
  });

  it('durante a espera, ainda cobre tudo; depois da entrada, vale o raio normal', () => {
    expect(introRadius({ ...base, now: 1000 + 899, start: 1000 })).toBe(full);
    expect(introRadius({ ...base, now: 1000 + 900 + 1300, start: 1000 })).toBe(120);
    expect(introRadius({ ...base, now: 99999, start: 1000 })).toBe(120);
  });

  it('no meio da entrada, encolhe sem voltar atrás', () => {
    let prev = full;
    for (let t = 0; t <= 1300; t += 50) {
      const r = introRadius({ ...base, now: 1000 + 900 + t, start: 1000 });
      expect(r).toBeLessThanOrEqual(prev);
      expect(r).toBeGreaterThanOrEqual(120);
      prev = r;
    }
  });
});
