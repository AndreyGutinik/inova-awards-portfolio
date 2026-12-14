/*
  Escolha dos arquivos de fonte dentro dos zips da Envato e conferência de glifos.
  Usado por scripts/build-fonts.mjs (npm run fonts).
*/

const WEIGHT_WORDS = /(thin|extralight|ultralight|light|medium|semibold|demibold|extrabold|ultrabold|bold|black|heavy)/i;

const base = (p) => p.split('/').pop();
const isJunk = (p) => p.split('/').includes('__MACOSX') || base(p).startsWith('._');
const ext = (p) => (base(p).match(/\.([a-z0-9]+)$/i)?.[1] || '').toLowerCase();
const isVariable = (p) => /(^|[-_ .])(VF|Variable)([-_ .]|$)/i.test(base(p).replace(/\.[^.]+$/, ''));
const isItalic = (p) => /italic/i.test(base(p));

// Menor é melhor: variável, depois peso regular, depois .ttf, depois .otf.
function score(p) {
  const name = base(p).replace(/\.[^.]+$/, '').replace(/italic/i, '');
  const weight = isVariable(p) || !WEIGHT_WORDS.test(name) ? 0 : 1;
  return [isVariable(p) ? 0 : 1, weight, ext(p) === 'ttf' ? 0 : 1];
}

function best(list) {
  return [...list].sort((a, b) => {
    const sa = score(a), sb = score(b);
    for (let i = 0; i < sa.length; i++) if (sa[i] !== sb[i]) return sa[i] - sb[i];
    return a.localeCompare(b);
  })[0] ?? null;
}

/**
 * @param {string[]} names caminhos de dentro dos zips
 * @returns {{ title: string|null, serif: string|null, serifItalic: string|null, text: string|null, textStrong: string|null }}
 */
export function pickFontFiles(names) {
  const fonts = names.filter((p) => !isJunk(p) && (ext(p) === 'ttf' || ext(p) === 'otf'));
  const family = (re) => fonts.filter((p) => re.test(p));

  const vorn = family(/vorn/i);
  const kiltier = family(/kiltier/i);
  const artlab = family(/artlab/i);

  const text = best(artlab.filter((p) => !isItalic(p)));
  const textStrong = text && !isVariable(text)
    ? best(artlab.filter((p) => !isItalic(p) && /semibold/i.test(base(p))))
    : null;

  return {
    title: best(vorn.filter((p) => !isItalic(p))),
    serif: best(kiltier.filter((p) => !isItalic(p))),
    serifItalic: best(kiltier.filter(isItalic)),
    text,
    textStrong,
  };
}

/**
 * @param {{ hasGlyphForCodePoint(cp: number): boolean }} font fonte do fontkit
 * @param {string} text
 * @returns {string[]} caracteres sem glifo, únicos, na ordem em que aparecem
 */
export function missingGlyphs(font, text) {
  const out = [];
  for (const ch of text) {
    if (!out.includes(ch) && !font.hasGlyphForCodePoint(ch.codePointAt(0))) out.push(ch);
  }
  return out;
}
