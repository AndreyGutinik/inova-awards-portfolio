/** Mercado Pago: regras puras (sem rede), para testar sem chamar a API. */
import { createHmac, timingSafeEqual } from 'node:crypto';
import { MercadoPagoConfig, Payment } from 'mercadopago';

export const PRECO = 15; // igual ao 15 de firestore.rules e ao PRECO de public/config.js

/** "Ana Maria Lima" -> { first_name: "Ana", last_name: "Maria Lima" } */
export function splitName(full) {
  const [first = '', ...rest] = String(full ?? '').trim().split(/\s+/);
  return { first_name: first, last_name: rest.join(' ') };
}

/** Telefone só com dígitos (com ou sem 55) -> DDD + número. */
export function splitPhone(tel) {
  let d = String(tel ?? '').replace(/\D/g, '');
  if (d.length > 11 && d.startsWith('55')) d = d.slice(2);
  return { area_code: d.slice(0, 2), number: d.slice(2) };
}

/** Corpo do pagamento Pix. O valor vem SEMPRE da inscrição gravada, nunca do navegador. */
export function buildPixBody({ id, inscricao, notificationUrl, now = Date.now() }) {
  return {
    transaction_amount: Number(inscricao.total),
    description: `Inova Awards ${inscricao.codigo} (${inscricao.quantidade}x)`,
    payment_method_id: 'pix',
    payer: {
      email: `${inscricao.codigo.toLowerCase()}@inova-demo.web.app`,
      ...splitName(inscricao.responsavel),
      phone: splitPhone(inscricao.telefone),
    },
    additional_info: {
      items: [{
        id: 'ingresso-inova-awards',
        title: 'Ingresso Inova Awards',
        description: 'Ingresso para o Inova Awards, 19/12/2026, Igreja Batista de Tupã',
        category_id: 'tickets',
        quantity: inscricao.quantidade,
        unit_price: Number(inscricao.total) / inscricao.quantidade,
      }],
    },
    statement_descriptor: 'INOVAAWARDS',
    external_reference: id,
    notification_url: notificationUrl,
    date_of_expiration: new Date(now + 24 * 3600 * 1000).toISOString().replace('Z', '-00:00'),
  };
}

/** Taxa do cartão em %, repassada a quem paga. Igual a CARTAO_TAXA de public/config.js. */
export const CARD_RATE = 4.98;

export function cardTotal(base, ratePercent = CARD_RATE) {
  return Math.ceil((base / (1 - ratePercent / 100)) * 100 - 1e-9) / 100;
}

function baseOf(i) {
  return i.quantidade * PRECO;
}

/** Cartão: só cobra se o total é o preço mais a taxa, no valor exato. */
export function chargeableCartao(i) {
  return Boolean(i) && i.pagamento === 'Cartão' && i.status === 'pendente'
    && Number.isInteger(i.quantidade) && i.total === cardTotal(baseOf(i));
}

/** Confere o que o formulário seguro do Mercado Pago mandou (token, bandeira, e-mail, CPF). */
export function cleanCardForm(form) {
  const f = form || {};
  const id = f.payer?.identification || {};
  const ok = /^[A-Za-z0-9]{10,64}$/.test(String(f.token)) && /^[a-z0-9_]{2,30}$/.test(String(f.payment_method_id))
    && /^[0-9]{1,10}$/.test(String(f.issuer_id ?? '0')) && typeof f.payer?.email === 'string' && f.payer.email.length <= 120
    && f.payer.email.includes('@') && /^[A-Za-z]{2,10}$/.test(String(id.type)) && /^[0-9]{5,20}$/.test(String(id.number));
  if (!ok) return null;
  return {
    token: String(f.token),
    payment_method_id: String(f.payment_method_id),
    issuer_id: Number(f.issuer_id ?? 0) || undefined,
    email: f.payer.email,
    identification: { type: String(id.type), number: String(id.number) },
  };
}

export function buildCardBody({ id, inscricao, card, notificationUrl }) {
  const base = buildPixBody({ id, inscricao, notificationUrl });
  return {
    transaction_amount: base.transaction_amount,
    description: base.description,
    token: card.token,
    installments: 1,
    payment_method_id: card.payment_method_id,
    issuer_id: card.issuer_id,
    payer: { ...base.payer, email: card.email, identification: card.identification },
    additional_info: base.additional_info,
    statement_descriptor: base.statement_descriptor,
    external_reference: id,
    notification_url: notificationUrl,
    binary_mode: true,
  };
}

/** Uma inscrição só pode ser cobrada se o total bate com a regra de preço. */
export function chargeable(inscricao) {
  return Boolean(inscricao)
    && inscricao.pagamento === 'Pix'
    && inscricao.status === 'pendente'
    && Number.isInteger(inscricao.quantidade)
    && (inscricao.total === inscricao.quantidade * PRECO);
}

/** Confere a assinatura x-signature (HMAC-SHA256) de uma notificação do Mercado Pago. */
export function verifySignature({ xSignature, xRequestId, dataId, secret, now = Date.now(), toleranceMs = 10 * 60 * 1000 }) {
  if (!xSignature || !secret) return false;
  let ts;
  let v1;
  for (const part of String(xSignature).split(',')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const key = part.slice(0, i).trim();
    const val = part.slice(i + 1).trim();
    if (key === 'ts') ts = val;
    if (key === 'v1') v1 = val;
  }
  if (!ts || !v1) return false;
  const stamp = Number(ts);
  if (!Number.isFinite(stamp) || Math.abs(now - stamp) > toleranceMs) return false;
  const parts = [];
  if (dataId) parts.push(`id:${String(dataId).toLowerCase()}`);
  if (xRequestId) parts.push(`request-id:${xRequestId}`);
  parts.push(`ts:${ts}`);
  const computed = createHmac('sha256', secret).update(`${parts.join(';')};`).digest('hex');
  const a = Buffer.from(computed);
  const b = Buffer.from(v1);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Um pagamento aprovado só vale se for desta inscrição e do valor certo. */
export function approvedFor(payment, id, inscricao) {
  return payment?.status === 'approved'
    && payment.external_reference === id
    && Number(payment.transaction_amount) === Number(inscricao?.total);
}

/** Cliente do Mercado Pago pelo SDK oficial (só roda no servidor, com o Access Token secreto). */
export function mpClient(token) {
  const config = new MercadoPagoConfig({ accessToken: token, options: { timeout: 10000 } });
  const payments = new Payment(config);
  return {
    create: (body, idempotencyKey, meliSessionId) => payments.create({ body, requestOptions: { idempotencyKey, ...(meliSessionId ? { meliSessionId } : {}) } }),
    get: (id) => payments.get({ id }),
  };
}
