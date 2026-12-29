import * as THREE from 'three';

// Winding dirt path through the meadow (x, z). The camera journey follows it.
const PATH_POINTS = [
  [0, 60], [3, 32], [0, 10], [6, -12], [0, -32],
  [-3, -52], [2, -72], [4, -92], [0, -112], [2, -138],
];

export const LANDMARK_POS = {
  om: new THREE.Vector3(9, 0, 28),
  web: new THREE.Vector3(-12, 0, -2),
  ai: new THREE.Vector3(13, 0, -52),
  desktop: new THREE.Vector3(15, 0, -74),
  mobile: new THREE.Vector3(-14, 0, -93),
  blog: new THREE.Vector3(16, 0, -110),
  contact: new THREE.Vector3(7, 0, -128),
};

// One scroll "page" per stop. `pos` = camera, `target` = what it looks at,
// `yaw` (degrees, + = turn right) pushes the landmark to the side opposite the text panel.
const Y_AXIS = new THREE.Vector3(0, 1, 0);
function stop(id, pos, target, yaw = 0) {
  const d = new THREE.Vector3(target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]);
  d.applyAxisAngle(Y_AXIS, (-yaw * Math.PI) / 180);
  return { id, pos, target, look: [pos[0] + d.x, pos[1] + d.y, pos[2] + d.z] };
}

export const STOPS = [
  stop('hero', [0, 7, 46], [-2, 8, 0]),
  stop('web', [3, 4.8, 11], [-12, 5, -2], 24),
  stop('ai', [2, 6, -35], [13, 6, -52], -24),
  stop('desktop', [2, 6, -59], [15, 5, -74], 24),
  stop('mobile', [1, 6, -77], [-14, 6.5, -93], -24),
  stop('blog', [1, 6.4, -90], [16, 4.4, -110], -25),
  stop('contact', [3, 4.6, -112], [7, 4, -128], 24),
];

export const WORLD = { xMin: -140, xMax: 140, zMin: -190, zMax: 90 };

const pathCurve = new THREE.CatmullRomCurve3(
  PATH_POINTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'catmullrom', 0.5,
);
export const pathSamples = pathCurve.getSpacedPoints(420);

export function pathDistance(x, z) {
  let best = Infinity;
  for (let i = 0; i < pathSamples.length; i++) {
    const dx = pathSamples[i].x - x;
    const dz = pathSamples[i].z - z;
    const d = dx * dx + dz * dz;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

export function landmarkDistance(x, z) {
  let best = Infinity;
  for (const p of Object.values(LANDMARK_POS)) best = Math.min(best, Math.hypot(p.x - x, p.z - z));
  return best;
}

const sstep = THREE.MathUtils.smoothstep;

export function heightAt(x, z) {
  const rolling =
    2.4 * Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.037) +
    1.3 * Math.sin(x * 0.11 + z * 0.07) +
    0.5 * Math.sin(x * 0.23 - z * 0.19);
  const calm = Math.min(sstep(pathDistance(x, z), 3, 20), sstep(landmarkDistance(x, z), 7, 18));
  const rim =
    sstep(Math.abs(x), 42, 105) * (22 + 6 * Math.sin(z * 0.04 + x * 0.02)) +
    sstep(-z, 148, 178) * 30;
  return rolling * (0.12 + 0.88 * calm) + rim;
}

export function groundY(x, z) {
  return heightAt(x, z);
}

export function mulberry(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Light comes from behind-left of the journey so landmarks are front-lit.
export const SUN_DIR = new THREE.Vector3(-0.5, 0.62, 0.6).normalize();
// The painted sun disc sits ahead-left so it is visible in the sky.
export const SKY_SUN_DIR = new THREE.Vector3(-0.4, 0.36, -0.84).normalize();
