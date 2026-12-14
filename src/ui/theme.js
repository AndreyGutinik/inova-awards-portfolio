// O topo fixo troca de cor com a seção que passa por baixo dele, como no site de referência:
// cada seção diz o seu tema (data-theme="light" | "dark") e o <html> recebe data-header com o
// tema da seção que cruza a linha do topo. O CSS faz o resto.

/**
 * O tema da primeira seção que cruza a linha y (px a partir do alto da janela).
 * @param {Iterable<HTMLElement>} sections
 * @param {number} y
 * @returns {string | null}
 */
export function themeAt(sections, y) {
  for (const el of sections) {
    const r = el.getBoundingClientRect();
    if (r.top <= y && r.bottom > y) return el.dataset.theme ?? null;
  }
  return null;
}

// A seção que o GSAP prende (pin) vai para dentro de um .pin-spacer: ela continua contando.
const topSections = () =>
  document.querySelectorAll('main > section[data-theme], main > .pin-spacer > section[data-theme], body > footer[data-theme]');

/**
 * @param {{ target?: HTMLElement, line?: number, sections?: () => Iterable<HTMLElement> }} [options]
 * @returns {{ update: () => void, destroy: () => void }}
 */
export function initTheme({ target = document.documentElement, line = 40, sections = topSections } = {}) {
  let raf = 0;
  const update = () => {
    raf = 0;
    const theme = themeAt(sections(), line);
    if (theme && target.dataset.header !== theme) target.dataset.header = theme;
  };
  const queue = () => {
    if (!raf) raf = requestAnimationFrame(update);
  };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  update();
  return {
    update,
    destroy() {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
    },
  };
}
