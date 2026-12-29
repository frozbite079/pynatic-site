import * as THREE from 'three';
import { heightAt } from './layout.js';
import { createCharacter } from './character.js';

const BOUNDS = { x: 62, zMin: -158, zMax: 72 };
const RADIUS = 0.45;
const WALK = 6.5;
const RUN = 11.5;
const GRAVITY = 28;
const JUMP = 9.5;
const NEAR = { om: 8, web: 13, ai: 12, desktop: 12, mobile: 11, blog: 12, contact: 12 };
const sstep = THREE.MathUtils.smoothstep;

const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Third-person free roam: a controllable character, orbit camera, collisions and
// "near a landmark" detection. Rendering/blending with the scroll tour lives in main.js.
export function createExplorer({ scene, landmarks, trees, canvas, onNear }) {
  const character = createCharacter();
  character.visible = false;
  scene.add(character);

  const circles = [];
  const platforms = [];
  const centers = [];
  landmarks.forEach((l) => {
    l.updateMatrixWorld(true);
    (l.userData.colliders || []).forEach(([x, z, r]) => {
      const w = new THREE.Vector3(x, 0, z).applyMatrix4(l.matrixWorld);
      circles.push([w.x, w.z, r]);
    });
    if (l.userData.platform) platforms.push({ x: l.position.x, z: l.position.z, ...l.userData.platform });
    centers.push({ key: l.userData.key, x: l.position.x, z: l.position.z, r: NEAR[l.userData.key] ?? 9 });
  });
  (trees?.userData.colliders || []).forEach((c) => circles.push(c));

  const walkY = (x, z) => {
    let y = heightAt(x, z);
    for (const p of platforms) y += p.h * sstep(p.r - Math.hypot(x - p.x, z - p.z), 0, 0.6);
    return y;
  };

  const state = {
    active: false,
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    vy: 0,
    onGround: true,
    heading: 0,
    yaw: 0,
    pitch: 0.38,
    dist: innerWidth < 800 ? 10.5 : 7.5,
    wantDist: innerWidth < 800 ? 10.5 : 7.5,
    focus: new THREE.Vector3(),
  };
  const keys = new Set();
  const stick = { x: 0, y: 0 };
  let runHeld = false;
  let jumpQueued = false;
  let nearKey = null;
  let speed01 = 0;

  const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName);
  addEventListener('keydown', (e) => {
    if (!state.active || typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === ' ' || k.startsWith('arrow')) e.preventDefault();
    if (k === ' ') {
      if (!e.repeat) jumpQueued = true;
      return;
    }
    if (k === 'h' && !e.repeat) character.userData.wave();
    keys.add(k);
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());

  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (!state.active) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    state.yaw -= (e.clientX - drag.x) * 0.0055;
    state.pitch = THREE.MathUtils.clamp(state.pitch + (e.clientY - drag.y) * 0.004, 0.05, 1.2);
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  const endDrag = (e) => { if (drag && e.pointerId === drag.id) drag = null; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('wheel', (e) => {
    if (!state.active) return;
    e.preventDefault();
    state.wantDist = THREE.MathUtils.clamp(state.wantDist + e.deltaY * 0.005, 3.5, 14);
  }, { passive: false });

  function pushOut() {
    for (const [cx, cz, r] of circles) {
      const dx = state.pos.x - cx;
      const dz = state.pos.z - cz;
      const min = r + RADIUS;
      const d2 = dx * dx + dz * dz;
      if (d2 < min * min) {
        const d = Math.sqrt(d2) || 0.001;
        state.pos.x = cx + (dx / d) * min;
        state.pos.z = cz + (dz / d) * min;
      }
    }
    state.pos.x = THREE.MathUtils.clamp(state.pos.x, -BOUNDS.x, BOUNDS.x);
    state.pos.z = THREE.MathUtils.clamp(state.pos.z, BOUNDS.zMin, BOUNDS.zMax);
  }

  const fwd = new THREE.Vector3();
  const dir = new THREE.Vector3();

  function enter(camPos, camDir) {
    fwd.set(camDir.x, 0, camDir.z).normalize();
    state.pos.set(camPos.x + fwd.x * 10, 0, camPos.z + fwd.z * 10);
    pushOut();
    state.pos.y = walkY(state.pos.x, state.pos.z);
    state.vel.set(0, 0, 0);
    state.vy = 0;
    state.onGround = true;
    state.heading = Math.atan2(fwd.x, fwd.z);
    state.yaw = Math.atan2(-fwd.x, -fwd.z);
    state.focus.copy(state.pos).setY(state.pos.y + 1.6);
    state.active = true;
    character.visible = true;
  }

  function exit() {
    state.active = false;
    keys.clear();
    stick.x = stick.y = 0;
    if (nearKey) onNear?.(null);
    nearKey = null;
  }

  function update(dt, t) {
    if (!character.visible) return;
    let ix = 0;
    let iz = 0;
    if (state.active) {
      ix = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0) + stick.x;
      iz = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0) + stick.y;
      if (keys.has('q')) state.yaw += dt * 1.8;
      if (keys.has('e')) state.yaw -= dt * 1.8;
    }
    const mag = Math.min(1, Math.hypot(ix, iz));
    const sy = Math.sin(state.yaw);
    const cy = Math.cos(state.yaw);
    dir.set(-sy * iz + cy * ix, 0, -cy * iz - sy * ix);
    if (dir.lengthSq() > 0) dir.normalize();
    const top = (runHeld || keys.has('shift')) ? RUN : WALK;
    const k = 1 - Math.exp(-dt * (state.onGround ? 11 : 2.5));
    state.vel.x += (dir.x * top * mag - state.vel.x) * k;
    state.vel.z += (dir.z * top * mag - state.vel.z) * k;

    state.pos.x += state.vel.x * dt;
    state.pos.z += state.vel.z * dt;
    pushOut();

    if (jumpQueued && state.onGround && state.active) {
      state.vy = JUMP;
      state.onGround = false;
    }
    jumpQueued = false;
    state.pos.y += state.vy * dt;
    state.vy -= GRAVITY * dt;
    const g = walkY(state.pos.x, state.pos.z);
    if (state.pos.y <= g + 0.001 || (state.onGround && state.pos.y - g < 0.6 && state.vy <= 0)) {
      state.pos.y = g;
      state.vy = 0;
      state.onGround = true;
    } else {
      state.onGround = false;
    }

    const planar = Math.hypot(state.vel.x, state.vel.z);
    speed01 = THREE.MathUtils.clamp(planar / RUN, 0, 1);
    if (planar > 0.4) state.heading += wrapAngle(Math.atan2(state.vel.x, state.vel.z) - state.heading) * (1 - Math.exp(-dt * 12));
    character.position.copy(state.pos);
    character.rotation.y = state.heading;
    character.userData.update(dt, t, speed01 > 0.03 ? Math.max(speed01, 0.35) : 0, !state.onGround, state.vy);

    state.dist += (state.wantDist - state.dist) * (1 - Math.exp(-dt * 6));
    state.focus.lerp(new THREE.Vector3(state.pos.x, state.pos.y + 1.6, state.pos.z), 1 - Math.exp(-dt * 9));

    let near = null;
    let best = Infinity;
    for (const c of centers) {
      const d = Math.hypot(state.pos.x - c.x, state.pos.z - c.z);
      if (d < c.r && d < best) {
        best = d;
        near = c.key;
      }
    }
    if (state.active && near !== nearKey) {
      nearKey = near;
      onNear?.(near);
    }
  }

  function getView(outPos, outLook) {
    const cp = Math.cos(state.pitch);
    outLook.copy(state.focus);
    outPos.set(
      state.focus.x + Math.sin(state.yaw) * cp * state.dist,
      state.focus.y + Math.sin(state.pitch) * state.dist,
      state.focus.z + Math.cos(state.yaw) * cp * state.dist,
    );
    outPos.y = Math.max(outPos.y, heightAt(outPos.x, outPos.z) + 0.9);
    outLook.y += 0.2;
  }

  return {
    character,
    enter,
    exit,
    update,
    getView,
    get active() { return state.active; },
    get nearKey() { return nearKey; },
    setMove(x, y) { stick.x = x; stick.y = y; },
    setRun(on) { runHeld = on; },
    jump() { jumpQueued = true; },
    wave() { character.userData.wave(); },
    groundAt: walkY,
    // Moves a point out of any collider so pickups never sit inside scenery.
    clearPoint(x, z, margin = 1.2) {
      const out = { x, z };
      for (const [cx, cz, r] of circles) {
        const dx = out.x - cx;
        const dz = out.z - cz;
        const min = r + margin;
        const d2 = dx * dx + dz * dz;
        if (d2 < min * min) {
          const d = Math.sqrt(d2) || 0.001;
          out.x = cx + (dx / d) * min;
          out.z = cz + (dz / d) * min;
        }
      }
      return out;
    },
  };
}
