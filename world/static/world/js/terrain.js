import * as THREE from 'three';
import { LANDMARK_POS, WORLD, heightAt, landmarkDistance, mulberry, pathDistance, pathSamples } from './layout.js';
import { groundTexture, leafTexture, pathTexture, stoneTexture, woodTexture } from './textures.js';
import { toon } from './common.js';

export const windUniforms = { uTime: { value: 0 } };

export function createTerrain() {
  const group = new THREE.Group();
  const width = WORLD.xMax - WORLD.xMin;
  const depth = WORLD.zMax - WORLD.zMin;
  const geo = new THREE.PlaneGeometry(width, depth, width, depth);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const cx = (WORLD.xMax + WORLD.xMin) / 2;
  const cz = (WORLD.zMax + WORLD.zMin) / 2;
  const colors = new Float32Array(pos.count * 3);
  const tint = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + cx;
    const z = pos.getZ(i) + cz;
    pos.setXYZ(i, x, heightAt(x, z), z);
    // Large soft patches of lighter / deeper green, like painted washes.
    const patch = 0.5 + 0.25 * Math.sin(x * 0.07 + z * 0.045) + 0.25 * Math.sin(x * 0.19 - z * 0.13);
    tint.setHSL(0.27 + 0.03 * patch, 0.62, 0.52 + 0.1 * patch);
    colors.set([tint.r, tint.g, tint.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const tex = groundTexture();
  tex.repeat.set(width / 4, depth / 4);
  const mesh = new THREE.Mesh(geo, toon({ map: tex }));
  mesh.material.vertexColors = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  group.add(createPathRibbon());
  return group;
}

function createPathRibbon() {
  const half = 2.6;
  const verts = [];
  const uvs = [];
  const idx = [];
  const n = pathSamples.length;
  let dist = 0;
  for (let i = 0; i < n; i++) {
    const p = pathSamples[i];
    const q = pathSamples[Math.min(i + 1, n - 1)];
    const r = pathSamples[Math.max(i - 1, 0)];
    const tx = q.x - r.x;
    const tz = q.z - r.z;
    const len = Math.hypot(tx, tz) || 1;
    const nx = -tz / len;
    const nz = tx / len;
    if (i > 0) dist += Math.hypot(p.x - pathSamples[i - 1].x, p.z - pathSamples[i - 1].z);
    for (const side of [-1, 1]) {
      const x = p.x + nx * half * side;
      const z = p.z + nz * half * side;
      verts.push(x, heightAt(x, z) + 0.1, z);
      uvs.push(side < 0 ? 0 : 1, dist / 5);
    }
    if (i < n - 1) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = toon({ map: pathTexture(), transparent: true });
  mat.depthWrite = false;
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = -2;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  return mesh;
}

// ---------------------------------------------------------------------------
// Wind-swayed instanced vegetation (grass tufts + flowers) with one shader.

const VERT = /* glsl */ `
  #include <fog_pars_vertex>
  uniform float uTime;
  attribute float aMix;
  attribute vec4 aCol;
  attribute vec3 aOffset;
  attribute vec4 aParams;
  attribute vec3 aTint;
  varying vec4 vCol;
  varying vec3 vTint;
  varying float vGust;
  void main() {
    vec3 p = position;
    p.xz *= aParams.z;
    p.y *= aParams.y;
    float c = cos(aParams.x);
    float s = sin(aParams.x);
    p.xz = vec2(p.x * c - p.z * s, p.x * s + p.z * c);
    float wave = sin(uTime * 1.5 + aOffset.x * 0.23 + aOffset.z * 0.17)
               + 0.5 * sin(uTime * 2.9 + aOffset.x * 0.71 + aParams.w * 6.28);
    float gust = sin(uTime * 0.6 + aOffset.x * 0.05 - aOffset.z * 0.09);
    float sway = aMix * aMix;
    p.x += (wave * 0.16 + gust * 0.18) * sway * aParams.y;
    p.z += (wave * 0.07 + gust * 0.1) * sway * aParams.y;
    vec4 mvPosition = viewMatrix * vec4(p + aOffset, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    vCol = aCol;
    vTint = aTint;
    vGust = gust * 0.5 + 0.5;
    #include <fog_vertex>
  }
`;

const FRAG = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>
  varying vec4 vCol;
  varying vec3 vTint;
  varying float vGust;
  void main() {
    vec3 col = mix(vCol.rgb, vCol.rgb * vTint, vCol.a);
    col += vec3(0.07, 0.08, 0.0) * vGust * vCol.a;
    gl_FragColor = vec4(col, 1.0);
    #include <fog_fragment>
  }
`;

function windMaterial() {
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog]);
  uniforms.uTime = windUniforms.uTime; // shared so one write animates every wind mesh
  return new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: THREE.DoubleSide,
    fog: true,
    uniforms,
  });
}

const TILE = 36;
const BLADE_PAD = 3; // tallest blade plus wind sway, so culling never clips a tuft

// Instances are filled once, then bucketed into square tiles so the GPU only draws the tiles in view.
function instanced(baseGeo, count, fill) {
  const offset = new Float32Array(count * 3);
  const params = new Float32Array(count * 4);
  const tint = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) fill(i, offset, params, tint);

  const buckets = new Map();
  for (let i = 0; i < count; i++) {
    const key = `${Math.floor(offset[i * 3] / TILE)},${Math.floor(offset[i * 3 + 2] / TILE)}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(i);
  }

  const material = windMaterial();
  const group = new THREE.Group();
  const box = new THREE.Box3();
  const point = new THREE.Vector3();
  for (const ids of buckets.values()) {
    const n = ids.length;
    const o = new Float32Array(n * 3);
    const p = new Float32Array(n * 4);
    const c = new Float32Array(n * 3);
    box.makeEmpty();
    ids.forEach((src, j) => {
      o.set(offset.subarray(src * 3, src * 3 + 3), j * 3);
      p.set(params.subarray(src * 4, src * 4 + 4), j * 4);
      c.set(tint.subarray(src * 3, src * 3 + 3), j * 3);
      box.expandByPoint(point.set(o[j * 3], o[j * 3 + 1], o[j * 3 + 2]));
    });
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = baseGeo.index;
    geo.setAttribute('position', baseGeo.attributes.position);
    geo.setAttribute('aMix', baseGeo.attributes.aMix);
    geo.setAttribute('aCol', baseGeo.attributes.aCol);
    geo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(o, 3));
    geo.setAttribute('aParams', new THREE.InstancedBufferAttribute(p, 4));
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(c, 3));
    geo.instanceCount = n;
    geo.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    geo.boundingSphere.radius += BLADE_PAD;
    group.add(new THREE.Mesh(geo, material));
  }
  return group;
}

