import { describe, it, expect } from 'vitest';
import { readConfig } from '../src/lib/config.js';

const base = {
  PIX_CHAVE: '+5511999990000', PIX_EXIBIR: '(11) 99999-0000', PIX_RECEBEDOR: 'LIDER DEMO', PIX_CIDADE: 'TUPA',
  PIX_USAR_CODIGO: true, LIDER_NOME: 'Líder Demo', LIDER_APELIDO: 'Líder', LIDER_WHATSAPP: '5511999990000',
  LIDER_EXIBIR: '(11) 99999-0000', PRECO: 15, MAX: 10, LOCAL_NOME: 'Igreja Batista de Tupã',
  ENDERECO: 'Rua Canadá, 625, Parque das Nações, Tupã - SP', EVENTO: '2026-12-19T19:30:00-03:00', DURACAO_HORAS: 5,
};

describe('readConfig', () => {
  it('converte a data do evento para Date em UTC', () => {
    expect(readConfig(base).eventDate.toISOString()).toBe('2026-12-19T22:30:00.000Z');
  });
  it('devolve um objeto congelado', () => {
    expect(Object.isFrozen(readConfig(base))).toBe(true);
  });
  it('usa valores padrão quando uma chave falta', () => {
    const { PRECO, ...semPreco } = base;
    expect(readConfig(semPreco).PRECO).toBe(15);
  });
  it('rejeita preço inválido voltando ao padrão', () => {
    expect(readConfig({ ...base, PRECO: 'quinze' }).PRECO).toBe(15);
  });
});
