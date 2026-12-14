// Qualidade do palco 3D: teto de densidade de pixels e um regulador que baixa
// a resolução quando os quadros passam do orçamento. Sem three aqui: este
// arquivo decide se o three vai ser baixado.

/** Teto de densidade: 2 no desktop, 1,5 em telas de toque. */
export function maxPixelRatio({ dpr, coarse }) {
  return Math.min(dpr || 1, coarse ? 1.5 : 2);
}

/** Níveis de densidade, do mais nítido ao mais leve, em passos de 0,5 até 1. */
export function dprLevels(max) {
  const levels = [max];
  for (let d = max - 0.5; d > 1; d -= 0.5) levels.push(d);
  if (max > 1) levels.push(1);
  return levels;
}

/**
 * Regulador de quadros. Mede a média de cada janela de 2s de quadros reais
 * (quadros longos de troca de aba não contam) e desce um nível quando a média
 * passa do orçamento. Nunca sobe de volta: a cena não fica piscando entre níveis.
 */
export function createGovernor({ levels, budgetMs = 22, windowMs = 2000, ignoreAboveMs = 250 }) {
  let level = 0;
  let sum = 0;
  let count = 0;
  return {
    get level() {
      return level;
    },
    sample(dtMs) {
      if (!(dtMs > 0) || dtMs > ignoreAboveMs) return level;
      sum += dtMs;
      count += 1;
      if (sum >= windowMs) {
        if (sum / count > budgetMs && level < levels - 1) level += 1;
        sum = 0;
        count = 0;
      }
      return level;
    },
  };
}

/** WebGL2 disponível? Testa num canvas descartável, sem tocar no canvas do hero. */
export function hasWebGL2() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}
