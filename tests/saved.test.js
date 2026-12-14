import { describe, it, expect } from 'vitest';
import { loadSaved, saveState, clearSaved } from '../src/lib/saved.js';

const memory = () => {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) };
};
const record = { codigo: 'ABC234', responsavel: 'Ana Lima', quantidade: 1, participantes: ['Ana Lima'], total: 15, pagamento: 'Pix' };

describe('inscrição salva neste aparelho', () => {
  it('guarda e devolve a inscrição, com o "pago"', () => {
    const storage = memory();
    expect(loadSaved(storage)).toBeNull();
    saveState({ record, id: 'x1' }, storage);
    expect(loadSaved(storage)).toEqual({ record, id: 'x1', paid: false });
    saveState({ record, id: 'x1', paid: true }, storage);
    expect(loadSaved(storage).paid).toBe(true);
  });

  it('"Fazer outra inscrição" apaga o que estava salvo', () => {
    const storage = memory();
    saveState({ record }, storage);
    clearSaved(storage);
    expect(loadSaved(storage)).toBeNull();
  });

  it('conteúdo estragado ou sem armazenamento vira "nada salvo", sem lançar', () => {
    const storage = memory();
    storage.setItem('awards-inova:inscricao', '{"record":{"codigo":1}}');
    expect(loadSaved(storage)).toBeNull();
    storage.setItem('awards-inova:inscricao', 'não é json');
    expect(loadSaved(storage)).toBeNull();
    expect(loadSaved(null)).toBeNull();
    expect(() => saveState({ record }, null)).not.toThrow();
  });
});
