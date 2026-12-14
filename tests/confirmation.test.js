import { describe, it, expect, beforeEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { showConfirmation } from '../src/ui/confirmation.js';
import { readConfig } from '../src/lib/config.js';

// A seção #confirmacao de verdade, do index.html.
const html = readFileSync(resolve(import.meta.dirname, '../index.html'), 'utf8');
const markup = html.slice(html.indexOf('<section id="confirmacao"'), html.indexOf('</main>'));
const cfg = readConfig({});

const record = (over = {}) => ({
  codigo: 'ABC234',
  responsavel: 'ana Lima',
  telefone: '(11) 99999-0000',
  quantidade: 3,
  participantes: ['ana Lima', 'Bruno', 'Carla Dias'],
  total: 45,
  pagamento: 'Pix',
  observacao: '',
  status: 'pendente',
  ...over,
});

let section;
let sound;

beforeEach(() => {
  document.body.innerHTML = markup;
  section = document.getElementById('confirmacao');
  sound = { fanfare: vi.fn() };
});

describe('showConfirmation', () => {
  it('mostra a seção e foca o título com o primeiro nome', () => {
    expect(section.hidden).toBe(true);
    showConfirmation(section, { record: record() }, cfg, { sound });
    const title = section.querySelector('#conf-title');
    expect(section.hidden).toBe(false);
    expect(title.textContent).toBe('Ana, sua presença está reservada.');
    expect(document.activeElement).toBe(title);
  });

  it('resume ingressos, nomes, pagamento, total e o código', () => {
    showConfirmation(section, { record: record() }, cfg, { sound });
    const text = section.textContent.replace(/\s+/g, ' ');
    expect(text).toContain('3 ingressos');
    expect(text).toContain('ana Lima, Bruno, Carla Dias');
    expect(text).toContain('Pix');
    expect(text).toContain('R$ 45,00');
    expect(text).toContain('ABC234');
  });

  it('Pix: desenha o pagamento com o QR e toca a fanfarra', () => {
    showConfirmation(section, { record: record() }, cfg, { sound });
    expect(section.querySelector('.payment__qr svg')).not.toBeNull();
    expect(sound.fanfare).toHaveBeenCalledTimes(1);
  });

  it('Dinheiro com uma pessoa: "1 ingresso" e o WhatsApp no lugar do QR', () => {
    const one = record({ quantidade: 1, participantes: ['Bia Souza'], responsavel: 'Bia Souza', total: 15, pagamento: 'Dinheiro' });
    showConfirmation(section, { record: one }, cfg, {});
    const text = section.textContent.replace(/\s+/g, ' ');
    expect(text).toContain('1 ingresso');
    expect(text).not.toContain('1 ingressos');
    expect(section.querySelector('.payment__qr')).toBeNull();
    expect(section.querySelector('a[href^="https://wa.me/"]')).not.toBeNull();
  });

  it('nomes com HTML aparecem como texto, sem virar elemento', () => {
    const evil = '<img src=x onerror="alert(1)"> Silva';
    showConfirmation(section, { record: record({ responsavel: evil, participantes: [evil], quantidade: 1, total: 15 }) }, cfg, { sound });
    expect(section.querySelector('img')).toBeNull();
    expect(section.textContent).toContain('<img');
  });

  it('pago: carimba o ingresso, esconde o pagamento e não toca a fanfarra ao voltar', () => {
    showConfirmation(section, { record: record() }, cfg, { sound, paid: true, announce: false });
    expect(section.classList.contains('is-paid')).toBe(true);
    expect(section.querySelector('#conf-title').textContent).toContain('ingresso garantido');
    expect(sound.fanfare).not.toHaveBeenCalled();
  });

  it('"Já paguei" e "Fazer outra inscrição" chamam quem cuida deles', () => {
    const onPaid = vi.fn();
    const onNew = vi.fn();
    showConfirmation(section, { record: record() }, cfg, { onPaid, onNew });
    section.querySelector('#conf-paid').click();
    section.querySelector('#conf-new').click();
    expect(onPaid).toHaveBeenCalledTimes(1);
    expect(onNew).toHaveBeenCalledTimes(1);
  });
});
