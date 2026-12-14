// Ingresso em imagem (PNG 1080×1920, feito para story do Instagram e WhatsApp), desenhado num canvas com as
// fontes do site: fundo creme com as curvas de nível, o troféu em linhas e o ingresso dourado com o nome.
// O que importa fica fora das faixas que o Instagram cobre (alto e baixo, ~250 px).
const W = 1080;
const H = 1920;
const INK = '#0d0c0a';
const GOLD = '#f6c543';
const CREAM = '#f4f0e6';
const ON_GOLD = '#15120b';

/** Diminui o corpo da fonte até o texto caber em maxWidth. */
export function fitFont(ctx, text, maxWidth, { start, min, family, style = '' }) {
  let size = start;
  for (; size > min; size -= 2) {
    ctx.font = `${style} ${size}px ${family}`.trim();
    if (ctx.measureText(text).width <= maxWidth) break;
  }
  ctx.font = `${style} ${size}px ${family}`.trim();
  return size;
}

const loadImage = (src) => new Promise((resolve) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => resolve(null); // sem a imagem, o ingresso sai igual, só sem esse enfeite
  img.src = src;
});

function text(ctx, str, x, y, { font, color, align = 'left', spacing = '0px', alpha = 1 }) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.letterSpacing = spacing;
  ctx.globalAlpha = alpha;
  ctx.fillText(str, x, y);
  ctx.globalAlpha = 1;
  ctx.letterSpacing = '0px';
}

/** @param {{ trophy?: CanvasImageSource | null, contours?: CanvasImageSource | null }} [assets] */
export function drawTicket(ctx, { name, code, index = 1, count = 1 }, { trophy = null, contours = null } = {}) {
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, W, H);
  if (contours) {
    ctx.globalAlpha = 0.16;
    ctx.drawImage(contours, -1000, 0, 3072, 1920); // viewBox 1600×1000, cobrindo a tela inteira
    ctx.globalAlpha = 1;
  }

  text(ctx, 'INOVA AWARDS 2026', W / 2, 290, { font: '36px Vorn, sans-serif', color: INK, align: 'center', spacing: '14px' });
  if (trophy) ctx.drawImage(trophy, (W - 560) / 2, 310, 560, 747);

  // O ingresso: dourado, na horizontal, com meias-luas no picote e a sombra por baixo.
  const x = 70;
  const y = 1090;
  const w = W - 140;
  const h = 520;
  const cutX = x + w - 210;
  ctx.save();
  ctx.shadowColor = 'rgba(21,18,11,0.35)';
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 28;
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 40);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 40);
  ctx.clip();
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#ffe07a');
  g.addColorStop(0.5, GOLD);
  g.addColorStop(1, '#dea32b');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  // As meias-luas deixam ver o creme por trás.
  ctx.fillStyle = CREAM;
  for (const cy of [y, y + h]) {
    ctx.beginPath();
    ctx.arc(cutX, cy, 38, 0, Math.PI * 2);
    ctx.fill();
  }
  // Filete fino por dentro, como nos ingressos impressos.
  ctx.strokeStyle = 'rgba(21,18,11,0.38)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x + 18, y + 18, cutX - x - 36, h - 36, 24);
  ctx.stroke();
  ctx.restore();

  // Picote.
  ctx.save();
  ctx.setLineDash([14, 12]);
  ctx.strokeStyle = 'rgba(21,18,11,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cutX, y + 50);
  ctx.lineTo(cutX, y + h - 50);
  ctx.stroke();
  ctx.restore();

  const left = x + 56;
  text(ctx, 'INOVA AWARDS', left, y + 96, { font: '34px Vorn, sans-serif', color: ON_GOLD, spacing: '8px' });
  text(ctx, count > 1 ? `CONVIDADO DE HONRA · ${index}/${count}` : 'CONVIDADO DE HONRA', left, y + 140, { font: '600 24px Artlab, sans-serif', color: ON_GOLD, spacing: '5px', alpha: 0.75 });
  ctx.fillStyle = ON_GOLD;
  fitFont(ctx, name, cutX - left - 40, { start: 120, min: 52, family: 'Kiltier, serif', style: 'italic' });
  ctx.textAlign = 'left';
  ctx.fillText(name, left, y + 300);
  text(ctx, '19.12.2026  ·  19H30', left, y + 410, { font: '600 30px Artlab, sans-serif', color: ON_GOLD, spacing: '4px' });
  text(ctx, 'IGREJA BATISTA DE TUPÃ', left, y + 452, { font: '600 24px Artlab, sans-serif', color: ON_GOLD, spacing: '4px', alpha: 0.8 });

  // Canhoto: código de barras na vertical e o código da inscrição.
  ctx.fillStyle = ON_GOLD;
  const bx0 = cutX + 52;
  const widths = [6, 12, 6, 16, 8];
  const gaps = [8, 10, 8, 12, 14];
  let by = y + 60;
  for (let i = 0; by < y + h - 130; i++) {
    ctx.fillRect(bx0, by, 106, widths[i % 5]);
    by += widths[i % 5] + gaps[i % 5];
  }
  text(ctx, code, cutX + 105, y + h - 62, { font: '34px Vorn, sans-serif', color: ON_GOLD, align: 'center', spacing: '5px' });

  text(ctx, 'Nos vemos no tapete vermelho.', W / 2, 1752, { font: 'italic 62px Kiltier, serif', color: INK, align: 'center' });
  text(ctx, '19 DE DEZEMBRO  ·  RUA CANADÁ, 625  ·  TUPÃ - SP', W / 2, 1810, { font: '600 24px Artlab, sans-serif', color: INK, align: 'center', spacing: '4px', alpha: 0.7 });
}

const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Gera o PNG do ingresso de uma pessoa e baixa. */
export async function downloadTicket({ name, code, index, count }) {
  const [, trophy, contours] = await Promise.all([
    Promise.all(['44px Vorn', 'italic 100px Kiltier', '600 30px Artlab'].map((f) => document.fonts.load(f))),
    loadImage(`${import.meta.env.BASE_URL}assets/trofeu-linhas.png`),
    loadImage(`${import.meta.env.BASE_URL}assets/contornos.svg`),
  ]);
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  drawTicket(canvas.getContext('2d'), { name, code, index, count }, { trophy, contours });
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement('a'), { href: url, download: `ingresso-inova-awards-${slug(name) || 'convidado'}.png` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
