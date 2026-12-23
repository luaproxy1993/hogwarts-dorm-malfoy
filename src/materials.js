import * as THREE from "three";
import { COLORS } from "./config.js";
import {
  makeFloorTexture,
  makeStoneWallTexture,
  makeWainscotTexture,
  makeRugTexture,
  makeVelvetTexture,
  makeTapestryTexture,
} from "./textures.js";

export function createMaterials() {
  const floorTex = makeFloorTexture();
  const stoneTex = makeStoneWallTexture();
  const wainscotTex = makeWainscotTexture();
  const rugTex = makeRugTexture();
  const velvetTex = makeVelvetTexture();
  const tapestryTex = makeTapestryTexture();

  return {
    studio: new THREE.MeshLambertMaterial({ color: COLORS.studio }),
    floor: new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.46,
      metalness: 0.06,
    }),
    stone: new THREE.MeshStandardMaterial({
      map: stoneTex,
      roughness: 0.86,
      metalness: 0.04,
    }),
    stoneTrim: new THREE.MeshStandardMaterial({
      color: COLORS.stoneTrim,
      roughness: 0.78,
      metalness: 0.06,
    }),
    wallOuter: new THREE.MeshStandardMaterial({
      color: COLORS.wallOuter,
      roughness: 0.9,
      metalness: 0.02,
    }),
    wainscot: new THREE.MeshStandardMaterial({
      map: wainscotTex,
      roughness: 0.56,
      metalness: 0.06,
    }),
    platformEdge: new THREE.MeshStandardMaterial({
      color: COLORS.platformEdge,
      roughness: 0.55,
      metalness: 0.08,
    }),
    mahogany: new THREE.MeshStandardMaterial({
      color: COLORS.mahogany,
      roughness: 0.42,
      metalness: 0.08,
    }),
    mahoganyDark: new THREE.MeshStandardMaterial({
      color: COLORS.mahoganyDark,
      roughness: 0.48,
      metalness: 0.08,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: COLORS.brass,
      roughness: 0.28,
      metalness: 0.78,
    }),
    gold: new THREE.MeshStandardMaterial({
      color: COLORS.gold,
      roughness: 0.3,
      metalness: 0.72,
    }),
    velvet: new THREE.MeshStandardMaterial({
      map: velvetTex,
      roughness: 0.82,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
    emeraldDark: new THREE.MeshStandardMaterial({
      color: COLORS.emeraldDark,
      roughness: 0.85,
      metalness: 0.04,
    }),
    ivory: new THREE.MeshStandardMaterial({
      color: COLORS.ivory,
      roughness: 0.78,
      metalness: 0.02,
    }),
    cream: new THREE.MeshStandardMaterial({
      color: COLORS.cream,
      roughness: 0.8,
      metalness: 0.02,
    }),
    rug: new THREE.MeshStandardMaterial({
      map: rugTex,
      roughness: 0.92,
      metalness: 0.02,
    }),
    parchment: new THREE.MeshStandardMaterial({
      color: COLORS.parchment,
      roughness: 0.85,
      metalness: 0.0,
    }),
    tapestry: new THREE.MeshStandardMaterial({
      map: tapestryTex,
      roughness: 0.86,
      metalness: 0.06,
    }),
    lampGlow: new THREE.MeshStandardMaterial({
      color: 0xffe4b0,
      emissive: new THREE.Color(0xffb454),
      emissiveIntensity: 2.2,
      roughness: 0.35,
    }),
    candleWax: new THREE.MeshStandardMaterial({
      color: 0xf6ebd4,
      roughness: 0.65,
    }),
    flame: new THREE.MeshBasicMaterial({
      color: 0xffd27a,
    }),
    ember: new THREE.MeshStandardMaterial({
      color: 0x3b170c,
      emissive: new THREE.Color(0xff5e1a),
      emissiveIntensity: 2.6,
      roughness: 0.9,
    }),
    potionAmber: new THREE.MeshStandardMaterial({
      color: 0xffc864,
      emissive: new THREE.Color(0xff9d2e),
      emissiveIntensity: 1.5,
      roughness: 0.15,
      metalness: 0.1,
    }),
    potionEmerald: new THREE.MeshStandardMaterial({
      color: 0x52e0a8,
      emissive: new THREE.Color(0x28b87d),
      emissiveIntensity: 1.4,
      roughness: 0.15,
      metalness: 0.1,
    }),
    iron: new THREE.MeshStandardMaterial({
      color: 0x22252e,
      roughness: 0.55,
      metalness: 0.65,
    }),
  };
}
