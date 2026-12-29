import * as THREE from 'three';
import { LANDMARK_POS, STOPS, heightAt, mulberry } from './layout.js';
import { part, toon } from './common.js';
import { createCharacter } from './character.js';
import {
  balloonTexture, bookPageTexture, bubbleTexture, browserTexture, desktopScreenTexture, phoneScreenTexture, plasterTexture, roofTexture,
  runeTexture, stoneTexture, textPlate, woodTexture,
} from './textures.js';

const glow = (r, g, b, extra = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), ...extra });

function placeFacingCamera(group, key, stopIndex) {
  const p = LANDMARK_POS[key];
  group.position.set(p.x, heightAt(p.x, p.z), p.z);
  const cam = STOPS[stopIndex].pos;
  group.rotation.y = Math.atan2(cam[0] - p.x, cam[2] - p.z);
}

function signpost(label, { color = '#8c5b3a', fg = '#fff4d6' } = {}) {
  const g = new THREE.Group();
  const post = part(new THREE.CylinderGeometry(0.1, 0.13, 2.4, 8), toon({ map: woodTexture() }), { outline: 0.04 });
  post.position.y = 1.2;
  const plate = part(
    new THREE.BoxGeometry(2.3, 0.86, 0.14),
    new THREE.MeshToonMaterial({ map: textPlate(label, { bg: color, fg }) }),
    { outline: 0.04 },
  );
  plate.position.set(0, 2.3, 0.06);
  g.add(post, plate);
  return g;
}

function bush(color = '#6fbf3f', r = 0.8) {
  const m = part(new THREE.IcosahedronGeometry(r, 1), toon({ color }), { outline: 0.05, outlineColor: '#2f5b22' });
  m.scale.y = 0.8;
  return m;
}

// ---------------------------------------------------------------------------
function buildWeb() {
  const g = new THREE.Group();
  const plaster = toon({ map: plasterTexture() });
  const stone = toon({ map: stoneTexture() });
  const wood = toon({ map: woodTexture() });

  const base = part(new THREE.BoxGeometry(7.6, 0.8, 6.4), stone, { outline: 0.06 });
  base.position.y = 0.4;
  const walls = part(new THREE.BoxGeometry(6.4, 3.4, 5.2), plaster, { outline: 0.07 });
  walls.position.y = 2.5;
  const roofTex = roofTexture();
  roofTex.repeat.set(3, 2);
  const roof = part(new THREE.ConeGeometry(4, 3.2, 4), toon({ map: roofTex }), { outline: 0.08 });
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.3, 1, 1.12);
  roof.position.y = 6.8;
  const chimney = part(new THREE.BoxGeometry(0.9, 2.2, 0.9), stone, { outline: 0.05 });
  chimney.position.set(1.8, 7.2, -0.8);

  const turretWall = part(new THREE.CylinderGeometry(1.5, 1.6, 6.4, 14), plaster, { outline: 0.07 });
  turretWall.position.set(-3.5, 3.6, -1.6);
  const turretRoofTex = roofTexture('#4673b3');
  turretRoofTex.repeat.set(3, 1);
  const turretRoof = part(new THREE.ConeGeometry(2.1, 2.6, 14), toon({ map: turretRoofTex }), { outline: 0.07 });
  turretRoof.position.set(-3.5, 8.1, -1.6);
  const pole = part(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), wood);
  pole.position.set(-3.5, 10.2, -1.6);
  const flag = part(new THREE.PlaneGeometry(1, 0.6), toon({ color: '#ff8a5c', side: THREE.DoubleSide }), { cast: false });
  flag.position.set(-3.0, 10.6, -1.6);
  flag.name = 'flag';

  const door = part(new THREE.BoxGeometry(1.3, 2.1, 0.2), wood, { outline: 0.04 });
  door.position.set(0, 1.85, 2.65);
  const arch = part(new THREE.CircleGeometry(0.65, 16, 0, Math.PI), wood, { cast: false });
  arch.position.set(0, 2.9, 2.76);
  const knob = part(new THREE.SphereGeometry(0.09, 8, 8), toon({ color: '#ffd34d' }), { cast: false });
  knob.position.set(0.4, 1.8, 2.8);

  g.add(base, walls, roof, chimney, turretWall, turretRoof, pole, flag, door, arch, knob);

  const windowMat = glow(1.5, 1.15, 0.65);
  for (const x of [-2.1, 2.1]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.3), windowMat);
    win.position.set(x, 2.9, 2.62);
    const frame = part(new THREE.BoxGeometry(1.5, 1.6, 0.1), wood, { outline: 0.03, cast: false });
    frame.position.set(x, 2.9, 2.58);
    const cross = part(new THREE.BoxGeometry(0.07, 1.3, 0.05), wood, { cast: false });
    cross.position.set(x, 2.9, 2.66);
    const cross2 = part(new THREE.BoxGeometry(1.2, 0.07, 0.05), wood, { cast: false });
    cross2.position.set(x, 2.9, 2.66);
    const box = part(new THREE.BoxGeometry(1.5, 0.35, 0.5), wood, { outline: 0.03 });
    box.position.set(x, 2.0, 2.9);
    g.add(frame, win, cross, cross2, box);
    ['#ff7aa8', '#fff27a', '#ffffff', '#ff9f5a'].forEach((c, i) => {
      const f = part(new THREE.SphereGeometry(0.17, 8, 8), toon({ color: c }), { cast: false });
      f.position.set(x - 0.5 + i * 0.33, 2.3, 2.95);
      g.add(f);
    });
  }

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), glow(2.2, 1.5, 0.6));
  lamp.position.set(1.3, 3.5, 3.0);
  g.add(lamp);
  const light = new THREE.PointLight('#ffc57a', 25, 16, 2);
  light.position.set(0.5, 3.6, 3.6);
  g.add(light);

  const sign = signpost('WEB');
  sign.position.set(4.6, 0, 3.6);
  sign.rotation.y = -0.3;
  g.add(sign);
  [[-4.6, 3, '#6fbf3f', 1], [4.6, -2, '#7fcf45', 0.9], [-4.2, 3.6, '#5eae38', 0.7]].forEach(([x, z, c, r]) => {
    const b = bush(c, r);
    b.position.set(x, r * 0.5, z);
    g.add(b);
  });

  const windows = [];
  [[-3.4, 9.2, 4.2, 0, 0.35], [0.2, 10.8, 3.4, 1, -0.1], [3.6, 8.6, 4.4, 2, -0.35]].forEach(([x, y, z, v, ry], i) => {
    const holder = new THREE.Group();
    const screenMat = new THREE.MeshBasicMaterial({ map: browserTexture(['#ffb347', '#6fb7ff', '#ff8fb8'][i], v), side: THREE.DoubleSide, transparent: true });
    screenMat.color.setScalar(1.1);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.1), screenMat);
    holder.add(screen);
    holder.position.set(x, y, z);
    holder.rotation.y = ry;
    holder.userData = { baseY: y, phase: i * 1.7 };
    windows.push(holder);
    g.add(holder);
  });

  g.userData.update = (t) => {
    windows.forEach((w) => {
      w.position.y = w.userData.baseY + Math.sin(t * 0.9 + w.userData.phase) * 0.35;
      w.rotation.z = Math.sin(t * 0.6 + w.userData.phase) * 0.04;
    });
    flag.rotation.y = Math.sin(t * 3) * 0.25;
    flag.scale.x = 1 + Math.sin(t * 5) * 0.08;
  };
  return g;
}

