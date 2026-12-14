// Som: desligado por padrão. O botão da barra liga e toca a fanfarra (o clique
// é o gesto que o navegador exige para tocar áudio).

export function createSound(button, { src }) {
  let audio = null;
  let on = false;

  const load = () => {
    audio ??= new Audio(src);
    audio.volume = 0.8;
    return audio;
  };

  function fanfare() {
    if (!on) return;
    const a = load();
    a.currentTime = 0;
    // Áudio é enfeite: se o navegador recusar, a página segue em silêncio.
    a.play().catch(() => {});
  }

  function set(next) {
    on = next;
    button.setAttribute('aria-pressed', String(on));
    if (on) fanfare();
    else audio?.pause();
  }

  button.hidden = false;
  button.addEventListener('click', () => set(!on));

  return {
    get on() {
      return on;
    },
    toggle: () => set(!on),
    fanfare,
  };
}
