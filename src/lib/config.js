/** Lê window.AWARDS_CONFIG (public/config.js), completa com padrões e congela. */

const DEFAULTS = {
  PIX_CHAVE: '+5511999990000', PIX_EXIBIR: '(11) 99999-0000', PIX_RECEBEDOR: 'LIDER DEMO', PIX_CIDADE: 'TUPA',
  PIX_USAR_CODIGO: true, LIDER_NOME: 'Líder Demo', LIDER_APELIDO: 'Líder', LIDER_WHATSAPP: '5511999990000',
  LIDER_EXIBIR: '(11) 99999-0000', PRECO: 15, MAX: 10, LOCAL_NOME: 'Igreja Batista de Tupã',
  ENDERECO: 'Rua Canadá, 625, Parque das Nações, Tupã - SP', EVENTO: '2026-12-19T19:30:00-03:00', DURACAO_HORAS: 5, CARTAO_TAXA: 4.98,
  DEMO: false, // true = versão de demonstração: o formulário não grava nada e não há pagamento online
};

const NUMERIC = ['PRECO', 'MAX', 'DURACAO_HORAS', 'CARTAO_TAXA'];

export function readConfig(raw = globalThis.AWARDS_CONFIG) {
  const cfg = { ...DEFAULTS };
  for (const [k, v] of Object.entries(raw || {})) {
    if (!(k in DEFAULTS) || v === undefined || v === null || v === '') continue;
    if (NUMERIC.includes(k) && !(Number.isFinite(v) && v > 0)) continue;
    cfg[k] = v;
  }
  let eventDate = new Date(cfg.EVENTO);
  if (Number.isNaN(eventDate.getTime())) eventDate = new Date(DEFAULTS.EVENTO);
  return Object.freeze({ ...cfg, eventDate });
}