// ---------------------------------------------------------------------------
function buildAI() {
  const g = new THREE.Group();
  const stone = toon({ map: stoneTexture('#9aa3bd') });

  const platform = part(new THREE.CylinderGeometry(5.2, 5.6, 0.7, 28), stone, { outline: 0.06 });
  platform.position.y = 0.35;
  const runeMat = new THREE.MeshBasicMaterial({ map: runeTexture('#7be0ff'), transparent: true, depthWrite: false });
  runeMat.color.setScalar(1.5);
  const runes = new THREE.Mesh(new THREE.CircleGeometry(4.9, 48), runeMat);
  runes.rotation.x = -Math.PI / 2;
  runes.position.y = 0.73;
  g.add(platform, runes);

  const rnd = mulberry(17);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const h = 3 + rnd() * 2.2;
    const s = part(new THREE.BoxGeometry(0.95, h, 0.7), stone, { outline: 0.06 });
    s.position.set(Math.cos(a) * 4.5, 0.7 + h / 2, Math.sin(a) * 4.5);
    s.rotation.set((rnd() - 0.5) * 0.12, -a + Math.PI / 2, (rnd() - 0.5) * 0.12);
    const rune = new THREE.Mesh(new THREE.PlaneGeometry(0.3, h * 0.6), glow(0.5, 1.6, 2.2));
    rune.position.set(0, 0, 0.36);
    s.add(rune);
    g.add(s);
  }

  const crystal = new THREE.Group();
  const outer = part(
    new THREE.OctahedronGeometry(1.5, 0),
    new THREE.MeshToonMaterial({
      color: '#9cecff', emissive: new THREE.Color('#2b9fd0'), emissiveIntensity: 0.9,
      transparent: true, opacity: 0.88, gradientMap: toon().gradientMap,
    }),
    { outline: 0.07, outlineColor: '#1d5f86', cast: false },
  );
  outer.scale.set(1, 2.3, 1);
  const inner = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), glow(0.5, 1.9, 2.6));
  inner.scale.set(1, 2.3, 1);
  crystal.add(outer, inner);
  crystal.position.y = 6.3;
  g.add(crystal);

  const ringMat = glow(0.45, 1.5, 2.2);
  const rings = [0, 1].map((i) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.7 + i * 0.5, 0.06, 8, 72), ringMat);
    ring.rotation.set(i ? 1.1 : 0.4, 0, i ? 0.6 : 0);
    crystal.add(ring);
    return ring;
  });

  const shardGeo = new THREE.OctahedronGeometry(0.28, 0);
  const shards = [];
  for (let i = 0; i < 8; i++) {
    const s = new THREE.Mesh(shardGeo, glow(0.5, 1.7, 2.4));
    s.scale.y = 1.8;
    s.userData = { a: (i / 8) * Math.PI * 2, r: 3.6 + (i % 3) * 0.5, h: (i % 4) * 0.9 - 1.2, sp: 0.4 + (i % 3) * 0.12 };
    crystal.add(s);
    shards.push(s);
  }

  // Holographic neural network floating in front of the shrine.
  const net = new THREE.Group();
  const layers = [3, 5, 5, 3];
  const nodes = layers.map((n, li) => Array.from({ length: n }, (_, k) => new THREE.Vector3((li - 1.5) * 1.7, (k - (n - 1) / 2) * 0.85, 0)));
  const lineVerts = [];
  for (let li = 0; li < layers.length - 1; li++) {
    for (const a of nodes[li]) for (const b of nodes[li + 1]) lineVerts.push(a.x, a.y, a.z, b.x, b.y, b.z);
  }
  const lines = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lineVerts, 3)),
    new THREE.LineBasicMaterial({ color: new THREE.Color(0.3, 1.0, 1.5), transparent: true, opacity: 0.45 }),
  );
  net.add(lines);
  const nodeGeo = new THREE.SphereGeometry(0.17, 10, 10);
  const nodeMeshes = nodes.flat().map((p, i) => {
    const m = new THREE.Mesh(nodeGeo, glow(0.5, 1.7, 2.4));
    m.position.copy(p);
    m.userData.phase = i * 0.7;
    net.add(m);
    return m;
  });
  net.position.set(-6.2, 5.6, 3.2);
  net.rotation.y = 0.5;
  g.add(net);

  const light = new THREE.PointLight('#7be0ff', 60, 26, 2);
  light.position.set(0, 6.3, 0);
  g.add(light);

  const sign = signpost('AI', { color: '#3d4f7c' });
  sign.position.set(5.8, 0, 4.4);
  sign.rotation.y = -0.4;
  g.add(sign);

  g.userData.update = (t) => {
    crystal.position.y = 6.3 + Math.sin(t * 0.9) * 0.35;
    crystal.rotation.y = t * 0.5;
    rings[0].rotation.z = t * 0.7;
    rings[1].rotation.x = 1.1 + t * 0.5;
    shards.forEach((s) => {
      const u = s.userData;
      const a = u.a + t * u.sp;
      s.position.set(Math.cos(a) * u.r, u.h + Math.sin(t + u.a) * 0.3, Math.sin(a) * u.r);
      s.rotation.y = t;
    });
    runes.rotation.z = t * 0.08;
    inner.scale.setScalar(1 + Math.sin(t * 2) * 0.06);
    inner.scale.y = 2.3 * (1 + Math.sin(t * 2) * 0.06);
    nodeMeshes.forEach((m) => m.scale.setScalar(0.8 + 0.35 * Math.sin(t * 2.2 + m.userData.phase)));
    net.position.y = 5.6 + Math.sin(t * 0.8 + 1) * 0.3;
    light.intensity = 55 + Math.sin(t * 2) * 8;
  };
  return g;
}

