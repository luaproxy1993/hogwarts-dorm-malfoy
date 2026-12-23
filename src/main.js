import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import "./dialogue-modal.css";
import { COLORS, DEFAULT_VIEW, ROOM_W, ROOM_D } from "./config.js";
import { createMaterials } from "./materials.js";
import { buildRoom } from "./room.js";
import { makeStarryBackdrop, makeFloatingPlinthGlow } from "./backdrop.js";
import { buildFurniture } from "./furniture.js";
import { setupLighting } from "./lighting.js";
import { makeStarryExterior } from "./exterior.js";
import { makeWindowPortal, createPortalTarget, renderExteriorToPortal } from "./portal.js";
import { createAtmosphere, wrapGtaoHideNoAO } from "./atmosphere.js";
import { makeNpc, whenNpcReady } from "./npc.js";
import { createMalfoyDialogue } from "./dialogue-modal.js";
import { mountLofiPlayer } from "./music.js";

const canvas = document.createElement("canvas");
canvas.id = "dorm-canvas";
canvas.setAttribute("role", "img");
canvas.setAttribute("aria-label", "霍格沃茨星空月夜豪华宿舍 3D 场景");
document.body.appendChild(canvas);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  stencil: true,
  powerPreference: "high-performance",
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.16;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.5, 120);
function applyCamera(w, h) {
  const { target, azimuth, elevation, distance, frustum } = DEFAULT_VIEW;
  const aspect = Math.max(0.25, w / Math.max(1, h));
  // Ensure the full cutaway dorm width fits cleanly on narrow/portrait mobile screens
  const minWorldWidth = 8.6;
  const effectiveFrustum = Math.max(frustum, minWorldWidth / aspect);
  camera.left = (-effectiveFrustum * aspect) / 2;
  camera.right = (effectiveFrustum * aspect) / 2;
  camera.top = effectiveFrustum / 2;
  camera.bottom = -effectiveFrustum / 2;
  camera.position.set(
    target[0] + distance * Math.cos(elevation) * Math.sin(azimuth),
    target[1] + distance * Math.sin(elevation),
    target[2] + distance * Math.cos(elevation) * Math.cos(azimuth),
  );
  camera.lookAt(target[0], target[1], target[2]);
  camera.updateProjectionMatrix();
}
applyCamera(window.innerWidth, window.innerHeight);

// Scene assembly
const scene = new THREE.Scene();
scene.background = new THREE.Color(COLORS.bg);

const mats = createMaterials();
const room = buildRoom(mats);
scene.add(room);

const furniture = buildFurniture(mats);
scene.add(furniture);

const backdrop = makeStarryBackdrop();
scene.add(backdrop);

const plinthGlow = makeFloatingPlinthGlow();
scene.add(plinthGlow);

const lights = setupLighting(scene);

const exterior = makeStarryExterior();
const portalRT = createPortalTarget(1024, 1120);
const portal = makeWindowPortal(portalRT);
scene.add(portal);

const atmosphere = createAtmosphere({ dir: lights.dir, winCenter: lights.winCenter });
scene.add(atmosphere);

const npc = makeNpc({ azimuth: DEFAULT_VIEW.azimuth });
scene.add(npc);

// Postprocessing: GTAO + warm/starlight UnrealBloom + subtle romantic vignette + OutputPass
const rt = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
  type: THREE.HalfFloatType,
  samples: 4,
  stencilBuffer: true,
  depthBuffer: true,
});
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(renderer.getPixelRatio());
composer.setSize(window.innerWidth, window.innerHeight);
composer.addPass(new RenderPass(scene, camera));

const pr = renderer.getPixelRatio();
const gtao = new GTAOPass(scene, camera, window.innerWidth * pr, window.innerHeight * pr);
gtao.output = GTAOPass.OUTPUT.Default;
gtao.blendIntensity = 0.72;
gtao.updateGtaoMaterial({
  radius: 0.32,
  distanceExponent: 1.4,
  thickness: 0.9,
  scale: 1.05,
  samples: 16,
  distanceFallOff: 1.0,
  screenSpaceRadius: false,
});
gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 16 });
wrapGtaoHideNoAO(gtao, scene);
composer.addPass(gtao);

