// Guarda a inscrição neste aparelho: quem volta ao site vê a tela de confirmação (ou "pago") e não o
// formulário. Só abre o formulário de novo quem aperta "Fazer outra inscrição". O localStorage pode
// lançar só de ser lido (cookies bloqueados) e o conteúdo pode ter sido mexido: tudo é conferido.
const KEY = 'awards-inova:inscricao';

function safeStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** @returns {{ record: object, id?: string, paid: boolean } | null} */
export function loadSaved(storage = safeStorage()) {
  try {
    const data = JSON.parse(storage?.getItem(KEY) ?? 'null');
    const r = data?.record;
    const ok = r && typeof r.codigo === 'string' && typeof r.responsavel === 'string'
      && Array.isArray(r.participantes) && r.participantes.every((n) => typeof n === 'string')
      && Number.isInteger(r.quantidade) && typeof r.total === 'number'
      && (r.pagamento === 'Pix' || r.pagamento === 'Dinheiro');
    return ok ? { record: r, id: typeof data.id === 'string' ? data.id : undefined, paid: data.paid === true } : null;
  } catch {
    return null;
  }
}

export function saveState({ record, id, paid = false }, storage = safeStorage()) {
  try {
    storage?.setItem(KEY, JSON.stringify({ record, id, paid }));
  } catch {
    /* sem armazenamento: a inscrição já foi gravada, só não fica lembrada */
  }
}

export function clearSaved(storage = safeStorage()) {
  try {
    storage?.removeItem(KEY);
  } catch {
    /* idem */
  }
}
