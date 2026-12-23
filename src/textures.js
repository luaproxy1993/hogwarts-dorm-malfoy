import * as THREE from "three";

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Rich warm dark walnut plank floor with subtle grain and amber sheen. */
export function makeFloorTexture() {
  const c = makeCanvas(512, 512);
  const g = c.getContext("2d");
  const rnd = seeded(101);
  g.fillStyle = "#5a3924";
  g.fillRect(0, 0, 512, 512);

  const rows = 8;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 128 + Math.floor(rnd() * 40);
    for (let x = -256; x < 768; x += 256) {
      const px = x + offset;
      const tone = 0.88 + rnd() * 0.24;
      const R = Math.min(255, Math.round(98 * tone));
      const G = Math.min(255, Math.round(62 * tone));
      const B = Math.min(255, Math.round(38 * tone));
      g.fillStyle = `rgb(${R},${G},${B})`;
      g.fillRect(px + 1, r * rowH + 1, 254, rowH - 2);

      // Subtle wood grain lines
      for (let i = 0; i < 14; i++) {
        const gy = r * rowH + 3 + rnd() * (rowH - 6);
        g.strokeStyle = rnd() > 0.5 ? "rgba(35,18,8,0.16)" : "rgba(170,115,68,0.12)";
        g.lineWidth = 1 + rnd() * 1.5;
        g.beginPath();
        g.moveTo(px + 2, gy);
        g.bezierCurveTo(px + 80, gy + (rnd() - 0.5) * 4, px + 170, gy + (rnd() - 0.5) * 4, px + 252, gy);
        g.stroke();
      }
    }
    // Plank seam
    g.fillStyle = "rgba(22,12,6,0.55)";
    g.fillRect(0, r * rowH, 512, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3.2, 2.4);
  t.anisotropy = 8;
  return t;
}

/** Carved Gothic limestone ashlar blocks for upper dorm walls. */
export function makeStoneWallTexture() {
  const c = makeCanvas(512, 512);
  const g = c.getContext("2d");
  const rnd = seeded(202);
  g.fillStyle = "#5a5e6d";
  g.fillRect(0, 0, 512, 512);

  const rows = 8;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * 64;
    for (let x = -128; x < 640; x += 128) {
      const px = x + off;
      const v = 0.88 + rnd() * 0.22;
      const R = Math.round(98 * v);
      const G = Math.round(97 * v);
      const B = Math.round(108 * v);
      g.fillStyle = `rgb(${R},${G},${B})`;
      g.fillRect(px + 2, r * rowH + 2, 124, rowH - 4);
      // Warm stone speckle
      for (let s = 0; s < 18; s++) {
        g.fillStyle = rnd() > 0.5 ? "rgba(220,205,185,0.06)" : "rgba(25,28,38,0.08)";
        g.fillRect(px + 4 + rnd() * 116, r * rowH + 4 + rnd() * (rowH - 8), 4 + rnd() * 10, 3 + rnd() * 6);
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3.4, 1.8);
  t.anisotropy = 8;
  return t;
}

/** Warm mahogany Gothic wainscot paneling. */
export function makeWainscotTexture() {
  const c = makeCanvas(512, 256);
  const g = c.getContext("2d");
  g.fillStyle = "#462b1c";
  g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 4; i++) {
    const x = i * 128;
    g.strokeStyle = "#26150d";
    g.lineWidth = 5;
    g.strokeRect(x + 12, 22, 104, 212);
    g.strokeStyle = "rgba(215,172,102,0.22)";
    g.lineWidth = 2;
    g.strokeRect(x + 18, 28, 92, 200);
    g.fillStyle = "rgba(92,58,36,0.35)";
    g.fillRect(x + 22, 32, 84, 192);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3.5, 1);
  t.anisotropy = 8;
  return t;
}