// ---------------------------------------------------------------------------
function buildMobile() {
  const g = new THREE.Group();
  const plaster = toon({ map: plasterTexture('#f8ecd2') });
  const stone = toon({ map: stoneTexture() });
  const wood = toon({ map: woodTexture() });

  const foot = part(new THREE.CylinderGeometry(3.1, 3.3, 0.9, 14), stone, { outline: 0.06 });
  foot.position.y = 0.45;
  const tower = part(new THREE.CylinderGeometry(1.9, 2.8, 7, 14), plaster, { outline: 0.07 });
  tower.position.y = 4.4;
  const capTex = roofTexture('#3f7fcf');
  capTex.repeat.set(3, 1);
  const cap = part(new THREE.ConeGeometry(2.4, 2.8, 14), toon({ map: capTex }), { outline: 0.07 });
  cap.position.y = 9.3;
  const door = part(new THREE.BoxGeometry(1.2, 2.1, 0.2), wood, { outline: 0.04 });
  door.position.set(0, 2.05, 2.62);
  const arch = part(new THREE.CircleGeometry(0.6, 16, 0, Math.PI), wood, { cast: false });
  arch.position.set(0, 3.1, 2.73);
  const win = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16), glow(1.5, 1.15, 0.65));
  win.position.set(0, 5.4, 2.3);
  const winRing = part(new THREE.TorusGeometry(0.58, 0.08, 8, 20), wood, { cast: false });
  winRing.position.copy(win.position);
  g.add(foot, tower, cap, door, arch, win, winRing);

  const rotor = new THREE.Group();
  rotor.position.set(0, 8.1, 2.5);
  const hub = part(new THREE.SphereGeometry(0.4, 12, 12), toon({ color: '#c9a27a' }), { outline: 0.05 });
  rotor.add(hub);
  const sailTex = plasterTexture('#fff1d0');
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i / 4) * Math.PI * 2;
    const spar = part(new THREE.BoxGeometry(0.2, 7.2, 0.14), wood, { outline: 0.03 });
    spar.position.y = 3.8;
    const sail = part(new THREE.BoxGeometry(1.35, 4.8, 0.05), toon({ map: sailTex, color: ['#ffffff', '#ffd5e4', '#d6ecff', '#fff3b0'][i] }), { outline: 0.03, cast: false });
    sail.position.set(0.8, 4.4, 0);
    arm.add(spar, sail);
    rotor.add(arm);
  }
  g.add(rotor);

  const phone = new THREE.Group();
  const shape = new THREE.Shape();
  const w = 1.7;
  const h = 3.3;
  const r = 0.35;
  shape.moveTo(-w / 2 + r, -h / 2);
  shape.lineTo(w / 2 - r, -h / 2);
  shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  shape.lineTo(w / 2, h / 2 - r);
  shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  shape.lineTo(-w / 2 + r, h / 2);
  shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  shape.lineTo(-w / 2, -h / 2 + r);
  shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const body = part(
    new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 8 }),
    toon({ color: '#343a5c' }),
    { outline: 0.05 },
  );
  body.position.z = -0.11;
  const screenMat = new THREE.MeshBasicMaterial({ map: phoneScreenTexture() });
  screenMat.color.setScalar(1.15);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 2.95), screenMat);
  screen.position.z = 0.18;
  phone.add(body, screen);
  phone.position.set(5.6, 5.6, 3.6);
  phone.scale.setScalar(1.3);
  g.add(phone);

  const iconColors = ['#ff8fb8', '#6fe3ff', '#ffd34d', '#b9f27c', '#c8a2ff'];
  const icons = iconColors.map((c, i) => {
    const icon = part(new THREE.BoxGeometry(0.6, 0.6, 0.18), toon({ color: c, emissive: c, emissiveIntensity: 0.35 }), { outline: 0.04, cast: false });
    icon.userData = { a: (i / iconColors.length) * Math.PI * 2 };
    g.add(icon);
    return icon;
  });

  const light = new THREE.PointLight('#ffb8d4', 18, 16, 2);
  light.position.set(5.6, 5.6, 5.5);
  g.add(light);

  const sign = signpost('APPS', { color: '#a64a6d' });
  sign.position.set(4.2, 0, 4.6);
  sign.rotation.y = -0.35;
  g.add(sign);
  [[-3.6, 3.2, 0.9], [3.6, -2.4, 0.8]].forEach(([x, z, r]) => {
    const b = bush('#78c444', r);
    b.position.set(x, r * 0.5, z);
    g.add(b);
  });
  for (let i = 0; i < 3; i++) {
    const hay = part(new THREE.CylinderGeometry(0.6, 0.6, 0.9, 12), toon({ color: '#f0cf6a' }), { outline: 0.04 });
    hay.rotation.z = Math.PI / 2;
    hay.position.set(-4.2 + i * 1.1, 0.6, 3.4 - i * 0.2);
    g.add(hay);
  }

  g.userData.update = (t) => {
    rotor.rotation.z = -t * 0.7;
    phone.position.y = 5.6 + Math.sin(t * 1.1) * 0.35;
    phone.rotation.y = Math.sin(t * 0.7) * 0.35 - 0.2;
    phone.rotation.z = Math.sin(t * 0.9) * 0.06;
    icons.forEach((ic) => {
      const a = ic.userData.a + t * 0.8;
      ic.position.set(phone.position.x + Math.cos(a) * 2.7, phone.position.y + Math.sin(a * 1.3) * 0.9, phone.position.z + Math.sin(a) * 1.6);
      ic.rotation.set(t * 0.8, t * 0.5, 0);
    });
  };
  return g;
}

