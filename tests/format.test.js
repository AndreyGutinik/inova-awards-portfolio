import { describe, it, expect } from 'vitest';
import { brl, maskPhone, phoneDigits, firstName, stripAccents, waLink, mapsLinks } from '../src/lib/format.js';

describe('format', () => {
  it('formata reais como o site atual', () => {
    expect(brl(30)).toBe('R$ 30,00');
    expect(brl(15)).toBe('R$ 15,00');
  });
  it('aplica máscara de telefone celular, fixo e parcial', () => {
    expect(maskPhone('11999990000')).toBe('(11) 99999-0000');
    expect(maskPhone('1432221111')).toBe('(14) 3222-1111');
    expect(maskPhone('149')).toBe('(14) 9');
  });
  it('extrai só os dígitos do telefone', () => {
    expect(phoneDigits('(11) 99999-0000')).toBe('11999990000');
  });
  it('pega o primeiro nome capitalizado', () => {
    expect(firstName('  maria eduarda ')).toBe('Maria');
  });
  it('remove acentos e preserva o resto', () => {
    expect(stripAccents('João D’Ávila Tupã')).toBe('Joao D’Avila Tupa');
  });
  it('monta link do WhatsApp com texto codificado', () => {
    expect(waLink('5511999990000', 'Olá Ana!')).toBe('https://wa.me/5511999990000?text=Ol%C3%A1%20Ana!');
  });
  it('monta links do Google Maps e do Waze', () => {
    expect(mapsLinks('Rua Canadá, 625').google).toBe('https://www.google.com/maps/search/?api=1&query=Rua%20Canad%C3%A1%2C%20625');
    expect(mapsLinks('Rua Canadá, 625').waze).toBe('https://waze.com/ul?q=Rua%20Canad%C3%A1%2C%20625&navigate=yes');
  });
});
