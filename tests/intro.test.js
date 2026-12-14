import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { shouldRunIntro, markIntroSeen, runIntro } from '../src/ui/intro.js';

/** Storage em memória com a mesma interface do localStorage. */
function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
  };
}

/** Storage bloqueado (navegação privada com cookies bloqueados): tudo lança. */
const blockedStorage = {
  getItem() {
    throw new Error('SecurityError');
  },
  setItem() {
    throw new Error('SecurityError');
  },
};

describe('shouldRunIntro', () => {
  it('roda na primeira visita', () => {
    expect(shouldRunIntro({ storage: memoryStorage(), reducedMotion: false })).toBe(true);
  });

  it('não roda depois que a visita foi marcada', () => {
    const storage = memoryStorage();
    markIntroSeen(storage);
    expect(shouldRunIntro({ storage, reducedMotion: false })).toBe(false);
  });

  it('não roda com movimento reduzido', () => {
    expect(shouldRunIntro({ storage: memoryStorage(), reducedMotion: true })).toBe(false);
  });

  it('storage que lança conta como primeira visita, e marcar nele não lança', () => {
    expect(shouldRunIntro({ storage: blockedStorage, reducedMotion: false })).toBe(true);
    expect(() => markIntroSeen(blockedStorage)).not.toThrow();
  });
});

describe('runIntro', () => {
  let el;

  beforeEach(() => {
    document.body.innerHTML = `
      <div id="intro" class="intro" hidden>
        <div class="intro__stage" aria-hidden="true">
          <span class="intro__beam"></span><span class="intro__beam"></span><span class="intro__beam"></span>
          <span class="intro__pool"></span>
          <img class="intro__trophy" alt="">
          <p class="intro__logo">Inova Awards</p>
        </div>
        <button type="button" class="intro__skip">Pular</button>
      </div>`;
    el = document.getElementById('intro');
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('mostra a abertura', () => {
    const intro = runIntro(el, { onDone: () => {} });
    expect(el.hidden).toBe(false);
    intro.skip();
  });

  it('skip() esconde a abertura e chama onDone uma vez só', () => {
    const onDone = vi.fn();
    const intro = runIntro(el, { onDone });
    intro.skip();
    expect(el.hidden).toBe(true);
    expect(onDone).toHaveBeenCalledTimes(1);
    intro.skip();
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('qualquer tecla pula, uma vez só', () => {
    const onDone = vi.fn();
    runIntro(el, { onDone });
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    expect(el.hidden).toBe(true);
    expect(onDone).toHaveBeenCalledTimes(1);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('um toque ou clique na abertura pula', () => {
    const onDone = vi.fn();
    runIntro(el, { onDone });
    el.querySelector('.intro__skip').dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(el.hidden).toBe(true);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('o toque que pula não vira clique no que estava embaixo (só o primeiro clique é engolido)', () => {
    const link = document.createElement('a');
    link.href = '#inscricao';
    document.body.append(link);
    runIntro(el, { onDone: () => {} });
    el.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    const ghost = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(ghost);
    expect(ghost.defaultPrevented).toBe(true);
    const later = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(later);
    expect(later.defaultPrevented).toBe(false);
  });

  it('rolar a roda do mouse pula (a página não rola escondida embaixo da abertura)', () => {
    const onDone = vi.fn();
    runIntro(el, { onDone });
    document.dispatchEvent(new Event('wheel', { bubbles: true }));
    expect(el.hidden).toBe(true);
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
