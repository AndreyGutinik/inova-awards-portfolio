// Abertura "holofotes": tela preta, três holofotes acendem um a um sobre o troféu, o logo entra
// e o painel sobe revelando a capa (uns 3 s). Só na primeira visita, nunca com movimento reduzido,
// e pula na hora com qualquer tecla, toque, clique ou a roda do mouse.
import { gsap } from 'gsap';

const KEY = 'awards-intro';
/** Brilho do troféu depois de cada holofote (começa em 0,15 no CSS, quase no escuro). */
const BRIGHTNESS = [0.5, 0.8, 1];

/**
 * A abertura roda nesta visita? Não com movimento reduzido, nem depois da primeira visita.
 * Um storage bloqueado (que lança) conta como primeira visita.
 * @param {{ storage: Storage | null, reducedMotion: boolean }} options
 */
export function shouldRunIntro({ storage, reducedMotion }) {
  if (reducedMotion) return false;
  try {
    return storage.getItem(KEY) === null;
  } catch {
    return true;
  }
}

/** Marca a visita. Sem storage, a abertura só volta na próxima visita: é enfeite, não quebra nada. */
export function markIntroSeen(storage) {
  try {
    storage.setItem(KEY, '1');
  } catch {
    // storage bloqueado: segue sem marcar
  }
}

/**
 * Mostra `el` e roda a linha do tempo. No fim, ou ao pular, esconde `el` e chama `onDone` uma vez.
 * @param {HTMLElement} el
 * @param {{ onDone?: () => void }} [options]
 * @returns {{ skip(): void }}
 */
export function runIntro(el, { onDone } = {}) {
  const beams = [...el.querySelectorAll('.intro__beam')];
  const pool = el.querySelector('.intro__pool');
  const trophy = el.querySelector('.intro__trophy');
  const logo = el.querySelector('.intro__logo');
  let done = false;

  function finish() {
    if (done) return;
    done = true;
    tl.kill();
    document.removeEventListener('keydown', finish);
    document.removeEventListener('wheel', finish);
    el.removeEventListener('pointerdown', onPointer);
    el.classList.remove('is-running');
    el.hidden = true;
    onDone?.();
  }

  // O toque que pula esconde a abertura antes do clique: sem isto, o clique cairia no que estava
  // embaixo (o botão "Ingresso", um link da capa). Só o primeiro clique, e só por um instante.
  function onPointer() {
    const swallow = (event) => {
      event.preventDefault();
      event.stopPropagation();
    };
    document.addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => document.removeEventListener('click', swallow, { capture: true }), 700);
    finish();
  }

  const tl = gsap.timeline({ onComplete: finish });
  // Cada holofote acende de cima para baixo, e o troféu clareia junto.
  beams.forEach((beam, i) => {
    const at = 0.3 + i * 0.6;
    tl.fromTo(beam, { autoAlpha: 0, scaleY: 0.15 }, { autoAlpha: 1, scaleY: 1, duration: 0.5, ease: 'power2.out' }, at);
    if (trophy) tl.to(trophy, { filter: `brightness(${BRIGHTNESS[i] ?? 1})`, duration: 0.5, ease: 'power2.out' }, at);
    if (pool) tl.to(pool, { opacity: (i + 1) / beams.length, duration: 0.5, ease: 'power2.out' }, at);
  });
  if (trophy) tl.fromTo(trophy, { scale: 0.96 }, { scale: 1, duration: 2.6, ease: 'none' }, 0);
  if (logo) tl.fromTo(logo, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out' }, 1.9);
  // O painel sobe e revela a capa.
  tl.to(el, { yPercent: -100, duration: 0.5, ease: 'power3.inOut' }, 2.6);

  el.hidden = false;
  // A rede de segurança do CSS recomeça daqui (o JS assumiu).
  el.classList.add('is-running');
  document.addEventListener('keydown', finish);
  document.addEventListener('wheel', finish, { passive: true });
  el.addEventListener('pointerdown', onPointer);

  return { skip: finish };
}
