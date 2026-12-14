import { describe, it, expect } from 'vitest';
import { bladeLayout } from '../src/ui/hero3d/trophyModel.js';

const TAU = Math.PI * 2;

describe('bladeLayout', () => {
  const blades = bladeLayout();

  it('devolve 28 lâminas', () => expect(blades).toHaveLength(28));

  it('ângulos de 0 a 2π, igualmente espaçados', () => {
    expect(blades[0].angle).toBeCloseTo(0, 9);
    for (let i = 1; i < blades.length; i++) {
      expect(Math.abs(blades[i].angle - blades[i - 1].angle - TAU / 28)).toBeLessThan(1e-9);
    }
    expect(blades.at(-1).angle).toBeLessThan(TAU);
  });

  it('alturas em [0.42, 0.62], a maior na frente e a menor atrás', () => {
    for (const b of blades) {
      expect(b.height).toBeGreaterThanOrEqual(0.42 - 1e-9);
      expect(b.height).toBeLessThanOrEqual(0.62 + 1e-9);
    }
    const byHeight = [...blades].sort((a, b) => b.height - a.height);
    const dist = (a, t) => Math.abs(Math.atan2(Math.sin(a - t), Math.cos(a - t)));
    expect(dist(byHeight[0].angle, Math.PI / 2)).toBeLessThan(1e-9);
    expect(dist(byHeight.at(-1).angle, (3 * Math.PI) / 2)).toBeLessThan(1e-9);
    expect(byHeight[0].height).toBeCloseTo(0.62, 9);
    expect(byHeight.at(-1).height).toBeCloseTo(0.42, 9);
  });

  it('é simétrico em relação ao eixo frente–trás', () => {
    for (let i = 0; i < 28; i++) {
      const j = (14 - i + 28) % 28; // ângulo espelhado: π − θ
      expect(Math.abs(blades[i].height - blades[j].height)).toBeLessThan(1e-9);
      expect(Math.abs(blades[i].lean - blades[j].lean)).toBeLessThan(1e-9);
    }
  });

  it('inclinação para fora entre 0.18 e 0.32 rad', () => {
    for (const b of blades) {
      expect(b.lean).toBeGreaterThanOrEqual(0.18 - 1e-9);
      expect(b.lean).toBeLessThanOrEqual(0.32 + 1e-9);
    }
  });

  it('é determinístico', () => expect(bladeLayout()).toEqual(bladeLayout()));

  it('aceita outra contagem', () => expect(bladeLayout({ count: 12 })).toHaveLength(12));
});
