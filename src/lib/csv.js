import { brl } from './format.js';

const COLUMNS = ['Data', 'Código', 'Responsável', 'Telefone', 'Ingressos', 'Participantes', 'Total', 'Pagamento', 'Status', 'Observação'];
const pad = (n) => String(n).padStart(2, '0');

export const formatDate = (d) => {
  const date = d instanceof Date ? d : new Date(d);
  return Number.isNaN(date.getTime()) ? '' : `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

/** Texto digitado por quem se inscreve: começando com = + - @ o Excel executaria como fórmula. */
const cell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCSV(rows) {
  const lines = rows.map((r) => [
    formatDate(r.criadoEm), r.codigo, r.responsavel, r.telefone, r.quantidade, r.participantes.join(', '),
    brl(r.total), r.pagamento, r.status, r.observacao,
  ].map(cell).join(';'));
  return '\uFEFF' + [COLUMNS.join(';'), ...lines].join('\r\n');
}
