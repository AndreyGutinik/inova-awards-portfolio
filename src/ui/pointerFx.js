// Só com mouse: cursor em anel (dourado no escuro, cor de tinta no claro) que cresce sobre links e
// botões, e botões dourados com ímã. No toque (ou com "reduzir movimento") nada disso existe.
import { gsap } from 'gsap';
import { magnetOffset, springStep } from '../lib/physics.js';

const CURSOR_OMEGA = (2 * Math.PI) / 0.15; // resposta ~0,15 s, sem quique
const MAGNET_OMEGA = (2 * Math.PI) / 0.35;
const MAX_DT = 0.05;
const HOVER = 'a, button';
const REST = 0.01;

const atRest = (s, target) => Math.abs(s.x - target) < REST && Math.abs(s.v) < REST;

/** Tema sob um elemento: o da seção que o contém; no topo fixo, o tema que o topo está usando. */
function themeOf(el) {
  return el?.closest?.('[data-theme]')?.dataset.theme ?? document.documentElement.dataset.header ?? 'light';
}

/** @returns {{ destroy: () => void } | null} */
export function initPointerFx() {
  const fine = matchMedia('(pointer: fine)').matches && !matchMedia('(pointer: coarse)').matches;
  if (!fine || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;

  const ring = document.createElement('div');
  ring.className = 'cursor';
  ring.setAttribute('aria-hidden', 'true');
  document.body.append(ring);

  const pointer = { x: 0, y: 0, seen: false };
  const cx = { x: 0, v: 0 };
  const cy = { x: 0, v: 0 };
  const magnets = [...document.querySelectorAll('.btn--gold')].map((el) => ({
    el, x: { x: 0, v: 0 }, y: { x: 0, v: 0 }, tx: 0, ty: 0,
  }));

  function onMove(e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    if (!pointer.seen) {
      pointer.seen = true;
      cx.x = pointer.x;
      cy.x = pointer.y;
      ring.classList.add('is-on');
    }
    for (const m of magnets) {
      const r = m.el.getBoundingClientRect();
      // A caixa medida já vem deslocada pelo ímã: desconta para medir a posição de repouso.
      const rest = { left: r.left - m.x.x, top: r.top - m.y.x, width: r.width, height: r.height };
      const o = magnetOffset({ px: e.clientX, py: e.clientY }, rest);
      m.tx = o.x;
      m.ty = o.y;
    }
  }

  function onOver(e) {
    const el = e.target instanceof Element ? e.target : null;
    ring.classList.toggle('is-big', Boolean(el?.closest(HOVER)));
    ring.dataset.theme = themeOf(el);
  }

  // Rolando com o mouse parado, a seção embaixo do cursor muda (e a galeria muda de tema sozinha).
  function onScroll() {
    if (pointer.seen) ring.dataset.theme = themeOf(document.elementFromPoint(pointer.x, pointer.y));
  }

  function onLeave() {
    pointer.seen = false;
    ring.classList.remove('is-on', 'is-big');
    for (const m of magnets) {
      m.tx = 0;
      m.ty = 0;
    }
  }

  let last = performance.now();
  function frame() {
    const now = performance.now();
    const dt = Math.min(MAX_DT, (now - last) / 1000);
    last = now;
    if (pointer.seen) {
      Object.assign(cx, springStep(cx, pointer.x, CURSOR_OMEGA, dt));
      Object.assign(cy, springStep(cy, pointer.y, CURSOR_OMEGA, dt));
      ring.style.transform = `translate3d(${cx.x.toFixed(2)}px, ${cy.x.toFixed(2)}px, 0)`;
    }
    for (const m of magnets) {
      if (atRest(m.x, m.tx) && atRest(m.y, m.ty)) continue;
      Object.assign(m.x, springStep(m.x, m.tx, MAGNET_OMEGA, dt));
      Object.assign(m.y, springStep(m.y, m.ty, MAGNET_OMEGA, dt));
      m.el.style.translate = `${m.x.x.toFixed(2)}px ${m.y.x.toFixed(2)}px`;
    }
  }

  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('pointerover', onOver, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  gsap.ticker.add(frame);

  return {
    destroy() {
      gsap.ticker.remove(frame);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('pointerover', onOver);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      for (const m of magnets) m.el.style.translate = '';
      ring.remove();
    },
  };
}
