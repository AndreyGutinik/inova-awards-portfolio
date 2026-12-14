import { describe, it, expect, vi, afterEach } from 'vitest';
import { mountCountdown } from '../src/ui/countdownView.js';
import { readConfig } from '../src/lib/config.js';

afterEach(() => {
  vi.useRealTimers();
});

describe('mountCountdown', () => {
  it('os dois-pontos do relógio vêm em spans (o CSS dá o respiro), sem mudar o texto', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-09T00:28:51-03:00'));
    const el = document.createElement('p');
    el.hidden = true;
    mountCountdown(el, readConfig({}));
    expect(el.textContent).toBe('Faltam 10 dias · 19:01:09');
    expect(el.querySelectorAll('.countdown__sep')).toHaveLength(2);
  });
});
