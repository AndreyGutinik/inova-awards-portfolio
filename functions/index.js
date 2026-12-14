// Pix automático com o Mercado Pago.
//   POST /api/pix  {id}  -> cria (ou recupera) o Pix da inscrição e devolve o copia e cola + status.
//   POST /api/mp         -> aviso do Mercado Pago: confere a assinatura e marca a inscrição como paga.
// Segredos (firebase functions:secrets:set): MP_ACCESS_TOKEN e MP_WEBHOOK_SECRET.
import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { buildPixBody, buildCardBody, chargeable, chargeableCartao, cleanCardForm, verifySignature, approvedFor, mpClient } from './mp.js';

initializeApp();
const db = getFirestore();
const MP_ACCESS_TOKEN = defineSecret('MP_ACCESS_TOKEN');
const MP_WEBHOOK_SECRET = defineSecret('MP_WEBHOOK_SECRET');
const opts = { region: 'southamerica-east1', maxInstances: 5, invoker: 'public' };
const SITE = 'https://andreygutinik.github.io/inova-awards-portfolio';

const pixData = (p) => ({
  paymentId: p.id,
  status: p.status,
  copiaECola: p.point_of_interaction?.transaction_data?.qr_code ?? null,
});

export const pix = onRequest({ ...opts, secrets: [MP_ACCESS_TOKEN] }, async (req, res) => {
  if (req.method !== 'POST') return void res.status(405).end();
  const id = typeof req.body?.id === 'string' ? req.body.id : '';
  if (!/^[A-Za-z0-9]{20}$/.test(id)) return void res.status(400).json({ erro: 'id inválido' });
  try {
    const ref = db.collection('inscricoes').doc(id);
    const snap = await ref.get();
    const inscricao = snap.data();
    if (!snap.exists) return void res.status(404).json({ erro: 'inscrição não encontrada' });
    const deviceId = typeof req.body?.deviceId === 'string' && /^[\w.-]{1,400}$/.test(req.body.deviceId) ? req.body.deviceId : undefined;
    const mp = mpClient(MP_ACCESS_TOKEN.value());
    if (inscricao.status === 'pago') return void res.json({ status: 'approved' });
    if (inscricao.mpPaymentId) {
      const current = await mp.get(inscricao.mpPaymentId);
      // O pagamento foi conferido direto na API do Mercado Pago: se aprovado, a planilha também fica "pago".
      if (approvedFor(current, id, inscricao)) await ref.update({ status: 'pago' });
      return void res.json(pixData(current));
    }
    if (!chargeable(inscricao)) return void res.status(409).json({ erro: 'inscrição não pode ser cobrada' });
    const payment = await mp.create(buildPixBody({ id, inscricao, notificationUrl: `${SITE}/api/mp` }), `inscricao-${id}`, deviceId);
    await ref.update({ mpPaymentId: String(payment.id) });
    res.json(pixData(payment));
  } catch (err) {
    console.error(err);
    res.status(502).json({ erro: 'não foi possível gerar o Pix' });
  }
});

const MENSAGENS = {
  cc_rejected_insufficient_amount: 'Saldo insuficiente.',
  cc_rejected_bad_filled_security_code: 'Código de segurança incorreto.',
  cc_rejected_bad_filled_date: 'Data de validade incorreta.',
  cc_rejected_bad_filled_other: 'Confira os dados do cartão.',
  cc_rejected_call_for_authorize: 'Autorize o pagamento com o seu banco e tente de novo.',
  cc_rejected_card_disabled: 'Cartão desabilitado. Fale com o seu banco.',
  cc_rejected_high_risk: 'Pagamento recusado por segurança. Tente outro cartão ou Pix.',
};

export const cartao = onRequest({ ...opts, secrets: [MP_ACCESS_TOKEN] }, async (req, res) => {
  if (req.method !== 'POST') return void res.status(405).end();
  const id = typeof req.body?.id === 'string' ? req.body.id : '';
  const card = cleanCardForm(req.body?.form);
  if (!/^[A-Za-z0-9]{20}$/.test(id) || !card) return void res.status(400).json({ erro: 'dados inválidos' });
  try {
    const ref = db.collection('inscricoes').doc(id);
    const snap = await ref.get();
    if (!snap.exists) return void res.status(404).json({ erro: 'inscrição não encontrada' });
    const inscricao = snap.data();
    if (inscricao.status === 'pago') return void res.json({ status: 'approved' });
    if (!chargeableCartao(inscricao)) return void res.status(409).json({ erro: 'inscrição não pode ser cobrada' });
    const deviceId = typeof req.body?.deviceId === 'string' && /^[A-Za-z0-9_.-]{1,400}$/.test(req.body.deviceId) ? req.body.deviceId : undefined;
    const payment = await mpClient(MP_ACCESS_TOKEN.value()).create(
      buildCardBody({ id, inscricao, card, notificationUrl: `${SITE}/api/mp` }),
      `cartao-${id}-${card.token}`,
      deviceId,
    );
    await ref.update({ mpPaymentId: String(payment.id), ...(approvedFor(payment, id, inscricao) ? { status: 'pago' } : {}) });
    res.json({ status: payment.status, mensagem: MENSAGENS[payment.status_detail] ?? 'Pagamento não aprovado. Tente outro cartão ou Pix.' });
  } catch (err) {
    console.error(err);
    res.status(502).json({ erro: 'não foi possível cobrar o cartão' });
  }
});

export const mp = onRequest({ ...opts, secrets: [MP_ACCESS_TOKEN, MP_WEBHOOK_SECRET] }, async (req, res) => {
  if (req.method !== 'POST') return void res.status(405).end();
  const dataId = String(req.query['data.id'] ?? req.body?.data?.id ?? '');
  const valid = verifySignature({
    xSignature: req.get('x-signature'),
    xRequestId: req.get('x-request-id'),
    dataId,
    secret: MP_WEBHOOK_SECRET.value().trim(),
  });
  if (!valid) {
    console.warn('assinatura recusada', { temAssinatura: Boolean(req.get('x-signature')), temRequestId: Boolean(req.get('x-request-id')), dataId });
    return void res.status(401).end();
  }
  if (req.body?.type !== 'payment' || !dataId) return void res.status(200).end();
  try {
    const payment = await mpClient(MP_ACCESS_TOKEN.value()).get(dataId);
    const ref = db.collection('inscricoes').doc(String(payment.external_reference));
    const snap = await ref.get();
    if (snap.exists && approvedFor(payment, ref.id, snap.data())) await ref.update({ status: 'pago' });
    res.status(200).end();
  } catch (err) {
    console.error(err);
    res.status(500).end(); // o Mercado Pago tenta de novo
  }
});
