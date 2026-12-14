import { describe, it, expect } from 'vitest';
import { maxPixelRatio, dprLevels, createGovernor } from '../src/ui/hero3d/quality.js';

const feed = (g, dt, ms) => {
  let level = g.level;
  for (let t = 0; t < ms; t += dt) level = g.sample(dt);
  return level;
};

describe('maxPixelRatio', () => {
  it('limita a 2 no desktop', () => expect(maxPixelRatio({ dpr: 3, coarse: false })).toBe(2));
  it('limita a 1,5 no celular', () => expect(maxPixelRatio({ dpr: 3, coarse: true })).toBe(1.5));
  it('não aumenta telas de densidade 1', () => expect(maxPixelRatio({ dpr: 1, coarse: false })).toBe(1));
});

describe('dprLevels', () => {
  it('desce em passos de 0,5 até 1', () => expect(dprLevels(2)).toEqual([2, 1.5, 1]));
  it('celular começa em 1,5', () => expect(dprLevels(1.5)).toEqual([1.5, 1]));
  it('densidade 1 tem um nível só', () => expect(dprLevels(1)).toEqual([1]));
  it('densidade fracionária termina em 1', () => expect(dprLevels(1.25)).toEqual([1.25, 1]));
});

describe('createGovernor', () => {
  it('fica no nível 0 quando os quadros cabem no orçamento', () => {
    expect(feed(createGovernor({ levels: 3 }), 16, 5000)).toBe(0);
  });

  it('baixa um nível depois de 2s com média acima de 22 ms', () => {
    expect(feed(createGovernor({ levels: 3 }), 25, 2100)).toBe(1);
  });

  it('não baixa antes de completar 2s', () => {
    expect(feed(createGovernor({ levels: 3 }), 25, 1900)).toBe(0);
  });

  it('recomeça a janela depois de baixar', () => {
    const g = createGovernor({ levels: 3 });
    feed(g, 25, 2000);
    expect(g.level).toBe(1);
    expect(feed(g, 25, 1500)).toBe(1);
    expect(feed(g, 25, 600)).toBe(2);
  });

  it('nunca passa do último nível', () => {
    expect(feed(createGovernor({ levels: 2 }), 40, 20000)).toBe(1);
  });

  it('picos isolados não derrubam: vale a média', () => {
    const g = createGovernor({ levels: 3 });
    for (let i = 0; i < 200; i++) g.sample(i % 10 === 0 ? 40 : 16);
    expect(g.level).toBe(0);
  });

  it('ignora o quadro longo da volta de uma aba escondida', () => {
    const g = createGovernor({ levels: 3 });
    feed(g, 16, 1000);
    g.sample(900);
    expect(feed(g, 16, 1500)).toBe(0);
  });
});
