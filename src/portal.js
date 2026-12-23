import * as THREE from "three";
import { PLATFORM_H, WALL_T, WIN } from "./config.js";

/** Pointed Gothic arch Shape centered at (0, 0) matching WIN.width x WIN.height. */
export function makeGothicArchShape(w, h, archH) {
  const hw = w / 2;
  const hh = h / 2;
  const springY = hh - archH;
  const s = new THREE.Shape();
  s.moveTo(-hw, -hh);
  s.lineTo(hw, -hh);
  s.lineTo(hw, springY);
  s.quadraticCurveTo(hw * 0.92, springY + archH * 0.68, 0, hh);
  s.quadraticCurveTo(-hw * 0.92, springY + archH * 0.68, -hw, springY);
  s.closePath();
  return s;
}

/**
 * Arched Gothic window portal plane sampling the dedicated 3D perspective exterior
 * RenderTarget in local window UVs, with a subtle photographic depth-of-field bokeh
 * blur (while keeping the Gothic stone frame & leaded mullions razor-sharp in front!).
 */
export function makeWindowPortal(portalRT) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      tPortal: { value: portalRT.texture },
      uTexel: { value: new THREE.Vector2(1 / portalRT.width, 1 / portalRT.height) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tPortal;
      uniform vec2 uTexel;
      varying vec2 vUv;

      void main() {
        // Tasteful photographic depth-of-field blur (softer in distant sky/castle, slightly crisper at bottom)
        float blurR = mix(0.95, 1.85, smoothstep(0.08, 0.72, vUv.y));
        vec2 off = uTexel * blurR;

        vec4 c = texture2D(tPortal, vUv) * 0.28;
        c += texture2D(tPortal, vUv + vec2( off.x,  0.0)) * 0.10;
        c += texture2D(tPortal, vUv + vec2(-off.x,  0.0)) * 0.10;
        c += texture2D(tPortal, vUv + vec2( 0.0,  off.y)) * 0.10;
        c += texture2D(tPortal, vUv + vec2( 0.0, -off.y)) * 0.10;
        c += texture2D(tPortal, vUv + vec2( off.x,  off.y) * 0.75) * 0.08;
        c += texture2D(tPortal, vUv + vec2(-off.x,  off.y) * 0.75) * 0.08;
        c += texture2D(tPortal, vUv + vec2( off.x, -off.y) * 0.75) * 0.08;
        c += texture2D(tPortal, vUv + vec2(-off.x, -off.y) * 0.75) * 0.08;

        // Subtle atmospheric window-glass depth vignette around the stone embrasure
        vec2 d = (vUv - 0.5) * vec2(1.4, 1.2);
        float edgeShade = 1.0 - 0.16 * smoothstep(0.45, 0.95, length(d));

        // Faint cool moonlight glass sheen
        float sheen = 0.025 * smoothstep(0.2, 0.9, vUv.x * 0.5 + vUv.y * 0.7);
        vec3 col = c.rgb * edgeShade + vec3(0.55, 0.72, 1.0) * sheen;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    toneMapped: true,
    depthWrite: true,
    depthTest: true,
  });
  mat.userData.keepMaterial = true;

  const shape = makeGothicArchShape(WIN.width * 1.01, WIN.height * 1.01, WIN.archHeight);
  const geo = new THREE.ShapeGeometry(shape, 28);
  // Normalize UVs cleanly to [0..1] across the arched window opening
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / WIN.width + 0.5, pos.getY(i) / WIN.height + 0.5);
  }

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(
    WIN.cx,
    PLATFORM_H + WIN.sill + WIN.height * 0.5,
    -WALL_T - 0.03,
  );
  mesh.name = "windowPortal";
  mesh.userData.noAO = true;
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return mesh;
}

export function createPortalTarget(w = 1024, h = 1120) {
  const rt = new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
  });
  rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
  return rt;
}

export function renderExteriorToPortal(renderer, portalRT, exterior) {
  const prevTM = renderer.toneMapping;
  const prevTarget = renderer.getRenderTarget();
  const prevAuto = renderer.autoClear;
  const prevShadow = renderer.shadowMap.autoUpdate;

  renderer.toneMapping = THREE.NoToneMapping;
  renderer.autoClear = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(portalRT);
  renderer.render(exterior.scene, exterior.camera);

  renderer.setRenderTarget(prevTarget);
  renderer.toneMapping = prevTM;
  renderer.autoClear = prevAuto;
  renderer.shadowMap.autoUpdate = prevShadow;
}
