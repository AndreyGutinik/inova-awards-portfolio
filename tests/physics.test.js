import { describe, it, expect } from 'vitest';
import { magnetOffset, galleryDistance, springStep } from '../src/lib/physics.js';

// Botão de 160×48 com o canto em (100, 100): centro em (180, 124).
const RECT = { left: 100, top: 100, width: 160, height: 48 };
const CX = 180;
const CY = 124;

describe('magnetOffset', () => {
  it('com o ponteiro no centro do botão não puxa', () => {
    const o = magnetOffset({ px: CX, py: CY }, RECT);
    expect(o.x).toBeCloseTo(0, 9);
    expect(o.y).toBeCloseTo(0, 9);
  });

  it('40px à direita do centro puxa 40 × 0,35 = 14px para a direita', () => {
    const o = magnetOffset({ px: CX + 40, py: CY }, RECT);
    expect(o.x).toBeCloseTo(14, 9);
    expect(o.y).toBeCloseTo(0, 9);
  });

  it('puxa também na vertical e para a esquerda', () => {
    const o = magnetOffset({ px: CX - 20, py: CY - 10 }, RECT);
    expect(o.x).toBeCloseTo(-7, 9);
    expect(o.y).toBeCloseTo(-3.5, 9);
  });

  it('fora do raio (centro + 200px) não puxa', () => {
    const o = magnetOffset({ px: CX + 200, py: CY }, RECT);
    expect(o).toEqual({ x: 0, y: 0 });
  });

  it('perde força aos poucos na faixa do raio, sem salto na borda', () => {
    // Borda direita em x = 260; 40px além dela é metade do raio de 80.
    const half = magnetOffset({ px: 300, py: CY }, RECT);
    expect(half.x).toBeCloseTo(120 * 0.35 * 0.5, 9);
    const edge = magnetOffset({ px: 340 - 1e-9, py: CY }, RECT);
    expect(edge.x).toBeCloseTo(0, 6);
  });

  it('aceita força e raio próprios', () => {
    const o = magnetOffset({ px: CX + 40, py: CY }, RECT, { strength: 0.5, radius: 20 });
    expect(o.x).toBeCloseTo(20, 9);
  });
});

describe('galleryDistance', () => {
  it('anda o que sobra da faixa mais as duas margens', () => {
    expect(galleryDistance(3000, 1440, 36)).toBe(1632);
  });

  it('faixa menor que a tela não anda (nunca negativo)', () => {
    expect(galleryDistance(900, 1440, 36)).toBe(0);
    expect(galleryDistance(1400, 1440, 0)).toBe(0);
  });
});

describe('springStep (mola com amortecimento crítico)', () => {
  const OMEGA = (2 * Math.PI) / 0.15; // resposta de ~0,15 s

  it('parada no alvo continua parada', () => {
    expect(springStep({ x: 50, v: 0 }, 50, OMEGA, 0.016)).toEqual({ x: 50, v: 0 });
  });

  it('dt = 0 não muda nada', () => {
    expect(springStep({ x: 3, v: 7 }, 50, OMEGA, 0)).toEqual({ x: 3, v: 7 });
  });

  it('chega ao alvo sem passar dele', () => {
    let s = { x: 0, v: 0 };
    let max = 0;
    for (let i = 0; i < 120; i++) {
      s = springStep(s, 100, OMEGA, 0.016);
      max = Math.max(max, s.x);
    }
    expect(max).toBeLessThanOrEqual(100);
    expect(s.x).toBeCloseTo(100, 3);
    expect(s.v).toBeCloseTo(0, 2);
  });

  it('em 0,15 s cobre mais de 98% do caminho', () => {
    const s = springStep({ x: 0, v: 0 }, 100, OMEGA, 0.15);
    expect(s.x).toBeGreaterThan(98);
  });

  it('não depende da taxa de quadros: 1 passo de 150 ms = 10 passos de 15 ms', () => {
    const one = springStep({ x: 0, v: 300 }, 100, OMEGA, 0.15);
    let ten = { x: 0, v: 300 };
    for (let i = 0; i < 10; i++) ten = springStep(ten, 100, OMEGA, 0.015);
    expect(ten.x).toBeCloseTo(one.x, 9);
    expect(ten.v).toBeCloseTo(one.v, 9);
  });
});
