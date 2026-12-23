import * as THREE from "three";
import { MOON_DIR, PLATFORM_H, WIN } from "./config.js";

/**
 * Romantic warm-vs-cool Hogwarts lighting:
 * - Cool silver-blue starry moonlight slanting in from the Gothic arched window
 * - Rich warm golden-amber pools from the crackling hearth, bedside lamp, and candelabrum
 * - Generous warm-tinted fill so the luxury dorm feels cozy, inviting, and never muddy.
 */
export function setupLighting(scene) {
  const winCenter = new THREE.Vector3(WIN.cx, PLATFORM_H + WIN.sill + WIN.height * 0.5, 0);
  const dir = new THREE.Vector3(MOON_DIR.x, MOON_DIR.y, MOON_DIR.z).normalize();

  // 1. Cool silver-blue moonlight through the Gothic window (main shadow caster)
  const moon = new THREE.DirectionalLight(0x9bc0ff, 1.95);
  moon.position.copy(winCenter).addScaledVector(dir, -9.5);
  moon.target.position.set(3.0, PLATFORM_H + 0.5, 2.0);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.camera.left = -5.2;
  moon.shadow.camera.right = 5.2;
  moon.shadow.camera.top = 5.0;
  moon.shadow.camera.bottom = -4.2;
  moon.shadow.camera.near = 1.0;
  moon.shadow.camera.far = 26.0;
  moon.shadow.bias = -0.0005;
  moon.shadow.normalBias = 0.025;
  scene.add(moon);
  scene.add(moon.target);

  // 2. Warm crackling hearth fireplace light (right-back golden anchor)
  const hearthLight = new THREE.PointLight(0xff983c, 6.2, 9.5, 1.35);
  hearthLight.position.set(5.45, PLATFORM_H + 0.62, 0.92);
  hearthLight.castShadow = true;
  hearthLight.shadow.mapSize.set(1024, 1024);
  hearthLight.shadow.bias = -0.001;
  scene.add(hearthLight);

  // 3. Warm bedside brass lamp (left-mid cozy golden pool over canopy bed & rug)
  const bedsideLight = new THREE.PointLight(0xffbe68, 4.4, 7.5, 1.35);
  bedsideLight.position.set(0.62, PLATFORM_H + 1.15, 2.48);
  scene.add(bedsideLight);

  // 4. Warm reading-nook candelabrum (front-left glow illuminating Miss Malfoy & rug)
  const candLight = new THREE.PointLight(0xffaa4c, 3.6, 7.2, 1.35);
  candLight.position.set(0.55, PLATFORM_H + 1.72, 3.62);
  scene.add(candLight);

  // 5. Soft warm desk candle fill (illuminating parchment, potions & brass orrery)
  const deskLight = new THREE.PointLight(0xffc97a, 1.9, 4.2, 1.5);
  deskLight.position.set(3.42, PLATFORM_H + 1.12, 0.66);
  scene.add(deskLight);

  // 6. Warm-cool balanced hemisphere + ambient fill so noble woods, stone & velvet read richly
  const hemi = new THREE.HemisphereLight(0xa4beee, 0x82593a, 1.15);
  scene.add(hemi);

  const amb = new THREE.AmbientLight(0x634d3e, 0.62);
  scene.add(amb);

  return {
    moon,
    hearthLight,
    bedsideLight,
    candLight,
    deskLight,
    hemi,
    amb,
    dir,
    winCenter,
    update(t) {
      const f1 = Math.sin(t * 6.4) * 0.42 + Math.sin(t * 14.1) * 0.22;
      hearthLight.intensity = 6.2 + f1;
      candLight.intensity = 3.6 + Math.sin(t * 5.1 + 1.4) * 0.25;
      deskLight.intensity = 1.9 + Math.sin(t * 4.8 + 2.7) * 0.14;
    },
  };
}
