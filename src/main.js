// Ponto de entrada: abertura (primeira visita), dados da configuração, topo (menu, som e troca de
// cor), contagem da capa, movimento, ponteiro e o palco 3D (num momento ocioso).
import { readConfig } from './lib/config.js';
import { bindConfig } from './ui/bindConfig.js';
import { mountCountdown } from './ui/countdownView.js';
import { shouldRunIntro, markIntroSeen, runIntro } from './ui/intro.js';
import { initMenu } from './ui/menu.js';
import { createSound } from './ui/sound.js';
import { initTheme } from './ui/theme.js';
import { initMotion } from './ui/motion.js';
import { initPointerFx } from './ui/pointerFx.js';
import { mountForm } from './ui/form.js';
import { showConfirmation } from './ui/confirmation.js';
import { preloadDb } from './lib/db.js';
import { loadDeviceId } from './ui/payment.js';
import { loadSaved, saveState, clearSaved } from './lib/saved.js';

const root = document.documentElement;
root.classList.add('js');

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FAILSAFE_MS = 2500;
/** Se a página demorou tanto, a pessoa já está vendo a capa: a abertura não cobre mais nada. */
const INTRO_LATE_MS = 3500;

/** localStorage pode lançar só de ser lido (cookies bloqueados): sem ele, null. */
function safeStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

// Abertura: só na primeira visita. A visita é marcada logo no começo, para um reload no meio não repetir.
try {
  const intro = document.getElementById('intro');
  const storage = safeStorage();
  if (intro && performance.now() < INTRO_LATE_MS && shouldRunIntro({ storage, reducedMotion })) {
    markIntroSeen(storage);
    runIntro(intro);
  }
} catch (err) {
  console.error(err);
} finally {
  // O <head> pode ter mostrado a abertura antes do JS: daqui em diante, quem manda é o intro.js.
  root.classList.remove('intro-on');
}

// Preço, máximo, WhatsApp e mapas vêm da configuração (public/config.js), antes do movimento medir a página.
const cfg = readConfig();
try {
  bindConfig(document, cfg);
} catch (err) {
  console.error(err);
}

/** O conteúdo nunca fica escondido: se algo falhar (ou demorar), libera a capa. */
function failsafe(err) {
  root.classList.add('motion');
  if (err) console.error(err);
}
setTimeout(failsafe, FAILSAFE_MS);

/** O palco 3D só começa depois do `load`, num momento ocioso: o conteúdo vem primeiro. */
function afterLoad(fn) {
  const idle = () => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 200));
  if (document.readyState === 'complete') idle();
  else window.addEventListener('load', idle, { once: true });
}

try {
  const menuButton = document.getElementById('menu-btn');
  const menuPanel = document.getElementById('menu');
  if (menuButton && menuPanel) initMenu(menuButton, menuPanel);
  initTheme();
} catch (err) {
  console.error(err);
}

/** Som: desligado por padrão; a chave fica no rodapé do menu. A confirmação toca a fanfarra (B6). */
let sound = null;
try {
  const soundButton = document.getElementById('sound-toggle');
  if (soundButton) sound = createSound(soundButton, { src: `${import.meta.env.BASE_URL}assets/audio/fanfarra.mp3` });
} catch (err) {
  console.error(err);
}

try {
  const countdown = document.getElementById('countdown');
  if (countdown) {
    mountCountdown(countdown, cfg, {
      onPhase: (phase) => root.classList.toggle('is-closed', phase !== 'before'),
    });
  }
} catch (err) {
  console.error(err);
}

// Inscrição: o formulário grava no Firestore e, no sucesso, a confirmação toma o lugar dele. A inscrição
// fica salva neste aparelho: ao voltar, a pessoa vê a confirmação (ou o "pago"), não o formulário.
try {
  const form = document.getElementById('form');
  const insc = document.getElementById('inscricao');
  const confirmation = document.getElementById('confirmacao');
  if (form && insc && confirmation) {
    const show = (state, options = {}) => {
      showConfirmation(confirmation, state, cfg, {
        sound,
        paid: state.paid,
        onPaid: () => {
          const next = { ...state, paid: true };
          saveState(next);
          show(next, { announce: false });
        },
        onNew: () => {
          clearSaved();
          location.assign('#inscricao');
          location.reload();
        },
        ...options,
      });
      insc.hidden = true;
    };

    const saved = loadSaved();
    if (saved) {
      show(saved, { announce: false });
    } else {
      if (!cfg.DEMO) form.addEventListener('focusin', () => { preloadDb(); loadDeviceId(); }, { once: true });
      mountForm(form, cfg, {
        ...(cfg.DEMO && { save: async () => ({}) }), // demonstração: nada é gravado
        onSuccess: (result) => {
          const state = { record: result.record, id: result.id, paid: false };
          saveState(state);
          show(state);
          confirmation.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
        },
      });
    }
  }
} catch (err) {
  console.error(err);
}

let hero3d = null;
try {
  initMotion({ reducedMotion, onHeroProgress: (p) => hero3d?.setProgress(p) });
  initPointerFx();
} catch (err) {
  failsafe(err);
}

afterLoad(async () => {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;
  const { initHero3D } = await import('./ui/hero3d/index.js');
  hero3d = await initHero3D(canvas, { reducedMotion });
});
