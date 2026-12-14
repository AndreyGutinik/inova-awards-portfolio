// Liga o texto e os links da página à configuração (public/config.js). O HTML já traz os valores de
// hoje (R$ 15, 10 pessoas, o WhatsApp do líder, o endereço); isto só muda algo se a configuração mudar.
import { brl, mapsLinks } from '../lib/format.js';

/** "R$ 15" quando o preço é inteiro; com centavos ("R$ 17,50") quando não é. */
const price = (n) => (Number.isInteger(n) ? `R$ ${n}` : brl(n));

/**
 * Preenche `[data-cfg]` (preco, preco-2, max) e o href de `[data-wa]` e de `[data-maps]`.
 * Um data-cfg que não está aqui fica como está.
 * @param {ParentNode} root
 * @param {ReturnType<typeof import('../lib/config.js').readConfig>} cfg
 */
export function bindConfig(root, cfg) {
  const values = {
    preco: price(cfg.PRECO),
    'preco-2': brl(cfg.PRECO * 2),
    max: String(cfg.MAX),
  };
  for (const el of root.querySelectorAll('[data-cfg]')) {
    const value = values[el.dataset.cfg];
    if (value !== undefined) el.textContent = value;
  }

  for (const el of root.querySelectorAll('[data-wa]')) el.href = `https://wa.me/${cfg.LIDER_WHATSAPP}`;

  // O Google acha melhor com o nome da igreja junto; o Waze, só com o endereço.
  const maps = {
    google: mapsLinks(`${cfg.LOCAL_NOME}, ${cfg.ENDERECO}`).google,
    waze: mapsLinks(cfg.ENDERECO).waze,
  };
  for (const el of root.querySelectorAll('[data-maps]')) {
    const href = maps[el.dataset.maps];
    if (href) el.href = href;
  }
}
