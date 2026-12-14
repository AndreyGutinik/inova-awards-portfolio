import { describe, it, expect, afterEach } from 'vitest';
import { bindConfig } from '../src/ui/bindConfig.js';
import { readConfig } from '../src/lib/config.js';

/** Um pedaço da página com cada tipo de ligação (e um data-cfg que ninguém conhece). */
function page() {
  document.body.innerHTML = `
    <p>
      <span data-cfg="preco">R$ 15</span>
      <span data-cfg="preco-2">R$ 30,00</span>
      <span data-cfg="max">10</span>
      <span data-cfg="outra">fica</span>
    </p>
    <a data-wa href="https://wa.me/5511999990000">WhatsApp</a>
    <a data-maps="google" href="#">Google Maps</a>
    <a data-maps="waze" href="#">Waze</a>`;
  return document.body;
}
const text = (selector) => document.querySelector(selector).textContent;

afterEach(() => {
  document.body.innerHTML = '';
});

describe('bindConfig', () => {
  it('preço inteiro sai sem centavos, e o dobro com centavos', () => {
    bindConfig(page(), readConfig({ PRECO: 15 }));
    expect(text('[data-cfg="preco"]')).toBe('R$ 15');
    expect(text('[data-cfg="preco-2"]')).toBe('R$ 30,00');
  });

  it('preço quebrado sai com centavos, e o dobro também', () => {
    bindConfig(page(), readConfig({ PRECO: 17.5 }));
    expect(text('[data-cfg="preco"]')).toBe('R$ 17,50');
    expect(text('[data-cfg="preco-2"]')).toBe('R$ 35,00');
  });

  it('máximo de pessoas por inscrição', () => {
    bindConfig(page(), readConfig({ MAX: 8 }));
    expect(text('[data-cfg="max"]')).toBe('8');
  });

  it('o link do WhatsApp aponta para o número do líder', () => {
    bindConfig(page(), readConfig({ LIDER_WHATSAPP: '5514999990000' }));
    expect(document.querySelector('[data-wa]').href).toBe('https://wa.me/5514999990000');
  });

  it('os links de mapa usam o endereço da configuração', () => {
    const ENDERECO = 'Rua Exemplo, 1, Centro, Tupã - SP';
    bindConfig(page(), readConfig({ ENDERECO }));
    const q = encodeURIComponent(ENDERECO);
    expect(document.querySelector('[data-maps="google"]').href).toContain(q);
    expect(document.querySelector('[data-maps="waze"]').href).toBe(`https://waze.com/ul?q=${q}&navigate=yes`);
  });

  it('um data-cfg desconhecido fica como está', () => {
    bindConfig(page(), readConfig({}));
    expect(text('[data-cfg="outra"]')).toBe('fica');
  });
});
