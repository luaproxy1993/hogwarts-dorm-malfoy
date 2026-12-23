import * as THREE from "three";
import { ROOM_W, ROOM_D } from "./config.js";

/**
 * Full-screen Hogwarts Starry-Night & Celestial Astrolabe Backdrop.
 * Rendered at renderOrder -1000 (depthWrite/depthTest false, userData.noAO = true)
 * in linear half-float space so it composites seamlessly behind the 3D cutaway dorm
 * with zero 8-bit banding and zero interference with GTAO or Bloom.
 */
export function makeStarryBackdrop() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAspect: { value: window.innerWidth / Math.max(1, window.innerHeight) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.9999, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uAspect;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = m * p * 2.03;
          a *= 0.5;
        }
        return v;
      }

      // Thin anti-aliased circle arc helper in aspect-corrected coordinates
      float arcRing(vec2 p, vec2 center, float radius, float width) {
        float d = abs(length(p - center) - radius);
        return smoothstep(width, width * 0.2, d);
      }

      // Distance from point p to line segment ab
      float segDist(vec2 p, vec2 a, vec2 b) {
        vec2 pa = p - a, ba = b - a;
        float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
        return length(pa - ba * h);
      }

      void main() {
        vec2 uv = vUv;
        vec2 p = (uv - 0.5) * vec2(uAspect, 1.0);

        // 1. Rich Velvet Midnight-Indigo -> Deep Moonlit Navy -> Dark Slytherin Emerald-Slate
        vec3 colTop = vec3(0.007, 0.014, 0.044);      // velvet midnight indigo
        vec3 colMid = vec3(0.013, 0.026, 0.068);      // deep moonlit royal navy
        vec3 colLow = vec3(0.006, 0.024, 0.026);      // dark velvet Slytherin emerald-slate
        vec3 colBot = vec3(0.004, 0.009, 0.020);      // grounded deep midnight

        vec3 col = mix(colBot, colLow, smoothstep(0.0, 0.32, uv.y));
        col = mix(col, colMid, smoothstep(0.28, 0.72, uv.y));
        col = mix(col, colTop, smoothstep(0.70, 1.0, uv.y));

        // 2. Painterly drifting moonlit nebula & emerald-mist clouds
        vec2 drift = vec2(uTime * 0.008, uTime * 0.004);
        float n1 = fbm(p * 1.65 + drift);
        float n2 = fbm(p * 2.8 - drift * 1.3 + vec2(4.2, 1.7));

        // Upper-right moonlit silver-blue haze echoing the Gothic window sky
        float moonHaze = exp(-dot(p - vec2(0.55, 0.28), p - vec2(0.55, 0.28)) * 2.4);
        col += vec3(0.022, 0.042, 0.092) * moonHaze * (0.55 + 0.65 * n1);

        // Upper-left soft indigo-violet stardust cloud
        float leftHaze = exp(-dot(p - vec2(-0.62, 0.22), p - vec2(-0.62, 0.22)) * 2.6);
        col += vec3(0.018, 0.028, 0.072) * leftHaze * (0.45 + 0.75 * n2);

        // Lower-left & lower-right subtle Slytherin emerald mist
        float emMistL = exp(-dot(p - vec2(-0.68, -0.32), p - vec2(-0.68, -0.32)) * 3.2);
        float emMistR = exp(-dot(p - vec2(0.68, -0.28), p - vec2(0.68, -0.28)) * 3.2);
        col += vec3(0.008, 0.034, 0.030) * (emMistL + emMistR) * (0.5 + 0.6 * n1);

        // Soft warm ambient halo right behind the floating dorm center so the silhouette pops
        float centerHalo = exp(-dot(p * vec2(0.85, 1.15), p * vec2(0.85, 1.15)) * 2.8);
        col += vec3(0.018, 0.014, 0.024) * centerHalo;

        // 3. Restrained twinkling pinprick starfield (stronger in outer margins)
        float outerMask = smoothstep(0.24, 0.68, length(p * vec2(0.82, 1.08)));
        for (int layer = 0; layer < 2; layer++) {
          float scale = (layer == 0) ? 28.0 : 52.0;
          vec2 gp = p * scale + float(layer) * 19.3;
          vec2 cell = floor(gp);
          vec2 f = fract(gp) - 0.5;
          float rnd = hash21(cell + float(layer) * 7.1);
          if (rnd > 0.875) {
            vec2 jitter = (vec2(hash21(cell + 1.3), hash21(cell + 9.7)) - 0.5) * 0.65;
            float d = length(f - jitter);
            float sz = (layer == 0) ? 0.12 : 0.09;
            float star = smoothstep(sz, 0.0, d);
            float tw = 0.52 + 0.48 * sin(uTime * (1.2 + rnd * 2.0) + rnd * 40.0);
            vec3 sCol = mix(vec3(0.68, 0.82, 1.0), vec3(1.0, 0.91, 0.72), fract(rnd * 17.3));
            col += sCol * star * tw * (0.18 + 0.36 * outerMask) * ((layer == 0) ? 0.38 : 0.22);
          }
        }

        // 4. Ultra-subtle antique gold & silver celestial astrolabe filigree in outer corners
        vec3 goldTint = vec3(0.62, 0.49, 0.26);
        vec3 silverTint = vec3(0.48, 0.58, 0.76);
        float halfW = min(uAspect * 0.5, 0.90);
        float rScale = clamp(uAspect * 0.75, 0.52, 1.0);

        // Upper-left delicate astrolabe arcs
        vec2 ulC = vec2(-halfW * 0.98, 0.48);
        float ulArcs =
          arcRing(p, ulC, 0.34 * rScale, 0.0022) +
          arcRing(p, ulC, 0.46 * rScale, 0.0018) * 0.75 +
          arcRing(p, ulC, 0.58 * rScale, 0.0015) * 0.45;
        float angUL = atan(p.y - ulC.y, p.x - ulC.x);
        float tickUL = smoothstep(0.92, 0.99, cos(angUL * 24.0)) * arcRing(p, ulC, 0.46 * rScale, 0.014);
        col += goldTint * (ulArcs * 0.048 + tickUL * 0.032) * outerMask;

        // Upper-right faint celestial arcs + constellation lines
        vec2 urC = vec2(halfW * 1.02, 0.44);
        float urArcs =
          arcRing(p, urC, 0.30 * rScale, 0.0020) +
          arcRing(p, urC, 0.44 * rScale, 0.0016) * 0.65;
        col += silverTint * urArcs * 0.045 * outerMask;

        // Delicate constellation segments in upper-right margin
        vec2 c1 = vec2(halfW * 0.56, 0.38), c2 = vec2(halfW * 0.74, 0.33), c3 = vec2(halfW * 0.86, 0.24), c4 = vec2(halfW * 0.68, 0.21);
        float cLines =
          smoothstep(0.0022, 0.0005, segDist(p, c1, c2)) +
          smoothstep(0.0022, 0.0005, segDist(p, c2, c3)) +
          smoothstep(0.0022, 0.0005, segDist(p, c2, c4));
        float cNodes =
          smoothstep(0.008, 0.001, length(p - c1)) +
          smoothstep(0.009, 0.001, length(p - c2)) +
          smoothstep(0.007, 0.001, length(p - c3)) +
          smoothstep(0.007, 0.001, length(p - c4));
        col += goldTint * (cLines * 0.042 + cNodes * 0.16) * outerMask;

        // Subtle constellation in lower-left margin
        vec2 l1 = vec2(-halfW * 0.82, -0.24), l2 = vec2(-halfW * 0.64, -0.30), l3 = vec2(-halfW * 0.52, -0.39);
        float lLines =
          smoothstep(0.0022, 0.0005, segDist(p, l1, l2)) +
          smoothstep(0.0022, 0.0005, segDist(p, l2, l3));
        float lNodes =
          smoothstep(0.007, 0.001, length(p - l1)) +
          smoothstep(0.008, 0.001, length(p - l2)) +
          smoothstep(0.007, 0.001, length(p - l3));
        col += silverTint * (lLines * 0.040 + lNodes * 0.14) * outerMask;

        // 5. Gentle corner vignette to frame the floating diorama
        float vig = 1.0 - 0.34 * smoothstep(0.45, 1.15, length(p * vec2(0.85, 1.12)));
        col *= vig;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
    toneMapped: true,
  });

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.name = "starryBackdrop";
  mesh.frustumCulled = false;
  mesh.renderOrder = -1000;
  mesh.userData.noAO = true;
  mesh.userData.update = (t) => {
    mat.uniforms.uTime.value = t;
  };
  mesh.userData.resize = (w, h) => {
    mat.uniforms.uAspect.value = w / Math.max(1, h);
  };
  return mesh;
}

