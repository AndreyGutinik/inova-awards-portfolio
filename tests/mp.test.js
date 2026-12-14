import { describe, it, expect } from 'vitest';
import { createHmac } from 'node:crypto';
import { buildPixBody, chargeable, verifySignature, approvedFor } from '../functions/mp.js';

const inscricao = { telefone: '(11) 99999-0000', codigo: 'ABC234', responsavel: 'Ana Lima', quantidade: 2, total: 30, pagamento: 'Pix', status: 'pendente' };

describe('buildPixBody', () => {
  it('usa o total da inscrição, Pix, referência e aviso', () => {
    const b = buildPixBody({ id: 'x'.repeat(20), inscricao, notificationUrl: 'https://s/api/mp', now: 0 });
    expect(b).toMatchObject({ transaction_amount: 30, payment_method_id: 'pix', external_reference: 'x'.repeat(20), notification_url: 'https://s/api/mp' });
    expect(b.payer).toMatchObject({ first_name: 'Ana', last_name: 'Lima', phone: { area_code: '11', number: '999990000' } });
    expect(b.additional_info.items[0]).toMatchObject({ quantity: 2, unit_price: 15, category_id: 'tickets' });
    expect(b.date_of_expiration).toBe('1970-01-02T00:00:00.000-00:00');
  });
});

describe('chargeable', () => {
  it('só cobra Pix pendente com total certo', () => {
    expect(chargeable(inscricao)).toBe(true);
    expect(chargeable({ ...inscricao, total: 20 })).toBe(false);
    expect(chargeable({ ...inscricao, pagamento: 'Dinheiro' })).toBe(false);
    expect(chargeable({ ...inscricao, status: 'pago' })).toBe(false);
    expect(chargeable(undefined)).toBe(false);
  });
});

describe('verifySignature', () => {
  const secret = 's3cr3t';
  const now = 1_700_000_000_000;
  const sign = (dataId, reqId, ts) => `ts=${ts},v1=${createHmac('sha256', secret).update(`id:${dataId.toLowerCase()};request-id:${reqId};ts:${ts};`).digest('hex')}`;

  it('aceita assinatura válida (data.id em maiúsculas vira minúsculas)', () => {
    const xSignature = sign('ABC123', 'req-1', now);
    expect(verifySignature({ xSignature, xRequestId: 'req-1', dataId: 'ABC123', secret, now })).toBe(true);
  });
  it('recusa segredo errado, id trocado, assinatura velha ou ausente', () => {
    const xSignature = sign('abc123', 'req-1', now);
    expect(verifySignature({ xSignature, xRequestId: 'req-1', dataId: 'abc123', secret: 'outro', now })).toBe(false);
    expect(verifySignature({ xSignature, xRequestId: 'req-1', dataId: 'zzz', secret, now })).toBe(false);
    expect(verifySignature({ xSignature, xRequestId: 'req-1', dataId: 'abc123', secret, now: now + 3_600_000 })).toBe(false);
    expect(verifySignature({ xSignature: undefined, xRequestId: 'req-1', dataId: 'abc123', secret, now })).toBe(false);
  });
});

describe('approvedFor', () => {
  const ok = { status: 'approved', external_reference: 'id1', transaction_amount: 30 };
  it('exige aprovado, mesma inscrição e mesmo valor', () => {
    expect(approvedFor(ok, 'id1', inscricao)).toBe(true);
    expect(approvedFor({ ...ok, status: 'pending' }, 'id1', inscricao)).toBe(false);
    expect(approvedFor({ ...ok, transaction_amount: 15 }, 'id1', inscricao)).toBe(false);
    expect(approvedFor(ok, 'id2', inscricao)).toBe(false);
  });
});


import { cardTotal, chargeableCartao, cleanCardForm, buildCardBody } from '../functions/mp.js';

describe('cartão', () => {
  const cartao = { ...inscricao, pagamento: 'Cartão', quantidade: 1, total: 15.79 };
  it('repassa a taxa arredondando para cima ao centavo', () => {
    expect(cardTotal(15)).toBe(15.79);
    expect(cardTotal(30)).toBe(31.58);
  });
  it('só cobra o valor exato (preço + taxa)', () => {
    expect(chargeableCartao(cartao)).toBe(true);
    expect(chargeableCartao({ ...cartao, total: 15 })).toBe(false);
    expect(chargeableCartao({ ...cartao, pagamento: 'Pix' })).toBe(false);
  });
  it('confere o formulário do cartão e monta a cobrança à vista', () => {
    expect(cleanCardForm({ token: 'x', payer: {} })).toBeNull();
    const card = cleanCardForm({ token: 'a1b2c3d4e5f6', payment_method_id: 'visa', issuer_id: '25', payer: { email: 'a@b.com', identification: { type: 'CPF', number: '12345678909' } } });
    const body = buildCardBody({ id: 'x'.repeat(20), inscricao: cartao, card, notificationUrl: 'u' });
    expect(body).toMatchObject({ transaction_amount: 15.79, installments: 1, binary_mode: true, token: 'a1b2c3d4e5f6', payment_method_id: 'visa' });
  });
});
