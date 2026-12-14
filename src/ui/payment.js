// Pagamento depois da inscrição: Pix com valor travado (QR + copia e cola) ou
// dinheiro com o líder. Os dois terminam num botão do WhatsApp com a mensagem pronta.
import { brl, waLink } from '../lib/format.js';
import { buildPixPayload } from '../lib/pix.js';
import { qrSvg } from '../lib/qr.js';

const plural = (n) => `${n} ${n === 1 ? 'ingresso' : 'ingressos'}`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const POLL_MS = 5000;

/** Identificador do dispositivo (antifraude do Mercado Pago), coletado numa página isolada (/mp-device.html). */
let devicePromise;
export function loadDeviceId(timeoutMs = 6000) {
  devicePromise ??= new Promise((resolve) => {
    const frame = document.createElement('iframe');
    frame.src = '/mp-device.html';
    frame.hidden = true;
    frame.title = 'antifraude';
    const done = (id) => {
      window.removeEventListener('message', onMessage);
      resolve(id);
    };
    const onMessage = (e) => {
      if (e.origin === location.origin && e.source === frame.contentWindow && typeof e.data?.mpDeviceId === 'string') done(e.data.mpDeviceId);
    };
    window.addEventListener('message', onMessage);
    document.body.append(frame);
    setTimeout(() => done(undefined), timeoutMs);
  });
  return devicePromise;
}

/** Pede ao servidor o Pix do Mercado Pago desta inscrição (ou o estado dele). Sem resposta boa: null. */
async function askServer(id, fetchImpl, deviceId) {
  try {
    const res = await fetchImpl('/api/pix', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, deviceId }) });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/**
 * Com `id` (inscrição gravada), o Pix vem do Mercado Pago e a tela confirma sozinha quando o pagamento cai.
 * Se o servidor não responder, cai no Pix estático (QR da chave + comprovante no WhatsApp).
 */
/** Cartão: o formulário seguro do Mercado Pago fica numa página isolada (/mp-cartao.html), dentro de um iframe. */
function drawCard(el, { amount, quantidade, id }, cfg, onPaid) {
  const base = amount >= quantidade * cfg.PRECO ? quantidade * cfg.PRECO : amount > 0.5 ? 1 : 0.2;
  const fee = Math.round((amount - base) * 100) / 100;
  el.innerHTML = `
    <div class="payment" data-ui>
      <h3 class="payment__title">Pague com cartão</h3>
      <p class="payment__amount">${brl(amount)}</p>
      <p class="payment__note">Ingressos ${brl(base)} + taxa do cartão ${brl(fee)}. Crédito ou débito, à vista.</p>
      <iframe class="payment__card" title="Dados do cartão" allow="clipboard-read; clipboard-write" src="/mp-cartao.html?id=${encodeURIComponent(id)}&amount=${amount}"></iframe>
      <p class="payment__status" role="status"></p>
    </div>`;
  const frame = el.querySelector('iframe');
  const status = el.querySelector('.payment__status');
  const onMessage = (e) => {
    if (e.origin !== location.origin || e.source !== frame.contentWindow || !e.data?.mpCartao) return;
    const m = e.data.mpCartao;
    if (m.height) frame.style.height = `${Math.min(m.height + 8, 900)}px`;
    if (m.mensagem) status.textContent = m.mensagem;
    if (m.status === 'approved') {
      window.removeEventListener('message', onMessage);
      onPaid?.();
    }
  };
  window.addEventListener('message', onMessage);
}

export async function renderPayment(el, order, cfg, { onPaid, fetchImpl = globalThis.fetch?.bind(globalThis), pollMs = POLL_MS, getDeviceId = loadDeviceId } = {}) {
  if (order.pagamento === 'Cartão' && order.id) return drawCard(el, order, cfg, onPaid);
  if (order.pagamento === 'Pix' && order.id && fetchImpl) {
    el.innerHTML = '<div class="payment" data-ui><h3 class="payment__title">Pague com Pix</h3><p class="payment__status" role="status">Gerando seu Pix…</p></div>';
    const deviceId = await getDeviceId();
    const first = await askServer(order.id, fetchImpl, deviceId);
    if (first?.status === 'approved') return void onPaid?.();
    if (first?.copiaECola) {
      drawPayment(el, order, cfg, first.copiaECola);
      const timer = setInterval(async () => {
        if (!el.isConnected) return clearInterval(timer);
        const now = await askServer(order.id, fetchImpl, deviceId);
        if (now?.status === 'approved') {
          clearInterval(timer);
          onPaid?.();
        }
      }, pollMs);
      return;
    }
  }
  drawPayment(el, order, cfg);
}

