import * as THREE from "three";
import atlasUrl from "./assets/npc/malfoy_atlas.png";
import { PLATFORM_H, ROOM_W, ROOM_D, CHAMFER } from "./config.js";

/**
 * Pixel-art Y-axis billboard NPC: Golden-Blonde Miss Malfoy.
 * - 12 frames x 128x128 transparent atlas (4 idle + 8 walk), crisp nearest-neighbor.
 * - Always faces camera around Y axis, left/right flip by screen velocity.
 * - Smooth A* patrol between 6 cozy Hogwarts dorm waypoints.
 * - Hover highlight + click hitTest to launch the Digital Human Dialogue Viewport.
 */

const CELL = 128;
const N_IDLE = 4;
const N_WALK = 8;
const N_ALL = N_IDLE + N_WALK;
const FIG_TOP = 20;
const FIG_BOTTOM = 124;
const HEIGHT_M = 1.68;
const M_PER_PX = HEIGHT_M / (FIG_BOTTOM - FIG_TOP);
const PLANE_H = CELL * M_PER_PX;
const FEET_PAD = (CELL - FIG_BOTTOM) * M_PER_PX;

const FLOOR_Y = PLATFORM_H + 0.028;
const RUG = { x0: 1.55, x1: 4.55, z0: 1.5, z1: 3.46, lift: 0.026 };

const SPEED = 0.96;
const STRIDE = 0.98;
const RAMP = 0.35;
const IDLE_FPS = 2.1;

const R = 0.22;
const BOXES = [
  { x0: 0.14, x1: 2.02, z0: 0.36, z1: 2.06 }, // four-poster canopy bed
  { x0: 0.14, x1: 0.74, z0: 2.18, z1: 2.74 }, // bedside table
  { x0: 0.18, x1: 1.2, z0: 2.9, z1: 3.85 }, // armchair + candelabrum
  { x0: 2.18, x1: 3.92, z0: 0.06, z1: 0.84 }, // study desk
  { x0: 2.76, x1: 3.34, z0: 0.86, z1: 1.38 }, // study chair
  { x0: 4.04, x1: 4.94, z0: 0.04, z1: 0.48 }, // antique bookshelf
  { x0: 4.96, x1: 6.06, z0: 0.04, z1: 0.68 }, // stone hearth fireplace
];

function blocked(x, z) {
  if (x < 0.36 || z < 0.36 || x > ROOM_W - 0.38 || z > ROOM_D - 0.34) return true;
  if (x + z > ROOM_W + ROOM_D - CHAMFER - 0.44) return true;
  for (const b of BOXES) {
    if (x > b.x0 - R && x < b.x1 + R && z > b.z0 - R && z < b.z1 + R) return true;
  }
  return false;
}

function lineClear(a, b) {
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  const n = Math.max(2, Math.ceil(len / 0.05));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    if (blocked(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) return false;
  }
  return true;
}

function findPath(a, b) {
  if (lineClear(a, b)) return [a, b];
  const S = 0.1;
  const W = Math.ceil(ROOM_W / S) + 1;
  const H = Math.ceil(ROOM_D / S) + 1;
  const key = (i, j) => j * W + i;
  const toCell = (p) => [Math.round(p.x / S), Math.round(p.z / S)];
  const [si, sj] = toCell(a);
  const [ei, ej] = toCell(b);
  const g = new Map([[key(si, sj), 0]]);
  const from = new Map();
  const open = [[0, si, sj]];
  const hf = (i, j) => Math.hypot(i - ei, j - ej);
  let found = false;
  while (open.length) {
    open.sort((p, q) => q[0] - p[0]);
    const [, i, j] = open.pop();
    if (i === ei && j === ej) {
      found = true;
      break;
    }
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue;
        const ni = i + di;
        const nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue;
        if (blocked(ni * S, nj * S)) continue;
        const cost = g.get(key(i, j)) + Math.hypot(di, dj);
        const k = key(ni, nj);
        if (!g.has(k) || cost < g.get(k)) {
          g.set(k, cost);
          from.set(k, [i, j]);
          open.push([cost + hf(ni, nj), ni, nj]);
        }
      }
    }
  }
  if (!found) return [a, b];
  const pts = [{ x: ei * S, z: ej * S }];
  let cur = [ei, ej];
  while (from.has(key(cur[0], cur[1]))) {
    cur = from.get(key(cur[0], cur[1]));
    pts.push({ x: cur[0] * S, z: cur[1] * S });
  }
  pts.reverse();
  pts[0] = a;
  pts[pts.length - 1] = b;
  const out = [pts[0]];
  let anchor = 0;
  while (anchor < pts.length - 1) {
    let far = anchor + 1;
    for (let k = pts.length - 1; k > anchor + 1; k--) {
      if (lineClear(pts[anchor], pts[k])) {
        far = k;
        break;
      }
    }
    out.push(pts[far]);
    anchor = far;
  }
  return out;
}

