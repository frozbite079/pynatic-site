import * as THREE from 'three';

// [x, z] spots along the journey. They are nudged out of colliders at creation time.
const SPOTS = [
  [4, 30], [-7, 18], [-3, 5], [-25, -9], [8, -22], [-7, -38],
  [13, -52], [26, -62], [-3, -74], [-26, -96], [3, -108], [-5, -124],
];
const PICKUP_RADIUS = 1.5;

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(190,255,150,0.95)');
  grad.addColorStop(0.35, 'rgba(120,230,110,0.35)');
  grad.addColorStop(1, 'rgba(120,230,110,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function leafGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5);
  s.bezierCurveTo(0.55, -0.25, 0.5, 0.3, 0, 0.62);
  s.bezierCurveTo(-0.5, 0.3, -0.55, -0.25, 0, -0.5);
  return new THREE.ShapeGeometry(s, 10);
}

// Glowing leaves to collect while exploring, plus the sparkle burst when one is picked up.
export function createQuest({ explorer }) {
  const group = new THREE.Group();
  group.visible = false;

  const leafMat = new THREE.MeshBasicMaterial({ color: '#a6ff6b', side: THREE.DoubleSide, toneMapped: false });
  const stemMat = new THREE.MeshBasicMaterial({ color: '#5fd06a', toneMapped: false });
  const haloMat = new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const beamMat = new THREE.MeshBasicMaterial({ color: '#b8ff8a', transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const geo = leafGeometry();
  const beamGeo = new THREE.CylinderGeometry(0.05, 0.22, 9, 8, 1, true);

  const leaves = SPOTS.map(([sx, sz], i) => {
    const { x, z } = explorer.clearPoint(sx, sz, 1.6);
    const y = explorer.groundAt(x, z) + 1.25;
    const holder = new THREE.Group();
    holder.position.set(x, y, z);
    const spin = new THREE.Group();
    const leaf = new THREE.Mesh(geo, leafMat);
    leaf.scale.setScalar(0.9);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 5), stemMat);
    stem.position.y = 0.05;
    spin.add(leaf, stem);
    const halo = new THREE.Sprite(haloMat);
    halo.scale.setScalar(2.6);
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.y = 3.8;
    holder.add(spin, halo, beam);
    group.add(holder);
    return { id: i, holder, spin, baseY: y, got: false, phase: i * 1.7 };
  });

  const bursts = [];
  function burst(position, color = '#c9ff9a', count = 18) {
    const pos = new Float32Array(count * 3);
    const vel = [];
    for (let i = 0; i < count; i++) {
      pos.set([position.x, position.y, position.z], i * 3);
      const a = Math.random() * Math.PI * 2;
      const up = 1 + Math.random() * 3;
      const sp = 1.5 + Math.random() * 2.5;
      vel.push(new THREE.Vector3(Math.cos(a) * sp, up, Math.sin(a) * sp));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ color, size: 0.3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const pts = new THREE.Points(g, m);
    pts.frustumCulled = false;
    group.add(pts);
    bursts.push({ pts, vel, life: 0 });
  }

  const api = {
    group,
    total: leaves.length,
    onCollect: null,
    collectedCount: () => leaves.filter((l) => l.got).length,
    setCollected(ids) {
      const set = new Set(ids);
      leaves.forEach((l) => {
        l.got = set.has(l.id);
        l.holder.visible = !l.got;
      });
    },
    burstAt(position, color, count) { burst(position, color, count); },
    update(dt, t, active) {
      group.visible = explorer.character.visible;
      const c = explorer.character.position;
      for (const l of leaves) {
        if (l.got) continue;
        l.spin.rotation.y = t * 2 + l.phase;
        l.holder.position.y = l.baseY + Math.sin(t * 2 + l.phase) * 0.18;
        if (!active) continue;
        const dx = c.x - l.holder.position.x;
        const dz = c.z - l.holder.position.z;
        if (dx * dx + dz * dz < PICKUP_RADIUS * PICKUP_RADIUS && Math.abs(c.y + 1 - l.holder.position.y) < 2.4) {
          l.got = true;
          l.holder.visible = false;
          burst(l.holder.position);
          api.onCollect?.(l.id, api.collectedCount());
        }
      }
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.life += dt;
        const arr = b.pts.geometry.attributes.position;
        b.vel.forEach((v, k) => {
          v.y -= 6 * dt;
          arr.setXYZ(k, arr.getX(k) + v.x * dt, arr.getY(k) + v.y * dt, arr.getZ(k) + v.z * dt);
        });
        arr.needsUpdate = true;
        b.pts.material.opacity = Math.max(0, 1 - b.life / 0.9);
        if (b.life > 0.9) {
          group.remove(b.pts);
          b.pts.geometry.dispose();
          b.pts.material.dispose();
          bursts.splice(i, 1);
        }
      }
    },
  };
  return api;
}