function bladeGeometry() {
  const base = new THREE.Color('#3f7f2c');
  const mid = new THREE.Color('#78bd3e');
  const tip = new THREE.Color('#d9ef7a');
  const pts = [
    [-0.5, 0, 0, base], [0.5, 0, 0, base],
    [-0.36, 0.5, 0.45, mid], [0.36, 0.5, 0.45, mid],
    [0, 1, 1, tip],
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(([x, y]) => [x, y, 0]), 3));
  geo.setAttribute('aMix', new THREE.Float32BufferAttribute(pts.map((p) => p[2]), 1));
  geo.setAttribute('aCol', new THREE.Float32BufferAttribute(pts.flatMap((p) => [p[3].r, p[3].g, p[3].b, 1]), 4));
  geo.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  return geo;
}

export function createGrass(quality) {
  const rnd = mulberry(1234);
  const clumps = quality === 'low' ? 5500 : 15000;
  const perClump = 7;
  const count = clumps * perClump;
  const centers = [];
  while (centers.length < clumps) {
    const x = WORLD.xMin + 30 + rnd() * (WORLD.xMax - WORLD.xMin - 60);
    const z = WORLD.zMin + 40 + rnd() * (WORLD.zMax - WORLD.zMin - 55);
    const h = heightAt(x, z);
    if (h > 5.5 || pathDistance(x, z) < 2.3 || landmarkDistance(x, z) < 8) continue;
    // Density is higher near the journey so the far hills stay cheap.
    if (Math.abs(x) > 55 && rnd() < 0.7) continue;
    centers.push([x, h, z]);
  }
  const tintA = new THREE.Color('#ffffff');
  const tintB = new THREE.Color('#e9ffa8');
  const tmp = new THREE.Color();
  return instanced(bladeGeometry(), count, (i, offset, params, tint) => {
    const [cx, cy, cz] = centers[(i / perClump) | 0];
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 0.55;
    offset.set([cx + Math.cos(a) * r, cy - 0.05, cz + Math.sin(a) * r], i * 3);
    params.set([a + (rnd() - 0.5) * 1.2, 0.65 + rnd() * 0.85, 0.16 + rnd() * 0.12, rnd()], i * 4);
    tmp.copy(tintA).lerp(tintB, rnd());
    tint.set([tmp.r, tmp.g, tmp.b], i * 3);
  });
}

