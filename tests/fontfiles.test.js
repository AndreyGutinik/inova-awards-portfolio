import { describe, it, expect } from 'vitest';
import { pickFontFiles, missingGlyphs } from '../src/lib/fontfiles.js';

describe('pickFontFiles', () => {
  it('prefere variável, depois .ttf, depois .otf, e ignora __MACOSX', () => {
    const names = [
      'Vorn/Vorn-Regular.otf',
      'Vorn/Vorn.ttf',
      'Kiltier/Kiltier-Italic-VF.ttf',
      'Kiltier/Kiltier-VF.ttf',
      'Kiltier/Kiltier-Bold.otf',
      'Artlab/Artlab-Variable.ttf',
      'Artlab/Artlab-Regular.otf',
      '__MACOSX/._Vorn.ttf',
    ];
    expect(pickFontFiles(names)).toEqual({
      title: 'Vorn/Vorn.ttf',
      serif: 'Kiltier/Kiltier-VF.ttf',
      serifItalic: 'Kiltier/Kiltier-Italic-VF.ttf',
      text: 'Artlab/Artlab-Variable.ttf',
      textStrong: null,
    });
  });

  it('sem Artlab, text é null', () => {
    const r = pickFontFiles(['Vorn.ttf', 'Kiltier/Kiltier-VF.ttf']);
    expect(r.text).toBeNull();
    expect(r.textStrong).toBeNull();
  });

  it('com os nomes reais dos zips da Envato', () => {
    const names = [
      'Vorn.woff2', 'Vorn.otf', 'Vorn.ttf', 'Vorn.woff', 'Help_Font_Guide.pdf',
      'Kiltier/Variable-TT/Kiltier-Variable-VF.ttf',
      '__MACOSX/Kiltier/Variable-TT/._Kiltier-Variable-VF.ttf',
      'Kiltier/Variable-TT/Italic--Variable Italic-VF.ttf',
      'Kiltier/OpenType-TT/Kiltier-Regular.ttf',
      'Kiltier/OpenType-TT/Kiltier-Italic.ttf',
      'Kiltier/Web-PS/Kiltier-Regular.woff2',
      'Artlab-Black.ttf', 'Artlab-Regular.otf', 'Artlab-Regular.ttf', 'Artlab-Italic.ttf',
      'Artlab-SemiBold.ttf', 'Artlab-SemiBoldItalic.ttf', 'Artlab-Regular.woff2',
    ];
    expect(pickFontFiles(names)).toEqual({
      title: 'Vorn.ttf',
      serif: 'Kiltier/Variable-TT/Kiltier-Variable-VF.ttf',
      serifItalic: 'Kiltier/Variable-TT/Italic--Variable Italic-VF.ttf',
      text: 'Artlab-Regular.ttf',
      textStrong: 'Artlab-SemiBold.ttf',
    });
  });
});

describe('missingGlyphs', () => {
  it('devolve os caracteres sem glifo, únicos e na ordem', () => {
    const font = { hasGlyphForCodePoint: (cp) => cp !== 0xe3 };
    expect(missingGlyphs(font, 'ação')).toEqual(['ã']);
    expect(missingGlyphs(font, 'ãoã')).toEqual(['ã']);
  });

  it('não falta nada quando a fonte tem tudo', () => {
    expect(missingGlyphs({ hasGlyphForCodePoint: () => true }, 'ãõç')).toEqual([]);
  });
});
