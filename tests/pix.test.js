import { describe, it, expect } from 'vitest';
import { crc16, buildPixPayload } from '../src/lib/pix.js';
import { qrSvg } from '../src/lib/qr.js';

describe('crc16', () => {
  it('bate com o exemplo oficial do manual do BR Code (Banco Central)', () => {
    const bcb = '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***6304';
    expect(crc16(bcb)).toBe('1D3D');
  });
});

describe('buildPixPayload', () => {
  const p = buildPixPayload({ key: '+5511999990000', name: 'Líder Demo', city: 'Tupã', amount: 30, txid: 'INOVAAWARDS7K3Q9X' });

  it('começa com o indicador de formato', () => expect(p.startsWith('000201')).toBe(true));
  it('embute a chave Pix no campo 26', () => expect(p).toContain('26360014br.gov.bcb.pix0114+5511999990000'));
  it('trava o valor no campo 54', () => expect(p).toContain('520400005303986540530.00'));
  it('normaliza nome e cidade', () => expect(p).toContain('5802BR5910LIDER DEMO6004TUPA'));
  it('leva o identificador da inscrição', () => expect(p).toContain('62210517INOVAAWARDS7K3Q9X6304'));
  it('termina com CRC válido', () => expect(p.slice(-4)).toBe(crc16(p.slice(0, -4))));
  it('usa *** sem identificador', () => {
    expect(buildPixPayload({ key: 'k', name: 'n', city: 'c', amount: 15 })).toContain('62070503***');
  });
  it('aceita valores de 3 dígitos', () => {
    expect(buildPixPayload({ key: 'k', name: 'n', city: 'c', amount: 150 })).toContain('5406150.00');
  });
  it('corta nome em 25 e cidade em 15', () => {
    expect(buildPixPayload({ key: 'k', name: 'A'.repeat(40), city: 'B'.repeat(20), amount: 15 }))
      .toContain('5925' + 'A'.repeat(25) + '6015' + 'B'.repeat(15));
  });
  it('limpa o identificador para só letras e números', () => {
    expect(buildPixPayload({ key: 'k', name: 'n', city: 'c', amount: 15, txid: 'ab-c d!' })).toContain('62080504abcd');
  });
});

describe('qrSvg', () => {
  it('gera um SVG escalável com a cor do texto', () => {
    const svg = qrSvg('teste');
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('viewBox');
    expect(svg).toContain('currentColor');
    expect(svg).not.toMatch(/\swidth="\d/);
  });
});
