/**
 * Pix "copia e cola" estático com valor embutido (padrão BR Code / EMV do Banco Central).
 * O app do banco lê o valor do campo 54 e o mostra já preenchido.
 */
import { stripAccents } from './format.js';

const tlv = (id, value) => id + String(value.length).padStart(2, '0') + value;

const clean = (s, max) => stripAccents(s).toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim().slice(0, max);

/** CRC-16/CCITT-FALSE (polinômio 0x1021, inicial 0xFFFF), 4 dígitos hexadecimais. */
export function crc16(str) {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function buildPixPayload({ key, name, city, amount, txid }) {
  const id = String(txid ?? '').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***';
  const body =
    tlv('00', '01') +
    tlv('26', tlv('00', 'br.gov.bcb.pix') + tlv('01', key)) +
    tlv('52', '0000') +
    tlv('53', '986') +
    tlv('54', Number(amount).toFixed(2)) +
    tlv('58', 'BR') +
    tlv('59', clean(name, 25)) +
    tlv('60', clean(city, 15)) +
    tlv('62', tlv('05', id)) +
    '6304';
  return body + crc16(body);
}
