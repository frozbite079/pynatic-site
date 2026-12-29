import * as THREE from 'three';
import { part, toon } from './common.js';

const INK = '#3a2a22';

// "Sprout": a small hand-painted traveller with a straw hat, a red cape and a backpack.
export function createCharacter({ npc = false } = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skin = toon({ color: '#ffd6ac' });
  const tunic = toon({ color: '#34a39b' });
  const cloth = toon({ color: '#e0584f' });
  const trouser = toon({ color: '#6b4f8f' });
  const boot = toon({ color: '#6e4426' });
  const hair = toon({ color: '#7b4a2a' });
  const straw = toon({ color: '#f2cf6e' });
  const gold = toon({ color: '#ffd34d', emissive: '#ffb020', emissiveIntensity: 0.25 });

  const torso = part(new THREE.CylinderGeometry(0.34, 0.5, 0.95, 14), tunic, { outline: 0.04, outlineColor: INK });
  torso.position.y = 1.05;
  const belt = part(new THREE.CylinderGeometry(0.46, 0.47, 0.12, 14), toon({ color: '#6e4426' }), { outline: 0.02, outlineColor: INK });
  belt.position.y = 0.78;
  const buckle = part(new THREE.BoxGeometry(0.14, 0.14, 0.05), gold);
  buckle.position.set(0, 0.78, 0.47);
  const scarf = part(new THREE.TorusGeometry(0.33, 0.1, 8, 18), toon({ color: '#ffd34d' }), { outline: 0.02, outlineColor: INK });
  scarf.position.y = 1.5;
  scarf.rotation.x = Math.PI / 2;

  const cape = new THREE.Group();
  cape.position.set(0, 1.5, -0.3);
  const capeMesh = part(new THREE.BoxGeometry(0.72, 1.0, 0.06, 4, 4, 1), cloth, { outline: 0.03, outlineColor: INK });
  capeMesh.position.set(0, -0.5, -0.1);
  cape.add(capeMesh);

  const pack = part(new THREE.BoxGeometry(0.44, 0.52, 0.28), toon({ color: '#b5793f' }), { outline: 0.03, outlineColor: INK });
  pack.position.set(0, 1.0, -0.62);
  const roll = part(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 8), toon({ color: '#f1e3bd' }), { outline: 0.02, outlineColor: INK });
  roll.rotation.z = Math.PI / 2;
  roll.position.set(0, 1.34, -0.62);

  const head = new THREE.Group();
  head.position.y = 1.82;
  const skull = part(new THREE.SphereGeometry(0.44, 20, 16), skin, { outline: 0.04, outlineColor: INK });
  const hairBack = part(new THREE.SphereGeometry(0.47, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hair, { outline: 0.02, outlineColor: INK });
  hairBack.position.set(0, 0.03, -0.06);
  hairBack.rotation.x = -0.25;
  const fringe = part(new THREE.SphereGeometry(0.46, 18, 12, Math.PI * 0.12, Math.PI * 0.76, 0.2, Math.PI * 0.22), hair);
  fringe.position.set(0, 0.04, 0.02);
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#2a1a14' });
  const eyes = [-1, 1].map((s) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), eyeMat);
    eye.scale.set(0.9, 1.35, 0.55);
    eye.position.set(s * 0.17, -0.03, 0.405);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    shine.position.set(0.02, 0.035, 0.07);
    eye.add(shine);
    return eye;
  });
  const blushMat = new THREE.MeshBasicMaterial({ color: '#ff9a9a', transparent: true, opacity: 0.55 });
  const blush = [-1, 1].map((s) => {
    const b = new THREE.Mesh(new THREE.CircleGeometry(0.075, 12), blushMat);
    b.position.set(s * 0.27, -0.13, 0.35);
    b.lookAt(s * 0.9, -0.13, 1.2);
    return b;
  });
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 10, Math.PI), new THREE.MeshBasicMaterial({ color: '#7a3b2e' }));
  mouth.position.set(0, -0.14, 0.43);
  mouth.rotation.z = Math.PI;

  const brim = part(new THREE.CylinderGeometry(0.78, 0.8, 0.05, 28), straw, { outline: 0.03, outlineColor: INK });
  brim.position.set(0, 0.27, 0);
  const crown = part(new THREE.CylinderGeometry(0.3, 0.42, 0.34, 18), straw, { outline: 0.03, outlineColor: INK });
  crown.position.set(0, 0.46, 0);
  const band = part(new THREE.CylinderGeometry(0.43, 0.43, 0.09, 18), cloth);
  band.position.set(0, 0.35, 0);
  const feather = new THREE.Group();
  const featherMesh = part(new THREE.ConeGeometry(0.07, 0.5, 6), toon({ color: '#7be0c8' }), { outline: 0.02, outlineColor: INK });
  featherMesh.position.y = 0.25;
  feather.add(featherMesh);
  feather.position.set(0.3, 0.45, 0.05);
  feather.rotation.z = -0.55;
  head.add(skull, hairBack, fringe, ...eyes, ...blush, mouth, brim, crown, band, feather);

  const limb = (mat, len, rad) => {
    const pivot = new THREE.Group();
    const m = part(new THREE.CylinderGeometry(rad, rad * 0.9, len, 10), mat, { outline: 0.03, outlineColor: INK });
    m.position.y = -len / 2;
    pivot.add(m);
    return pivot;
  };

  const armL = limb(tunic, 0.62, 0.11);
  armL.position.set(-0.5, 1.4, 0);
  const armR = limb(tunic, 0.62, 0.11);
  armR.position.set(0.5, 1.4, 0);
  [armL, armR].forEach((a) => {
    const hand = part(new THREE.SphereGeometry(0.13, 10, 8), skin, { outline: 0.02, outlineColor: INK });
    hand.position.y = -0.66;
    a.add(hand);
  });

  const legL = limb(trouser, 0.55, 0.14);
  legL.position.set(-0.2, 0.58, 0);
  const legR = limb(trouser, 0.55, 0.14);
  legR.position.set(0.2, 0.58, 0);
  [legL, legR].forEach((l) => {
    const shoe = part(new THREE.SphereGeometry(0.19, 10, 8), boot, { outline: 0.02, outlineColor: INK });
    shoe.scale.set(1, 0.7, 1.35);
    shoe.position.set(0, -0.56, 0.07);
    l.add(shoe);
  });

  // Unlockable "Meadow Hero" outfit (quest reward): recolours the clothes and adds gold trim.
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 ? 0.09 : 0.21;
    starShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  const heroGear = new THREE.Group();
  heroGear.visible = false;
  const star = part(new THREE.ExtrudeGeometry(starShape, { depth: 0.05, bevelEnabled: false }), gold, { outline: 0.015, outlineColor: INK });
  star.position.set(0, 1.2, 0.4);
  star.rotation.x = -0.12;
  const pads = [-1, 1].map((s) => {
    const pad = part(new THREE.SphereGeometry(0.19, 12, 10), gold, { outline: 0.02, outlineColor: INK });
    pad.scale.set(1.1, 0.6, 1);
    pad.position.set(s * 0.5, 1.5, 0);
    return pad;
  });
  const capeTrim = part(new THREE.BoxGeometry(0.76, 0.1, 0.09), gold, { outline: 0.015, outlineColor: INK });
  capeTrim.position.set(0, -0.98, -0.1);
  cape.add(capeTrim);
  const flower = new THREE.Group();
  flower.position.set(-0.28, 0.5, 0.18);
  const petalMat = toon({ color: '#ff8fb8' });
  for (let i = 0; i < 6; i++) {
    const petal = part(new THREE.SphereGeometry(0.075, 8, 6), petalMat, { outline: 0.012, outlineColor: INK });
    const a = (i / 6) * Math.PI * 2;
    petal.position.set(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0);
    flower.add(petal);
  }
  flower.add(part(new THREE.SphereGeometry(0.07, 8, 6), toon({ color: '#ffe066' })));
  flower.rotation.y = -0.5;
  head.add(flower);
  flower.visible = false;
  heroGear.add(star, ...pads);
  capeTrim.visible = false;

  if (npc) {
    // "Om": a bearded-free, bespectacled developer in a deep-blue hoodie, no hat, cape or backpack.
    cape.visible = pack.visible = roll.visible = false;
    [brim, crown, band, feather].forEach((m) => { m.visible = false; });
    tunic.color.set('#2e3a8c');
    trouser.color.set('#2b2f45');
    boot.color.set('#f1ece0');
    hair.color.set('#1d1613');
    scarf.visible = false;
    const lens = toon({ color: '#9fe4ff', transparent: true, opacity: 0.45 });
    const rim = toon({ color: '#2a1a14' });
    [-1, 1].forEach((sx) => {
      const ring = part(new THREE.TorusGeometry(0.13, 0.025, 8, 18), rim);
      ring.position.set(sx * 0.17, -0.03, 0.43);
      const glass = new THREE.Mesh(new THREE.CircleGeometry(0.125, 16), lens);
      glass.position.set(sx * 0.17, -0.03, 0.425);
      head.add(ring, glass);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.025), rim);
    bridge.position.set(0, -0.02, 0.44);
    head.add(bridge);
    const hood = part(new THREE.TorusGeometry(0.36, 0.12, 8, 18), tunic, { outline: 0.02, outlineColor: INK });
    hood.position.set(0, 1.5, -0.08);
    hood.rotation.x = Math.PI / 2;
    body.add(hood);
  }

  const OUTFITS = {
    base: { tunic: '#34a39b', cloth: '#e0584f', trouser: '#6b4f8f', boot: '#6e4426', straw: '#f2cf6e' },
    hero: { tunic: '#4b3fbf', cloth: '#ffd34d', trouser: '#27315f', boot: '#f3efe2', straw: '#fff1cf' },
  };
  const mats = { tunic, cloth, trouser, boot, straw };

  body.add(torso, belt, buckle, scarf, cape, pack, roll, head, armL, armR, legL, legR, heroGear);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.75, 20),
    new THREE.MeshBasicMaterial({ color: '#1d3a10', transparent: true, opacity: 0.28, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.05;
  root.add(shadow);

  let phase = 0;
  let waveT = 0;
  const lerp = THREE.MathUtils.lerp;

  root.userData.wave = (seconds = 1.6) => { waveT = seconds; };
  let twirlT = 0;
  root.userData.twirl = () => { twirlT = 1.2; };
  root.userData.setOutfit = (hero) => {
    const set = OUTFITS[hero ? 'hero' : 'base'];
    Object.entries(set).forEach(([k, c]) => mats[k].color.set(c));
    heroGear.visible = hero;
    flower.visible = hero;
    capeTrim.visible = hero;
  };

  // speed01: 0 idle .. 1 run; airborne: true while jumping/falling
  root.userData.update = (dt, t, speed01, airborne, vy = 0) => {
    phase += dt * (5 + speed01 * 7);
    const swing = Math.sin(phase) * 0.9 * speed01;
    const k = 1 - Math.exp(-dt * 14);

    let legSwing = swing;
    let armSwing = -swing * 0.9;
    let armSide = 0.08;
    if (airborne) {
      legSwing = vy > 0 ? 0.5 : -0.2;
      armSwing = -2.4;
      armSide = 0.5;
    }
    legL.rotation.x = lerp(legL.rotation.x, legSwing, k);
    legR.rotation.x = lerp(legR.rotation.x, -legSwing, k);
    armL.rotation.x = lerp(armL.rotation.x, armSwing, k);
    armR.rotation.x = lerp(armR.rotation.x, -armSwing, k);
    armL.rotation.z = lerp(armL.rotation.z, -armSide, k);
    armR.rotation.z = lerp(armR.rotation.z, armSide, k);

    if (waveT > 0) {
      waveT -= dt;
      armR.rotation.x = lerp(armR.rotation.x, -0.2, 0.5);
      armR.rotation.z = lerp(armR.rotation.z, 2.5 + Math.sin(t * 14) * 0.35, 0.5);
    }

    if (twirlT > 0) {
      twirlT = Math.max(0, twirlT - dt);
      const e = 1 - twirlT / 1.2;
      body.rotation.y = (1 - Math.pow(1 - e, 3)) * Math.PI * 4;
    } else {
      body.rotation.y = 0;
    }

    const bob = airborne ? 0 : Math.abs(Math.sin(phase)) * 0.09 * speed01 + Math.sin(t * 2) * 0.012;
    body.position.y = bob;
    body.rotation.x = lerp(body.rotation.x, speed01 * 0.16, k);
    head.rotation.x = lerp(head.rotation.x, -speed01 * 0.1, k);
    head.rotation.z = Math.sin(t * 1.3) * 0.04 * (1 - speed01);

    cape.rotation.x = lerp(cape.rotation.x, 0.12 + speed01 * 0.75 + (airborne ? 0.4 : 0) + Math.sin(t * 6 + phase) * 0.05 * speed01, k);
    feather.rotation.z = -0.55 + Math.sin(t * 3) * 0.08 + speed01 * 0.3;

    const blink = t % 4 > 3.88 ? 0.1 : 1.35;
    eyes.forEach((e) => { e.scale.y = lerp(e.scale.y, blink, 0.6); });

    shadow.scale.setScalar(airborne ? 0.75 : 1);
  };

  return root;
}
