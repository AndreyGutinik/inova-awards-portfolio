import { describe, it, expect, vi } from 'vitest';
import { fitFont } from '../src/ui/ticketImage.js';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { showConfirmation } from '../src/ui/confirmation.js';
import { readConfig } from '../src/lib/config.js';

describe('fitFont', () => {
  it('diminui o corpo até o texto caber e para no mínimo', () => {
    const ctx = { font: '', measureText: () => ({ width: parseInt(ctx.font.match(/(\d+)px/)[1], 10) * 10 }) };
    expect(fitFont(ctx, 'x', 700, { start: 150, min: 60, family: 'serif' })).toBe(70);
    expect(fitFont(ctx, 'x', 100, { start: 150, min: 60, family: 'serif' })).toBe(60);
  });
});

describe('ingresso em imagem na confirmação', () => {
  it('um botão por pessoa, e cada um baixa o ingresso dela', () => {
    const html = readFileSync(resolve(import.meta.dirname, '../index.html'), 'utf8');
    document.body.innerHTML = html.slice(html.indexOf('<section id="confirmacao"'), html.indexOf('</main>'));
    const download = vi.fn();
    const record = { codigo: 'ABC234', responsavel: 'Ana', quantidade: 2, participantes: ['Ana', 'Bruno'], total: 30, pagamento: 'Pix' };
    showConfirmation(document.getElementById('confirmacao'), { record }, readConfig({}), { download });
    const buttons = document.querySelectorAll('.conf__ticket');
    expect(buttons).toHaveLength(2);
    buttons[1].click();
    expect(download).toHaveBeenCalledWith({ name: 'Bruno', code: 'ABC234', index: 2, count: 2 });
  });
});