// ---------------------------------------------------------------------------
function buildDesktop() {
  const g = new THREE.Group();
  const stone = toon({ map: stoneTexture() });
  const wood = toon({ map: woodTexture() });
  const metal = toon({ color: '#aeb6d6' });
  const dark = toon({ color: '#2b3158' });

  const foot = part(new THREE.CylinderGeometry(4.2, 4.5, 0.8, 8), stone, { outline: 0.06 });
  foot.position.y = 0.4;
  const desk = part(new THREE.BoxGeometry(7, 0.5, 3.2), wood, { outline: 0.06 });
  desk.position.set(0, 2.1, 0);
  [[-3.1, -1.3], [3.1, -1.3], [-3.1, 1.3], [3.1, 1.3]].forEach(([x, z]) => {
    const leg = part(new THREE.BoxGeometry(0.4, 1.4, 0.4), wood, { outline: 0.04 });
    leg.position.set(x, 1.4, z);
    g.add(leg);
  });
  g.add(foot, desk);

  // Monitor
  const stand = part(new THREE.CylinderGeometry(0.22, 0.4, 1.2, 10), metal, { outline: 0.04 });
  stand.position.set(0, 2.95, -0.4);
  const standBase = part(new THREE.CylinderGeometry(1, 1.1, 0.15, 16), metal, { outline: 0.04 });
  standBase.position.set(0, 2.43, -0.4);
  const bezel = part(new THREE.BoxGeometry(5.2, 3.3, 0.3), dark, { outline: 0.06 });
  bezel.position.set(0, 5, -0.4);
  const screenMat = new THREE.MeshBasicMaterial({ map: desktopScreenTexture() });
  screenMat.color.setScalar(1.1);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 2.95), screenMat);
  screen.position.set(0, 5, -0.24);
  g.add(stand, standBase, bezel, screen);

  const keyboard = part(new THREE.BoxGeometry(2.6, 0.14, 0.9), toon({ color: '#e8ecff' }), { outline: 0.04 });
  keyboard.position.set(-0.4, 2.42, 0.9);
  const keyRows = new THREE.Group();
  for (let r = 0; r < 3; r++) {
    for (let k = 0; k < 9; k++) {
      const key = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.2), toon({ color: (r + k) % 5 === 0 ? '#8f7bff' : '#b9c2e6' }));
      key.position.set(-1.1 + k * 0.275, 0.1, -0.25 + r * 0.25);
      keyRows.add(key);
    }
  }
  keyboard.add(keyRows);
  const mouse = part(new THREE.SphereGeometry(0.22, 12, 10), toon({ color: '#e8ecff' }), { outline: 0.04 });
  mouse.scale.set(0.8, 0.6, 1.2);
  mouse.position.set(1.9, 2.5, 0.9);
  g.add(keyboard, mouse);

  // Tower PC with breathing LEDs
  const tower = part(new THREE.BoxGeometry(1.5, 3, 1.5), dark, { outline: 0.06 });
  tower.position.set(4.6, 1.5, -0.8);
  const ledColors = ['#6fe3ff', '#b9f27c', '#ff8fb8'];
  const leds = ledColors.map((c, i) => {
    const led = new THREE.Mesh(new THREE.CircleGeometry(0.1, 10), glow(...new THREE.Color(c).toArray().map((v) => v * 1.6)));
    led.position.set(-0.4 + i * 0.4, 2.5, 0.76);
    tower.add(led);
    return led;
  });
  const vent = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.7), glow(0.12, 0.14, 0.26));
  vent.position.set(0, 1.4, 0.76);
  tower.add(vent);
  g.add(tower);

  // Floating app windows orbiting the desk
  const accents = ['#8f7bff', '#6fe3ff', '#ffd34d', '#ff8fb8'];
  const wins = accents.map((c, i) => {
    const win = new THREE.Group();
    const frame = part(new THREE.BoxGeometry(1.6, 1.1, 0.1), toon({ color: c, emissive: c, emissiveIntensity: 0.3 }), { outline: 0.04, cast: false });
    const body = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.8), glow(1.05, 1.05, 1.1));
    body.position.set(0, -0.08, 0.06);
    win.add(frame, body);
    win.userData.a = (i / accents.length) * Math.PI * 2;
    g.add(win);
    return win;
  });

  const light = new THREE.PointLight('#a99cff', 18, 16, 2);
  light.position.set(0, 5, 3.5);
  g.add(light);

  const sign = signpost('DESKTOP', { color: '#5a4fcf' });
  sign.position.set(-4.4, 0, 4);
  sign.rotation.y = 0.35;
  g.add(sign);
  [[4.8, 3.4, 0.9], [-5, -2.4, 0.8]].forEach(([x, z, r]) => {
    const b = bush('#78c444', r);
    b.position.set(x, r * 0.5, z);
    g.add(b);
  });

  g.userData.update = (t) => {
    wins.forEach((w) => {
      const a = w.userData.a + t * 0.5;
      w.position.set(Math.cos(a) * 4.6, 6.6 + Math.sin(a * 2 + t) * 0.35, Math.sin(a) * 2.6 - 0.4);
      w.rotation.y = -Math.cos(a) * 0.5;
    });
    leds.forEach((l, i) => { l.scale.setScalar(0.8 + 0.3 * Math.sin(t * 3 + i * 1.7)); });
  };
  return g;
}

