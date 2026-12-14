import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderPayment } from '../src/ui/payment.js';
import { readConfig } from '../src/lib/config.js';

const cfg = readConfig({});
const order = (pagamento) => ({ pagamento, amount: 45, codigo: 'ABC234', responsavel: 'Ana Lima', quantidade: 3 });

let el;

beforeEach(() => {
  document.body.innerHTML = '<div id="pay"></div>';
  el = document.getElementById('pay');
});

afterEach(() => vi.unstubAllGlobals());

describe('renderPayment', () => {
  it('Pix para 3 pessoas: o código traz o valor (540545.00) e o QR vem em svg', () => {
    renderPayment(el, order('Pix'), cfg);
    expect(el.querySelector('#pix-code').value).toContain('540545.00');
    expect(el.querySelector('.payment__qr svg')).not.toBeNull();
  });

  it('sem navigator.clipboard: "Copiar" mostra o campo readonly com o código e o aviso', async () => {
    vi.stubGlobal('navigator', { clipboard: undefined });
    renderPayment(el, order('Pix'), cfg);
    const manual = el.querySelector('.payment__manual');
    expect(manual.hidden).toBe(true);
    el.querySelector('[data-copy]').click();
    await vi.waitFor(() => expect(manual.hidden).toBe(false));
    const code = el.querySelector('#pix-code');
    expect(code.readOnly).toBe(true);
    expect(code.value).toContain('540545.00');
    expect(el.querySelector('.payment__status').textContent).toMatch(/copie e cole/);
  });

  it('com navigator.clipboard: copia o código e avisa no botão', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    renderPayment(el, order('Pix'), cfg);
    el.querySelector('[data-copy]').click();
    await vi.waitFor(() => expect(writeText).toHaveBeenCalledWith(expect.stringContaining('540545.00')));
    await vi.waitFor(() => expect(el.querySelector('[data-copy]').textContent).toBe('Código copiado'));
    expect(el.querySelector('.payment__manual').hidden).toBe(true);
  });

  it('Dinheiro: link do WhatsApp com a mensagem de pagamento em dinheiro e o código da inscrição', () => {
    renderPayment(el, order('Dinheiro'), cfg);
    const url = new URL(el.querySelector('a[href^="https://wa.me/"]').href);
    expect(url.pathname).toBe('/5511999990000');
    const text = url.searchParams.get('text');
    expect(text).toContain('Vou pagar o Inova Awards em dinheiro');
    expect(text).toContain('Inscrição ABC234');
    expect(el.querySelector('.payment__qr')).toBeNull();
  });
});

describe('Pix automático (Mercado Pago)', () => {
  const withId = { ...order('Pix'), id: 'a'.repeat(20) };
  const reply = (body, ok = true) => vi.fn().mockResolvedValue({ ok, json: async () => body });

  it('mostra o copia e cola do servidor, sem o botão de comprovante, e confirma quando aprovar', async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ status: 'pending', copiaECola: 'MPCODE123' }) })
      .mockResolvedValue({ ok: true, json: async () => ({ status: 'approved' }) });
    const onPaid = vi.fn();
    await renderPayment(el, withId, cfg, { fetchImpl, onPaid, pollMs: 5, getDeviceId: async () => 'dev-1' });
    expect(el.querySelector('#pix-code').value).toBe('MPCODE123');
    expect(el.querySelector('a[href*="wa.me"]')).toBeNull();
    await vi.waitFor(() => expect(onPaid).toHaveBeenCalledTimes(1));
    expect(fetchImpl.mock.calls[0][0]).toBe('/api/pix');
    expect(JSON.parse(fetchImpl.mock.calls[0][1].body)).toEqual({ id: 'a'.repeat(20), deviceId: 'dev-1' });
  });

  it('já aprovado: avisa na hora', async () => {
    const onPaid = vi.fn();
    await renderPayment(el, withId, cfg, { fetchImpl: reply({ status: 'approved' }), onPaid, getDeviceId: async () => undefined });
    expect(onPaid).toHaveBeenCalled();
  });

  it('servidor fora do ar: volta para o Pix da chave com comprovante no WhatsApp', async () => {
    await renderPayment(el, withId, cfg, { fetchImpl: reply({}, false), getDeviceId: async () => undefined });
    expect(el.querySelector('#pix-code').value).toContain('540545.00');
    expect(el.querySelector('a[href*="wa.me"]')).not.toBeNull();
  });
});

describe('cartão', () => {
  it('mostra o formulário seguro num iframe, com a taxa separada, e confirma ao aprovar', async () => {
    const onPaid = vi.fn();
    await renderPayment(el, { pagamento: 'Cartão', amount: 15.79, codigo: 'ABC234', responsavel: 'Ana Lima', quantidade: 1, id: 'a'.repeat(20) }, cfg, { onPaid });
    const frame = el.querySelector('iframe');
    expect(frame.getAttribute('src')).toContain('/mp-cartao.html?id=' + 'a'.repeat(20));
    expect(el.textContent).toContain('taxa do cartão');
    window.dispatchEvent(new MessageEvent('message', { data: { mpCartao: { status: 'approved' } }, origin: location.origin, source: frame.contentWindow }));
    expect(onPaid).toHaveBeenCalled();
  });
});
