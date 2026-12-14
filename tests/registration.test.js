import { describe, it, expect } from 'vitest';
import { validateRegistration, makeCode, buildRecord } from '../src/lib/registration.js';

describe('validateRegistration', () => {
  it('aponta telefone curto, nome sem sobrenome e pagamento vazio', () => {
    expect(validateRegistration({ telefone: '(14) 9987', nomes: ['Ana'], pagamento: '' }).errors)
      .toEqual({ telefone: true, nomes: [true], pagamento: true });
  });
  it('exige nome do convidado preenchido e aceita telefone fixo', () => {
    const r = validateRegistration({ telefone: '(14) 3222-1111', nomes: ['Ana Lima', ' '], pagamento: 'Pix' });
    expect(r.errors.telefone).toBe(false);
    expect(r.errors.nomes).toEqual([false, true]);
  });
  it('aprova inscrição completa', () => {
    expect(validateRegistration({ telefone: '(11) 99999-0000', nomes: ['Ana Lima', 'Bia'], pagamento: 'Dinheiro' }).ok).toBe(true);
  });
  it('recusa forma de pagamento desconhecida', () => {
    expect(validateRegistration({ telefone: '(11) 99999-0000', nomes: ['Ana Lima'], pagamento: 'Cheque' }).errors.pagamento).toBe(true);
  });
});

describe('makeCode', () => {
  it('é determinístico com o mesmo sorteio', () => expect(makeCode(() => 0)).toBe('222222'));
  it('usa só caracteres sem ambiguidade', () => expect(makeCode()).toMatch(/^[2-9A-HJKMNP-Z]{6}$/));
});

describe('buildRecord', () => {
  it('monta o registro limpo para o banco', () => {
    expect(buildRecord({ telefone: '(11) 99999-0000', nomes: [' Ana Lima ', 'Bia Souza'], pagamento: 'Pix', observacao: ' vegetariana ', codigo: '7K3Q9X' }, { PRECO: 15 }))
      .toEqual({ codigo: '7K3Q9X', responsavel: 'Ana Lima', telefone: '(11) 99999-0000', quantidade: 2, participantes: ['Ana Lima', 'Bia Souza'], total: 30, pagamento: 'Pix', observacao: 'vegetariana', status: 'pendente' });
  });
  it('junta espaços repetidos dentro do nome', () => {
    expect(buildRecord({ telefone: '(11) 99999-0000', nomes: ['Ana   Lima'], pagamento: 'Pix', observacao: '', codigo: '222222' }, { PRECO: 15 }).responsavel).toBe('Ana Lima');
  });
});

describe('cartão', () => {
  const cfg = { PRECO: 15, CARTAO_TAXA: 4.98 };
  it('repassa a taxa só no cartão', () => {
    expect(buildRecord({ telefone: '(11) 99999-0000', nomes: ['Ana Lima'], pagamento: 'Cartão', codigo: 'A' }, cfg).total).toBe(15.79);
    expect(buildRecord({ telefone: '(11) 99999-0000', nomes: ['Ana Lima'], pagamento: 'Pix', codigo: 'A' }, cfg).total).toBe(15);
  });
});