function flowerGeometry() {
  const stemCol = new THREE.Color('#4a8f35');
  const white = new THREE.Color('#ffffff');
  const gold = new THREE.Color('#ffd34d');
  const pos = [];
  const mix = [];
  const col = [];
  const idx = [];
  const push = (x, y, z, m, c, a) => {
    pos.push(x, y, z);
    mix.push(m);
    col.push(c.r, c.g, c.b, a);
    return pos.length / 3 - 1;
  };
  const stemH = 0.55;
  const s0 = push(-0.025, 0, 0, 0, stemCol, 0);
  const s1 = push(0.025, 0, 0, 0, stemCol, 0);
  const s2 = push(-0.02, stemH, 0, 1, stemCol, 0);
  const s3 = push(0.02, stemH, 0, 1, stemCol, 0);
  idx.push(s0, s1, s2, s1, s3, s2);
  const petals = 6;
  const centre = push(0, stemH + 0.04, 0, 1, gold, 0);
  const ring = [];
  for (let i = 0; i < petals * 2; i++) {
    const ang = (i / (petals * 2)) * Math.PI * 2;
    const r = i % 2 ? 0.12 : 0.26;
    ring.push(push(Math.cos(ang) * r, stemH + (i % 2 ? 0.05 : 0.1), Math.sin(ang) * r, 1, white, 1));
  }
  const hub = push(0, stemH + 0.07, 0, 1, white, 1);
  for (let i = 0; i < ring.length; i++) idx.push(hub, ring[i], ring[(i + 1) % ring.length]);
  const cr = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    cr.push(push(Math.cos(ang) * 0.07, stemH + 0.11, Math.sin(ang) * 0.07, 1, gold, 0));
  }
  for (let i = 0; i < 6; i++) idx.push(centre + 0, cr[i], cr[(i + 1) % 6]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aMix', new THREE.Float32BufferAttribute(mix, 1));
  geo.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 4));
  geo.setIndex(idx);
  return geo;
}

export function createFlowers(quality) {
  const rnd = mulberry(777);
  const patches = quality === 'low' ? 70 : 150;
  const perPatch = 30;
  const palette = [
    new THREE.Color('#ffffff'), new THREE.Color('#ffe066'), new THREE.Color('#ff9ec4'),
    new THREE.Color('#ff7a7a'), new THREE.Color('#c9a6ff'),
    // HDR values on purpose: these glow through the bloom pass.
    new THREE.Color(0.55, 1.5, 2.2),
  ];
  const spots = [];
  while (spots.length < patches) {
    const x = WORLD.xMin + 40 + rnd() * (WORLD.xMax - WORLD.xMin - 80);
    const z = WORLD.zMin + 45 + rnd() * (WORLD.zMax - WORLD.zMin - 60);
    if (Math.abs(x) > 60 || pathDistance(x, z) < 3 || heightAt(x, z) > 4 || landmarkDistance(x, z) < 9) continue;
    const roll = rnd();
    spots.push({ x, z, color: palette[roll < 0.14 ? 5 : Math.floor(rnd() * 5)] });
  }
  return instanced(flowerGeometry(), patches * perPatch, (i, offset, params, tint) => {
    const s = spots[(i / perPatch) | 0];
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 3.2;
    const x = s.x + Math.cos(a) * r;
    const z = s.z + Math.sin(a) * r;
    offset.set([x, heightAt(x, z) - 0.03, z], i * 3);
    params.set([rnd() * 6.28, 0.9 + rnd() * 0.9, 0.9 + rnd() * 0.5, rnd()], i * 4);
    tint.set([s.color.r, s.color.g, s.color.b], i * 3);
  });
}

// ---------------------------------------------------------------------------
// Trees and rocks (instanced, toon-shaded, inked outlines)

