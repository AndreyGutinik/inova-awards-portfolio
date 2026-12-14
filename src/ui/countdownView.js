// Contagem do hero: números finos, atualiza a cada segundo e avisa a mudança
// de fase (antes → no dia → depois) para a página fechar as inscrições.
import { getPhase, splitRemaining } from '../lib/countdown.js';

const pad = (n) => String(n).padStart(2, '0');

function remainingText(ms) {
  const { d, h, m, s } = splitRemaining(ms);
  const clock = `${pad(h)}:${pad(m)}:${pad(s)}`;
  if (d === 0) return `Faltam ${clock}`;
  return `Faltam ${d} ${d === 1 ? 'dia' : 'dias'} · ${clock}`;
}

const PHASE_TEXT = { live: 'A noite chegou.', after: 'Obrigado por fazer parte.' };

/** O texto com cada ":" num span próprio, para o CSS dar respiro aos dois-pontos do relógio. */
function withSeparators(doc, text) {
  return text.split(':').flatMap((part, i) => {
    if (i === 0) return [part];
    const sep = doc.createElement('span');
    sep.className = 'countdown__sep';
    sep.textContent = ':';
    return [sep, part];
  });
}

export function mountCountdown(el, cfg, { onPhase } = {}) {
  let phase = null;
  let timer = 0;

  function render() {
    const now = new Date();
    const next = getPhase(now, cfg.eventDate, cfg.DURACAO_HORAS);
    if (next !== phase) {
      phase = next;
      onPhase?.(phase);
    }
    const text = phase === 'before' ? remainingText(cfg.eventDate - now) : PHASE_TEXT[phase];
    el.replaceChildren(...withSeparators(el.ownerDocument, text));
    if (phase === 'after') clearInterval(timer);
  }

  el.hidden = false;
  render();
  if (phase === 'after') return;
  // Alinha a troca com a virada do segundo do relógio.
  setTimeout(() => {
    render();
    timer = setInterval(render, 1000);
  }, 1000 - (Date.now() % 1000));
}
