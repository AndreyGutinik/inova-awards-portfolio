/** Regras da inscrição: validação, código e registro para o banco. */
import { phoneDigits } from './format.js';
import { cardTotal } from './fee.js';

const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const tidy = (s) => String(s ?? '').trim().replace(/\s+/g, ' ');

export function validateRegistration({ telefone, nomes, pagamento }) {
  const errors = {
    telefone: phoneDigits(telefone).length < 10,
    nomes: nomes.map((n, i) => (i === 0 ? tidy(n).split(' ').filter(Boolean).length < 2 : !tidy(n))),
    pagamento: !['Pix', 'Dinheiro', 'Cartão'].includes(pagamento),
  };
  return { ok: !errors.telefone && !errors.pagamento && !errors.nomes.some(Boolean), errors };
}

export function makeCode(rand = Math.random) {
  let s = '';
  for (let i = 0; i < 6; i++) s += ALPHABET[Math.floor(rand() * ALPHABET.length)];
  return s;
}

/** Valor dos ingressos, sem taxa. */
export function baseFor(nomes, telefone, pagamento, cfg) {
  return nomes.length * cfg.PRECO;
}

/** Valor a pagar: preço dos ingressos; no cartão, com a taxa repassada. */
export function totalFor(nomes, telefone, pagamento, cfg) {
  const base = baseFor(nomes, telefone, pagamento, cfg);
  return pagamento === 'Cartão' ? cardTotal(base, cfg.CARTAO_TAXA) : base;
}

export function buildRecord({ telefone, nomes, pagamento, observacao, codigo }, cfg) {
  const participantes = nomes.map(tidy);
  return {
    codigo,
    responsavel: participantes[0],
    telefone: String(telefone).trim(),
    quantidade: participantes.length,
    participantes,
    total: totalFor(participantes, telefone, pagamento, cfg),
    pagamento,
    observacao: String(observacao ?? '').trim().slice(0, 500),
    status: 'pendente',
  };
}
