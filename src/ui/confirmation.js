// Confirmação (a mínima: os ingressos em imagem chegam na C1): o título com o primeiro nome, o
// resumo da inscrição num canhoto e o pagamento. A fanfarra só toca se o som estiver ligado.
// Nomes são texto digitado por quem se inscreve: entram sempre por textContent.
import { brl, firstName } from '../lib/format.js';
import { renderPayment } from './payment.js';

/** Baixa o PNG do ingresso; a imagem só é carregada quando alguém pede. */
const defaultDownload = (info) => import('./ticketImage.js').then((m) => m.downloadTicket(info));

const plural = (n) => `${n} ${n === 1 ? 'ingresso' : 'ingressos'}`;

/**
 * @param {HTMLElement} section  a seção #confirmacao
 * @param {{ record: { codigo: string, responsavel: string, quantidade: number, participantes: string[],
 *           total: number, pagamento: string } }} result
 * @param {Readonly<Record<string, any>>} cfg
 * @param {{ sound?: { fanfare(): void } | null }} [options]
 */
export function showConfirmation(section, { record, id }, cfg, { sound, paid = false, announce = true, onPaid, onNew, download = defaultDownload } = {}) {
  const doc = section.ownerDocument;
  const el = (tag, className, text) => {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const title = section.querySelector('#conf-title');
  title.replaceChildren(
    el('span', 'duo__a', `${firstName(record.responsavel)},`),
    ' ',
    el('span', 'duo__b', paid ? 'ingresso garantido.' : 'sua presença está reservada.'),
  );

  // "{n} ingresso(s)" no alto, sem rótulo; os nomes em destaque; pagamento e código na mesma linha.
  section.querySelector('#conf-count').textContent = plural(record.quantidade);
  const row = (term, value, className) => {
    const node = el('div', `confirmacao__row ${className}`);
    node.append(el('dt', '', term), el('dd', '', value));
    return node;
  };
  section.querySelector('#conf-list').replaceChildren(
    row('Nomes', record.participantes.join(', '), 'confirmacao__row--names'),
    row('Pagamento', record.pagamento, 'confirmacao__row--pay'),
    row('Código', record.codigo, 'confirmacao__row--code'),
  );
  section.querySelector('#conf-total').textContent = brl(record.total);

  renderPayment(
    section.querySelector('#conf-payment'),
    {
      pagamento: record.pagamento,
      amount: record.total,
      codigo: record.codigo,
      responsavel: record.responsavel,
      quantidade: record.quantidade,
      id: paid ? undefined : id,
    },
    cfg,
    { onPaid },
  );

  // Um botão por pessoa: cada uma leva o próprio ingresso em imagem.
  const tickets = section.querySelector('#conf-tickets');
  tickets?.replaceChildren(
    ...record.participantes.map((name, i) => {
      const btn = el('button', 'conf__ticket', record.participantes.length > 1 ? `Baixar ingresso · ${name}` : 'Baixar meu ingresso');
      btn.type = 'button';
      btn.onclick = () => download({ name, code: record.codigo, index: i + 1, count: record.participantes.length });
      return btn;
    }),
  );

  // Pago (informado neste aparelho): o pagamento sai da tela e o ingresso ganha o carimbo.
  section.classList.toggle('is-paid', paid);
  const paidBtn = section.querySelector('#conf-paid');
  const newBtn = section.querySelector('#conf-new');
  if (paidBtn) paidBtn.onclick = () => onPaid?.();
  if (newBtn) newBtn.onclick = () => onNew?.();

  section.hidden = false;
  if (announce) {
    title.focus();
    sound?.fanfare();
  }
}
