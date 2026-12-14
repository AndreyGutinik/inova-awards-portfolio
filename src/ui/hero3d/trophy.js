// O troféu: montado em código (trophyModel.js), sem arquivo .glb para baixar.
// `model` é o ouro maciço; `wire` são as arestas em linhas finas cor de tinta.
import { buildTrophy } from './trophyModel.js';

export async function loadTrophy() {
  const t = buildTrophy();
  return { model: t.solid, wire: t.lines, materials: t.materials, dispose: t.dispose };
}