function drawPayment(el, { pagamento, amount, codigo, responsavel, quantidade }, cfg, autoPix) {
  const resumo = `Inscrição ${codigo} · ${plural(quantidade)} · Total: ${brl(amount)}. Nome: ${responsavel}.`;
  const conta = `${plural(quantidade)} × ${brl(cfg.PRECO)}`;

  if (pagamento === 'Cartão') {
    el.innerHTML = '<div class="payment" data-ui><h3 class="payment__title">Pagamento no cartão</h3><p class="payment__note">Abra esta inscrição de novo para pagar no cartão.</p></div>';
    return;
  }
  if (pagamento !== 'Pix') {
    const wa = waLink(cfg.LIDER_WHATSAPP, `Olá ${cfg.LIDER_NOME}! Vou pagar o Inova Awards em dinheiro. ${resumo}`);
    el.innerHTML = `
      <div class="payment" data-ui>
        <h3 class="payment__title">Pague em dinheiro</h3>
        <p class="payment__amount">${brl(amount)}</p>
        <p class="payment__note">${esc(conta)}.</p>
        <a class="btn btn--block" href="${esc(wa)}" target="_blank" rel="noopener">Chamar o ${esc(cfg.LIDER_APELIDO)} no WhatsApp</a>
      </div>`;
    return;
  }

  const pix = autoPix || buildPixPayload({
    key: cfg.PIX_CHAVE,
    name: cfg.PIX_RECEBEDOR,
    city: cfg.PIX_CIDADE,
    amount,
    txid: cfg.PIX_USAR_CODIGO ? `INOVAAWARDS${codigo}` : undefined,
  });
  const wa = waLink(cfg.LIDER_WHATSAPP, `Olá ${cfg.LIDER_NOME}! Segue o comprovante do Pix do Inova Awards. ${resumo}`);
  el.innerHTML = `
    <div class="payment" data-ui>
      <h3 class="payment__title">Pague com Pix</h3>
      <p class="payment__amount">${brl(amount)}</p>
      <div class="payment__qr">${qrSvg(pix)}</div>
      <button type="button" class="btn btn--block" data-copy>Copiar código Pix</button>
      <p class="payment__status" role="status"></p>
      <div class="payment__manual" hidden>
        <label class="field__sub" for="pix-code">Código Pix copia e cola</label>
        <textarea class="field__input payment__code" id="pix-code" rows="4" readonly>${esc(pix)}</textarea>
      </div>
      ${autoPix
        ? '<p class="payment__note">Assim que o pagamento cair, esta tela confirma sozinha.</p>'
        : `<a class="btn btn--ivory btn--block" href="${esc(wa)}" target="_blank" rel="noopener">Enviar comprovante no WhatsApp</a>`}
    </div>`;

  const copy = el.querySelector('[data-copy]');
  const status = el.querySelector('.payment__status');
  const manual = el.querySelector('.payment__manual');
  const code = el.querySelector('#pix-code');
  let reset = 0;

  copy.addEventListener('click', async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('sem área de transferência');
      await navigator.clipboard.writeText(pix);
      copy.textContent = 'Código copiado';
      status.textContent = 'Código copiado. Agora cole no app do banco, em Pix Copia e Cola.';
      clearTimeout(reset);
      reset = setTimeout(() => { copy.textContent = 'Copiar código Pix'; }, 3000);
    } catch {
      // Sem permissão de cópia (Safari antigo, navegador embutido): o código fica à mão para copiar.
      manual.hidden = false;
      code.focus();
      code.select();
      status.textContent = 'Não deu para copiar sozinho. O código está selecionado abaixo: copie e cole no app do banco.';
    }
  });
}
