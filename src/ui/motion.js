// Movimento da prévia v2, no ritmo do site de referência: rolagem suave (Lenis no relógio do GSAP),
// entrada da capa, letreiro que corre com a rolagem e a assinatura que se escreve sobre a foto,
// manifesto que acende palavra por palavra, galeria que anda de lado (desktop) com o fundo clareando
// do grafite até a areia, o rabisco do dress code se escrevendo, o fundo das seções seguintes mudando
// de cor com a rolagem, e o 3D ligado à rolagem da capa.
// Com "reduzir movimento" nada disso roda: só um esmaecimento curto e a página parada.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { colorSteps, fgFor, linesFor } from '../lib/backdrop.js';
import { galleryDistance } from '../lib/physics.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const DESKTOP = '(pointer: fine) and (min-width: 900px)';
const NOT_DESKTOP = 'not all and (pointer: fine) and (min-width: 900px)';
const INTRO = '.topbar, .hero__card, .hero__lede';

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** Libera o CSS que segura a capa escondida até o JS assumir (motion.css). */
function release() {
  document.documentElement.classList.add('motion');
}

/** Capa: o topo, o card e a frase entram de leve. */
function heroIntro() {
  // Libera o CSS antes: o from() lê o estado final na hora em que é criado (mesmo quadro, sem piscar).
  release();
  gsap.from(INTRO, { autoAlpha: 0, y: 14, duration: 0.7, stagger: 0.08, ease: 'power2.out', delay: 0.1 });
}

/** Letreiro: as linhas correm em sentidos opostos e a assinatura se escreve da esquerda para a direita. */
function letreiro() {
  const section = $('#letreiro');
  if (!section) return;
  for (const row of $$('.marquee__row', section)) {
    const dir = Number(row.dataset.dir) || 1;
    gsap.fromTo($('.marquee__track', row), { xPercent: -8 * dir }, {
      xPercent: 8 * dir,
      ease: 'none',
      scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
    });
  }
  const stage = $('.letreiro__stage', section);
  const photo = $('.letreiro__photo img', section);
  if (photo) {
    gsap.fromTo(photo, { scale: 1.12 }, {
      scale: 1,
      ease: 'none',
      scrollTrigger: { trigger: stage, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  }
  // Termina com a composição no meio da tela (foto a 1/4 do alto), não escondida sob o topo.
  sweep($('.letreiro__sign', section), stage, { start: 'top 80%', end: 'top 25%' });
}

/**
 * Assinatura ou rabisco que se escreve da esquerda para a direita com a rolagem: uma máscara que abre
 * (o vetor não é desenhado traço a traço). Serve à assinatura do letreiro, ao rabisco do dress code
 * e à assinatura do rodapé. Sem JS ou com movimento reduzido, ele já aparece inteiro.
 */
function sweep(el, trigger, { start, end }) {
  if (!el || !trigger) return;
  gsap.fromTo(el, { clipPath: 'inset(-20% 100% -20% 0%)' }, {
    clipPath: 'inset(-20% 0% -20% 0%)',
    ease: 'none',
    scrollTrigger: { trigger, start, end, scrub: 0.8 },
  });
}

/** Dress code: o rabisco "black tie (se quiser)" se escreve enquanto as palavras sobem. */
function dress() {
  const stage = $('.dress__stage');
  sweep(stage && $('.dress__scribble', stage), stage, { start: 'top 85%', end: 'top 30%' });
}

/** Rodapé: a assinatura "Inova" se escreve sobre "A noite é sua." */
function footer() {
  const el = $('.footer');
  sweep(el && $('.foot__sign', el), el, { start: 'top 60%', end: 'top 15%' });
}

/** Manifesto: as palavras acendem uma a uma com a rolagem. */
function manifesto() {
  const el = $('.manifesto');
  if (!el) return;
  const split = SplitText.create(el, { type: 'words' });
  gsap.fromTo(split.words, { opacity: 0.16 }, {
    opacity: 1,
    ease: 'none',
    stagger: 0.1,
    scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 52%', scrub: 0.5 },
  });
}

/**
 * Galeria: o fundo clareia do grafite até a areia (e o topo troca de cor no meio do caminho).
 * Desktop: a seção fica presa e a colagem anda de lado. Celular: colagem vertical, e as fotos
 * desbotadas ganham cor quando passam pelo meio da tela.
 */
function gallery(mm) {
  const section = $('#noite-galeria');
  const canvas = section && $('.gallery__canvas', section);
  if (!canvas) return;
  const from = { backgroundColor: token('--graphite-2'), '--lines': token('--lines-dark') };
  const to = { backgroundColor: token('--sand'), '--lines': token('--lines-light') };
  // Grafite -> areia direto passa por um cinza-oliva que parece esverdeado; uma parada quente no meio evita.
  const mid = { backgroundColor: '#8f8171', '--lines': token('--lines-dark') };
  const fade = (tl, at) => tl
    .fromTo(section, from, { ...mid, ease: 'none', duration: 0.5 }, at)
    .to(section, { ...to, ease: 'none', duration: 0.5 }, at + 0.5);
  const setTheme = (progress) => {
    section.dataset.theme = progress > 0.5 ? 'light' : 'dark';
  };

  mm.add(DESKTOP, () => {
    section.classList.add('is-pinned');
    const viewport = $('.gallery__viewport', section);
    const distance = () => galleryDistance(canvas.offsetWidth, viewport.clientWidth, 0);
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: () => `+=${distance()}`,
        pin: true,
        scrub: 1,
        invalidateOnRefresh: true,
        // Mede antes dos gatilhos de baixo (fundo que muda), mesmo quando a trava nasce depois
        // (a janela passou de celular para desktop): eles contam com a distância da trava.
        refreshPriority: 1,
        onUpdate: (self) => setTheme(self.progress),
      },
    });
    tl.to(canvas, { x: () => -distance(), ease: 'none', duration: 1 }, 0);
    fade(tl, 0);
    return () => {
      section.classList.remove('is-pinned');
      setTheme(0);
    };
  });

  mm.add(NOT_DESKTOP, () => {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: 'top 40%',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => setTheme(self.progress),
      },
    });
    fade(tl, 0);
    for (const item of $$('.gallery__item[data-tone="muted"]', section)) {
      ScrollTrigger.create({ trigger: item, start: 'top 65%', end: 'bottom 35%', toggleClass: 'is-lit' });
    }
    return () => setTheme(0);
  });
}

