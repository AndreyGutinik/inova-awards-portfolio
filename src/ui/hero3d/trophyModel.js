// O troféu do Inova Awards, modelado em código a partir das imagens de /Trophy:
// base preta quadrada, anel dourado, um leque de 28 lâminas abrindo em cone (alturas em onda,
// mais altas na frente) e um disco inclinado no topo. Altura 1, base em y = 0, frente para +z.
// Sai em dois grupos: `solid` (ouro maciço) e `lines` (as arestas em linhas finas cor de tinta).
import {
  Group, Mesh, LineSegments, BufferGeometry, Float32BufferAttribute, EdgesGeometry,
  BoxGeometry, CylinderGeometry, TorusGeometry, Matrix4, Euler, Vector3, Box3,
  MeshPhysicalMaterial, LineBasicMaterial, DoubleSide,
} from 'three';

const TAU = Math.PI * 2;
const H_MIN = 0.42;
const H_SPAN = 0.2;
const LEAN_MIN = 0.18;
const LEAN_SPAN = 0.14;
const WIDTH = 0.08;

/**
 * Lâminas do leque: ângulo em volta do eixo (0 = +x, π/2 = frente), altura (fração da altura total),
 * inclinação para fora (rad) e largura radial.
 */
export function bladeLayout({ count = 28 } = {}) {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i * TAU) / count;
    const wave = (0.5 + 0.5 * Math.sin(angle)) ** 1.6; // 1 na frente, 0 atrás
    return { angle, height: H_MIN + H_SPAN * wave, lean: LEAN_MIN + LEAN_SPAN * wave, width: WIDTH };
  });
}

// Junta geometrias (sem índice) num único buffer: menos chamadas de desenho.
function merge(geos, withNormal = true) {
  const pos = [];
  const nor = [];
  for (const g of geos) {
    const flat = g.index ? g.toNonIndexed() : g;
    pos.push(...flat.attributes.position.array);
    if (withNormal) nor.push(...flat.attributes.normal.array);
    if (flat !== g) flat.dispose();
    g.dispose();
  }
  const out = new BufferGeometry();
  out.setAttribute('position', new Float32BufferAttribute(pos, 3));
  if (withNormal) out.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  return out;
}

// Normais por face (arestas vivas), para a base e as lâminas.
function faceted(g) {
  const flat = g.toNonIndexed();
  g.dispose();
  flat.deleteAttribute('normal');
  flat.computeVertexNormals();
  return flat;
}

function bladeGeometries() {
  const R = 0.07; // raio onde as lâminas nascem
  const Y = 0.24; // altura onde nascem (logo acima do anel)
  const T = 0.032; // espessura (lâminas grossas, como nas imagens)
  return bladeLayout().map(({ angle, height, lean, width }) => {
    const g = new BoxGeometry(width, height, T);
    g.translate(width / 2, height / 2, 0); // borda interna em x = 0, pé em y = 0
    const m = new Matrix4()
      .makeTranslation(Math.cos(angle) * R, Y, Math.sin(angle) * R)
      .multiply(new Matrix4().makeRotationFromEuler(new Euler(0, -angle, -lean, 'YXZ')));
    g.applyMatrix4(m);
    return g;
  });
}

/**
 * @returns {{ solid: Group, lines: Group, materials: object, dispose(): void }}
 */
export function buildTrophy() {
  // Base preta em dois degraus: chapa fina (0,36) e um tronco de pirâmide quadrado (0,32 → 0,27).
  const square = (top, bottom, h, y) =>
    faceted(new CylinderGeometry(top / Math.SQRT2, bottom / Math.SQRT2, h, 4, 1).rotateY(Math.PI / 4).translate(0, y + h / 2, 0));
  const baseParts = [square(0.36, 0.36, 0.04, 0), square(0.27, 0.32, 0.15, 0.04)];
  const ring = new TorusGeometry(0.11, 0.018, 8, 64).rotateX(Math.PI / 2).translate(0, 0.205, 0);
  const neck = new CylinderGeometry(0.1, 0.1, 0.06, 48).translate(0, 0.22, 0);
  // Miolo em cone por dentro do leque, para não se ver através das lâminas.
  const core = new CylinderGeometry(0.16, 0.08, 0.58, 48).translate(0, 0.53, 0);
  const disc = new CylinderGeometry(0.18, 0.18, 0.075, 64)
    .rotateX(0.32) // inclina o tampo para a frente
    .translate(0, 0.84, 0.02);
  const blades = bladeGeometries().map(faceted);
  const goldParts = [ring, neck, core, disc, ...blades];

  const edgeGeo = merge([...baseParts, ...goldParts].map((g) => new EdgesGeometry(g, 20)), false);
  const baseGeo = merge(baseParts);
  const goldGeo = merge(goldParts);

  const gold = new MeshPhysicalMaterial({
    color: '#f0b43c', metalness: 1, roughness: 0.26, clearcoat: 0.3, clearcoatRoughness: 0.15,
    side: DoubleSide, // o miolo aberto aparece por dentro
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, // as linhas ganham da face
  });
  const black = new MeshPhysicalMaterial({
    color: '#121212', metalness: 0, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
  });
  // Linhas cor de tinta: no papel creme da capa o troféu aparece desenhado, como um esboço.
  const line = new LineBasicMaterial({ color: '#1f1b14', transparent: true, opacity: 0.72, depthWrite: false });

  const solid = new Group();
  solid.add(new Mesh(baseGeo, black), new Mesh(goldGeo, gold));
  const lines = new Group();
  lines.add(new LineSegments(edgeGeo, line));

  // Altura exatamente 1, pé em y = 0, centrado no eixo.
  const box = new Box3().setFromObject(solid);
  const size = box.getSize(new Vector3());
  const k = 1 / size.y;
  for (const g of [solid, lines]) {
    g.scale.setScalar(k);
    g.position.set(-(box.min.x + size.x / 2) * k, -box.min.y * k, -(box.min.z + size.z / 2) * k);
  }

  return {
    solid,
    lines,
    /** Materiais, para a capa aplicar a máscara de revelação (A3). */
    materials: { gold, black, line },
    dispose() {
      for (const g of [baseGeo, goldGeo, edgeGeo]) g.dispose();
      gold.dispose();
      black.dispose();
      line.dispose();
    },
  };
}