const bloom = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.34, // subtle warm candle + moonlight glow
  0.52,
  0.88,
);
composer.addPass(bloom);

const grade = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null },
    vig: { value: 0.24 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float vig;
    varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = (vUv - 0.5) * vec2(1.22, 1.0);
      float v = 1.0 - vig * smoothstep(0.30, 0.92, length(d));
      gl_FragColor = vec4(c.rgb * v, c.a);
    }
  `,
});
composer.addPass(grade);
composer.addPass(new OutputPass());

// UI: hover tooltip, discreet Lofi player, discreet summon pill, & Digital Human Dialogue Viewport
const tooltip = document.createElement("div");
tooltip.id = "npc-tooltip";
tooltip.textContent = "点击与马尔福大小姐对话";
document.body.appendChild(tooltip);

const bottomHud = document.createElement("div");
bottomHud.id = "bottom-hud";
document.body.appendChild(bottomHud);

mountLofiPlayer(bottomHud);

const summonBtn = document.createElement("button");
summonBtn.id = "summon-btn";
summonBtn.type = "button";
summonBtn.innerHTML = '<span class="dot"></span><span>唤出马尔福大小姐</span>';
bottomHud.appendChild(summonBtn);

let lastT = 0;
let npcHover = false;
const dialogue = createMalfoyDialogue({
  onOpen() {
    setHover(false);
    npc.userData.setPaused(true, lastT);
  },
  onClose() {
    npc.userData.setPaused(false, lastT);
  },
});

summonBtn.addEventListener("click", () => dialogue.open());

const pointer = new THREE.Vector2();
const raycaster = new THREE.Raycaster();

function hitNpc(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  pointer.set(
    ((clientX - rect.left) / rect.width) * 2 - 1,
    -(((clientY - rect.top) / rect.height) * 2 - 1),
  );
  raycaster.setFromCamera(pointer, camera);
  scene.updateMatrixWorld();
  return npc.userData.hitTest(raycaster.ray);
}

function setHover(on) {
  if (on === npcHover) return;
  npcHover = on;
  npc.userData.setHover(on);
  canvas.style.cursor = on ? "pointer" : "";
  tooltip.classList.toggle("on", on);
}

let tapStart = null;
canvas.addEventListener("pointerdown", (e) => {
  if (dialogue.isOpen) return;
  tapStart = { x: e.clientX, y: e.clientY };
});
canvas.addEventListener("pointermove", (e) => {
  if (dialogue.isOpen || e.pointerType === "touch") return;
  setHover(hitNpc(e.clientX, e.clientY));
});
canvas.addEventListener("pointerleave", () => setHover(false));
canvas.addEventListener("pointerup", (e) => {
  if (dialogue.isOpen || !tapStart) return;
  const dist = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y);
  tapStart = null;
  if (dist < 14 && hitNpc(e.clientX, e.clientY)) {
    dialogue.open();
  }
});

// Resize handling
window.addEventListener("resize", () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  applyCamera(w, h);
  composer.setSize(w, h);
  backdrop.userData.resize(w, h);
  // portalRT keeps fixed 1024x1120 dedicated window resolution
});


const t0 = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const t = (now - t0) / 1000;
  lastT = t;

  backdrop.userData.update(t);
  furniture.userData.update(t);
  lights.update(t);
  exterior.update(t);
  atmosphere.userData.update(t);
  npc.userData.update(t, camera);

  if (npcHover && !dialogue.isOpen) {
    const sp = npc.userData.getScreenPos(camera, canvas, 1.82);
    tooltip.style.left = sp.x + "px";
    tooltip.style.top = sp.y + "px";
  }

  renderExteriorToPortal(renderer, portalRT, exterior);
  composer.render();
}

whenNpcReady().then(() => {
  window.__dorm = {
    getNpcScreenPos: () => npc.userData.getScreenPos(camera, canvas, 0.92),
    dialogue,
    npc,
  };
  requestAnimationFrame(animate);
});
