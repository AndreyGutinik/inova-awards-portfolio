import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { initMenu } from '../src/ui/menu.js';

let button;
let panel;
let menu;

beforeEach(() => {
  document.body.innerHTML = `
    <button id="menu-btn" aria-expanded="false" aria-controls="menu">Menu</button>
    <nav id="menu" hidden>
      <a href="#noite">A noite</a>
      <a href="#inscricao">Inscrição</a>
    </nav>`;
  button = document.getElementById('menu-btn');
  panel = document.getElementById('menu');
});

afterEach(() => menu?.destroy());

const pressEscape = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

describe('initMenu', () => {
  it('começa fechado', () => {
    menu = initMenu(button, panel);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(panel.hidden).toBe(true);
  });

  it('clicar no botão abre: aria-expanded vira true e o painel aparece', () => {
    menu = initMenu(button, panel);
    button.click();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(panel.hidden).toBe(false);
  });

  it('ao abrir, o foco vai para o primeiro link do painel', () => {
    menu = initMenu(button, panel);
    button.click();
    expect(document.activeElement).toBe(panel.querySelector('a'));
  });

  it('clicar no botão de novo fecha', () => {
    menu = initMenu(button, panel);
    button.click();
    button.click();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(panel.hidden).toBe(true);
  });

  it('Esc fecha e devolve o foco ao botão', () => {
    menu = initMenu(button, panel);
    button.click();
    pressEscape();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(panel.hidden).toBe(true);
    expect(document.activeElement).toBe(button);
  });

  it('Esc com o menu fechado não mexe no foco', () => {
    menu = initMenu(button, panel);
    const outside = document.createElement('input');
    document.body.append(outside);
    outside.focus();
    pressEscape();
    expect(document.activeElement).toBe(outside);
  });

  it('clicar num link do painel fecha o menu', () => {
    menu = initMenu(button, panel);
    button.click();
    panel.querySelectorAll('a')[1].click();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(panel.hidden).toBe(true);
  });

  it('clicar fora do painel e do botão fecha, sem puxar o foco', () => {
    menu = initMenu(button, panel);
    const outside = document.createElement('p');
    document.body.append(outside);
    button.click();
    outside.click();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(panel.hidden).toBe(true);
    expect(document.activeElement).not.toBe(button);
  });

  it('clicar dentro do painel, fora dos links, não fecha', () => {
    menu = initMenu(button, panel);
    button.click();
    panel.click();
    expect(panel.hidden).toBe(false);
  });

  it('avisa onChange a cada troca, com o estado novo', () => {
    const onChange = vi.fn();
    menu = initMenu(button, panel, { onChange });
    menu.open();
    menu.open();
    menu.close();
    expect(onChange.mock.calls).toEqual([[true], [false]]);
  });

  it('destroy tira os ouvintes', () => {
    menu = initMenu(button, panel);
    menu.destroy();
    button.click();
    expect(panel.hidden).toBe(true);
  });
});
