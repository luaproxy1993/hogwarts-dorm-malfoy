import * as THREE from "three";
import {
  ROOM_W,
  ROOM_D,
  WALL_H,
  WALL_T,
  PLATFORM_H,
  CHAMFER,
  WALL_FRONT_INSET,
  WIN,
} from "./config.js";
import { makeGothicArchShape } from "./portal.js";

function makeFloorShape() {
  const s = new THREE.Shape();
  s.moveTo(-WALL_T, -WALL_T);
  s.lineTo(ROOM_W, -WALL_T);
  s.lineTo(ROOM_W, ROOM_D - CHAMFER);
  s.lineTo(ROOM_W - CHAMFER, ROOM_D);
  s.lineTo(-WALL_T, ROOM_D);
  s.closePath();
  return s;
}

export function buildRoom(mats) {
  const root = new THREE.Group();
  root.name = "room";

  // 1. Chamfered mahogany base plinth
  const plinthGeo = new THREE.ExtrudeGeometry(makeFloorShape(), {
    depth: PLATFORM_H,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  plinthGeo.rotateX(Math.PI / 2);
  const plinth = new THREE.Mesh(plinthGeo, mats.platformEdge);
  plinth.position.y = PLATFORM_H;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  root.add(plinth);

  // 2. Dark walnut plank floor top
  const floorGeo = new THREE.ShapeGeometry(makeFloorShape());
  floorGeo.rotateX(Math.PI / 2);
  mats.floor.side = THREE.DoubleSide;
  // Normalize UVs cleanly
  const pos = floorGeo.attributes.position;
  const uv = floorGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / ROOM_W, pos.getZ(i) / ROOM_D);
  }
  const floor = new THREE.Mesh(floorGeo, mats.floor);
  floor.position.y = PLATFORM_H + 0.028;
  floor.receiveShadow = true;
  root.add(floor);

  // 3. Left cutaway wall (Gothic stone + lower mahogany wainscoting + brass rail)
  const leftLen = ROOM_D - WALL_FRONT_INSET + WALL_T;
  const leftWall = new THREE.Mesh(
    new THREE.BoxGeometry(WALL_T, WALL_H, leftLen),
    [mats.stone, mats.wallOuter, mats.stoneTrim, mats.wallOuter, mats.wallOuter, mats.wallOuter],
  );
  leftWall.position.set(-WALL_T / 2, PLATFORM_H + WALL_H / 2, leftLen / 2 - WALL_T);
  leftWall.receiveShadow = true;
  leftWall.castShadow = true;
  root.add(leftWall);

  const wainH = 0.96;
  const leftWain = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, wainH, leftLen - WALL_T),
    mats.wainscot,
  );
  leftWain.position.set(0.015, PLATFORM_H + wainH / 2, (leftLen - WALL_T) / 2);
  leftWain.receiveShadow = true;
  root.add(leftWain);

  const leftRail = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.045, leftLen - WALL_T),
    mats.mahogany,
  );
  leftRail.position.set(0.025, PLATFORM_H + wainH + 0.02, (leftLen - WALL_T) / 2);
  root.add(leftRail);

  // Wall-mounted Slytherin tapestry on left wall (above bedside/armchair)
  const tap = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.12), mats.tapestry);
  tap.rotation.y = Math.PI / 2;
  tap.position.set(0.036, PLATFORM_H + 1.88, 2.52);
  root.add(tap);

  const tapRod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.88, 12), mats.brass);
  tapRod.rotation.x = Math.PI / 2;
  tapRod.position.set(0.042, PLATFORM_H + 2.46, 2.52);
  root.add(tapRod);

  // 4. Back cutaway wall with Pointed Gothic Arched Window Cutout
  const backShape = new THREE.Shape();
  backShape.moveTo(0, 0);
  backShape.lineTo(ROOM_W, 0);
  backShape.lineTo(ROOM_W, WALL_H);
  backShape.lineTo(0, WALL_H);
  backShape.closePath();

  const holeShape = makeGothicArchShape(WIN.width, WIN.height, WIN.archHeight);
  const holePath = new THREE.Path();
  const pts = holeShape.getPoints(28);
  const wCy = WIN.sill + WIN.height * 0.5;
  holePath.moveTo(WIN.cx + pts[0].x, wCy + pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    holePath.lineTo(WIN.cx + pts[i].x, wCy + pts[i].y);
  }
  holePath.closePath();
  backShape.holes.push(holePath);

  const backGeo = new THREE.ExtrudeGeometry(backShape, {
    depth: WALL_T,
    bevelEnabled: false,
  });
  // Scale UVs to world metres for clean stone tiling
  const bPos = backGeo.attributes.position;
  const bUv = backGeo.attributes.uv;
  for (let i = 0; i < bPos.count; i++) {
    bUv.setXY(i, bPos.getX(i) / ROOM_W, bPos.getY(i) / WALL_H);
  }
  const backWall = new THREE.Mesh(backGeo, [mats.stone, mats.stoneTrim]);
  backWall.position.set(0, PLATFORM_H, -WALL_T);
  backWall.receiveShadow = true;
  backWall.castShadow = true;
  root.add(backWall);

  // Back wall wainscot (left of window + right of window)
  const wLeftW = WIN.cx - WIN.width / 2 - 0.08;
  if (wLeftW > 0.2) {
    const bwL = new THREE.Mesh(new THREE.BoxGeometry(wLeftW, wainH, 0.03), mats.wainscot);
    bwL.position.set(wLeftW / 2, PLATFORM_H + wainH / 2, 0.015);
    bwL.receiveShadow = true;
    root.add(bwL);
  }
  const wRightStart = WIN.cx + WIN.width / 2 + 0.08;
  const wRightW = ROOM_W - wRightStart;
  if (wRightW > 0.2) {
    const bwR = new THREE.Mesh(new THREE.BoxGeometry(wRightW, wainH, 0.03), mats.wainscot);
    bwR.position.set(wRightStart + wRightW / 2, PLATFORM_H + wainH / 2, 0.015);
    bwR.receiveShadow = true;
    root.add(bwR);
  }

  // Carved stone cornice molding along wall tops
  const backCornice = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + WALL_T, 0.08, WALL_T + 0.07), mats.stoneTrim);
  backCornice.position.set((ROOM_W - WALL_T) / 2, PLATFORM_H + WALL_H + 0.02, -WALL_T / 2 + 0.02);
  root.add(backCornice);

  const leftCornice = new THREE.Mesh(new THREE.BoxGeometry(WALL_T + 0.07, 0.08, leftLen), mats.stoneTrim);
  leftCornice.position.set(-WALL_T / 2 + 0.02, PLATFORM_H + WALL_H + 0.02, leftLen / 2 - WALL_T);
  root.add(leftCornice);

  // 5. Deep Stone Gothic Window Embrasure, Carved Sill, Mullions & Delicate Leaded Glass
  const sill = new THREE.Mesh(new THREE.BoxGeometry(WIN.width + 0.3, 0.09, WALL_T + 0.22), mats.stoneTrim);
  sill.position.set(WIN.cx, PLATFORM_H + WIN.sill - 0.025, -WALL_T / 2 + 0.06);
  sill.receiveShadow = true;
  sill.castShadow = true;
  root.add(sill);

  // Deep carved stone arch reveal frame protruding slightly into the dorm for real castle wall thickness
  const outerArch = makeGothicArchShape(WIN.width + 0.14, WIN.height + 0.12, WIN.archHeight + 0.04);
  const innerArch = makeGothicArchShape(WIN.width - 0.01, WIN.height - 0.01, WIN.archHeight);
  const innerPath = new THREE.Path();
  const iPts = innerArch.getPoints(28);
  innerPath.moveTo(iPts[0].x, iPts[0].y);
  for (let i = 1; i < iPts.length; i++) innerPath.lineTo(iPts[i].x, iPts[i].y);
  innerPath.closePath();
  outerArch.holes.push(innerPath);

  const revealGeo = new THREE.ExtrudeGeometry(outerArch, {
    depth: WALL_T + 0.09,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
  });
  const reveal = new THREE.Mesh(revealGeo, mats.stoneTrim);
  reveal.position.set(WIN.cx, PLATFORM_H + wCy, -WALL_T - 0.04);
  reveal.castShadow = true;
  reveal.receiveShadow = true;
  root.add(reveal);

  const mullionGroup = new THREE.Group();
  mullionGroup.position.set(WIN.cx, PLATFORM_H + wCy, -WALL_T * 0.55);
  // Two slender vertical stone mullions + horizontal transom (cleanly framing the castle & moon!)
  for (const mx of [-WIN.width * 0.23, WIN.width * 0.23]) {
    const mh = WIN.height - WIN.archHeight * 0.42;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.036, mh, 0.06), mats.stoneTrim);
    m.position.set(mx, -WIN.height * 0.5 + mh * 0.5, 0);
    m.castShadow = true;
    mullionGroup.add(m);
  }
  const transom = new THREE.Mesh(new THREE.BoxGeometry(WIN.width - 0.02, 0.038, 0.06), mats.stoneTrim);
  transom.position.set(0, WIN.height * 0.5 - WIN.archHeight - 0.06, 0);
  transom.castShadow = true;
  mullionGroup.add(transom);

  // Subtle dark-iron leaded diamond glass lattice right in front of the portal
  const leadCanvas = document.createElement("canvas");
  leadCanvas.width = 512;
  leadCanvas.height = 512;
  const lg = leadCanvas.getContext("2d");
  lg.strokeStyle = "rgba(18, 24, 38, 0.52)";
  lg.lineWidth = 2.2;
  const step = 48;
  for (let i = -512; i < 1024; i += step) {
    lg.beginPath();
    lg.moveTo(i, 0);
    lg.lineTo(i + 512, 512);
    lg.stroke();
    lg.beginPath();
    lg.moveTo(i + 512, 0);
    lg.lineTo(i, 512);
    lg.stroke();
  }
  const leadTex = new THREE.CanvasTexture(leadCanvas);
  leadTex.colorSpace = THREE.SRGBColorSpace;
  const leadGeo = new THREE.ShapeGeometry(makeGothicArchShape(WIN.width * 0.99, WIN.height * 0.99, WIN.archHeight), 24);
  const lp = leadGeo.attributes.position;
  const luv = leadGeo.attributes.uv;
  for (let i = 0; i < lp.count; i++) {
    luv.setXY(i, lp.getX(i) / WIN.width + 0.5, lp.getY(i) / WIN.height + 0.5);
  }
  const leadMesh = new THREE.Mesh(
    leadGeo,
    new THREE.MeshBasicMaterial({ map: leadTex, transparent: true, opacity: 0.34, depthWrite: false }),
  );
  leadMesh.position.z = -0.02;
  leadMesh.userData.noAO = true;
  mullionGroup.add(leadMesh);

  root.add(mullionGroup);

  // 6. Emerald-Velvet Window Drapes framing the Gothic arch (with gold tie-backs)
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, WIN.width + 0.56, 12), mats.brass);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(WIN.cx, PLATFORM_H + WIN.sill + WIN.height + 0.08, 0.08);
  root.add(rod);

  for (const side of [-1, 1]) {
    const drapeX = WIN.cx + side * (WIN.width * 0.5 + 0.14);
    // Upper gathered column
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 1.12, 12), mats.velvet);
    upper.scale.set(1.15, 1, 0.55);
    upper.position.set(drapeX, PLATFORM_H + WIN.sill + WIN.height - 0.48, 0.09);
    upper.castShadow = true;
    root.add(upper);

    // Lower flared drape
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.15, 0.92, 12), mats.velvet);
    lower.scale.set(1.15, 1, 0.55);
    lower.position.set(drapeX + side * 0.02, PLATFORM_H + WIN.sill + 0.36, 0.09);
    lower.castShadow = true;
    root.add(lower);

    // Gold tie-back band
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 8, 16), mats.gold);
    tie.rotation.x = Math.PI / 2;
    tie.scale.set(1.15, 0.65, 1);
    tie.position.set(drapeX, PLATFORM_H + WIN.sill + 0.82, 0.09);
    root.add(tie);
  }

  return root;
}

export function makeStudioGround(mats) {
  const geo = new THREE.PlaneGeometry(50, 50);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mats.studio);
  mesh.position.y = -0.01;
  mesh.receiveShadow = true;
  return mesh;
}