// ---------------------------------------------------------------------------
function buildContact() {
  const g = new THREE.Group();
  const wood = toon({ map: woodTexture() });
  const stone = toon({ map: stoneTexture() });

  const tentTex = balloonTexture();
  tentTex.repeat.set(2, 1);
  const tent = part(new THREE.ConeGeometry(2.8, 3.2, 8), toon({ map: tentTex }), { outline: 0.07 });
  tent.position.set(-3.8, 1.6, -1.2);
  const flap = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.1), toon({ color: '#3b2b3f', side: THREE.DoubleSide }));
  flap.position.set(-3.1, 1.0, 1.35);
  flap.rotation.y = 0.35;
  g.add(tent, flap);

  const fire = new THREE.Group();
  fire.position.set(1.2, 0, 2.2);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const s = part(new THREE.DodecahedronGeometry(0.28, 0), stone, { outline: 0.03 });
    s.position.set(Math.cos(a) * 0.95, 0.2, Math.sin(a) * 0.95);
    fire.add(s);
  }
  for (let i = 0; i < 3; i++) {
    const log = part(new THREE.CylinderGeometry(0.11, 0.11, 1.2, 8), wood, { outline: 0.02, cast: false });
    log.position.y = 0.2;
    log.rotation.set(Math.PI / 2, 0, (i / 3) * Math.PI);
    fire.add(log);
  }
  const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 8), glow(2.4, 1.0, 0.25, { transparent: true, opacity: 0.9 }));
  flameOuter.position.y = 0.9;
  const flameInner = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.9, 8), glow(2.8, 2.2, 0.8));
  flameInner.position.y = 0.7;
  fire.add(flameOuter, flameInner);
  const fireLight = new THREE.PointLight('#ff9a4a', 35, 18, 2);
  fireLight.position.set(0, 1.4, 0);
  fire.add(fireLight);
  g.add(fire);

  [[-0.9, 3.8, 0.4], [3.2, 2.9, -0.5]].forEach(([x, z, r]) => {
    const seat = part(new THREE.CylinderGeometry(0.4, 0.4, 1.6, 10), wood, { outline: 0.03 });
    seat.rotation.z = Math.PI / 2;
    seat.rotation.y = r;
    seat.position.set(x, 0.4, z);
    g.add(seat);
  });

  // Mailbox: the "contact us" landmark.
  const mailPost = part(new THREE.CylinderGeometry(0.12, 0.15, 1.9, 8), wood, { outline: 0.03 });
  mailPost.position.set(4.6, 0.95, 4.2);
  const mailBox = part(new THREE.BoxGeometry(1.2, 0.8, 0.8), toon({ color: '#ff6b6b' }), { outline: 0.04 });
  mailBox.position.set(4.6, 2.1, 4.2);
  const mailRoof = part(new THREE.BoxGeometry(1.35, 0.14, 0.95), toon({ color: '#d94f4f' }), { outline: 0.03 });
  mailRoof.position.set(4.6, 2.55, 4.2);
  const flag = part(new THREE.BoxGeometry(0.1, 0.55, 0.08), toon({ color: '#ffd34d' }), { outline: 0.02, cast: false });
  flag.position.set(5.3, 2.4, 4.2);
  g.add(mailPost, mailBox, mailRoof, flag);

  const sign = signpost('HELLO', { color: '#8a4b63' });
  sign.position.set(-0.8, 0, 5.6);
  sign.rotation.y = 0.2;
  g.add(sign);

  // Hot-air balloon.
  const balloon = new THREE.Group();
  const envelope = part(new THREE.SphereGeometry(2.6, 20, 16), toon({ map: balloonTexture() }), { outline: 0.08 });
  envelope.scale.y = 1.2;
  const basket = part(new THREE.BoxGeometry(1.2, 0.9, 1.2), wood, { outline: 0.04 });
  basket.position.y = -4.6;
  balloon.add(envelope, basket);
  const ropeVerts = [];
  [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].forEach(([x, z]) => {
    ropeVerts.push(x * 1.2, -4.2, z * 1.2, x * 3.3, -2.0, z * 3.3);
  });
  balloon.add(new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(ropeVerts, 3)),
    new THREE.LineBasicMaterial({ color: '#6b4a2a' }),
  ));
  const burner = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.7, 6), glow(2.4, 1.2, 0.3));
  burner.position.y = -3.3;
  balloon.add(burner);
  balloon.position.set(-8.5, 12, -6);
  g.add(balloon);

  // Bunting between two poles.
  const poleA = new THREE.Vector3(-6.5, 0, 3.5);
  const poleB = new THREE.Vector3(-0.4, 0, 6.2);
  [poleA, poleB].forEach((p) => {
    const pole = part(new THREE.CylinderGeometry(0.07, 0.09, 3.6, 6), wood);
    pole.position.set(p.x, 1.8, p.z);
    g.add(pole);
  });
  const flagColors = ['#ff6b6b', '#ffd34d', '#6fe3ff', '#b9f27c', '#ff8fb8'];
  const triGeo = new THREE.ConeGeometry(0.28, 0.6, 3);
  for (let i = 1; i < 12; i++) {
    const u = i / 12;
    const x = THREE.MathUtils.lerp(poleA.x, poleB.x, u);
    const z = THREE.MathUtils.lerp(poleA.z, poleB.z, u);
    const y = 3.4 - Math.sin(u * Math.PI) * 0.7;
    const tri = new THREE.Mesh(triGeo, toon({ color: flagColors[i % flagColors.length] }));
    tri.rotation.set(Math.PI, 0, 0);
    tri.position.set(x, y - 0.3, z);
    g.add(tri);
  }

  g.userData.update = (t) => {
    const f = 0.85 + Math.sin(t * 11) * 0.1 + Math.sin(t * 17) * 0.06;
    flameOuter.scale.set(1, f, 1);
    flameInner.scale.set(1, 0.9 + Math.sin(t * 13) * 0.12, 1);
    fireLight.intensity = 32 + Math.sin(t * 12) * 5 + Math.sin(t * 7) * 3;
    balloon.position.y = 12 + Math.sin(t * 0.6) * 0.8;
    balloon.position.x = -8.5 + Math.sin(t * 0.25) * 1.2;
    balloon.rotation.y = t * 0.12;
    flag.rotation.z = Math.sin(t * 2) * 0.08;
  };
  return g;
}


