/** Room units are metres. Origin is the back-left inner corner of the floor. */
export const ROOM_W = 6.15;
export const ROOM_D = 4.15;
export const WALL_H = 2.86;
export const WALL_T = 0.16;
export const PLATFORM_H = 0.24;
export const CHAMFER = 1.5;
export const WALL_FRONT_INSET = 0.92;

/** Tall arched Gothic leaded window on the back wall. */
export const WIN = {
  cx: 3.05,
  width: 1.72,
  height: 1.88,
  sill: 0.72,
  archHeight: 0.56,
};

/** Moonlight slanting from the starry night outside into the dorm (+Z, slightly right). */
export const MOON_DIR = { x: -0.24, y: -0.52, z: 0.82 };

export const COLORS = {
  bg: 0x0b1226,
  studio: 0x0d152c,
  stone: 0x5c6070,
  stoneTrim: 0x737788,
  wallOuter: 0x2a2d3d,
  wainscot: 0x3b261b,
  mahogany: 0x4b2c1d,
  mahoganyDark: 0x331d13,
  walnut: 0x5b3a24,
  platformEdge: 0x2c1b12,
  emerald: 0x164a38,
  emeraldLight: 0x236a50,
  emeraldDark: 0x0d3024,
  gold: 0xd9b366,
  brass: 0xc99c49,
  ivory: 0xf0e4ce,
  cream: 0xe6d5b8,
  parchment: 0xebd9b7,
};

export const DEFAULT_VIEW = {
  target: [3.05, 1.48, 1.98],
  azimuth: (25 * Math.PI) / 180,
  elevation: (24 * Math.PI) / 180,
  distance: 22,
  frustum: 5.88,
};
