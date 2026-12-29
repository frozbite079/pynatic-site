import * as THREE from 'three';
import { gradientRamp } from './textures.js';

const ramp = gradientRamp();

export function toon({ color = '#ffffff', map = null, emissive = null, emissiveIntensity = 1, side, transparent, opacity } = {}) {
  const m = new THREE.MeshToonMaterial({ color, map, gradientMap: ramp });
  if (emissive) {
    m.emissive = new THREE.Color(emissive);
    m.emissiveIntensity = emissiveIntensity;
  }
  if (side !== undefined) m.side = side;
  if (transparent) {
    m.transparent = true;
    m.opacity = opacity ?? 1;
  }
  return m;
}

const outlineMats = new Map();
function outlineMaterial(color) {
  if (!outlineMats.has(color)) outlineMats.set(color, new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, fog: true }));
  return outlineMats.get(color);
}

// Inverted-hull ink outline whose thickness is uniform in world units.
export function addOutline(mesh, thickness = 0.08, color = '#3a2a22') {
  const geo = mesh.geometry;
  if (!geo.boundingBox) geo.computeBoundingBox();
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  geo.boundingBox.getSize(size);
  geo.boundingBox.getCenter(center);
  const s = new THREE.Vector3(
    1 + (2 * thickness) / Math.max(size.x, 0.001),
    1 + (2 * thickness) / Math.max(size.y, 0.001),
    1 + (2 * thickness) / Math.max(size.z, 0.001),
  );
  const outline = new THREE.Mesh(geo, outlineMaterial(color));
  outline.scale.copy(s);
  outline.position.set(center.x * (1 - s.x), center.y * (1 - s.y), center.z * (1 - s.z));
  outline.userData.isOutline = true;
  outline.raycast = () => {};
  mesh.add(outline);
  return outline;
}

export function shaded(mesh, { cast = true, receive = true } = {}) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

export function part(geometry, material, { outline = 0, outlineColor, cast = true, receive = true } = {}) {
  const mesh = new THREE.Mesh(geometry, material);
  shaded(mesh, { cast, receive });
  if (outline) addOutline(mesh, outline, outlineColor);
  return mesh;
}
