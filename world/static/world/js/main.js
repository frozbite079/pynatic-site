import * as THREE from 'three';
import { SUN_DIR, STOPS, heightAt } from './layout.js';
import { createComposer } from './post.js';
import { FOG_COLOR, createClouds, createFarMountains, createMotes, createSky } from './sky.js';
import { createFlowers, createGrass, createRocks, createTerrain, createTrees, windUniforms } from './terrain.js';
import { createLandmarks } from './landmarks.js';
import { createExplorer } from './explore.js';
import { createQuest } from './quest.js';

const params = new URLSearchParams(location.search);
const isSmall = matchMedia('(max-width: 800px)').matches;
const snap = params.has('snap'); // no camera smoothing; used for deterministic screenshots
const shadowsOn = params.get('shadows') !== '0';
const dofOn = params.get('dof') !== '0';
const quality = params.get('q') || (isSmall ? 'low' : 'high');
const governorOn = !snap && params.get('perf') !== '0';
const showFps = params.has('fps');
const PERF_KEY = 'pynatic-perf';
// Quality steps the governor takes when the frame rate stays low (each step keeps the previous ones).
const MAX_TIER = 4; // 1 lower resolution, 2 no depth of field, 3 no bloom, 4 no shadows

export function startWorld(canvas, { onReady, onHover, onPick, onNear }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const basePixelRatio = Math.min(window.devicePixelRatio || 1, quality === 'low' ? 1.25 : 1.6);
  let pixelRatio = basePixelRatio;
  renderer.setPixelRatio(pixelRatio);
  renderer.info.autoReset = false; // counted per frame below, across every post-processing pass
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.shadowMap.enabled = shadowsOn;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(FOG_COLOR, 0.0062);
  const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.3, 1600);

  const sun = new THREE.DirectionalLight('#fff0cf', 2.6);
  sun.castShadow = shadowsOn;
  sun.shadow.mapSize.setScalar(quality === 'low' ? 1024 : 2048);
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -46;
  sc.right = sc.top = 46;
  sc.near = 1;
  sc.far = 220;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight('#bfe3ff', '#8bbd52', 1.25));

  const sky = createSky();
  const clouds = createClouds();
  scene.add(sky, clouds, createFarMountains());
  const trees = createTrees(quality);
  scene.add(createTerrain(), createGrass(quality), createFlowers(quality), trees, createRocks());

  const landmarks = createLandmarks();
  landmarks.forEach((l) => scene.add(l));
  const explorer = createExplorer({ scene, landmarks, trees, canvas, onNear });
  const quest = createQuest({ explorer });
  scene.add(quest.group);
  let blend = 0;
  let focusDist = 30;
  const exploreView = { pos: new THREE.Vector3(), look: new THREE.Vector3() };

  const motes = createMotes(quality === 'low' ? 250 : 700, { x: [-60, 60], z: [-150, 60] });
  scene.add(motes);

  const post = createComposer(renderer, scene, camera, {
    bloom: true, dof: dofOn, dofTaps: quality === 'low' ? 8 : 14, samples: quality === 'low' ? 2 : 4,
  });

  // --- camera journey ------------------------------------------------------
  const posCurve = new THREE.CatmullRomCurve3(STOPS.map((s) => new THREE.Vector3(...s.pos)), false, 'catmullrom', 0.5);
  const lookCurve = new THREE.CatmullRomCurve3(STOPS.map((s) => new THREE.Vector3(...s.look)), false, 'catmullrom', 0.5);
  const segs = STOPS.length - 1;
  const ease = (t) => {
    const seg = Math.min(Math.max(t, 0), 1) * segs;
    const i = Math.min(Math.floor(seg), segs - 1);
    return (i + THREE.MathUtils.smoothstep(seg - i, 0.18, 0.82)) / segs;
  };

  let progress = 0;
  let smooth = 0;
  const mouse = new THREE.Vector2();
  const mouseSmooth = new THREE.Vector2();
  const p = new THREE.Vector3();
  const look = new THREE.Vector3();
  const right = new THREE.Vector3();
  const forward = new THREE.Vector3();

  function readScroll() {
    const max = document.documentElement.scrollHeight - innerHeight;
    progress = max > 0 ? Math.min(Math.max(scrollY / max, 0), 1) : 0;
  }
  addEventListener('scroll', readScroll, { passive: true });
  readScroll();
  smooth = progress;

  addEventListener('pointermove', (e) => {
    mouse.set((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1));
  });

  // --- picking ---------------------------------------------------------------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hovered = null;
  function pick(e) {
    if (explorer.active) return null;
    ndc.set((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1));
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(landmarks, true)[0];
    if (!hit) return null;
    let o = hit.object;
    while (o && o.userData.landmarkIndex === undefined) o = o.parent;
    return o || null;
  }
  // Hover picking runs at most once per frame instead of on every pointer event.
  let pendingMove = null;
  addEventListener('pointermove', (e) => { pendingMove = e; });
  function updateHover() {
    if (!pendingMove) return;
    const l = pick(pendingMove);
    pendingMove = null;
    if (l !== hovered) {
      hovered = l;
      onHover?.(l?.userData.key ?? null);
    }
  }
  canvas.addEventListener('click', (e) => {
    const l = pick(e);
    if (l) onPick?.(l.userData.landmarkIndex);
  });
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false);
    post.resize(innerWidth, innerHeight, pixelRatio);
  });
  post.resize(innerWidth, innerHeight, pixelRatio);

  // --- adaptive quality ------------------------------------------------------
  let tier = 0;
  function applyTier(next) {
    tier = Math.min(next, MAX_TIER);
    const ratio = tier >= 1 ? Math.max(0.75, basePixelRatio * 0.75) : basePixelRatio;
    if (ratio !== pixelRatio) {
      pixelRatio = ratio;
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(innerWidth, innerHeight, false);
      post.resize(innerWidth, innerHeight, pixelRatio);
    }
    if (tier >= 2) post.setDofEnabled(false);
    if (tier >= 3) post.setBloomEnabled(false);
    if (tier >= 4) sun.castShadow = false;
  }
  try { applyTier(governorOn ? Number(localStorage.getItem(PERF_KEY)) || 0 : 0); } catch { /* storage optional */ }

  let frames = 0;
  let windowStart = performance.now();
  let slowWindows = 0;
  let cooldownUntil = performance.now() + 4000; // let shaders compile and textures upload first
  let fps = 0;
  const fpsEl = showFps ? document.createElement('div') : null;
  if (fpsEl) {
    fpsEl.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99;font:12px monospace;color:#fff;background:#0008;padding:4px 8px;border-radius:6px;pointer-events:none';
    document.body.append(fpsEl);
  }
  document.addEventListener('visibilitychange', () => {
    windowStart = performance.now();
    frames = 0;
    slowWindows = 0;
    cooldownUntil = performance.now() + 2000;
  });
  function trackPerformance(now) {
    frames++;
    const elapsed = now - windowStart;
    if (elapsed < 1000) return;
    fps = (frames * 1000) / elapsed;
    frames = 0;
    windowStart = now;
    if (fpsEl) {
      const r = renderer.info.render;
      fpsEl.textContent = `${fps.toFixed(0)} fps · ${r.calls} draws · ${(r.triangles / 1000).toFixed(0)}k tris · tier ${tier}`;
    }
    if (!governorOn || now < cooldownUntil || tier >= MAX_TIER) return;
    slowWindows = fps < 40 ? slowWindows + 1 : 0;
    if (slowWindows >= 2) {
      slowWindows = 0;
      cooldownUntil = now + 3000;
      applyTier(tier + 1);
      try { localStorage.setItem(PERF_KEY, String(tier)); } catch { /* storage optional */ }
    }
  }

  // --- loop ------------------------------------------------------------------
  const clock = new THREE.Clock();
  let first = true;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const focusPoint = new THREE.Vector3();

  function frame(now) {
    updateHover();
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    windUniforms.uTime.value = t;
    motes.material.uniforms.uTime.value = t;
    motes.material.uniforms.uScale.value = pixelRatio;
    clouds.userData.update(dt);

    smooth += (progress - smooth) * (snap ? 1 : 1 - Math.exp(-dt * (reduceMotion ? 12 : 3.2)));
    mouseSmooth.lerp(mouse, 1 - Math.exp(-dt * 3));
    const k = ease(smooth);
    posCurve.getPoint(k, p);
    lookCurve.getPoint(k, look);

    p.y += Math.sin(t * 0.5) * 0.08;
    forward.subVectors(look, p).normalize();
    right.crossVectors(forward, camera.up).normalize();
    p.addScaledVector(right, mouseSmooth.x * 0.5);
    look.addScaledVector(right, mouseSmooth.x * 2.2);
    look.y += mouseSmooth.y * 1.4;
    p.y = Math.max(p.y, heightAt(p.x, p.z) + 2.2);

    // Blend from the scroll tour to the third-person camera (and back).
    const goal = explorer.active ? 1 : 0;
    blend += Math.sign(goal - blend) * Math.min(Math.abs(goal - blend), dt / 1.1);
    explorer.character.visible = explorer.active || blend > 0.001;
    explorer.update(dt, t);
    quest.update(dt, t, explorer.active);
    if (blend > 0.001) {
      explorer.getView(exploreView.pos, exploreView.look);
      const b = THREE.MathUtils.smootherstep(blend, 0, 1);
      p.lerp(exploreView.pos, b);
      look.lerp(exploreView.look, b);
    }
    camera.position.copy(p);
    camera.lookAt(look);

    sky.position.copy(camera.position);
    focusPoint.subVectors(look, p).setY(0).normalize().multiplyScalar(22).add(p);
    focusPoint.y = 0;
    sun.target.position.copy(focusPoint);
    sun.position.copy(focusPoint).addScaledVector(SUN_DIR, 110);
    sun.target.updateMatrixWorld();

    for (const l of landmarks) {
      l.userData.update?.(t);
      l.userData.track?.(explorer.character.position, explorer.active, dt);
      const want = hovered === l ? 1.03 : 1;
      l.userData.baseScale += (want - l.userData.baseScale) * (1 - Math.exp(-dt * 8));
      l.scale.setScalar(l.userData.baseScale);
    }

    // Focus on what the viewer is looking at: the character while exploring, the tour target otherwise.
    const wantFocus = explorer.active || blend > 0.5
      ? camera.position.distanceTo(explorer.character.position)
      : camera.position.distanceTo(look);
    focusDist += (THREE.MathUtils.clamp(wantFocus, 6, 120) - focusDist) * (1 - Math.exp(-dt * 4));
    post.setFocus(focusDist, 8 + focusDist * 0.6, explorer.active ? 0.022 : 0.016);

    renderer.info.reset();
    post.render(dt, t);
    trackPerformance(now);
    if (first) {
      first = false;
      onReady?.();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  const camDir = new THREE.Vector3();
  return {
    scene,
    camera,
    renderer,
    landmarks,
    explorer,
    quest,
    greet(key) { landmarks.find((l) => l.userData.key === key)?.userData.wave?.(); },
    setOutfit(on) { explorer.character.userData.setOutfit(on); },
    celebrate() {
      const c = explorer.character;
      c.userData.setOutfit(true);
      c.userData.twirl();
      const at = c.position.clone().setY(c.position.y + 1.4);
      quest.burstAt(at, '#ffe066', 36);
      setTimeout(() => quest.burstAt(at, '#ff8fb8', 30), 250);
      setTimeout(() => quest.burstAt(at, '#9be8ff', 30), 500);
    },
    setExplore(on) {
      if (on === explorer.active) return;
      if (on) {
        camera.getWorldDirection(camDir);
        explorer.enter(camera.position, camDir);
      } else {
        explorer.exit();
      }
    },
  };
}