/**
 * Fundo que muda: cada seção com data-bg diferente do da anterior entra com o fundo e o texto da
 * anterior, e as cores chegam às dela enquanto ela sobe. Sem JS ou com movimento reduzido, o CSS
 * já dá as cores finais: o corte fica seco.
 */
function backdrop() {
  // Na ordem da página (a galeria presa fica dentro de um .pin-spacer e continua contando).
  const sections = $$('section[data-bg], footer[data-bg]');
  const bgs = sections.map((el) => el.dataset.bg);
  const colors = (bg, withLines) => ({
    backgroundColor: token(`--${bg}`),
    color: token(fgFor(bg)),
    ...(withLines && { '--lines': token(linesFor(bg)) }),
  });
  for (const i of colorSteps(bgs)) {
    const el = sections[i];
    const withLines = el.classList.contains('contours');
    const from = colors(bgs[i - 1], withLines);
    const to = colors(bgs[i], withLines);
    const scrollTrigger = { trigger: el, start: 'top bottom', end: 'top 35%', scrub: true };
    const pair = [bgs[i - 1], bgs[i]];
    const isDark = (b) => b === 'ink' || b === 'graphite';
    const isLight = (b) => b === 'cream' || b === 'sand';
    // Em linha reta, ouro->escuro passa por verde-oliva e claro->escuro por um cinza-oliva: uma parada quente no meio evita.
    const mid = pair.includes('gold') && pair.some(isDark) ? '#8a5f1f' : pair.some(isLight) && pair.some(isDark) ? '#8f8171' : null;
    if (mid) {
      gsap.timeline({ scrollTrigger })
        .fromTo(el, from, { ...from, backgroundColor: mid, ease: 'none', duration: 0.5 })
        .to(el, { ...to, ease: 'none', duration: 0.5 });
    } else {
      gsap.fromTo(el, from, { ...to, ease: 'none', scrollTrigger });
    }
  }
}

/** 3D da capa: gira e se aproxima enquanto a capa sai da tela. */
function heroProgress(onHeroProgress) {
  if (!onHeroProgress || !$('#hero')) return;
  ScrollTrigger.create({
    trigger: '#hero',
    start: 'top top',
    end: 'bottom top',
    onUpdate: (self) => onHeroProgress(self.progress),
  });
}

/**
 * Liga o movimento da página.
 * @param {{ reducedMotion: boolean, onHeroProgress?: (p: number) => void }} options
 * @returns {{ lenis: Lenis | null, refresh: () => void, destroy: () => void }}
 */
export function initMotion({ reducedMotion, onHeroProgress } = {}) {
  if (reducedMotion) {
    release();
    const fade = gsap.from(INTRO, { autoAlpha: 0, duration: 0.2, ease: 'none' });
    return { lenis: null, refresh() {}, destroy: () => fade.revert() };
  }

  const lenis = new Lenis({ autoRaf: false, anchors: true });
  const tick = (time) => lenis.raf(time * 1000);
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  const ctx = gsap.context(() => {});
  const mm = gsap.matchMedia();
  ctx.add(() => {
    heroIntro();
    letreiro();
    manifesto();
    gallery(mm);
    dress();
    footer();
    backdrop();
    heroProgress(onHeroProgress);
  });

  // As fontes mudam a largura das linhas e do manifesto: mede de novo quando chegam.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());

  return {
    lenis,
    refresh: () => ScrollTrigger.refresh(),
    destroy() {
      mm.revert();
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis.destroy();
    },
  };
}