export function createTrees(quality) {
  const rnd = mulberry(4242);
  const group = new THREE.Group();
  const trunks = [];
  const blobs = [];
  const want = quality === 'low' ? 40 : 75;
  const taken = [];
  let tries = 0;
  while (trunks.length < want && tries++ < 4000) {
    const x = WORLD.xMin + 20 + rnd() * (WORLD.xMax - WORLD.xMin - 40);
    const z = WORLD.zMin + 30 + rnd() * (WORLD.zMax - WORLD.zMin - 50);
    if (Math.abs(x) < 14 && rnd() < 0.85) continue;
    if (pathDistance(x, z) < 9) continue;
    if (Object.values(LANDMARK_POS).some((p) => Math.hypot(p.x - x, p.z - z) < 15)) continue;
    if (taken.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 7)) continue;
    const y = heightAt(x, z);
    if (y > 8) continue;
    taken.push([x, z]);
    const scale = 0.8 + rnd() * 0.9;
    trunks.push({ x, y, z, scale, rot: rnd() * 6.28 });
    const roll = rnd();
    const hue = roll < 0.18 ? 'pink' : roll < 0.4 ? 'yellow' : 'green';
    const n = 4;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + rnd();
      const spread = k === 0 ? 0 : 1.7 * scale;
      blobs.push({
        x: x + Math.cos(a) * spread,
        y: y + (3.6 + (k === 0 ? 1.8 : rnd() * 0.9)) * scale,
        z: z + Math.sin(a) * spread,
        r: (k === 0 ? 2.6 : 2.0 + rnd() * 0.5) * scale,
        hue,
        shade: rnd(),
      });
    }
  }

  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.55, 4.4, 8);
  trunkGeo.translate(0, 2.2, 0);
  const trunkMesh = new THREE.InstancedMesh(trunkGeo, toon({ map: woodTexture() }), trunks.length);
  const outlineTrunk = new THREE.InstancedMesh(trunkGeo, new THREE.MeshBasicMaterial({ color: '#3a2418', side: THREE.BackSide }), trunks.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  trunks.forEach((t, i) => {
    q.setFromEuler(e.set(0, t.rot, 0));
    trunkMesh.setMatrixAt(i, m.compose(new THREE.Vector3(t.x, t.y - 0.2, t.z), q, new THREE.Vector3(t.scale, t.scale, t.scale)));
    outlineTrunk.setMatrixAt(i, m.compose(new THREE.Vector3(t.x, t.y - 0.25, t.z), q, new THREE.Vector3(t.scale * 1.14, t.scale * 1.02, t.scale * 1.14)));
  });
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;

  const leafGeo = new THREE.IcosahedronGeometry(1, 2);
  const pos = leafGeo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const bump = 1 + 0.16 * Math.sin(v.x * 4.1 + v.y * 3.3) * Math.cos(v.z * 3.7);
    pos.setXYZ(i, v.x * bump, v.y * bump * 0.86, v.z * bump);
  }
  leafGeo.computeVertexNormals();
  const leafMat = toon({ map: leafTexture('#7fcf45', '#c8ee73', '#4a9a30') });
  const blobMesh = new THREE.InstancedMesh(leafGeo, leafMat, blobs.length);
  const outlineBlob = new THREE.InstancedMesh(leafGeo, new THREE.MeshBasicMaterial({ color: '#2f5b22', side: THREE.BackSide }), blobs.length);
  const tints = {
    green: ['#ffffff', '#f4ffd0'],
    yellow: ['#ffe9a0', '#fff2b8'],
    pink: ['#ffc2dc', '#ffe0ee'],
  };
  const c = new THREE.Color();
  blobs.forEach((b, i) => {
    q.identity();
    blobMesh.setMatrixAt(i, m.compose(new THREE.Vector3(b.x, b.y, b.z), q, new THREE.Vector3(b.r, b.r, b.r)));
    outlineBlob.setMatrixAt(i, m.compose(new THREE.Vector3(b.x, b.y, b.z), q, new THREE.Vector3(b.r * 1.045, b.r * 1.045, b.r * 1.045)));
    c.set(tints[b.hue][0]).lerp(c.clone().set(tints[b.hue][1]), b.shade);
    blobMesh.setColorAt(i, c);
  });
  blobMesh.castShadow = true;
  blobMesh.receiveShadow = true;
  group.add(trunkMesh, outlineTrunk, blobMesh, outlineBlob);
  group.userData.colliders = trunks.map((t) => [t.x, t.z, 0.55 * t.scale]);
  return group;
}

export function createRocks() {
  const rnd = mulberry(99);
  const spots = [];
  let tries = 0;
  while (spots.length < 34 && tries++ < 2000) {
    const x = WORLD.xMin + 30 + rnd() * (WORLD.xMax - WORLD.xMin - 60);
    const z = WORLD.zMin + 45 + rnd() * (WORLD.zMax - WORLD.zMin - 60);
    if (Math.abs(x) > 70 || pathDistance(x, z) < 4.5) continue;
    if (Object.values(LANDMARK_POS).some((p) => Math.hypot(p.x - x, p.z - z) < 10)) continue;
    spots.push({ x, z, s: 0.5 + rnd() * 1.1, r: rnd() * 6 });
  }
  const geo = new THREE.DodecahedronGeometry(1, 0);
  const mesh = new THREE.InstancedMesh(geo, toon({ map: stoneTexture() }), spots.length);
  const ink = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: '#2b2f3c', side: THREE.BackSide }), spots.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  spots.forEach((s, i) => {
    q.setFromEuler(e.set(0, s.r, 0));
    const p = new THREE.Vector3(s.x, heightAt(s.x, s.z) + s.s * 0.3, s.z);
    mesh.setMatrixAt(i, m.compose(p, q, new THREE.Vector3(s.s, s.s * 0.7, s.s * 0.9)));
    ink.setMatrixAt(i, m.compose(p, q, new THREE.Vector3(s.s * 1.07, s.s * 0.77, s.s * 0.97)));
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const g = new THREE.Group();
  g.add(mesh, ink);
  return g;
}
