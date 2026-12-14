import { describe, it, expect } from 'vitest';
import { fgFor, linesFor, colorSteps } from '../src/lib/backdrop.js';

describe('fgFor', () => {
  it('dá o token do texto sobre cada fundo', () => {
    expect(fgFor('gold')).toBe('--on-gold');
    expect(fgFor('sand')).toBe('--ink');
    expect(fgFor('cream')).toBe('--ink');
    expect(fgFor('graphite')).toBe('--cream');
    expect(fgFor('ink')).toBe('--cream');
  });
});

describe('linesFor', () => {
  it('linhas de contorno escuras nos fundos claros e claras nos escuros', () => {
    expect(linesFor('cream')).toBe('--lines-light');
    expect(linesFor('sand')).toBe('--lines-light');
    expect(linesFor('gold')).toBe('--lines-light');
    expect(linesFor('ink')).toBe('--lines-dark');
    expect(linesFor('graphite')).toBe('--lines-dark');
  });
});

describe('colorSteps', () => {
  it('dá os índices das seções cujo fundo é diferente do da anterior', () => {
    expect(colorSteps(['sand', 'gold', 'gold', 'ink', 'ink', 'cream'])).toEqual([1, 3, 5]);
  });

  it('sem troca de fundo não há passos (a primeira seção nunca conta)', () => {
    expect(colorSteps([])).toEqual([]);
    expect(colorSteps(['ink'])).toEqual([]);
    expect(colorSteps(['ink', 'ink'])).toEqual([]);
  });
});
