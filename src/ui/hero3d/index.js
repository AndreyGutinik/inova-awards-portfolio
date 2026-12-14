// Capa 3D: o troféu desenhado em linhas cor de tinta sobre o papel creme, que vira ouro onde o mouse,
// o dedo ou o passeio automático passa. Entra todo em ouro (como o pôster) e o ouro encolhe até o
// círculo. Só baixa o three quando há WebGL2 e o visitante não pediu movimento reduzido; em qualquer
// outro caso o pôster (#hero-fallback, troféu em ouro) fica na tela e esta função devolve null.
import { maxPixelRatio, dprLevels, createGovernor, hasWebGL2 } from './quality.js';
import { revealTarget, introRadius } from './reveal.js';

const SPIN = 0.15; // rad/s
const TILT = (6 * Math.PI) / 180; // o mouse gira a câmera até 6°
const START_ANGLE = 0.35;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export async function initHero3D(canvas, { reducedMotion }) {
  if (!canvas || reducedMotion || !hasWebGL2()) return null;
  const stageEl = canvas.parentElement;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const levels = dprLevels(maxPixelRatio({ dpr: window.devicePixelRatio, coarse }));

  let stage;
  let trophy;
  try {
    const [{ createStage }, { loadTrophy }] = await Promise.all([import('./stage.js'), import('./trophy.js')]);
    stage = createStage(canvas, { pixelRatio: levels[0] });
    trophy = await loadTrophy();
  } catch (err) {
    stage?.dispose();
    console.warn('[hero3d] palco indisponível; o pôster fica na tela.', err);
    return null;
  }
  stage.useReveal(trophy.materials);
  trophy.model.traverse((o) => { o.renderOrder = 1; });
  trophy.wire.traverse((o) => { o.renderOrder = 2; });
  stage.pivot.add(trophy.model, trophy.wire);

  const governor = createGovernor({ levels: levels.length });
  let dprIndex = 0;
  let width = 1;
  let height = 1;
  let rect = canvas.getBoundingClientRect();
  const measure = () => {
    rect = canvas.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    stage.resize(width, height);
  };
  measure();

  const view = { yaw: 0, pitch: 0, progress: 0 };
  const goal = { yaw: 0, pitch: 0, progress: 0 };
  let reveal = null; // estado da mola da máscara
  let pointer = null; // posição no canvas, em px CSS
  let lastMoveAt = null;
  let clock = 0;
  let last = performance.now();
  let raf = 0;
  let alive = true;
  let onScreen = true;
  let tabVisible = !document.hidden;
  let shown = false;
  let liveAt = null; // quando o canvas assumiu o lugar do pôster (começa a entrada do ouro)

  function schedule() {
    if (!raf && alive && onScreen && tabVisible) raf = requestAnimationFrame(frame);
  }

  function frame() {
    raf = 0;
    if (!alive) return;
    const now = performance.now();
    const dt = now - last;
    last = now;
    const step = Math.min(dt, 100) / 1000;
    clock += step;

    const next = governor.sample(dt);
    if (next !== dprIndex) {
      dprIndex = next;
      stage.setPixelRatio(levels[next], width, height);
    }

    const ease = 1 - Math.exp(-step * 4);
    view.yaw += (goal.yaw - view.yaw) * ease;
    view.pitch += (goal.pitch - view.pitch) * ease;
    view.progress += (goal.progress - view.progress) * (1 - Math.exp(-step * 8));

    const r = revealTarget(reveal, { now, pointer, lastMoveAt, coarse, w: width, h: height });
    reveal = r.state;
    stage.setReveal({ x: r.x, y: r.y, r: introRadius({ now, start: liveAt, r: r.r, w: width, h: height }) });

    stage.pivot.rotation.y = START_ANGLE + clock * SPIN + view.progress * 0.9;
    stage.setView(view);
    stage.render();
    if (!shown) {
      shown = true;
      liveAt = now;
      stageEl.classList.add('is-live');
    }
    schedule();
  }

  // Ponteiro (mouse ou dedo) sobre o canvas alimenta a máscara; fora dele, ela passeia.
  const track = (x, y) => {
    const px = x - rect.left;
    const py = y - rect.top;
    const inside = px >= 0 && py >= 0 && px <= rect.width && py <= rect.height;
    pointer = inside ? { x: px, y: py } : null;
    if (inside) lastMoveAt = performance.now();
  };
  const onPointer = (e) => {
    track(e.clientX, e.clientY);
    if (e.pointerType === 'mouse') {
      goal.yaw = ((e.clientX / window.innerWidth) * 2 - 1) * TILT;
      goal.pitch = -((e.clientY / window.innerHeight) * 2 - 1) * TILT;
    }
  };
  const onTouch = (e) => {
    const t = e.touches[0];
    if (t) track(t.clientX, t.clientY);
  };
  const onScroll = () => {
    rect = canvas.getBoundingClientRect();
  };
  const onVisibility = () => {
    tabVisible = !document.hidden;
    last = performance.now();
    schedule();
  };
  const onLost = (e) => {
    e.preventDefault();
    teardown();
  };

  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('pointerdown', onPointer, { passive: true });
  window.addEventListener('touchmove', onTouch, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  canvas.addEventListener('webglcontextlost', onLost);
  const resizeObs = new ResizeObserver(() => {
    measure();
    schedule();
  });
  resizeObs.observe(canvas);
  const viewObs = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    last = performance.now();
    schedule();
  });
  viewObs.observe(canvas);

  function teardown() {
    if (!alive) return;
    alive = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    resizeObs.disconnect();
    viewObs.disconnect();
    window.removeEventListener('pointermove', onPointer);
    window.removeEventListener('pointerdown', onPointer);
    window.removeEventListener('touchmove', onTouch);
    window.removeEventListener('scroll', onScroll);
    document.removeEventListener('visibilitychange', onVisibility);
    canvas.removeEventListener('webglcontextlost', onLost);
    stageEl.classList.remove('is-live');
    trophy.dispose();
    stage.dispose();
  }

  schedule();
  return {
    setProgress(p) {
      goal.progress = clamp(p, 0, 1);
      schedule();
    },
    dispose: teardown,
  };
}
