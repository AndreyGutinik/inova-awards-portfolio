// O palco v2: renderizador transparente sobre o papel creme da capa, um holofote suave e uma sombra
// elíptica no chão. O troféu entra no `pivot` duas vezes (ouro e linhas); uma máscara circular
// em espaço de tela (`setReveal`) mostra o ouro só onde o ponteiro, o dedo ou o passeio está.
import {
  WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator, SpotLight, DirectionalLight,
  Group, Mesh, PlaneGeometry, ShaderMaterial, NormalBlending, Vector2, Vector3, MathUtils,
  NeutralToneMapping, SRGBColorSpace,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/** Recorte fixo em volta do troféu (unidades do troféu, que mede 1 de altura). O pôster usa a mesma proporção. */
export const FRAME = { cy: 0.52, w: 0.7, h: 1.4 };
const FOV = 28;
const ELEVATION = MathUtils.degToRad(4);
const ENV = 1.8; // no papel claro o ouro precisa de reflexo forte para não parecer mostarda
const SPOT = 22;
const RIM = 1.1;

const APEX = new Vector3(0.4, 2.6, 1.2);
const AIM = new Vector3(0, 0.45, 0);
const SHADOW = [0.051, 0.047, 0.039]; // tinta (#0d0c0a)
const VIEW = new Vector2(1, 1); // tamanho do buffer de desenho, para o brilho sumir antes da borda do canvas

// Máscara compartilhada: (x, y, r) em pixels de tela, origem embaixo à esquerda (como gl_FragCoord).
// Borda recortada (3 px de suavização, só para não serrilhar): o ouro aparece como um recorte limpo
// dentro do desenho, não como uma mancha borrada.
const REVEAL = { uReveal: { value: new Vector3(-1e4, -1e4, 1) }, uDpr: { value: 1 } };
const MASK = /* glsl */ `
  uniform vec3 uReveal;
  uniform float uDpr;
  float revealMask() {
    float d = distance(gl_FragCoord.xy / uDpr, uReveal.xy);
    return 1.0 - smoothstep(uReveal.z - 1.5, uReveal.z + 1.5, d);
  }`;

/** Ouro e base: o ouro só aparece dentro do círculo. Fora dele o troféu vira uma silhueta na cor
 *  do papel da capa (#f4f0e6, em sRGB, já depois do tom), que esconde as linhas de contorno atrás
 *  e deixa o desenho em linhas legível, como um esboço. */
const PAPER = 'vec3(0.957, 0.941, 0.902)';
function maskSolid(material) {
  material.transparent = false;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, REVEAL);
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${MASK}\nvoid main() {`)
      .replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>\n  gl_FragColor.rgb = mix(${PAPER}, gl_FragColor.rgb, revealMask());`,
      );
  };
  material.needsUpdate = true;
}

/** Linhas: sempre visíveis, mais fortes fora do círculo. */
function maskLines(material) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, REVEAL);
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${MASK}\nvoid main() {`)
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragColor.a *= mix(1.0, 0.3, revealMask());');
  };
  material.needsUpdate = true;
}

/** Sombra de contato: uma elipse escura e macia sob a base, que some antes da borda do canvas. */
function makeShadow() {
  const geo = new PlaneGeometry(1.6, 1.6);
  geo.rotateX(-Math.PI / 2);
  const mat = new ShaderMaterial({
    uniforms: { uColor: { value: new Vector3(...SHADOW) }, uView: { value: VIEW } },
    vertexShader: /* glsl */ `
      varying vec2 vP;
      void main() {
        vP = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec2 uView;
      varying vec2 vP;
      void main() {
        vec2 uv = gl_FragCoord.xy / uView;
        float edge = smoothstep(0.0, 0.18, uv.x) * smoothstep(0.0, 0.18, 1.0 - uv.x) * smoothstep(0.0, 0.12, uv.y);
        float r = length(vP / vec2(0.36, 0.26));
        gl_FragColor = vec4(uColor, exp(-r * r * 2.4) * 0.16 * edge);
      }`,
    transparent: true,
    depthWrite: false,
    blending: NormalBlending,
  });
  const shadow = new Mesh(geo, mat);
  shadow.position.y = 0.001;
  shadow.renderOrder = 0;
  return shadow;
}

export function createStage(canvas, { pixelRatio }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.outputColorSpace = SRGBColorSpace;
  REVEAL.uDpr.value = pixelRatio;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envMap = pmrem.fromScene(room, 0.04).texture;
  room.dispose?.();
  pmrem.dispose();
  scene.environment = envMap;
  scene.environmentIntensity = ENV;

  const camera = new PerspectiveCamera(FOV, 1, 0.05, 40);

  const spot = new SpotLight('#ffe2b0', SPOT, 8, 0.5, 0.9, 1.4);
  spot.position.copy(APEX);
  spot.target.position.copy(AIM);
  const rim = new DirectionalLight('#fff3dc', RIM);
  rim.position.set(-1.5, 0.8, -1.5);
  scene.add(spot, spot.target, rim);

  const pivot = new Group();
  const shadow = makeShadow();
  scene.add(pivot, shadow);

  let aspect = 1;
  let cssHeight = 1;
  const target = new Vector3();

  return {
    renderer,
    scene,
    camera,
    pivot,
    /** Liga a máscara nos materiais do troféu (buildTrophy().materials). */
    useReveal({ gold, black, line }) {
      maskSolid(gold);
      maskSolid(black);
      maskLines(line);
    },
    /** Círculo de revelação em pixels CSS do canvas (origem no alto à esquerda). */
    setReveal({ x, y, r }) {
      REVEAL.uReveal.value.set(x, cssHeight - y, Math.max(r, 1));
    },
    /** Câmera: yaw/pitch em radianos (ponteiro), progress 0..1 (rolagem da capa aproxima). */
    setView({ yaw = 0, pitch = 0, progress = 0 }) {
      const tan = Math.tan(MathUtils.degToRad(FOV / 2));
      const fit = Math.max(FRAME.h / 2 / tan, FRAME.w / 2 / (tan * aspect));
      const d = fit * (1 - 0.22 * progress);
      const el = ELEVATION + pitch;
      target.set(0, FRAME.cy + 0.1 * progress, 0);
      camera.position.set(
        target.x + d * Math.sin(yaw) * Math.cos(el),
        target.y + d * Math.sin(el),
        target.z + d * Math.cos(yaw) * Math.cos(el),
      );
      camera.lookAt(target);
    },
    resize(width, height) {
      aspect = width / Math.max(height, 1);
      cssHeight = height;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      renderer.getDrawingBufferSize(VIEW);
    },
    setPixelRatio(ratio, width, height) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      renderer.getDrawingBufferSize(VIEW);
      REVEAL.uDpr.value = ratio;
    },
    render() {
      renderer.render(scene, camera);
    },
    dispose() {
      shadow.geometry.dispose();
      shadow.material.dispose();
      envMap.dispose();
      renderer.dispose();
    },
  };
}
