import * as THREE from "three";
import { WIN } from "./config.js";

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeGlowSpriteTexture(innerRgba, outerRgba) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(64, 64, 2, 64, 64, 62);
  grd.addColorStop(0, innerRgba);
  grd.addColorStop(0.35, outerRgba);
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeMoonTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.clearRect(0, 0, 256, 256);

  // Soft luminous moon disc
  const grd = g.createRadialGradient(112, 108, 12, 128, 128, 114);
  grd.addColorStop(0.0, "#ffffff");
  grd.addColorStop(0.55, "#f3f7ff");
  grd.addColorStop(0.84, "#d2e2fc");
  grd.addColorStop(0.95, "rgba(186, 212, 252, 0.85)");
  grd.addColorStop(1.0, "rgba(160, 195, 250, 0.0)");
  g.fillStyle = grd;
  g.beginPath();
  g.arc(128, 128, 114, 0, Math.PI * 2);
  g.fill();

  // Soft lunar maria shading (clipped inside moon disc)
  g.save();
  g.beginPath();
  g.arc(128, 128, 104, 0, Math.PI * 2);
  g.clip();
  const maria = [
    [96, 102, 34, 26, 0.14],
    [146, 118, 28, 36, 0.12],
    [118, 152, 40, 22, 0.11],
    [154, 86, 22, 18, 0.10],
    [82, 144, 20, 16, 0.09],
  ];
  for (const [mx, my, rx, ry, a] of maria) {
    const mg = g.createRadialGradient(mx, my, 2, mx, my, Math.max(rx, ry));
    mg.addColorStop(0, `rgba(128, 150, 188, ${a})`);
    mg.addColorStop(1, "rgba(128, 150, 188, 0)");
    g.fillStyle = mg;
    g.beginPath();
    g.ellipse(mx, my, rx, ry, 0.3, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeCloudTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 192;
  const g = c.getContext("2d");
  const puffs = [
    [140, 105, 115, 42, 0.22],
    [240, 90, 138, 52, 0.28],
    [350, 106, 110, 40, 0.20],
    [210, 112, 140, 38, 0.18],
  ];
  for (const [x, y, rx, ry, a] of puffs) {
    const grd = g.createRadialGradient(x, y, 8, x, y, rx);
    grd.addColorStop(0, `rgba(195, 218, 255, ${a})`);
    grd.addColorStop(0.55, `rgba(130, 166, 226, ${a * 0.45})`);
    grd.addColorStop(1, "rgba(80, 110, 180, 0)");
    g.fillStyle = grd;
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeSkyBackdropTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext("2d");

  const sky = g.createLinearGradient(0, 0, 0, 1024);
  sky.addColorStop(0.0, "#040817");
  sky.addColorStop(0.28, "#0b1635");
  sky.addColorStop(0.54, "#152958");
  sky.addColorStop(0.76, "#244078");
  sky.addColorStop(1.0, "#101e3f");
  g.fillStyle = sky;
  g.fillRect(0, 0, 1024, 1024);

  // Faint diagonal Milky Way / silver-indigo nebula glow
  g.save();
  g.translate(460, 340);
  g.rotate(-0.42);
  const mw = g.createRadialGradient(0, 0, 30, 0, 0, 460);
  mw.addColorStop(0, "rgba(148, 188, 255, 0.22)");
  mw.addColorStop(0.42, "rgba(100, 140, 228, 0.10)");
  mw.addColorStop(1, "rgba(12, 22, 52, 0)");
  g.fillStyle = mw;
  g.scale(1.6, 0.55);
  g.beginPath();
  g.arc(0, 0, 460, 0, Math.PI * 2);
  g.fill();
  g.restore();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Build a 3D jagged Highland mountain ridge mesh at a given Z depth. */
function makeMountainRidge(z, baseY, width, peakH, seed, mat) {
  const rnd = seeded(seed);
  const segs = 36;
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, -14);
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = (u - 0.5) * width;
    const env = Math.sin(u * Math.PI);
    const h =
      peakH *
      (0.35 +
        0.45 * Math.sin(u * Math.PI * 2.7 + seed) * 0.5 +
        0.4 * Math.sin(u * Math.PI * 6.3 + seed * 1.7) * 0.5 +
        0.28 * rnd()) *
      (0.55 + 0.45 * env);
    shape.lineTo(x, baseY + h);
  }
  shape.lineTo(width / 2, -14);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: 3.5, bevelEnabled: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.z = z;
  return mesh;
}

/**
 * Dedicated 3D Perspective Exterior World rendered into the Gothic window portal:
 * - Real PerspectiveCamera + exponential night mist (FogExp2)
 * - Layer 1 (foreground): carved wet stone parapet + swaying 3D pine/cypress branches
 * - Layer 2 (midground): true 3D moonlit-shaded Hogwarts castle spires, arched stone
 *   viaduct bridge, rocky crag cliff, glowing arched Gothic windows with warm halos,
 *   and animated reflective Black Lake with moonlight & castle reflection streaks
 * - Layer 3 (background): 3 staggered Highland mountain ridges fading into mist,
 *   luminous textured full moon + layered radial halos + drifting moonlit clouds,
 *   and 220 twinkling 3D stars.
 */
export function makeStarryExterior() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070e24);
  scene.fog = new THREE.FogExp2(0x162954, 0.0175);

  const camera = new THREE.PerspectiveCamera(42, WIN.width / WIN.height, 0.2, 240);
  camera.position.set(0.35, 4.7, 10.8);
  camera.lookAt(-0.15, 3.85, -26);

  // ---- 3D Exterior Moonlight & Castle Bounce ----
  // Moonlight from upper-right (aligned with the moon!) casting crisp silver-blue rims on 3D towers
  const moonDir = new THREE.DirectionalLight(0xb2d2ff, 3.8);
  moonDir.position.set(16, 22, -4);
  scene.add(moonDir);

  // Cool indigo-violet rim fill from opposite side so shadowed faces still show 3D stone depth
  const rimLight = new THREE.DirectionalLight(0x4a6aa8, 1.15);
  rimLight.position.set(-14, 8, 10);
  scene.add(rimLight);

  const hemi = new THREE.HemisphereLight(0x5a7ec2, 0x16233d, 1.1);
  scene.add(hemi);

  // Warm golden courtyard bounce light nestled inside Hogwarts castle
  const castleGlow = new THREE.PointLight(0xffb55a, 18, 22, 1.5);
  castleGlow.position.set(0.2, 4.5, -22.5);
  scene.add(castleGlow);

  // ---- Materials ----
  const castleStone = new THREE.MeshStandardMaterial({
    color: 0x3b4866,
    roughness: 0.84,
    metalness: 0.06,
  });
  const castleStoneDark = new THREE.MeshStandardMaterial({
    color: 0x2a354f,
    roughness: 0.88,
    metalness: 0.05,
  });
  const slateRoof = new THREE.MeshStandardMaterial({
    color: 0x243456,
    roughness: 0.56,
    metalness: 0.16,
  });
  const cliffMat = new THREE.MeshStandardMaterial({
    color: 0x1d2942,
    roughness: 0.94,
    metalness: 0.02,
  });
  const pineMat = new THREE.MeshStandardMaterial({
    color: 0x111f2e,
    roughness: 0.9,
  });
  const mtnNearMat = new THREE.MeshStandardMaterial({ color: 0x1c2d52, roughness: 0.95 });
  const mtnMidMat = new THREE.MeshStandardMaterial({ color: 0x223663, roughness: 0.95 });
  const mtnFarMat = new THREE.MeshStandardMaterial({ color: 0x294174, roughness: 0.95 });

  const warmWinMat = new THREE.MeshBasicMaterial({ color: 0xffe29a });
  const warmHaloTex = makeGlowSpriteTexture("rgba(255, 214, 130, 0.85)", "rgba(255, 165, 65, 0.28)");
  const warmHaloMat = new THREE.SpriteMaterial({
    map: warmHaloTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  // =========================================================================
  // LAYER 3: FAR SKY, STARS, LUMINOUS FULL MOON, DRIFTING CLOUDS & MOUNTAINS
  // =========================================================================
  const skyPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(145, 120),
    new THREE.MeshBasicMaterial({ map: makeSkyBackdropTexture(), fog: false, depthWrite: false }),
  );
  skyPlane.position.set(0, 18, -116);
  scene.add(skyPlane);

  // Twinkling 3D starfield (fog: false so stars shimmer cleanly above the night mist)
  const starCount = 220;
  const starPos = new Float32Array(starCount * 3);
  const starPhase = new Float32Array(starCount);
  const starSize = new Float32Array(starCount);
  const srnd = seeded(808);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3 + 0] = (srnd() - 0.5) * 84;
    starPos[i * 3 + 1] = 2.0 + srnd() * 44;
    starPos[i * 3 + 2] = -94 - srnd() * 14;
    starPhase[i] = srnd() * Math.PI * 2;
    starSize[i] = 2.2 + srnd() * 4.4;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute("aPhase", new THREE.BufferAttribute(starPhase, 1));
  starGeo.setAttribute("aSize", new THREE.BufferAttribute(starSize, 1));
  const starMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      attribute float aPhase;
      attribute float aSize;
      uniform float uTime;
      varying float vAlpha;
      void main() {
        float tw = 0.5 + 0.5 * sin(uTime * 1.8 + aPhase);
        vAlpha = 0.45 + 0.55 * tw;
        gl_PointSize = aSize * (0.85 + 0.3 * tw);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float glow = smoothstep(0.5, 0.04, d);
        vec3 col = mix(vec3(0.84, 0.92, 1.0), vec3(1.0, 0.95, 0.82), 0.3);
        gl_FragColor = vec4(col, glow * vAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
  });
  scene.add(new THREE.Points(starGeo, starMat));

  // Luminous Full Moon + layered radial atmospheric halos (upper-right sky)
  const moonPos = new THREE.Vector3(6.8, 15.8, -68);
  const moonDisc = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeMoonTexture(),
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  );
  moonDisc.position.copy(moonPos);
  moonDisc.scale.set(7.6, 7.6, 1);
  scene.add(moonDisc);

  const moonHaloInner = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeGlowSpriteTexture("rgba(220, 236, 255, 0.58)", "rgba(130, 178, 255, 0.22)"),
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  moonHaloInner.position.copy(moonPos).setZ(moonPos.z - 0.5);
  moonHaloInner.scale.set(22, 22, 1);
  scene.add(moonHaloInner);

  const moonHaloOuter = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeGlowSpriteTexture("rgba(155, 198, 255, 0.25)", "rgba(85, 130, 220, 0.09)"),
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  moonHaloOuter.position.copy(moonPos).setZ(moonPos.z - 1.0);
  moonHaloOuter.scale.set(42, 42, 1);
  scene.add(moonHaloOuter);

  // Slowly drifting translucent moonlit cloud wisps veiling the moon & sky
  const cloudTex = makeCloudTexture();
  const clouds = [];
  for (const [cx, cy, cz, sx, sy, spd, op] of [
    [4.2, 13.8, -58, 18, 6.2, 0.14, 0.65],
    [-8.5, 17.5, -64, 24, 7.5, 0.09, 0.48],
    [12.0, 11.2, -52, 16, 5.2, 0.18, 0.42],
  ]) {
    const cm = new THREE.Mesh(
      new THREE.PlaneGeometry(sx, sy),
      new THREE.MeshBasicMaterial({
        map: cloudTex,
        transparent: true,
        opacity: op,
        depthWrite: false,
        fog: false,
      }),
    );
    cm.position.set(cx, cy, cz);
    cm.userData = { baseX: cx, spd };
    scene.add(cm);
    clouds.push(cm);
  }

  // Three staggered 3D Highland mountain ridges receding naturally into FogExp2 mist
  scene.add(makeMountainRidge(-46, 0.4, 76, 8.2, 11, mtnNearMat));
  scene.add(makeMountainRidge(-66, 1.4, 108, 13.0, 23, mtnMidMat));
  scene.add(makeMountainRidge(-88, 2.5, 145, 17.5, 37, mtnFarMat));

  // =========================================================================
  // LAYER 2: MIDGROUND 3D HOGWARTS CASTLE, VIADUCT BRIDGE & BLACK LAKE
  // =========================================================================
  const castle = new THREE.Group();
  castle.position.set(-1.1, 0.0, -25.5);

  // Helper to add glowing arched Gothic window + subtle warm halo onto a 3D tower
  function addGlowWindow(parent, x, y, z, w = 0.2, h = 0.46, haloScale = 1.05) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(w, h), warmWinMat);
    win.position.set(x, y, z);
    parent.add(win);
    const halo = new THREE.Sprite(warmHaloMat);
    halo.position.set(x, y, z + 0.08);
    halo.scale.set(haloScale, haloScale * 1.15, 1);
    parent.add(halo);
  }

  // Helper to build a 3D stone tower with corbeled collar, conical slate roof & spire
  function addTower(x, y, z, r, h, roofH, winRows = []) {
    const tg = new THREE.Group();
    tg.position.set(x, y, z);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 1.06, h, 14), castleStone);
    body.position.y = h * 0.5;
    tg.add(body);

    // Corbeled stone parapet ring under roof
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.14, r * 1.02, 0.42, 14), castleStoneDark);
    collar.position.y = h - 0.1;
    tg.add(collar);

    // Tall conical slate roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.24, roofH, 14), slateRoof);
    roof.position.y = h + roofH * 0.5 + 0.06;
    tg.add(roof);

    // Slender spire finial
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.06, 1.1, 6), slateRoof);
    finial.position.y = h + roofH + 0.5;
    tg.add(finial);

    for (const [wy, angle] of winRows) {
      const wx = Math.sin(angle) * (r * 1.02);
      const wz = Math.cos(angle) * (r * 1.02);
      addGlowWindow(tg, wx, wy, wz, 0.22, 0.52, 1.15);
    }
    castle.add(tg);
    return tg;
  }

  // Smooth rolling Highland rocky cliff rising organically out of the Black Lake
  const cliffGroup = new THREE.Group();
  for (const [bx, by, bz, rx, ry, rz] of [
    [0.2, -0.7, -0.8, 8.8, 3.0, 5.2],
    [-3.6, -1.0, -1.4, 5.2, 2.4, 4.0],
    [4.4, -1.0, 0.8, 4.6, 2.3, 3.8],
    [0.8, -1.2, 1.8, 5.8, 1.8, 3.2],
  ]) {
    const g = new THREE.SphereGeometry(1, 20, 14);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const und = 1.0 + 0.08 * Math.sin(x * 3.1 + z * 2.7) + 0.05 * Math.cos(y * 4.2 - x * 2.3);
      p.setXYZ(i, x * rx * und, y * ry * und, z * rz * und);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, cliffMat);
    m.position.set(bx, by, bz);
    cliffGroup.add(m);
  }
  // Soft misty moonlight veil hugging the cliff shoreline above the Black Lake
  const mistPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 3.6),
    new THREE.MeshBasicMaterial({
      map: cloudTex,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
  );
  mistPlane.position.set(0.5, 0.35, 3.8);
  cliffGroup.add(mistPlane);
  castle.add(cliffGroup);

  // Grand Astronomy Tower (hero tall slender spire, left-center)
  addTower(-1.8, 1.6, 0.4, 1.05, 9.8, 4.9, [
    [8.2, 0.15],
    [6.6, 0.1],
    [5.0, -0.15],
    [3.5, 0.2],
  ]);

  // West Bell Turret (farther back-left for 3D depth)
  addTower(-4.5, 1.2, -1.8, 0.88, 7.6, 3.8, [
    [5.8, 0.18],
    [4.0, 0.08],
  ]);

  // Great Hall & Main Keep (center 3D pitched hall + buttresses + glowing tall lancet windows)
  const hall = new THREE.Mesh(new THREE.BoxGeometry(5.0, 4.2, 2.8), castleStone);
  hall.position.set(1.2, 3.5, -0.2);
  castle.add(hall);

  // Pitched Gothic slate roof on Great Hall
  const hallRoofGeo = new THREE.ConeGeometry(3.6, 2.8, 4);
  hallRoofGeo.rotateY(Math.PI / 4);
  const hallRoof = new THREE.Mesh(hallRoofGeo, slateRoof);
  hallRoof.scale.set(1.12, 1, 0.62);
  hallRoof.position.set(1.2, 6.95, -0.2);
  castle.add(hallRoof);

  // Great Hall tall glowing Gothic lancet windows
  for (const gx of [-0.55, 0.3, 1.15, 2.0, 2.85]) {
    addGlowWindow(castle, gx, 3.7, 1.24, 0.28, 1.1, 1.35);
  }

  // Central Dormer Spire rising above the Great Hall
  addTower(1.5, 5.2, -0.6, 0.62, 4.8, 3.2, [[3.2, 0.12]]);

  // East Owlery / Clock Tower (closer on right for strong 3D parallax!)
  addTower(5.1, 1.2, 1.4, 0.96, 8.2, 4.2, [
    [6.4, -0.15],
    [4.8, -0.1],
    [3.2, 0.12],
  ]);

  // 3D Multi-Arch Stone Viaduct Bridge spanning rightward from the East Tower
  const viaduct = new THREE.Group();
  viaduct.position.set(6.2, 0.4, 1.6);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.45, 1.15), castleStoneDark);
  deck.position.set(3.2, 2.55, 0);
  viaduct.add(deck);
  for (let i = 0; i < 4; i++) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.6, 1.05), castleStone);
    pier.position.set(i * 2.2, 0.85, 0);
    viaduct.add(pier);
  }
  castle.add(viaduct);
  scene.add(castle);

  // ---- Reflective Black Lake (animated GLSL moonlight & castle reflection shader) ----
  const lakeMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        float dist = clamp((-vWorld.z - 2.0) / 56.0, 0.0, 1.0);
        vec3 deepWater = mix(vec3(0.03, 0.06, 0.14), vec3(0.09, 0.17, 0.34), dist);

        // Animated water ripple normal perturbation
        float w1 = sin(vWorld.z * 2.6 + uTime * 1.45 + sin(vWorld.x * 0.9) * 1.2);
        float w2 = sin(vWorld.z * 5.2 - uTime * 2.1 + vWorld.x * 1.6);
        float ripple = (w1 * 0.6 + w2 * 0.4);

        // Shimmering silver moonlight path on right side of lake (aligned with moon x ~ 5.5)
        float moonX = 4.6 + dist * 1.8;
        float dxM = abs(vWorld.x - moonX + ripple * 0.28);
        float moonPath = exp(-dxM * dxM * (0.28 + (1.0 - dist) * 0.25)) * (0.52 + 0.48 * smoothstep(-0.3, 0.85, ripple));

        // Warm golden castle window reflections below the Great Hall & towers (x ~ -2.8 .. +3.8)
        float dxC = abs(vWorld.x + 0.2 + ripple * 0.22);
        float castleStreak = exp(-dxC * dxC * 0.16) * smoothstep(0.08, 0.48, dist) * smoothstep(0.85, 0.32, dist);
        float shimmer = 0.45 + 0.55 * smoothstep(-0.2, 0.8, w2);

        vec3 col = deepWater;
        col += vec3(0.76, 0.88, 1.0) * moonPath * 0.55;
        col += vec3(1.0, 0.76, 0.38) * castleStreak * shimmer * 0.30;

        // Exponential distance mist blend toward horizon
        vec3 fogCol = vec3(0.086, 0.16, 0.33);
        col = mix(col, fogCol, smoothstep(0.52, 1.0, dist) * 0.85);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(76, 66), lakeMat);
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(0, -0.95, -31);
  scene.add(lake);

  // =========================================================================
  // LAYER 1: FOREGROUND STONE PARAPET & SWAYING 3D PINE BRANCHES (closest depth cue!)
  // =========================================================================
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(16, 1.2, 1.4), castleStoneDark);
  parapet.position.set(0, 0.55, 3.8);
  scene.add(parapet);

  const trees = [];
  function addPine(x, y, z, scale) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    for (let i = 0; i < 4; i++) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry((1.25 - i * 0.22) * scale, 1.85 * scale, 7),
        pineMat,
      );
      cone.position.y = (0.9 + i * 0.95) * scale;
      g.add(cone);
    }
    g.userData = { phase: x * 1.9 + z * 0.7 };
    scene.add(g);
    trees.push(g);
  }
  // Framing lower-left & lower-right foreground pine silhouettes
  addPine(-4.8, -0.6, 0.4, 1.25);
  addPine(-3.4, -1.0, -2.2, 1.05);
  addPine(5.1, -0.5, 0.2, 1.2);
  addPine(3.9, -1.1, -2.6, 0.95);

  return {
    scene,
    camera,
    update(t) {
      starMat.uniforms.uTime.value = t;
      lakeMat.uniforms.uTime.value = t;
      castleGlow.intensity = 18 + Math.sin(t * 2.4) * 1.8;
      for (const cm of clouds) {
        const { baseX, spd } = cm.userData;
        cm.position.x = baseX + Math.sin(t * spd) * 2.2;
      }
      for (const tr of trees) {
        tr.rotation.z = Math.sin(t * 0.85 + tr.userData.phase) * 0.025;
      }
    },
  };
}
