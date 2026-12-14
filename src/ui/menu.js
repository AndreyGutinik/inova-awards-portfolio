// Menu do topo: o botão quadrado abre e fecha o painel de links.
// Acessível pelo teclado: o foco entra no painel ao abrir; Esc fecha e devolve o foco ao botão.

/**
 * @param {HTMLElement} button botão com aria-controls apontando para o painel
 * @param {HTMLElement} panel painel com os links (começa com `hidden`)
 * @param {{ onChange?: (open: boolean) => void }} [options]
 * @returns {{ open: () => void, close: () => void, destroy: () => void }}
 */
export function initMenu(button, panel, { onChange } = {}) {
  let isOpen = false;

  const set = (next, returnFocus = false) => {
    if (next === isOpen) return;
    isOpen = next;
    button.setAttribute('aria-expanded', String(next));
    panel.hidden = !next;
    onChange?.(next);
    if (next) panel.querySelector('a[href], button')?.focus();
    else if (returnFocus) button.focus();
  };

  const onButton = () => set(!isOpen);
  const onKey = (event) => {
    if (event.key === 'Escape' && isOpen) set(false, true);
  };
  const onPanelClick = (event) => {
    if (event.target.closest('a')) set(false);
  };
  // Clique fora do painel e do botão fecha (o foco fica onde a pessoa clicou).
  const onOutside = (event) => {
    if (isOpen && !panel.contains(event.target) && !button.contains(event.target)) set(false);
  };

  button.setAttribute('aria-expanded', 'false');
  panel.hidden = true;
  button.addEventListener('click', onButton);
  document.addEventListener('keydown', onKey);
  document.addEventListener('click', onOutside);
  panel.addEventListener('click', onPanelClick);

  return {
    open: () => set(true),
    close: () => set(false),
    destroy() {
      button.removeEventListener('click', onButton);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onOutside);
      panel.removeEventListener('click', onPanelClick);
    },
  };
}