// ---------------------------------------------------------------------------
// Blog: an open-air reading pavilion with a big book on a lectern, floating pages and stacked books.
function buildBlog() {
  const g = new THREE.Group();
  const wood = toon({ map: woodTexture() });
  const stone = toon({ map: stoneTexture() });

  const base = part(new THREE.CylinderGeometry(4.3, 4.6, 0.5, 6), stone, { outline: 0.06 });
  base.position.y = 0.25;
  g.add(base);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const post = part(new THREE.CylinderGeometry(0.16, 0.2, 4.2, 8), wood, { outline: 0.04 });
    post.position.set(Math.cos(a) * 3.4, 2.6, Math.sin(a) * 3.4);
    g.add(post);
  }
  const ring = part(new THREE.TorusGeometry(3.4, 0.12, 6, 6), wood, { outline: 0.03 });
  ring.rotation.set(Math.PI / 2, 0, 0);
  ring.position.y = 4.55;
  g.add(ring);
  const roofTex = roofTexture('#2f8f83');
  roofTex.repeat.set(3, 2);
  const roof = part(new THREE.ConeGeometry(4.9, 2.4, 6), toon({ map: roofTex }), { outline: 0.08 });
  roof.position.y = 5.9;
  g.add(roof);
  const finial = part(new THREE.SphereGeometry(0.22, 10, 8), toon({ color: '#ffd34d' }), { outline: 0.03 });
  finial.position.y = 7.25;
  g.add(finial);

  // Lectern with an open book.
  const stand = part(new THREE.CylinderGeometry(0.2, 0.34, 1.5, 8), wood, { outline: 0.04 });
  stand.position.y = 1.25;
  const desk = new THREE.Group();
  desk.position.set(0, 2.15, 0);
  desk.rotation.x = -0.45;
  const deskBoard = part(new THREE.BoxGeometry(2.3, 0.14, 1.5), wood, { outline: 0.03 });
  desk.add(deskBoard);
  const pageL = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.3), toon({ map: bookPageTexture(0), side: THREE.DoubleSide }));
  const pageR = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.3), toon({ map: bookPageTexture(1), side: THREE.DoubleSide }));
  pageL.rotation.x = pageR.rotation.x = -Math.PI / 2;
  pageL.position.set(-0.52, 0.11, 0);
  pageR.position.set(0.52, 0.11, 0);
  pageL.rotation.z = 0.05;
  pageR.rotation.z = -0.05;
  const cover = part(new THREE.BoxGeometry(2.3, 0.07, 1.45), toon({ color: '#b2483f' }), { outline: 0.02 });
  cover.position.y = 0.1;
  desk.add(cover, pageL, pageR);
  pageL.position.y = pageR.position.y = 0.16;
  g.add(stand, desk);

  // Stack of books near the entrance.
  [['#4673b3', 1.1, 0.26], ['#e0a93a', 0.95, 0.22], ['#7b5ea7', 1.0, 0.24], ['#5fae3a', 0.8, 0.2]].forEach(([color, w, h], i, arr) => {
    const y = 0.5 + arr.slice(0, i).reduce((s, b) => s + b[2], 0) + h / 2;
    const book = part(new THREE.BoxGeometry(w, h, 0.75), toon({ color }), { outline: 0.02 });
    book.position.set(-2.1 + (i % 2) * 0.08, y, 2.6);
    book.rotation.y = 0.2 + i * 0.18;
    g.add(book);
  });

  // Floating pages that drift around the lectern.
  const pages = [];
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.82), toon({ map: bookPageTexture(i + 1), side: THREE.DoubleSide }));
    p.userData = { a: (i / 6) * Math.PI * 2, r: 2.0 + (i % 2) * 0.5, y: 2.9 + (i % 3) * 0.45, s: 0.35 + (i % 3) * 0.08 };
    pages.push(p);
    g.add(p);
  }

  // Hanging lantern for the evening glow.
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), glow(2.4, 1.9, 0.8));
  lantern.position.set(0, 4.7, 0);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.8, 4), new THREE.MeshBasicMaterial({ color: '#5a381f' }));
  cord.position.set(0, 5.2, 0);
  g.add(lantern, cord);

  const sign = signpost('BLOG', { color: '#2f8f83' });
  sign.position.set(-3.8, 0, 4.4);
  sign.rotation.y = 0.25;
  g.add(sign);
  [[3.4, 3.6, 0.8], [-4.6, 1.2, 0.6]].forEach(([x, z, r]) => {
    const b = bush('#6fbf3f', r);
    b.position.set(x, r * 0.5, z);
    g.add(b);
  });

  g.userData.update = (t) => {
    pages.forEach((p) => {
      const { a, r, y, s } = p.userData;
      const ang = a + t * s;
      p.position.set(Math.cos(ang) * r, y + Math.sin(t * 1.4 + a * 3) * 0.2, Math.sin(ang) * r);
      p.rotation.set(Math.sin(t + a) * 0.25, -ang + Math.PI / 2, Math.cos(t * 0.8 + a) * 0.3);
    });
    lantern.scale.setScalar(1 + Math.sin(t * 3) * 0.06);
  };
  return g;
}