/**
 * Soft floating diorama grounding shadow + subtle warm antique-gold/emerald aura
 * directly beneath the cutaway mahogany plinth so the dorm floats effortlessly.
 */
export function makeFloatingPlinthGlow() {
  const group = new THREE.Group();
  group.name = "plinthGlow";

  // Soft dark drop-shadow cushion right under the plinth
  const sc = document.createElement("canvas");
  sc.width = sc.height = 256;
  const sg = sc.getContext("2d");
  const sGrd = sg.createRadialGradient(128, 128, 22, 128, 128, 122);
  sGrd.addColorStop(0.0, "rgba(2, 4, 10, 0.72)");
  sGrd.addColorStop(0.58, "rgba(3, 6, 14, 0.42)");
  sGrd.addColorStop(1.0, "rgba(3, 6, 14, 0.0)");
  sg.fillStyle = sGrd;
  sg.fillRect(0, 0, 256, 256);
  const sTex = new THREE.CanvasTexture(sc);
  sTex.colorSpace = THREE.SRGBColorSpace;

  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM_W + 2.6, ROOM_D + 2.4),
    new THREE.MeshBasicMaterial({ map: sTex, transparent: true, depthWrite: false }),
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(ROOM_W * 0.48, -0.025, ROOM_D * 0.48);
  shadowMesh.userData.noAO = true;
  shadowMesh.renderOrder = -10;
  group.add(shadowMesh);

  // Subtle warm antique-gold / moonlight rim halo softly cradling the floating plinth
  const gc = document.createElement("canvas");
  gc.width = gc.height = 256;
  const gg = gc.getContext("2d");
  const gGrd = gg.createRadialGradient(128, 128, 36, 128, 128, 124);
  gGrd.addColorStop(0.0, "rgba(225, 175, 95, 0.16)");
  gGrd.addColorStop(0.52, "rgba(42, 118, 96, 0.11)");
  gGrd.addColorStop(1.0, "rgba(18, 42, 82, 0.0)");
  gg.fillStyle = gGrd;
  gg.fillRect(0, 0, 256, 256);
  const gTex = new THREE.CanvasTexture(gc);
  gTex.colorSpace = THREE.SRGBColorSpace;

  const glowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM_W + 4.4, ROOM_D + 4.0),
    new THREE.MeshBasicMaterial({
      map: gTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  glowMesh.rotation.x = -Math.PI / 2;
  glowMesh.position.set(ROOM_W * 0.48, -0.035, ROOM_D * 0.48);
  glowMesh.userData.noAO = true;
  glowMesh.renderOrder = -11;
  group.add(glowMesh);

  return group;
}
