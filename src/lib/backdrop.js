// Fundo que muda de cor: cada seção declara o fundo (data-bg) e, quando ele é diferente do da seção
// anterior, a seção entra com as cores da anterior e chega às dela com a rolagem (motion.js).
// Aqui fica só a parte que decide: a cor do texto e das linhas sobre cada fundo, e onde há troca.

const DARK = new Set(['ink', 'graphite']);

/**
 * Token da cor do texto sobre o fundo.
 * @param {'ink' | 'graphite' | 'gold' | 'cream' | 'sand'} bg
 */
export function fgFor(bg) {
  if (DARK.has(bg)) return '--cream';
  if (bg === 'gold') return '--on-gold';
  return '--ink';
}

/** Token da cor das linhas de contorno sobre o fundo: claras no escuro, escuras no resto. */
export function linesFor(bg) {
  return DARK.has(bg) ? '--lines-dark' : '--lines-light';
}

/**
 * Índices das seções cujo fundo é diferente do da seção anterior (a primeira nunca conta).
 * @param {string[]} bgs
 * @returns {number[]}
 */
export function colorSteps(bgs) {
  const steps = [];
  for (let i = 1; i < bgs.length; i++) if (bgs[i] !== bgs[i - 1]) steps.push(i);
  return steps;
}