// ---------------------------------------------------------------------------
// Om Badhe: the developer of the site, a friendly NPC with a floating neural-net hologram.
function buildOm() {
  const g = new THREE.Group();
  const stone = toon({ map: stoneTexture() });
  const pad = part(new THREE.CylinderGeometry(1.9, 2.1, 0.3, 14), stone, { outline: 0.05 });
  pad.position.y = 0.15;
  g.add(pad);

  const om = createCharacter({ npc: true });
  om.scale.setScalar(1.3);
  om.position.y = 0.3;
  g.add(om);

  // Floating neural network (3-4-3 nodes), a nod to his AI/ML work.
  const net = new THREE.Group();
  net.position.y = 4.6;
  const layers = [3, 4, 3];
  const nodeGeo = new THREE.SphereGeometry(0.12, 10, 8);
  const colors = [[0.5, 1.8, 2.2], [2.2, 1.6, 0.5], [0.8, 2.2, 0.9]];
  const pts = [];
  layers.forEach((n, li) => {
    for (let i = 0; i < n; i++) {
      const p = new THREE.Vector3((li - 1) * 0.9, (i - (n - 1) / 2) * 0.55, 0);
      pts.push({ li, p });
      const node = new THREE.Mesh(nodeGeo, glow(...colors[li]));
      node.position.copy(p);
      net.add(node);
    }
  });
  const lineVerts = [];
  pts.forEach((a) => pts.forEach((b) => {
    if (b.li === a.li + 1) lineVerts.push(a.p.x, a.p.y, a.p.z, b.p.x, b.p.y, b.p.z);
  }));
  net.add(new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lineVerts, 3)),
    new THREE.LineBasicMaterial({ color: '#9fe4ff', transparent: true, opacity: 0.65 }),
  ));
  g.add(net);

  const bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTexture('Hi, I\u2019m Om!'), transparent: true, depthWrite: false, fog: false }));
  bubble.scale.set(3.4, 1.33, 1);
  bubble.position.y = 3.6;
  g.add(bubble);

  const sign = signpost('MEET OM', { color: '#2e3a8c' });
  sign.position.set(2.8, 0, 1.8);
  sign.rotation.y = -0.3;
  g.add(sign);
  const b = bush('#6fbf3f', 0.7);
  b.position.set(-2.6, 0.35, 0.8);
  g.add(b);

  let lastT = 0;
  let nextWave = 3;
  g.userData.wave = () => om.userData.wave(2.4);
  // Turns Om toward the player (or back to the tour camera) so he seems to notice visitors.
  const home = { yaw: null };
  g.userData.track = (pos, active, dt) => {
    if (home.yaw === null) home.yaw = g.rotation.y;
    let want = home.yaw;
    const dx = pos.x - g.position.x;
    const dz = pos.z - g.position.z;
    if (active && dx * dx + dz * dz < 20 * 20) want = Math.atan2(dx, dz);
    const d = Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y));
    g.rotation.y += d * (1 - Math.exp(-dt * 5));
  };
  g.userData.update = (t) => {
    const dt = Math.min(Math.max(t - lastT, 0), 0.1);
    lastT = t;
    om.userData.update(dt, t, 0, false, 0);
    if (t > nextWave) {
      om.userData.wave(1.8);
      nextWave = t + 7;
    }
    net.rotation.y = t * 0.7;
    net.position.y = 4.6 + Math.sin(t * 1.6) * 0.15;
    bubble.position.y = 3.6 + Math.sin(t * 2.2) * 0.08;
  };
  return g;
}

