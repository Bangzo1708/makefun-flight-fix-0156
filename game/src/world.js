// The dusk valley: one seeded world of snow peaks, a winding river,
// pine forest, patchwork fields, a lamplit town and the home runway.
import { makeRng, hash2, clamp } from './rng.js';

export const WORLD = {
  valleyHalfWidth: 2600,
  courseLength: 15000,
  runway: { x: 0, z: 14200, width: 90, length: 900, heading: 0 },
};

export function riverCenterX(z) {
  return Math.sin(z * 0.00042) * 620 + Math.sin(z * 0.0013 + 1.7) * 180;
}

export function terrainHeight(x, z, seed) {
  const side = clamp((Math.abs(x) - 1150) / 1500, 0, 1);
  const ridge = side * side * 620;
  const swell = Math.sin(x * 0.0011 + seed) * Math.cos(z * 0.0007) * 34;
  const riverDip = Math.max(0, 1 - Math.abs(x - riverCenterX(z)) / 260) * -26;
  const runwayFlat = clamp(1 - Math.hypot(x - WORLD.runway.x, z - WORLD.runway.z) / 900, 0, 1);
  return (ridge + swell + riverDip + 18) * (1 - runwayFlat) + 6 * runwayFlat;
}

export function biomeAt(x, z, seed) {
  const height = terrainHeight(x, z, seed);
  if (Math.abs(x - riverCenterX(z)) < 95) return 'river';
  if (x < -1750 && z > 5200 && z < 10800) return 'lake';
  if (height > 330) return 'snow';
  if (height > 190) return 'rock';
  const cell = hash2(Math.floor(x / 420), Math.floor(z / 420), seed);
  if (cell < 0.34) return 'forest';
  if (cell < 0.58) return 'field-gold';
  if (cell < 0.78) return 'field-green';
  if (cell < 0.9) return 'meadow';
  return 'orchard';
}

export function buildCourse(seed, level) {
  const rng = makeRng(seed * 7919 + level * 104729);
  const ringCount = 7 + level;
  const rings = [];
  let x = 0;
  for (let i = 0; i < ringCount; i++) {
    const z = 1500 + i * ((WORLD.courseLength - 3200) / ringCount) + rng() * 420;
    x = clamp(x + (rng() - 0.5) * 1500, -1050, 1050);
    const y = 240 + rng() * 330 + Math.sin(i * 1.35) * 70;
    rings.push({ x, y, z, radius: Math.max(74, 118 - level * 7), taken: false });
  }
  return rings;
}

export function buildScenery(seed) {
  const rng = makeRng(seed * 31 + 17);
  const peaks = [];
  for (let i = 0; i < 46; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    peaks.push({
      x: side * (1500 + rng() * 1500),
      z: rng() * WORLD.courseLength,
      height: 430 + rng() * 520,
      radius: 520 + rng() * 620,
    });
  }
  const pines = [];
  for (let i = 0; i < 900; i++) {
    const x = (rng() - 0.5) * 4200;
    const z = rng() * WORLD.courseLength;
    if (Math.abs(x - riverCenterX(z)) < 130) continue;
    pines.push({ x, z, size: 15 + rng() * 22 });
  }
  const town = [];
  for (let i = 0; i < 130; i++) {
    town.push({
      x: 760 + (rng() - 0.5) * 760,
      z: 6600 + (rng() - 0.5) * 1500,
      width: 34 + rng() * 60,
      height: 42 + rng() * 150,
      lit: 0.45 + rng() * 0.55,
    });
  }
  const clouds = [];
  for (let i = 0; i < 42; i++) {
    clouds.push({
      x: (rng() - 0.5) * 5200,
      y: 620 + rng() * 520,
      z: rng() * WORLD.courseLength,
      size: 150 + rng() * 300,
      drift: 2 + rng() * 5,
    });
  }
  const birds = [];
  for (let i = 0; i < 26; i++) {
    birds.push({
      x: (rng() - 0.5) * 1900,
      y: 260 + rng() * 380,
      z: 1200 + rng() * 12000,
      phase: rng() * Math.PI * 2,
      speed: 14 + rng() * 16,
    });
  }
  const stars = [];
  for (let i = 0; i < 240; i++) {
    stars.push({ azimuth: rng() * Math.PI * 2, elevation: 0.12 + rng() * 1.25, twinkle: rng() * 9 });
  }
  return { peaks, pines, town, clouds, birds, stars };
}
