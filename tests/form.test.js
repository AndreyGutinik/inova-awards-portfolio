import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { mountForm } from '../src/ui/form.js';
import { readConfig } from '../src/lib/config.js';

// O formulário de verdade: a seção #inscricao do index.html, montada no jsdom.
const html = readFileSync(resolve(import.meta.dirname, '../index.html'), 'utf8');
const section = html.slice(html.indexOf('<section id="inscricao"'), html.indexOf('<section id="confirmacao"'));
const cfg = readConfig({});

let form;
let ui;

beforeEach(() => {
  document.body.innerHTML = section;
  form = document.getElementById('form');
});

afterEach(() => {
  ui?.destroy();
  ui = null;
});

const $ = (sel) => document.querySelector(sel);
const names = () => [...form.querySelectorAll('input[name="nome"]')];
const type = (el, value) => {
  el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
};
const submit = () => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
const fillValid = () => {
  type($('#telefone'), '11999990000');
  type(names()[0], 'Ana Lima');
};

describe('mountForm', () => {
  it('"+" duas vezes: três campos de nome, foco no terceiro e total de 3 ingressos', () => {
    ui = mountForm(form, cfg, { save: vi.fn() });
    $('#plus').click();
    $('#plus').click();
    expect(names()).toHaveLength(3);
    expect(document.activeElement).toBe(names()[2]);
    expect($('#qty').textContent).toBe('3');
    expect($('#tlabel').textContent).toBe('3 ingressos');
    expect($('#total').textContent).toBe('R$ 45,00');
  });

  it('diminuir preserva os nomes que ficam; aumentar de novo traz um campo vazio e focado', () => {
    ui = mountForm(form, cfg, { save: vi.fn() });
    $('#plus').click();
    $('#plus').click();
    const [a, b, c] = names();
    type(a, 'Ana Lima');
    type(b, 'Bruno');
    type(c, 'Carla');
    $('#minus').click();
    expect(names().map((el) => el.value)).toEqual(['Ana Lima', 'Bruno']);
    $('#plus').click();
    expect(names()[2].value).toBe('');
    expect(document.activeElement).toBe(names()[2]);
  });

  it('"−" fica desabilitado em 1 e "+" no máximo da configuração', () => {
    ui = mountForm(form, readConfig({ MAX: 3 }), { save: vi.fn() });
    expect($('#minus').disabled).toBe(true);
    $('#plus').click();
    $('#plus').click();
    expect($('#plus').disabled).toBe(true);
    expect($('#minus').disabled).toBe(false);
    $('#plus').click();
    expect(names()).toHaveLength(3);
  });

  it('o telefone ganha a máscara enquanto se digita', () => {
    ui = mountForm(form, cfg, { save: vi.fn() });
    type($('#telefone'), '11999990000');
    expect($('#telefone').value).toBe('(11) 99999-0000');
  });

  it('o primeiro nome e a quantidade aparecem na prévia do ingresso', () => {
    ui = mountForm(form, cfg, { save: vi.fn() });
    type(names()[0], 'Ana Lima');
    $('#plus').click();
    expect($('#ticket-name').textContent).toBe('Ana Lima');
    expect($('#ticket-count').textContent).toBe('2 ingressos\nR$ 30,00');
    type(names()[0], '   ');
    expect($('#ticket-name').textContent).toBe('Seu nome aqui');
  });

  it('envio vazio: telefone e primeiro nome inválidos, foco no telefone e nada é salvo', () => {
    const save = vi.fn();
    ui = mountForm(form, cfg, { save });
    submit();
    expect($('#telefone').getAttribute('aria-invalid')).toBe('true');
    expect(names()[0].getAttribute('aria-invalid')).toBe('true');
    expect($('#telefone-erro').textContent).not.toBe('');
    expect($('#nome-1-erro').textContent).not.toBe('');
    expect(document.activeElement).toBe($('#telefone'));
    expect(save).not.toHaveBeenCalled();
  });

  it('corrigir o campo tira o aviso de erro dele', () => {
    ui = mountForm(form, cfg, { save: vi.fn() });
    submit();
    type($('#telefone'), '11999990000');
    expect($('#telefone').hasAttribute('aria-invalid')).toBe(false);
    expect($('#telefone-erro').textContent).toBe('');
  });

  it('dois envios seguidos: save uma vez só, e o botão desabilitado com "Enviando…"', async () => {
    let finish;
    const save = vi.fn(() => new Promise((resolve) => { finish = resolve; }));
    ui = mountForm(form, cfg, { save, code: () => 'ABC234', onSuccess: vi.fn() });
    fillValid();
    submit();
    submit();
    expect(save).toHaveBeenCalledTimes(1);
    expect($('#send').disabled).toBe(true);
    expect($('#send').textContent).toBe('Enviando…');
    finish({ id: 'doc1' });
    await vi.waitFor(() => expect($('#send').disabled).toBe(false));
  });

  it('save rejeitando: mensagem em #form-error e o botão volta', async () => {
    const save = vi.fn().mockRejectedValue(new Error('offline'));
    const onSuccess = vi.fn();
    ui = mountForm(form, cfg, { save, code: () => 'ABC234', onSuccess });
    fillValid();
    submit();
    await vi.waitFor(() => expect($('#form-error').hidden).toBe(false));
    expect($('#form-error').textContent).toMatch(/internet/);
    expect($('#send').disabled).toBe(false);
    expect($('#send').textContent).toBe('Confirmar inscrição');
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('sucesso: onSuccess recebe o registro com quantidade, total e participantes', async () => {
    const save = vi.fn().mockResolvedValue({ id: 'doc1' });
    const onSuccess = vi.fn();
    ui = mountForm(form, cfg, { save, code: () => 'ABC234', onSuccess });
    type($('#telefone'), '11999990000');
    $('#plus').click();
    $('#plus').click();
    const [a, b, c] = names();
    type(a, '  Ana   Lima ');
    type(b, 'Bruno');
    type(c, 'Carla Dias');
    form.querySelector('input[name="pagamento"][value="Dinheiro"]').checked = true;
    submit();
    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    const { record, id } = onSuccess.mock.calls[0][0];
    expect(id).toBe('doc1');
    expect(record).toMatchObject({
      codigo: 'ABC234',
      quantidade: 3,
      total: 45,
      participantes: ['Ana Lima', 'Bruno', 'Carla Dias'],
      pagamento: 'Dinheiro',
      telefone: '(11) 99999-0000',
    });
    expect(save).toHaveBeenCalledWith(record);
  });
});