/** Plush emerald-and-gold Persian rug with ornate Slytherin-noble medallion. */
export function makeRugTexture() {
  const c = makeCanvas(512, 512);
  const g = c.getContext("2d");

  // Deep emerald base
  g.fillStyle = "#174837";
  g.fillRect(0, 0, 512, 512);

  // Outer antique gold border
  g.strokeStyle = "#caa359";
  g.lineWidth = 18;
  g.strokeRect(18, 18, 476, 476);

  // Cream & dark-emerald filigree band
  g.strokeStyle = "#0e2e23";
  g.lineWidth = 24;
  g.strokeRect(42, 42, 428, 428);

  g.strokeStyle = "#dfbf7c";
  g.lineWidth = 5;
  g.strokeRect(42, 42, 428, 428);
  g.strokeRect(64, 64, 384, 384);

  // Corner gold diamonds
  const corners = [[82, 82], [430, 82], [82, 430], [430, 430]];
  g.fillStyle = "#d4af64";
  for (const [cx, cy] of corners) {
    g.beginPath();
    g.moveTo(cx, cy - 16);
    g.lineTo(cx + 16, cy);
    g.lineTo(cx, cy + 16);
    g.lineTo(cx - 16, cy);
    g.closePath();
    g.fill();
  }

  // Center ornate medallion
  g.save();
  g.translate(256, 256);
  g.fillStyle = "#113629";
  g.beginPath();
  g.moveTo(0, -124);
  g.lineTo(106, 0);
  g.lineTo(0, 124);
  g.lineTo(-106, 0);
  g.closePath();
  g.fill();
  g.strokeStyle = "#d9b76e";
  g.lineWidth = 6;
  g.stroke();

  g.fillStyle = "#215c46";
  g.beginPath();
  g.arc(0, 0, 56, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#ebd196";
  g.lineWidth = 4;
  g.stroke();

  // 8-point star motif
  g.fillStyle = "#dfc07d";
  for (let i = 0; i < 8; i++) {
    g.save();
    g.rotate((i * Math.PI) / 4);
    g.beginPath();
    g.moveTo(0, -40);
    g.lineTo(8, -12);
    g.lineTo(0, 0);
    g.lineTo(-8, -12);
    g.closePath();
    g.fill();
    g.restore();
  }
  g.restore();

  // Subtle woven fabric noise
  const rnd = seeded(303);
  for (let y = 0; y < 512; y += 3) {
    g.fillStyle = y % 6 === 0 ? "rgba(255,240,210,0.035)" : "rgba(0,0,0,0.045)";
    g.fillRect(0, y, 512, 1);
  }
  for (let i = 0; i < 1200; i++) {
    g.fillStyle = rnd() > 0.5 ? "rgba(235,210,150,0.05)" : "rgba(0,0,0,0.06)";
    g.fillRect(rnd() * 512, rnd() * 512, 2, 2);
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Emerald-velvet damask curtain fabric with subtle gold shimmer. */
export function makeVelvetTexture() {
  const c = makeCanvas(256, 256);
  const g = c.getContext("2d");
  const grd = g.createLinearGradient(0, 0, 256, 0);
  grd.addColorStop(0, "#103a2c");
  grd.addColorStop(0.25, "#1b5843");
  grd.addColorStop(0.5, "#134232");
  grd.addColorStop(0.75, "#1f614a");
  grd.addColorStop(1, "#103a2c");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);

  // Subtle gold damask diamonds
  g.strokeStyle = "rgba(218,180,104,0.14)";
  g.lineWidth = 1.5;
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      g.beginPath();
      g.moveTo(x + 16, y + 4);
      g.lineTo(x + 28, y + 16);
      g.lineTo(x + 16, y + 28);
      g.lineTo(x + 4, y + 16);
      g.closePath();
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 3);
  return t;
}

/** Slytherin emerald-and-silver wall tapestry / heraldic crest. */
export function makeTapestryTexture() {
  const c = makeCanvas(256, 384);
  const g = c.getContext("2d");
  g.fillStyle = "#11382a";
  g.fillRect(0, 0, 256, 384);
  g.strokeStyle = "#d4af64";
  g.lineWidth = 10;
  g.strokeRect(12, 12, 232, 360);
  g.strokeStyle = "#95b2a6";
  g.lineWidth = 3;
  g.strokeRect(24, 24, 208, 336);

  // Stylized silver serpent S-curve + crescent moon & stars
  g.save();
  g.translate(128, 186);
  g.strokeStyle = "#d8e4df";
  g.lineWidth = 12;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(-26, -78);
  g.bezierCurveTo(55, -85, 58, -12, 0, 0);
  g.bezierCurveTo(-58, 12, -55, 85, 28, 78);
  g.stroke();

  g.fillStyle = "#e3c47b";
  for (const [sx, sy, r] of [[-58, -110, 5], [58, -110, 5], [0, -128, 7], [-58, 110, 5], [58, 110, 5]]) {
    g.beginPath();
    g.arc(sx, sy, r, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
