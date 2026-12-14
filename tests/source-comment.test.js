import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// O enfeite de quem abre o "inspecionar": o troféu e o nome em ASCII, num comentário antes do doctype.
const html = readFileSync(resolve(import.meta.dirname, '../index.html'), 'utf8');
const parse = () => new DOMParser().parseFromString(html, 'text/html');

describe('comentário em ASCII no topo do código-fonte', () => {
  it('é o primeiro nó do documento, antes do doctype', () => {
    const doc = parse();
    expect(doc.firstChild.nodeType).toBe(Node.COMMENT_NODE);
    expect(doc.childNodes[1].nodeType).toBe(Node.DOCUMENT_TYPE_NODE);
  });

  it('não tira a página do modo padrão (sem quirks)', () => {
    expect(parse().compatMode).toBe('CSS1Compat');
  });

  it('não tem "--" no meio, que fecharia o comentário antes da hora, e cabe em 112 colunas', () => {
    expect(html.startsWith('<!--')).toBe(true);
    const body = html.slice(4, html.indexOf('-->'));
    expect(body).not.toContain('--');
    expect(Math.max(...body.split('\n').map((l) => l.length))).toBeLessThanOrEqual(112);
  });
});
