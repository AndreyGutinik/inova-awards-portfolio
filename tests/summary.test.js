import { describe, it, expect } from 'vitest';
import { summarize } from '../src/lib/summary.js';
import { toCSV } from '../src/lib/csv.js';
import { loginToEmail } from '../src/lib/login.js';

const row = (over) => ({
  codigo: 'ABC234', responsavel: 'Ana', telefone: '(14) 99999-9999', quantidade: 1, participantes: ['Ana'],
  total: 15, pagamento: 'Pix', observacao: '', status: 'pendente', criadoEm: new Date(2026, 11, 9, 14, 5), ...over,
});

describe('summarize', () => {
  it('soma inscrições, ingressos e valores pagos e pendentes', () => {
    const rows = [row({ quantidade: 2, total: 30, status: 'pago' }), row({ status: 'pago' }), row({ quantidade: 3, total: 45 })];
    expect(summarize(rows)).toEqual({ inscricoes: 3, ingressos: 6, pago: 45, pendente: 45 });
  });
  it('lista vazia dá zeros', () => {
    expect(summarize([])).toEqual({ inscricoes: 0, ingressos: 0, pago: 0, pendente: 0 });
  });
});

describe('toCSV', () => {
  it('começa com BOM, usa ; e escapa ; e aspas', () => {
    const csv = toCSV([row({ responsavel: 'Ana; "Lu" Lima', quantidade: 2, total: 30, participantes: ['Ana', 'Bia'] })]);
    expect(csv.startsWith('\uFEFFData;Código;Responsável;Telefone;Ingressos;Participantes;Total;Pagamento;Status;Observação')).toBe(true);
    expect(csv).toContain('"Ana; ""Lu"" Lima"');
    expect(csv).toContain('Ana, Bia');
    expect(csv).toContain('R$ 30,00');
    expect(csv).toContain('09/12/2026 14:05');
  });
  it('neutraliza fórmulas (=, +, -, @) para o Excel não executar', () => {
    expect(toCSV([row({ responsavel: '=1+1' })])).toContain("'=1+1");
  });
});

describe('loginToEmail', () => {
  it('"admin" vira o e-mail do admin; com @ passa como veio', () => {
    expect(loginToEmail('Admin ')).toBe('admin@example.com');
    expect(loginToEmail('a@b.com')).toBe('a@b.com');
  });
});
