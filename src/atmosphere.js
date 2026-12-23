import * as THREE from "three";
import { PLATFORM_H, ROOM_W, ROOM_D } from "./config.js";

/**
 * Volumetric silver-blue moonlight shafts slanting through the Gothic arched window
 * + gentle floating golden dust motes drifting across the warm dorm.
 */
export function createAtmosphere({ dir, winCenter }) {
  const group = new THREE.Group();
  group.name = "atmosphere";

  // 1. Soft volumetric silver-blue moonlight shafts (userData.noAO = true)
  const shafts = new THREE.Group();
  shafts.name = "moonlightShafts";
  const shaftMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0x9ec4ff) },
      uOpacity: { value: 0.052 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        float edge = pow(abs(dot(vNormalV, vViewDir)), 1.35);
        float fadeLen = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
        float a = edge * fadeLen * uOpacity;
        gl_FragColor = vec4(uColor, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  // Steeper downward slant so moonlight pools softly over the Gothic window sill & study desk only
  const beamDir = new THREE.Vector3(dir.x * 0.75, -0.76, dir.z * 0.55).normalize();
  const up = new THREE.Vector3(0, 1, 0);
  const quat = new THREE.Quaternion().setFromUnitVectors(up, beamDir.clone().negate());

  for (const [ox, oy, rTop, rBot, len] of [
    [-0.32, 0.06, 0.26, 0.52, 1.55],
    [0.18, 0.14, 0.30, 0.58, 1.65],
  ]) {
    const geo = new THREE.CylinderGeometry(rTop, rBot, len, 16, 1, true);
    const m = new THREE.Mesh(geo, shaftMat);
    m.quaternion.copy(quat);
    m.position.copy(winCenter).add(new THREE.Vector3(ox, oy, 0.05)).addScaledVector(beamDir, len * 0.46);
    m.userData.noAO = true;
    shafts.add(m);
  }
  group.add(shafts);

  // 2. Floating golden dust motes drifting across the warm dorm
  const count = 64;
  const basePos = new Float32Array(count * 3);
  const pos = new Float32Array(count * 3);
  const phase = new Float32Array(count);
  let s = 909;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    basePos[i * 3 + 0] = 0.5 + rnd() * (ROOM_W - 1.0);
    basePos[i * 3 + 1] = PLATFORM_H + 0.35 + rnd() * 2.15;
    basePos[i * 3 + 2] = 0.45 + rnd() * (ROOM_D - 0.9);
    pos[i * 3 + 0] = basePos[i * 3 + 0];
    pos[i * 3 + 1] = basePos[i * 3 + 1];
    pos[i * 3 + 2] = basePos[i * 3 + 2];
    phase[i] = rnd() * Math.PI * 2;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  dustGeo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));

  const dustMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      attribute float aPhase;
      uniform float uTime;
      varying float vAlpha;
      void main() {
        vAlpha = 0.22 + 0.36 * (0.5 + 0.5 * sin(uTime * 1.4 + aPhase));
        gl_PointSize = 2.6 + 1.4 * sin(uTime * 0.9 + aPhase);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float glow = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(1.0, 0.88, 0.62, glow * vAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  dust.userData.noAO = true;
  group.add(dust);

  group.userData.update = (t) => {
    dustMat.uniforms.uTime.value = t;
    const p = dustGeo.attributes.position.array;
    for (let i = 0; i < count; i++) {
      const ph = phase[i];
      p[i * 3 + 0] = basePos[i * 3 + 0] + Math.sin(t * 0.28 + ph) * 0.14;
      p[i * 3 + 1] = basePos[i * 3 + 1] + Math.sin(t * 0.22 + ph * 1.3) * 0.1;
      p[i * 3 + 2] = basePos[i * 3 + 2] + Math.cos(t * 0.25 + ph * 0.8) * 0.12;
    }
    dustGeo.attributes.position.needsUpdate = true;
  };

  return group;
}

/** Hide userData.noAO objects during GTAOPass depth/normal capture so beams/sprites never halo. */
export function wrapGtaoHideNoAO(gtaoPass, scene) {
  const orig = gtaoPass.render.bind(gtaoPass);
  gtaoPass.render = function (renderer, writeBuffer, readBuffer, deltaTime, maskActive) {
    const hidden = [];
    scene.traverse((o) => {
      if (o.userData?.noAO && o.visible) {
        hidden.push(o);
        o.visible = false;
      }
    });
    try {
      orig(renderer, writeBuffer, readBuffer, deltaTime, maskActive);
    } finally {
      for (const o of hidden) o.visible = true;
    }
  };
}