// Walk-blocking circles in each landmark's local space (x right, z toward the camera): [x, z, radius].
const AI_STONES = Array.from({ length: 6 }, (_, i) => {
  const a = (i / 6) * Math.PI * 2 + 0.3;
  return [Math.cos(a) * 4.5, Math.sin(a) * 4.5, 0.75];
});
const COLLIDERS = {
  web: [[-1.8, 0, 3.4], [1.8, 0, 3.4], [-3.5, -1.6, 1.8]],
  ai: AI_STONES,
  desktop: [[0, 0.2, 3.6], [-4, 4, 0.4], [4.6, -0.8, 1.1]],
  mobile: [[0, 0, 3.3]],
  om: [[0, 0, 0.9], [2.8, 1.8, 0.4], [-2.6, 0.8, 0.6]],
  blog: [...Array.from({ length: 6 }, (_, i) => [Math.cos((i / 6) * Math.PI * 2) * 3.4, Math.sin((i / 6) * Math.PI * 2) * 3.4, 0.4]), [0, 0, 1.1], [-2.1, 2.6, 0.6], [-3.8, 4.4, 0.4]],
  contact: [[-3.8, -1.2, 2.3], [1.2, 2.2, 1.3], [4.6, 4.2, 0.6], [-0.8, 5.6, 0.4]],
};
// Raised, walkable discs: the AI shrine's rune platform.
const PLATFORMS = { ai: { r: 5.2, h: 0.7 } };

export function createLandmarks() {
  const defs = [
    ['om', buildOm, 0],
    ['web', buildWeb, 1],
    ['ai', buildAI, 2],
    ['desktop', buildDesktop, 3],
    ['mobile', buildMobile, 4],
    ['blog', buildBlog, 5],
    ['contact', buildContact, 6],
  ];
  return defs.map(([key, build, stop]) => {
    const group = build();
    placeFacingCamera(group, key, stop);
    group.userData.landmarkIndex = stop;
    group.userData.key = key;
    group.userData.baseScale = 1;
    group.userData.colliders = COLLIDERS[key];
    group.userData.platform = PLATFORMS[key] ?? null;
    return group;
  });
}
