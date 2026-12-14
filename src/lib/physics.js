// Contas puras das interações da v2: o ímã dos botões e quanto a galeria anda de lado.

/**
 * Quanto o botão se desloca na direção do ponteiro.
 * Dentro do botão puxa `strength` × a distância até o centro; numa faixa de `radius` px em volta
 * do botão a força cai até zero (sem salto na borda); fora dela não puxa.
 * @param {{ px: number, py: number }} pointer posição do ponteiro (px de tela)
 * @param {{ left: number, top: number, width: number, height: number }} rect caixa do botão
 * @returns {{ x: number, y: number }}
 */
export function magnetOffset({ px, py }, rect, { strength = 0.35, radius = 80 } = {}) {
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  // Distância do ponteiro até a caixa (0 quando está dentro).
  const ox = Math.max(0, Math.abs(px - cx) - rect.width / 2);
  const oy = Math.max(0, Math.abs(py - cy) - rect.height / 2);
  const outside = Math.hypot(ox, oy);
  if (outside >= radius) return { x: 0, y: 0 };
  const falloff = 1 - outside / radius;
  return { x: (px - cx) * strength * falloff, y: (py - cy) * strength * falloff };
}

/**
 * Distância horizontal que a faixa da galeria percorre até a última foto encostar na margem.
 * @param {number} trackWidth largura do conteúdo da faixa, sem as margens
 * @param {number} viewportWidth largura da tela
 * @param {number} padding margem da página de cada lado
 */
export function galleryDistance(trackWidth, viewportWidth, padding) {
  return Math.max(0, trackWidth - viewportWidth + 2 * padding);
}

/**
 * Um passo exato de mola com amortecimento crítico (sem quique), em qualquer intervalo:
 * o resultado não depende da taxa de quadros.
 * @param {{ x: number, v: number }} state posição e velocidade (unidades/s)
 * @param {number} target alvo
 * @param {number} omega frequência natural em rad/s (2π ÷ resposta em segundos)
 * @param {number} dt intervalo em segundos
 * @returns {{ x: number, v: number }}
 */
export function springStep({ x, v }, target, omega, dt) {
  if (dt <= 0) return { x, v };
  const y = x - target;
  const k = v + omega * y;
  const e = Math.exp(-omega * dt);
  return { x: target + (y + k * dt) * e, v: (v - omega * k * dt) * e };
}
