/** Formatação e links usados em todo o site. */

export const brl = (n) => 'R$ ' + Number(n).toFixed(2).replace('.', ',');

export const phoneDigits = (v) => String(v ?? '').replace(/\D/g, '');

/** Máscara do telefone: (xx) xxxxx-xxxx, (xx) xxxx-xxxx ou parcial. */
export function maskPhone(v) {
  let d = phoneDigits(v).slice(0, 11);
  if (d.length > 10) return d.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  if (d.length > 6) return d.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
  if (d.length > 2) return d.replace(/(\d{2})(\d{0,5})/, '($1) $2');
  return d;
}

export function firstName(full) {
  const w = String(full ?? '').trim().split(/\s+/)[0] || '';
  return w.charAt(0).toLocaleUpperCase('pt-BR') + w.slice(1);
}

export const stripAccents = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export const waLink = (number, text) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;

export function mapsLinks(address) {
  const q = encodeURIComponent(address);
  return {
    google: `https://www.google.com/maps/search/?api=1&query=${q}`,
    waze: `https://waze.com/ul?q=${q}&navigate=yes`,
  };
}
