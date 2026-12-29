import * as THREE from 'three';
import { SKY_SUN_DIR, mulberry } from './layout.js';
import { toon } from './common.js';

export const FOG_COLOR = new THREE.Color('#cfe5f2');

export function createSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSun: { value: SKY_SUN_DIR.clone() },
      uTop: { value: new THREE.Color('#3f8fe0') },
      uMid: { value: new THREE.Color('#8fcdf5') },
      uHorizon: { value: FOG_COLOR.clone() },
      uWarm: { value: new THREE.Color('#ffd9a0') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSun; uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHorizon; uniform vec3 uWarm;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.22, h));
        col = mix(col, uTop, smoothstep(0.2, 0.85, h));
        float s = max(dot(normalize(vDir), normalize(uSun)), 0.0);
        col = mix(col, uWarm, pow(s, 6.0) * 0.4);
        col += vec3(1.0, 0.92, 0.7) * pow(s, 180.0) * 0.7;
        // Hand-painted looking sun: hard disc with a soft halo.
        col += vec3(1.3, 1.1, 0.7) * smoothstep(0.9975, 0.9985, s);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), mat);
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  return dome;
}

export function createClouds() {
  const rnd = mulberry(2024);
  const group = new THREE.Group();
  const mat = toon({ color: '#ffffff', emissive: '#ffe9d6', emissiveIntensity: 0.35 });
  mat.fog = false;
  const ink = new THREE.MeshBasicMaterial({ color: '#b9cde6', side: THREE.BackSide, fog: false });
  const geo = new THREE.SphereGeometry(1, 14, 10);
  for (let i = 0; i < 22; i++) {
    const cloud = new THREE.Group();
    const blobs = 4 + Math.floor(rnd() * 4);
    for (let b = 0; b < blobs; b++) {
      const r = 5 + rnd() * 6;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.scale.set(r * 1.3, r * 0.8, r);
      mesh.position.set((b - blobs / 2) * 8 + rnd() * 3, (rnd() - 0.3) * 3, (rnd() - 0.5) * 6);
      const outline = new THREE.Mesh(geo, ink);
      outline.scale.setScalar(1.06);
      mesh.add(outline);
      cloud.add(mesh);
    }
    cloud.position.set((rnd() - 0.5) * 520, 85 + rnd() * 55, 60 - rnd() * 360);
    cloud.userData.speed = 0.6 + rnd() * 0.8;
    group.add(cloud);
  }
  group.userData.update = (dt) => {
    for (const c of group.children) {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 280) c.position.x = -280;
    }
  };
  return group;
}

// Layered, flat-shaded silhouettes beyond the last hill so the world never "ends".
export function createFarMountains() {
  const group = new THREE.Group();
  const rnd = mulberry(55);
  const layers = [
    { z: -250, color: '#a9c9de', h: 95, n: 11, spread: 560 },
    { z: -215, color: '#92b9d6', h: 70, n: 13, spread: 480 },
  ];
  for (const L of layers) {
    const mat = new THREE.MeshBasicMaterial({ color: L.color, fog: false });
    for (let i = 0; i < L.n; i++) {
      const h = L.h * (0.55 + rnd() * 0.7);
      const mesh = new THREE.Mesh(new THREE.ConeGeometry(h * 0.9, h, 6 + Math.floor(rnd() * 3)), mat);
      mesh.position.set((i / (L.n - 1) - 0.5) * L.spread + (rnd() - 0.5) * 20, h / 2 - 8, L.z + rnd() * 12);
      mesh.rotation.y = rnd() * 3;
      group.add(mesh);
    }
  }
  return group;
}

// Drifting pollen, fireflies and glowing motes.
export function createMotes(count, area) {
  const rnd = mulberry(8080);
  const geo = new THREE.BufferGeometry();
  const base = new Float32Array(count * 3);
  const phase = new Float32Array(count * 2);
  const colors = new Float32Array(count * 3);
  const palette = [new THREE.Color('#fff3a8'), new THREE.Color('#ffd6e8'), new THREE.Color(0.6, 1.5, 2.0), new THREE.Color('#ffe7b0')];
  for (let i = 0; i < count; i++) {
    base.set([
      area.x[0] + rnd() * (area.x[1] - area.x[0]),
      0.6 + rnd() * 9,
      area.z[0] + rnd() * (area.z[1] - area.z[0]),
    ], i * 3);
    phase.set([rnd() * 100, 0.4 + rnd() * 1.2], i * 2);
    const c = palette[Math.floor(rnd() * palette.length)];
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(base, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 2));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uScale: { value: 1 } },
    vertexShader: /* glsl */ `
      uniform float uTime; uniform float uScale;
      attribute vec2 aPhase; attribute vec3 aColor;
      varying vec3 vColor; varying float vTw;
      void main() {
        vec3 p = position;
        float t = uTime * aPhase.y;
        p.x += sin(t + aPhase.x) * 1.8 + uTime * 0.35;
        p.y += sin(t * 1.3 + aPhase.x * 1.7) * 0.8;
        p.z += cos(t * 0.8 + aPhase.x) * 1.5;
        p.x = mod(p.x + 140.0, 280.0) - 140.0;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(uScale * 60.0 / -mv.z, 1.5, 14.0);
        vColor = aColor;
        vTw = 0.5 + 0.5 * sin(uTime * 2.0 * aPhase.y + aPhase.x * 9.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor; varying float vTw;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = smoothstep(1.0, 0.0, d);
        gl_FragColor = vec4(vColor * (0.4 + vTw), a * a);
      }
    `,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return pts;
}
