/** Totais do topo da planilha: valores em reais, números. */
export function summarize(rows) {
  const out = { inscricoes: rows.length, ingressos: 0, pago: 0, pendente: 0 };
  for (const r of rows) {
    out.ingressos += r.quantidade;
    out[r.status === 'pago' ? 'pago' : 'pendente'] += r.total;
  }
  return out;
}
