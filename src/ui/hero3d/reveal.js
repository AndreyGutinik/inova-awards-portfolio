// Onde fica o círculo que revela o ouro: segue o ponteiro/dedo enquanto ele se mexe e,
// parado há 1,5 s ou sem ponteiro (celular sem toque), passeia sozinho num Lissajous.
// Uma mola amortecida crítica (sem quique) liga os dois, com teto de 40 px por quadro de 16 ms.

const IDLE_MS = 1500;
const PERIOD_MS = 9000;
const OMEGA = 9; // rad/s: resposta ~0,11 s
const VMAX = 40 / 16; // px por ms
const TAU = Math.PI * 2;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/**
 * Entrada: o canvas aparece com o troféu inteiro em ouro (igual ao pôster), espera `delay` e o ouro
 * encolhe até o círculo normal em `duration` (saída cúbica). Antes de começar (start null): tudo ouro.
 * @param {{ now: number, start: number | null, r: number, w: number, h: number, delay?: number, duration?: number }} input
 */
export function introRadius({ now, start, r, w, h, delay = 900, duration = 1300 }) {
  const full = Math.hypot(w, h);
  if (start == null) return full;
  const k = clamp((now - start - delay) / duration, 0, 1);
  if (k === 1) return r;
  const eased = 1 - (1 - k) ** 3;
  return full + (r - full) * eased;
}

/** Passeio automático: um "8" deitado em volta do centro, ±28% em x, ±18% em y, período 9 s. */
export function wanderPoint(now, w, h) {
  const t = (now / PERIOD_MS) * TAU;
  return { x: w / 2 + 0.28 * w * Math.sin(t), y: h / 2 + 0.18 * h * Math.sin(2 * t) };
}

/**
 * @param {{ x: number, y: number, vx: number, vy: number, t: number } | null} state
 * @param {{ now: number, pointer: {x:number,y:number}|null, lastMoveAt: number|null, coarse: boolean, w: number, h: number }} input
 * @returns {{ x: number, y: number, r: number, state: object }}
 */
export function revealTarget(state, { now, pointer, lastMoveAt, w, h }) {
  const r = 0.27 * Math.min(w, h);
  const following = pointer != null && lastMoveAt != null && now - lastMoveAt < IDLE_MS;
  const goal = following ? pointer : wanderPoint(now, w, h);
  const gx = clamp(goal.x, 0, w);
  const gy = clamp(goal.y, 0, h);

  if (!state) {
    return { x: gx, y: gy, r, state: { x: gx, y: gy, vx: 0, vy: 0, t: now } };
  }

  const dtMs = clamp(now - state.t, 0, 100);
  const dt = dtMs / 1000;
  const decay = Math.exp(-OMEGA * dt);

  // Mola crítica exata por eixo (x e y independentes).
  const step = (p, v, g) => {
    const e = p - g;
    const k = v + OMEGA * e;
    return [g + (e + k * dt) * decay, (v - OMEGA * k * dt) * decay];
  };
  let [x, vx] = step(state.x, state.vx, gx);
  let [y, vy] = step(state.y, state.vy, gy);

  // Teto de velocidade: a troca entre seguir e passear nunca dá salto.
  const dx = x - state.x;
  const dy = y - state.y;
  const dist = Math.hypot(dx, dy);
  const max = VMAX * dtMs;
  if (dist > max) {
    const s = max / dist;
    x = state.x + dx * s;
    y = state.y + dy * s;
    const sp = Math.hypot(vx, vy);
    const vmax = VMAX * 1000;
    if (sp > vmax) {
      vx *= vmax / sp;
      vy *= vmax / sp;
    }
  }

  x = clamp(x, 0, w);
  y = clamp(y, 0, h);
  return { x, y, r, state: { x, y, vx, vy, t: now } };
}
