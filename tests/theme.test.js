import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { themeAt, initTheme } from '../src/ui/theme.js';

/** Seção falsa: só o que themeAt lê (posição na janela e o tema). */
function section(theme, top, bottom) {
  const el = document.createElement('section');
  el.dataset.theme = theme;
  el.getBoundingClientRect = () => ({ top, bottom, left: 0, right: 100, width: 100, height: bottom - top });
  return el;
}

describe('themeAt', () => {
  it('devolve o tema da seção que cruza a linha', () => {
    const list = [section('light', -800, 100), section('dark', 100, 900)];
    expect(themeAt(list, 40)).toBe('light');
    expect(themeAt(list, 120)).toBe('dark');
  });

  it('a seção que termina na linha já não conta; a que começa nela, sim', () => {
    const list = [section('light', -900, 40), section('dark', 40, 900)];
    expect(themeAt(list, 40)).toBe('dark');
  });

  it('devolve null quando nenhuma seção passa pela linha', () => {
    expect(themeAt([section('dark', 200, 900)], 40)).toBeNull();
  });
});

describe('initTheme', () => {
  let theme;
  afterEach(() => theme?.destroy());
  beforeEach(() => {
    document.documentElement.removeAttribute('data-header');
  });

  it('escreve o tema da seção sob o topo em data-header do <html>', () => {
    const hero = section('light', 0, 900);
    const dark = section('dark', 900, 1800);
    theme = initTheme({ line: 40, sections: () => [hero, dark] });
    expect(document.documentElement.dataset.header).toBe('light');
  });

  it('update() lê de novo as posições e troca o tema', () => {
    const rects = { hero: [0, 900], dark: [900, 1800] };
    const hero = section('light', 0, 0);
    const dark = section('dark', 0, 0);
    hero.getBoundingClientRect = () => ({ top: rects.hero[0], bottom: rects.hero[1] });
    dark.getBoundingClientRect = () => ({ top: rects.dark[0], bottom: rects.dark[1] });
    theme = initTheme({ line: 40, sections: () => [hero, dark] });
    rects.hero = [-900, 0];
    rects.dark = [0, 900];
    theme.update();
    expect(document.documentElement.dataset.header).toBe('dark');
  });

  it('sem opções, acha também a seção presa pelo GSAP (embrulhada em .pin-spacer dentro do <main>)', () => {
    const main = document.createElement('main');
    const plain = section('dark', -900, 0);
    const spacer = document.createElement('div');
    spacer.className = 'pin-spacer';
    const pinned = section('light', 0, 900);
    spacer.append(pinned);
    main.append(plain, spacer);
    document.body.append(main);
    try {
      theme = initTheme({ line: 40 });
      expect(document.documentElement.dataset.header).toBe('light');
    } finally {
      main.remove();
    }
  });

  it('sem seção sob a linha, mantém o último tema', () => {
    const rects = { top: 0, bottom: 900 };
    const hero = section('light', 0, 0);
    hero.getBoundingClientRect = () => rects;
    theme = initTheme({ line: 40, sections: () => [hero] });
    rects.top = 300;
    theme.update();
    expect(document.documentElement.dataset.header).toBe('light');
  });
});
