/** Fase da noite e tempo restante. */

export function getPhase(now, event, durationH) {
  const t = now.getTime(), start = event.getTime(), end = start + durationH * 3600e3;
  if (t < start) return 'before';
  if (t < end) return 'live';
  return 'after';
}

export function splitRemaining(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 };
}
