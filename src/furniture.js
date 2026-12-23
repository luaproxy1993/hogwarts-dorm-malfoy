import * as THREE from "three";
import { PLATFORM_H } from "./config.js";

function box(w, h, d, mat, cast = true, recv = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.castShadow = cast;
  m.receiveShadow = recv;
  return m;
}

function addCandle(parent, mats, x, y, z, h = 0.14, r = 0.018) {
  const wax = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r, h, 10), mats.candleWax);
  wax.position.set(x, y + h * 0.5, z);
  parent.add(wax);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(r * 0.85, 8, 8), mats.flame);
  flame.scale.set(0.75, 1.8, 0.75);
  flame.position.set(x, y + h + r * 1.4, z);
  flame.userData.noAO = true;
  flame.userData.flicker = { baseY: flame.position.y, phase: x * 7 + z * 11 };
  parent.add(flame);
  return flame;
}

export function buildFurniture(mats) {
  const root = new THREE.Group();
  root.name = "furniture";
  const Y = PLATFORM_H;
  const animated = { flames: [], orrery: null };

  // =========================================================================
  // 1. PLUSH EMERALD-AND-GOLD PERSIAN RUG (center floor, x: 1.55..4.55, z: 1.50..3.46)
  // =========================================================================
  const rug = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.018, 1.96), mats.rug);
  rug.position.set(3.05, Y + 0.042, 2.48);
  rug.receiveShadow = true;
  root.add(rug);

  // =========================================================================
  // 2. GRAND FOUR-POSTER CANOPY BED (left wall, x: 0.14..2.02, z: 0.36..2.06)
  // =========================================================================
  const bed = new THREE.Group();
  bed.position.set(1.08, Y, 1.21);
  const bW = 1.86, bD = 1.66, postH = 2.28;

  // Bed frame & headboard
  const frame = box(bW, 0.28, bD, mats.mahogany);
  frame.position.set(0, 0.26, 0);
  bed.add(frame);

  const headboard = box(0.11, 1.28, bD - 0.04, mats.mahoganyDark);
  headboard.position.set(-bW / 2 + 0.055, 0.72, 0);
  bed.add(headboard);

  // Gold crest medallion on headboard
  const hMedallion = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 16), mats.gold);
  hMedallion.rotation.z = Math.PI / 2;
  hMedallion.position.set(-bW / 2 + 0.115, 1.08, 0);
  bed.add(hMedallion);

  // Plush mattress & champagne-ivory quilted duvet
  const mattress = box(bW - 0.14, 0.22, bD - 0.12, mats.ivory);
  mattress.position.set(0.03, 0.46, 0);
  bed.add(mattress);

  const duvet = box(bW - 0.42, 0.16, bD - 0.06, mats.cream);
  duvet.position.set(0.22, 0.56, 0);
  bed.add(duvet);

  // Folded emerald-velvet throw blanket with gold trim across bed foot
  const throwBlanket = box(0.54, 0.18, bD - 0.02, mats.velvet);
  throwBlanket.position.set(0.62, 0.58, 0);
  bed.add(throwBlanket);

  const throwTrim = box(0.04, 0.19, bD, mats.gold);
  throwTrim.position.set(0.36, 0.58, 0);
  bed.add(throwTrim);

  // Stacked silk pillows (ivory + emerald accent)
  for (const pz of [-0.38, 0.38]) {
    const p1 = box(0.36, 0.18, 0.58, mats.ivory);
    p1.position.set(-0.62, 0.65, pz);
    p1.rotation.z = -0.22;
    bed.add(p1);
  }
  const pCenter = box(0.26, 0.16, 0.42, mats.velvet);
  pCenter.position.set(-0.42, 0.64, 0);
  pCenter.rotation.z = -0.32;
  bed.add(pCenter);

  // Four carved mahogany corner posts + brass finials
  for (const px of [-bW / 2 + 0.05, bW / 2 - 0.05]) {
    for (const pz of [-bD / 2 + 0.05, bD / 2 - 0.05]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, postH, 10), mats.mahoganyDark);
      post.position.set(px, postH / 2, pz);
      post.castShadow = true;
      bed.add(post);

      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), mats.brass);
      finial.position.set(px, postH + 0.05, pz);
      bed.add(finial);
    }
  }

  // Canopy cornice & draped emerald-velvet valance
  const canopyTop = box(bW + 0.04, 0.12, bD + 0.04, mats.mahoganyDark);
  canopyTop.position.set(0, postH - 0.04, 0);
  bed.add(canopyTop);

  const canopyTrim = box(bW + 0.06, 0.03, bD + 0.06, mats.gold);
  canopyTrim.position.set(0, postH - 0.105, 0);
  bed.add(canopyTrim);

  // Tied-back velvet canopy drapes on the 4 posts (open so bed stays warmly visible!)
  for (const px of [-bW / 2 + 0.06, bW / 2 - 0.06]) {
    for (const pz of [-bD / 2 + 0.06, bD / 2 - 0.06]) {
      const dr = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.13, 1.82, 10), mats.velvet);
      dr.position.set(px * 0.96, 1.32, pz * 0.96);
      dr.castShadow = true;
      bed.add(dr);
      const tassel = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 6, 14), mats.gold);
      tassel.rotation.x = Math.PI / 2;
      tassel.position.set(px * 0.96, 1.02, pz * 0.96);
      bed.add(tassel);
    }
  }
  root.add(bed);

  // =========================================================================
  // 3. BEDSIDE MAHOGANY TABLE + WARM GLOWING BRASS LAMP (x: 0.14..0.74, z: 2.18..2.74)
  // =========================================================================
  const night = new THREE.Group();
  night.position.set(0.44, Y, 2.46);
  const ntBody = box(0.54, 0.52, 0.52, mats.mahogany);
  ntBody.position.y = 0.36;
  night.add(ntBody);
  const ntTop = box(0.6, 0.05, 0.58, mats.mahoganyDark);
  ntTop.position.y = 0.64;
  night.add(ntTop);
  for (const lx of [-0.22, 0.22]) {
    for (const lz of [-0.21, 0.21]) {
      const leg = box(0.05, 0.12, 0.05, mats.mahoganyDark);
      leg.position.set(lx, 0.06, lz);
      night.add(leg);
    }
  }
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), mats.brass);
  knob.position.set(0.28, 0.44, 0);
  night.add(knob);

  // Warm brass banker/bedside lamp
  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.04, 14), mats.brass);
  lBase.position.y = 0.685;
  night.add(lBase);
  const lStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.28, 10), mats.brass);
  lStem.position.y = 0.84;
  night.add(lStem);
  const lShade = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.17, 0.22, 16), mats.lampGlow);
  lShade.position.y = 1.03;
  lShade.userData.noAO = true;
  night.add(lShade);
  root.add(night);

  // =========================================================================
  // 4. COZY READING NOOK: EMERALD WINGBACK ARMCHAIR + BRASS FLOOR CANDELABRUM
  //    (x: 0.22..1.16, z: 2.94..3.76)
  // =========================================================================
  const nook = new THREE.Group();
  nook.position.set(0.68, Y, 3.36);
  nook.rotation.y = 0.65;

  const seat = box(0.76, 0.22, 0.72, mats.velvet);
  seat.position.set(0, 0.36, 0);
  nook.add(seat);
  const back = box(0.76, 0.76, 0.18, mats.velvet);
  back.position.set(0, 0.76, -0.28);
  nook.add(back);
  for (const sx of [-0.34, 0.34]) {
    const arm = box(0.14, 0.32, 0.72, mats.velvet);
    arm.position.set(sx, 0.56, 0);
    nook.add(arm);
    const legF = box(0.06, 0.26, 0.06, mats.mahoganyDark);
    legF.position.set(sx * 0.9, 0.13, 0.28);
    nook.add(legF);
    const legB = box(0.06, 0.26, 0.06, mats.mahoganyDark);
    legB.position.set(sx * 0.9, 0.13, -0.28);
    nook.add(legB);
  }
  const cushion = box(0.42, 0.28, 0.14, mats.ivory);
  cushion.position.set(0, 0.56, -0.14);
  cushion.rotation.x = -0.18;
  nook.add(cushion);
  root.add(nook);

  // Tall Ornate Brass Floor Candelabrum beside the armchair (x: 0.32, z: 3.74)
  const cand = new THREE.Group();
  cand.position.set(0.32, Y, 3.72);
  const cBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 0.07, 14), mats.brass);
  cBase.position.y = 0.035;
  cand.add(cBase);
  const cPole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 1.48, 10), mats.brass);
  cPole.position.y = 0.78;
  cPole.castShadow = true;
  cand.add(cPole);
  const cDish = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.06, 0.05, 14), mats.brass);
  cDish.position.y = 1.52;
  cand.add(cDish);
  animated.flames.push(addCandle(cand, mats, 0, 1.54, 0, 0.16, 0.022));
  animated.flames.push(addCandle(cand, mats, -0.1, 1.52, 0.04, 0.12, 0.017));
  animated.flames.push(addCandle(cand, mats, 0.1, 1.52, -0.04, 0.13, 0.017));
  root.add(cand);

  // =========================================================================
  // 5. MAHOGANY STUDY DESK UNDER GOTHIC WINDOW (x: 2.18..3.92, z: 0.10..0.82)
  // =========================================================================
  const desk = new THREE.Group();
  desk.position.set(3.05, Y, 0.46);
  const dW = 1.72, dD = 0.72, dH = 0.76;

  const dTop = box(dW, 0.06, dD, mats.mahoganyDark);
  dTop.position.y = dH;
  desk.add(dTop);

  // Left & right drawer pedestals
  for (const dx of [-0.62, 0.62]) {
    const ped = box(0.42, dH - 0.04, dD - 0.08, mats.mahogany);
    ped.position.set(dx, (dH - 0.04) / 2, 0);
    desk.add(ped);
    for (const dy of [0.22, 0.42, 0.6]) {
      const pull = box(0.12, 0.025, 0.03, mats.brass, false, false);
      pull.position.set(dx, dy, (dD - 0.08) / 2 + 0.015);
      desk.add(pull);
    }
  }

  // Unrolled parchment scroll + quill & inkwell
  const scroll = box(0.46, 0.008, 0.32, mats.parchment, false, true);
  scroll.position.set(-0.08, dH + 0.034, 0.06);
  scroll.rotation.y = 0.08;
  desk.add(scroll);

  const ink = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.055, 10), mats.iron);
  ink.position.set(0.24, dH + 0.058, -0.04);
  desk.add(ink);
  const quill = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.22, 6), mats.ivory);
  quill.position.set(0.27, dH + 0.16, -0.04);
  quill.rotation.z = -0.35;
  desk.add(quill);

  // Glowing amber & emerald potion vials
  const p1 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), mats.potionEmerald);
  p1.position.set(-0.62, dH + 0.085, -0.1);
  p1.userData.noAO = true;
  desk.add(p1);
  const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.12, 10), mats.potionAmber);
  p2.position.set(-0.48, dH + 0.09, -0.14);
  p2.userData.noAO = true;
  desk.add(p2);

  // Rotating Brass Astrolabe / Mini Orrery (right side of desk)
  const orrBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.06, 12), mats.brass);
  orrBase.position.set(0.62, dH + 0.06, -0.06);
  desk.add(orrBase);
  const orrery = new THREE.Group();
  orrery.position.set(0.62, dH + 0.24, -0.06);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.01, 8, 24), mats.gold);
  orrery.add(ring1);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.008, 8, 24), mats.brass);
  ring2.rotation.x = Math.PI / 3;
  orrery.add(ring2);
  const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), mats.lampGlow);
  sunOrb.userData.noAO = true;
  orrery.add(sunOrb);
  desk.add(orrery);
  animated.orrery = orrery;

  // Stacked leather spellbooks + desk candle
  const bk1 = box(0.24, 0.05, 0.18, mats.emeraldDark);
  bk1.position.set(-0.62, dH + 0.055, 0.14);
  desk.add(bk1);
  const bk2 = box(0.22, 0.045, 0.16, mats.mahoganyDark);
  bk2.position.set(-0.6, dH + 0.102, 0.13);
  bk2.rotation.y = 0.22;
  desk.add(bk2);

  animated.flames.push(addCandle(desk, mats, 0.42, dH + 0.03, 0.12, 0.11, 0.016));
  root.add(desk);

  // Study chair tucked neatly in front of desk (x: 2.78..3.32, z: 0.88..1.34)
  const chair = new THREE.Group();
  chair.position.set(3.05, Y, 1.12);
  chair.rotation.y = Math.PI - 0.14;
  const chSeat = box(0.48, 0.07, 0.46, mats.velvet);
  chSeat.position.y = 0.46;
  chair.add(chSeat);
  const chBack = box(0.48, 0.52, 0.07, mats.mahoganyDark);
  chBack.position.set(0, 0.74, -0.2);
  chair.add(chBack);
  for (const cx of [-0.2, 0.2]) {
    for (const cz of [-0.19, 0.19]) {
      const cLeg = box(0.045, 0.46, 0.045, mats.mahoganyDark);
      cLeg.position.set(cx, 0.23, cz);
      chair.add(cLeg);
    }
  }
  root.add(chair);

  // =========================================================================
  // 6. FLOOR-TO-CEILING ANTIQUE BOOKSHELF (x: 4.06..4.92, z: 0.06..0.46)
  // =========================================================================
  const shelf = new THREE.Group();
  shelf.position.set(4.49, Y, 0.26);
  const sW = 0.86, sH = 2.48, sD = 0.38;

  const sBack = box(sW, sH, 0.04, mats.mahoganyDark);
  sBack.position.set(0, sH / 2, -sD / 2 + 0.02);
  shelf.add(sBack);
  for (const sx of [-sW / 2 + 0.03, sW / 2 - 0.03]) {
    const side = box(0.06, sH, sD, mats.mahogany);
    side.position.set(sx, sH / 2, 0);
    shelf.add(side);
  }
  const crown = box(sW + 0.08, 0.09, sD + 0.06, mats.mahoganyDark);
  crown.position.set(0, sH + 0.02, 0.02);
  shelf.add(crown);

  const bookColors = [0x1c5942, 0x7c2924, 0x263b66, 0x6b4728, 0x4b2b5c, 0xa37b36, 0x183d30, 0x5c2222];
  const bookMats = bookColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.72 }));

  const shelfYs = [0.06, 0.54, 1.02, 1.5, 1.98];
  let bSeed = 42;
  const brnd = () => {
    bSeed = (bSeed * 1664525 + 1013904223) >>> 0;
    return bSeed / 4294967296;
  };
  for (const sy of shelfYs) {
    const plank = box(sW - 0.06, 0.04, sD - 0.02, mats.mahogany);
    plank.position.set(0, sy, 0);
    shelf.add(plank);
    // Pack colorful cloth/leather spellbooks onto each shelf
    let bx = -sW / 2 + 0.08;
    while (bx < sW / 2 - 0.14) {
      const bw = 0.04 + brnd() * 0.045;
      const bh = 0.22 + brnd() * 0.14;
      const bd = 0.22 + brnd() * 0.06;
      const bm = bookMats[Math.floor(brnd() * bookMats.length)];
      const bk = box(bw, bh, bd, bm, true, true);
      bk.position.set(bx + bw / 2, sy + 0.02 + bh / 2, 0.02);
      shelf.add(bk);
      bx += bw + 0.008;
    }
  }
  // Small glowing candle on top shelf nook
  animated.flames.push(addCandle(shelf, mats, 0.26, 2.02, 0.06, 0.1, 0.015));
  root.add(shelf);

  // =========================================================================
  // 7. ORNATE CARVED STONE HEARTH FIREPLACE (back-right, x: 4.98..6.04, z: 0.06..0.64)
  // =========================================================================
  const hearth = new THREE.Group();
  hearth.position.set(5.52, Y, 0.34);

  // Carved stone surround & chimney breast
  const hLeft = box(0.24, 1.32, 0.56, mats.stoneTrim);
  hLeft.position.set(-0.42, 0.66, 0);
  hearth.add(hLeft);
  const hRight = box(0.24, 1.32, 0.56, mats.stoneTrim);
  hRight.position.set(0.42, 0.66, 0);
  hearth.add(hRight);
  const hLintel = box(1.12, 0.26, 0.58, mats.stoneTrim);
  hLintel.position.set(0, 1.24, 0);
  hearth.add(hLintel);
  const hMantel = box(1.22, 0.09, 0.66, mats.mahoganyDark);
  hMantel.position.set(0, 1.4, 0.04);
  hearth.add(hMantel);
  const chimney = box(0.92, 1.42, 0.44, mats.stone);
  chimney.position.set(0, 2.14, -0.06);
  hearth.add(chimney);

  // Hearth slab & dark firebox
  const slab = box(1.22, 0.07, 0.72, mats.stoneTrim);
  slab.position.set(0, 0.035, 0.06);
  hearth.add(slab);
  const firebox = box(0.64, 1.08, 0.14, mats.iron, false, true);
  firebox.position.set(0, 0.58, -0.2);
  hearth.add(firebox);

  // Glowing logs, embers & crackling golden flames
  for (const [lx, ly, lz, rot] of [[-0.08, 0.14, 0.0, 0.28], [0.09, 0.14, 0.02, -0.32], [0, 0.2, -0.04, 0.05]]) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.42, 8), mats.ember);
    log.rotation.z = Math.PI / 2 + rot;
    log.position.set(lx, ly, lz);
    hearth.add(log);
  }
  const fireMat1 = new THREE.MeshBasicMaterial({ color: 0xffa63d });
  const fireMat2 = new THREE.MeshBasicMaterial({ color: 0xffe28a });
  for (const [fx, fy, fz, sc, mat] of [
    [0, 0.34, 0.02, 1.0, fireMat1],
    [-0.12, 0.29, 0.04, 0.72, fireMat2],
    [0.13, 0.3, 0.01, 0.78, fireMat1],
    [0.02, 0.42, 0.03, 0.65, fireMat2],
  ]) {
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.11 * sc, 0.36 * sc, 7), mat);
    fl.position.set(fx, fy, fz);
    fl.userData.noAO = true;
    fl.userData.flicker = { baseY: fy, phase: fx * 19 + fz * 13, isFire: true };
    hearth.add(fl);
    animated.flames.push(fl);
  }

  // Mantel decor: brass clock, emerald crest frame, & warm candles
  const crestFrame = box(0.46, 0.56, 0.04, mats.gold);
  crestFrame.position.set(0, 1.98, 0.17);
  hearth.add(crestFrame);
  const crestIn = box(0.38, 0.48, 0.045, mats.tapestry);
  crestIn.position.set(0, 1.98, 0.175);
  hearth.add(crestIn);

  animated.flames.push(addCandle(hearth, mats, -0.44, 1.445, 0.14, 0.15, 0.02));
  animated.flames.push(addCandle(hearth, mats, -0.34, 1.445, 0.18, 0.1, 0.016));
  animated.flames.push(addCandle(hearth, mats, 0.42, 1.445, 0.14, 0.14, 0.02));
  root.add(hearth);

  root.userData.update = (t) => {
    if (animated.orrery) {
      animated.orrery.rotation.y = t * 0.45;
      animated.orrery.children[1].rotation.z = t * 0.7;
    }
    for (const fl of animated.flames) {
      const f = fl.userData.flicker;
      if (!f) continue;
      const w = Math.sin(t * 7.5 + f.phase) * 0.12 + Math.sin(t * 13.3 + f.phase * 1.7) * 0.07;
      if (f.isFire) {
        fl.scale.set(1 + w * 0.45, 1 + w * 0.9, 1 + w * 0.45);
        fl.position.y = f.baseY + w * 0.04;
      } else {
        fl.scale.set(0.75 * (1 + w * 0.2), 1.8 * (1 + w * 0.35), 0.75 * (1 + w * 0.2));
      }
    }
  };

  return root;
}
