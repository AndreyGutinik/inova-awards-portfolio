import { describe, it, expect } from 'vitest';
import { getPhase, splitRemaining } from '../src/lib/countdown.js';

const ev = new Date('2026-12-19T19:30:00-03:00');

describe('countdown', () => {
  it('é "before" até um segundo antes do início', () => {
    expect(getPhase(new Date('2026-12-19T19:29:59-03:00'), ev, 5)).toBe('before');
  });
  it('é "live" no horário do início', () => {
    expect(getPhase(new Date('2026-12-19T19:30:00-03:00'), ev, 5)).toBe('live');
  });
  it('é "after" quando termina a duração', () => {
    expect(getPhase(new Date('2026-12-20T00:30:00-03:00'), ev, 5)).toBe('after');
  });
  it('divide o tempo restante em dias, horas, minutos e segundos', () => {
    expect(splitRemaining(90061000)).toEqual({ d: 1, h: 1, m: 1, s: 1 });
  });
  it('nunca devolve tempo negativo', () => {
    expect(splitRemaining(-5)).toEqual({ d: 0, h: 0, m: 0, s: 0 });
  });
});