/** 6 cozy dorm patrol stops. */
const STOPS = [
  { x: 3.15, z: 2.38, pause: 3.2 }, // center emerald Persian rug
  { x: 2.42, z: 1.72, pause: 2.6 }, // near starry Gothic window & desk
  { x: 4.95, z: 1.56, pause: 3.0 }, // by the warm crackling hearth fireplace
  { x: 4.42, z: 1.12, pause: 2.4 }, // in front of antique bookshelves
  { x: 2.36, z: 2.52, pause: 2.5 }, // near four-poster canopy bed foot
  { x: 1.74, z: 3.12, pause: 2.8 }, // by cozy reading armchair & candelabrum
];

function buildTimeline() {
  const segs = [];
  let t = 0;
  for (let i = 0; i < STOPS.length; i++) {
    const a = STOPS[i];
    const b = STOPS[(i + 1) % STOPS.length];
    segs.push({ kind: "pause", t0: t, t1: t + a.pause, x: a.x, z: a.z });
    t += a.pause;
    const pts = findPath(a, b);
    let totalLen = 0;
    const lens = [];
    for (let k = 0; k < pts.length - 1; k++) {
      const l = Math.hypot(pts[k + 1].x - pts[k].x, pts[k + 1].z - pts[k].z);
      lens.push(l);
      totalLen += l;
    }
    const dur = Math.max(0.4, totalLen / SPEED + RAMP);
    segs.push({ kind: "walk", t0: t, t1: t + dur, pts, lens, totalLen });
    t += dur;
  }
  return { segs, total: t };
}

const TIMELINE = buildTimeline();

function sampleTimeline(time, azimuth) {
  const t = ((time % TIMELINE.total) + TIMELINE.total) % TIMELINE.total;
  let seg = TIMELINE.segs[0];
  for (const s of TIMELINE.segs) {
    if (t >= s.t0 && t < s.t1) {
      seg = s;
      break;
    }
  }
  const rightX = Math.cos(azimuth);
  const rightZ = -Math.sin(azimuth);

  if (seg.kind === "pause") {
    const fi = Math.floor((t - seg.t0) * IDLE_FPS) % N_IDLE;
    return { x: seg.x, z: seg.z, frame: fi, vxScreen: 0, walking: false };
  }
  const u = (t - seg.t0) / (seg.t1 - seg.t0);
  // Smooth ease-in-out distance along path
  const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  const dist = ease * seg.totalLen;
  let acc = 0;
  let px = seg.pts[0].x;
  let pz = seg.pts[0].z;
  let dx = 1;
  let dz = 0;
  for (let k = 0; k < seg.lens.length; k++) {
    const l = seg.lens[k];
    if (dist <= acc + l || k === seg.lens.length - 1) {
      const f = l > 1e-5 ? Math.min(1, Math.max(0, (dist - acc) / l)) : 0;
      px = seg.pts[k].x + (seg.pts[k + 1].x - seg.pts[k].x) * f;
      pz = seg.pts[k].z + (seg.pts[k + 1].z - seg.pts[k].z) * f;
      dx = seg.pts[k + 1].x - seg.pts[k].x;
      dz = seg.pts[k + 1].z - seg.pts[k].z;
      break;
    }
    acc += l;
  }
  const vxScreen = dx * rightX + dz * rightZ;
  const walkIdx = Math.floor((dist / STRIDE) * N_WALK) % N_WALK;
  return { x: px, z: pz, frame: N_IDLE + walkIdx, vxScreen, walking: true };
}

let readyPromise = null;
function loadAtlas() {
  let resolveReady;
  readyPromise = new Promise((r) => {
    resolveReady = r;
  });
  const tex = new THREE.TextureLoader().load(atlasUrl, () => resolveReady());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(1 / N_ALL, 1);
  return tex;
}

export function whenNpcReady() {
  return readyPromise || Promise.resolve();
}

function blobTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grd.addColorStop(0, "rgba(0,0,0,0.52)");
  grd.addColorStop(0.5, "rgba(0,0,0,0.24)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeNpc({ azimuth }) {
  const tex = loadAtlas();
  const root = new THREE.Group();
  root.name = "npc";
  root.userData.npc = true;

  const geo = new THREE.PlaneGeometry(CELL * M_PER_PX, PLANE_H);
  geo.translate(0, PLANE_H / 2 - FEET_PAD, 0);
  const nrm = geo.attributes.normal;
  const up = new THREE.Vector3(0, 0.85, 0.52).normalize();
  for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, up.x, up.y, up.z);

  const baseEmissive = new THREE.Color(0x24201a);
  const hoverEmissive = new THREE.Color(0x5c4f38);

  const mat = new THREE.MeshLambertMaterial({
    map: tex,
    alphaTest: 0.5,
    transparent: false,
    depthWrite: true,
    depthTest: true,
    side: THREE.FrontSide,
    emissive: baseEmissive.clone(),
    emissiveMap: tex,
  });

  const body = new THREE.Mesh(geo, mat);
  body.userData.noAO = true;
  body.castShadow = false;
  body.receiveShadow = true;
  root.add(body);

  // Separate invisible alpha-tested shadow caster nudged slightly behind billboard (no self-shadowing)
  const casterMat = new THREE.MeshBasicMaterial({
    map: tex,
    alphaTest: 0.5,
    colorWrite: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const caster = new THREE.Mesh(geo, casterMat);
  caster.position.z = -0.09;
  caster.castShadow = true;
  caster.receiveShadow = false;
  caster.userData.noAO = true;
  body.add(caster);

  // Soft contact shadow under shoes
  const blob = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.44),
    new THREE.MeshBasicMaterial({
      map: blobTexture(),
      transparent: true,
      depthWrite: false,
    }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.014;
  blob.userData.noAO = true;
  root.add(blob);

  let facing = 1; // 1 = right, -1 = left
  let paused = false;
  let pausedAt = 0;
  let pauseAccum = 0;
  const hitPlane = new THREE.Plane();
  const hitPt = new THREE.Vector3();
  const camPos = new THREE.Vector3();

  function update(t, camera) {
    const effT = paused ? pausedAt - pauseAccum : t - pauseAccum;
    const s = sampleTimeline(effT, azimuth);
    const onRug = s.x >= RUG.x0 && s.x <= RUG.x1 && s.z >= RUG.z0 && s.z <= RUG.z1;
    root.position.set(s.x, FLOOR_Y + (onRug ? RUG.lift : 0), s.z);

    // Always face camera around Y axis
    if (camera) {
      camera.getWorldPosition(camPos);
      body.rotation.y = Math.atan2(camPos.x - root.position.x, camPos.z - root.position.z);
    } else {
      body.rotation.y = azimuth;
    }

    if (Math.abs(s.vxScreen) > 0.04) {
      facing = s.vxScreen >= 0 ? 1 : -1;
    }
    const frame = paused ? Math.floor(t * IDLE_FPS) % N_IDLE : s.frame;
    if (facing >= 0) {
      tex.repeat.set(1 / N_ALL, 1);
      tex.offset.set(frame / N_ALL, 0);
    } else {
      tex.repeat.set(-1 / N_ALL, 1);
      tex.offset.set((frame + 1) / N_ALL, 0);
    }
  }

  function hitTest(ray) {
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(body.quaternion);
    const worldCenter = new THREE.Vector3();
    body.getWorldPosition(worldCenter);
    hitPlane.setFromNormalAndCoplanarPoint(forward, worldCenter);
    if (!ray.intersectPlane(hitPlane, hitPt)) return false;
    const local = body.worldToLocal(hitPt.clone());
    // Generous noble silhouette box around Miss Malfoy (width ~0.82m, height 0..1.72m)
    return Math.abs(local.x) <= 0.44 && local.y >= -0.04 && local.y <= HEIGHT_M + 0.08;
  }

  function getScreenPos(camera, canvas, yOffset = HEIGHT_M * 0.55) {
    const v = new THREE.Vector3(root.position.x, root.position.y + yOffset, root.position.z);
    v.project(camera);
    const rect = canvas.getBoundingClientRect();
    return {
      x: rect.left + (v.x * 0.5 + 0.5) * rect.width,
      y: rect.top + (-v.y * 0.5 + 0.5) * rect.height,
    };
  }

  root.userData.update = update;
  root.userData.hitTest = hitTest;
  root.userData.getScreenPos = getScreenPos;
  root.userData.setHover = (on) => {
    mat.emissive.copy(on ? hoverEmissive : baseEmissive);
  };
  root.userData.setPaused = (on, nowT) => {
    if (on === paused) return;
    if (on) {
      paused = true;
      pausedAt = nowT;
    } else {
      paused = false;
      pauseAccum += nowT - pausedAt;
    }
  };

  update(0, null);
  return root;
}
