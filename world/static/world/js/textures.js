import * as THREE from 'three';
import { mulberry } from './layout.js';

const HAND_FONT = "'Segoe Print','Bradley Hand','Marker Felt','Comic Sans MS',cursive";
export { HAND_FONT };

function makeCanvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function toTexture(canvas, { repeat = [1, 1], wrap = true, srgb = true } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Draw `fn` at wrapped offsets so strokes tile seamlessly.
function wrapped(size, x, y, r, fn) {
  const xs = [0];
  const ys = [0];
  if (x < r) xs.push(size);
  if (x > size - r) xs.push(-size);
  if (y < r) ys.push(size);
  if (y > size - r) ys.push(-size);
  for (const dx of xs) for (const dy of ys) fn(x + dx, y + dy);
}

function brushField(g, size, { base, palette, count, len, width, alpha, angle, spread = 0.5, seed }) {
  const rnd = mulberry(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  g.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const l = len[0] + rnd() * (len[1] - len[0]);
    const a = angle + (rnd() - 0.5) * spread * Math.PI;
    g.strokeStyle = palette[Math.floor(rnd() * palette.length)];
    g.globalAlpha = alpha * (0.5 + rnd() * 0.7);
    g.lineWidth = width[0] + rnd() * (width[1] - width[0]);
    wrapped(size, x, y, l, (px, py) => {
      g.beginPath();
      g.moveTo(px, py);
      g.quadraticCurveTo(
        px + Math.cos(a + 0.4) * l * 0.5, py + Math.sin(a + 0.4) * l * 0.5,
        px + Math.cos(a) * l, py + Math.sin(a) * l,
      );
      g.stroke();
    });
  }
  g.globalAlpha = 1;
}

export function groundTexture() {
  const size = 512;
  const c = makeCanvas(size);
  const g = c.getContext('2d');
  brushField(g, size, {
    base: '#6aa83a',
    palette: ['#7fc247', '#8fd04f', '#5c9a33', '#a3d65a', '#4f8a2f', '#c4de6b'],
    count: 2600, len: [10, 34], width: [2, 6], alpha: 0.4, angle: -Math.PI / 2, spread: 0.9, seed: 11,
  });
  const rnd = mulberry(5);
  for (let i = 0; i < 60; i++) {
    g.fillStyle = ['#fff6c9', '#ffd2e6', '#ffffff'][i % 3];
    g.globalAlpha = 0.7;
    wrapped(size, rnd() * size, rnd() * size, 4, (x, y) => {
      g.beginPath();
      g.arc(x, y, 1.5 + rnd() * 1.5, 0, 7);
      g.fill();
    });
  }
  g.globalAlpha = 1;
  return toTexture(c, { repeat: [70, 70] });
}

export function pathTexture() {
  const w = 256;
  const h = 512;
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  const rnd = mulberry(23);
  g.fillStyle = '#d8b97a';
  g.fillRect(0, 0, w, h);
  g.lineCap = 'round';
  for (let i = 0; i < 900; i++) {
    g.strokeStyle = ['#e9cf93', '#c7a561', '#f1dba6', '#b88f52'][i % 4];
    g.globalAlpha = 0.25 + rnd() * 0.25;
    g.lineWidth = 2 + rnd() * 5;
    const x = rnd() * w;
    const y = rnd() * h;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rnd() - 0.5) * 36, y + (rnd() - 0.5) * 20);
    g.stroke();
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 60; i++) {
    g.fillStyle = i % 2 ? '#f6ecd0' : '#9d7a45';
    g.beginPath();
    g.ellipse(rnd() * w, rnd() * h, 2 + rnd() * 4, 1.5 + rnd() * 2.5, rnd() * 3, 0, 7);
    g.fill();
  }
  // Feather the edges into the grass through the alpha channel.
  g.globalCompositeOperation = 'destination-in';
  const grad = g.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(0.2, 'rgba(0,0,0,0.9)');
  grad.addColorStop(0.8, 'rgba(0,0,0,0.9)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
  const t = toTexture(c);
  t.wrapS = THREE.ClampToEdgeWrapping;
  return t;
}

export function plasterTexture(base = '#f6e6c4') {
  const size = 512;
  const c = makeCanvas(size);
  const g = c.getContext('2d');
  brushField(g, size, {
    base, palette: ['#fff3d6', '#e9d1a4', '#f0dcb5', '#ddc08c'],
    count: 700, len: [30, 90], width: [6, 16], alpha: 0.22, angle: 0.05, spread: 0.25, seed: 31,
  });
  return toTexture(c);
}

export function roofTexture(base = '#c85a3c') {
  const size = 512;
  const c = makeCanvas(size);
  const g = c.getContext('2d');
  brushField(g, size, {
    base, palette: ['#e0714a', '#a8452d', '#d9663f', '#b74e33'],
    count: 500, len: [20, 60], width: [5, 12], alpha: 0.3, angle: 0, spread: 0.2, seed: 41,
  });
  g.strokeStyle = 'rgba(90,30,20,0.55)';
  g.lineWidth = 3;
  const rows = 8;
  for (let r = 0; r < rows; r++) {
    const y = (r + 1) * (size / rows);
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(size, y);
    g.stroke();
    for (let x = (r % 2) * 32; x < size; x += 64) {
      g.beginPath();
      g.moveTo(x, y - size / rows);
      g.lineTo(x, y);
      g.stroke();
    }
  }
  return toTexture(c);
}

export function woodTexture(base = '#8c5b3a') {
  const size = 256;
  const c = makeCanvas(size);
  const g = c.getContext('2d');
  brushField(g, size, {
    base, palette: ['#a06a45', '#6f4528', '#b57d52', '#5a381f'],
    count: 260, len: [40, 120], width: [2, 6], alpha: 0.35, angle: Math.PI / 2, spread: 0.08, seed: 53,
  });
  return toTexture(c);
}

export function stoneTexture(base = '#a9aebb') {
  const size = 512;
  const c = makeCanvas(size);
  const g = c.getContext('2d');
  brushField(g, size, {
    base, palette: ['#c4c9d6', '#8c92a2', '#b6bbc9', '#7d8396', '#9fc58b'],
    count: 800, len: [14, 50], width: [4, 12], alpha: 0.25, angle: 0.3, spread: 1.2, seed: 61,
  });
  return toTexture(c);
}

// Stamped, clustered leaf shapes in the style of painted foliage.
export function leafTexture(base, light, dark) {
  const size = 512;
  const c = makeCanvas(size);
  const g = c.getContext('2d');
  const rnd = mulberry(71);
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  const stamp = (x, y, r, color, a) => {
    wrapped(size, x, y, r, (px, py) => {
      g.save();
      g.translate(px, py);
      g.rotate(a);
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(0, -r);
      g.quadraticCurveTo(r * 0.9, -r * 0.2, 0, r);
      g.quadraticCurveTo(-r * 0.9, -r * 0.2, 0, -r);
      g.fill();
      g.restore();
    });
  };
  for (let i = 0; i < 520; i++) stamp(rnd() * size, rnd() * size, 14 + rnd() * 16, dark, rnd() * 6.28);
  for (let i = 0; i < 520; i++) stamp(rnd() * size, rnd() * size, 12 + rnd() * 14, base, rnd() * 6.28);
  for (let i = 0; i < 380; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    stamp(x, y, 11 + rnd() * 12, light, -0.6 + rnd() * 0.5);
  }
  return toTexture(c, { repeat: [2, 2] });
}

export function gradientRamp(steps = [0.35, 0.62, 0.85, 1]) {
  const data = new Uint8Array(steps.map((v) => Math.round(v * 255)));
  const t = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

export function paperTexture() {
  const size = 256;
  const c = makeCanvas(size);
  const g = c.getContext('2d');
  const rnd = mulberry(97);
  g.fillStyle = '#e8e8e8';
  g.fillRect(0, 0, size, size);
  const img = g.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = 205 + rnd() * 50;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = n;
  }
  g.putImageData(img, 0, 0);
  g.globalAlpha = 0.12;
  g.strokeStyle = '#999';
  for (let i = 0; i < 160; i++) {
    g.lineWidth = 1;
    g.beginPath();
    const x = rnd() * size;
    const y = rnd() * size;
    g.moveTo(x, y);
    g.lineTo(x + (rnd() - 0.5) * 40, y + (rnd() - 0.5) * 40);
    g.stroke();
  }
  const t = toTexture(c, { srgb: false });
  t.minFilter = t.magFilter = THREE.LinearFilter;
  return t;
}

export function textPlate(text, { w = 512, h = 192, bg = '#8c5b3a', fg = '#fff4d6', size = 92 } = {}) {
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  const rnd = mulberry(7);
  g.globalAlpha = 0.25;
  for (let i = 0; i < 120; i++) {
    g.strokeStyle = i % 2 ? '#c99a6b' : '#5a381f';
    g.lineWidth = 2 + rnd() * 4;
    const y = rnd() * h;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y + (rnd() - 0.5) * 10);
    g.stroke();
  }
  g.globalAlpha = 1;
  g.strokeStyle = '#5a381f';
  g.lineWidth = 10;
  g.strokeRect(5, 5, w - 10, h - 10);
  g.fillStyle = fg;
  g.font = `bold ${size}px ${HAND_FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2 + 4);
  return toTexture(c, { wrap: false });
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

export function browserTexture(accent = '#ffb347', variant = 0) {
  const w = 512;
  const h = 340;
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  g.fillStyle = '#fff8e8';
  roundRect(g, 0, 0, w, h, 26);
  g.fill();
  g.fillStyle = accent;
  g.save();
  roundRect(g, 0, 0, w, h, 26);
  g.clip();
  g.fillRect(0, 0, w, 50);
  g.restore();
  ['#ff6b6b', '#ffd93d', '#6bcB77'].forEach((col, i) => {
    g.fillStyle = col;
    g.beginPath();
    g.arc(32 + i * 28, 25, 8, 0, 7);
    g.fill();
  });
  g.fillStyle = 'rgba(255,255,255,0.7)';
  roundRect(g, 150, 12, 300, 26, 13);
  g.fill();
  const rnd = mulberry(100 + variant);
  if (variant === 0) {
    g.fillStyle = '#3b4a6b';
    g.fillRect(30, 80, 190, 24);
    g.fillStyle = accent;
    roundRect(g, 30, 120, 120, 38, 19);
    g.fill();
    for (let i = 0; i < 4; i++) {
      g.fillStyle = `hsl(${30 + i * 40},70%,70%)`;
      roundRect(g, 30 + i * 118, 190, 104, 100, 14);
      g.fill();
    }
  } else if (variant === 1) {
    g.fillStyle = '#2a2f45';
    g.fillRect(0, 50, w, h - 50);
    const colors = ['#ffb347', '#7be0ff', '#ff8fb8', '#b9f27c', '#e8e8f5'];
    for (let r = 0; r < 9; r++) {
      let x = 26 + (r % 3) * 22;
      const y = 76 + r * 28;
      for (let k = 0; k < 4; k++) {
        const len = 30 + rnd() * 80;
        g.fillStyle = colors[Math.floor(rnd() * colors.length)];
        roundRect(g, x, y, len, 11, 5);
        g.fill();
        x += len + 12;
      }
    }
  } else {
    g.fillStyle = '#e9f4ff';
    g.fillRect(0, 50, w, h - 50);
    g.strokeStyle = accent;
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(30, 280);
    for (let x = 30; x <= 480; x += 30) g.lineTo(x, 280 - 40 - rnd() * 130 - x * 0.12);
    g.stroke();
    g.fillStyle = 'rgba(80,120,200,0.25)';
    for (let i = 0; i < 6; i++) g.fillRect(40 + i * 72, 300 - rnd() * 60, 40, 30);
  }
  return toTexture(c, { wrap: false });
}

export function phoneScreenTexture() {
  const w = 256;
  const h = 512;
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#ffd1e3');
  grad.addColorStop(1, '#ffb347');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.85)';
  roundRect(g, 24, 40, 208, 90, 20);
  g.fill();
  g.fillStyle = '#7a4a5c';
  g.font = `bold 30px ${HAND_FONT}`;
  g.textAlign = 'center';
  g.fillText('Hello, app!', 128, 96);
  const cols = ['#6fe3ff', '#b9f27c', '#ff8fb8', '#fff27a', '#c8a2ff', '#ffa56b'];
  for (let i = 0; i < 6; i++) {
    g.fillStyle = cols[i];
    roundRect(g, 28 + (i % 3) * 72, 170 + Math.floor(i / 3) * 80, 56, 56, 16);
    g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,0.9)';
  roundRect(g, 28, 350, 200, 54, 27);
  g.fill();
  g.fillStyle = '#ff6b9a';
  g.beginPath();
  g.arc(60, 377, 14, 0, 7);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.9)';
  roundRect(g, 86, 436, 84, 10, 5);
  g.fill();
  return toTexture(c, { wrap: false });
}

// A desktop app window: title bar, sidebar, a bar chart and a few list rows.
export function desktopScreenTexture(accent = '#8f7bff') {
  const w = 640;
  const h = 400;
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  g.fillStyle = '#1f2440';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#2b3158';
  g.fillRect(0, 0, w, 44);
  ['#ff6b6b', '#ffd93d', '#6bcb77'].forEach((col, i) => {
    g.fillStyle = col;
    g.beginPath();
    g.arc(26 + i * 26, 22, 8, 0, 7);
    g.fill();
  });
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.font = `bold 20px ${HAND_FONT}`;
  g.textAlign = 'center';
  g.fillText('Pynatic Studio', w / 2, 29);
  g.fillStyle = '#262c52';
  g.fillRect(0, 44, 150, h - 44);
  for (let i = 0; i < 6; i++) {
    g.fillStyle = i === 1 ? accent : 'rgba(255,255,255,0.22)';
    roundRect(g, 18, 66 + i * 42, 114, 26, 8);
    g.fill();
  }
  const bars = [0.45, 0.7, 0.5, 0.9, 0.62, 0.8];
  bars.forEach((v, i) => {
    g.fillStyle = i === 3 ? '#ffd34d' : accent;
    roundRect(g, 182 + i * 62, 250 - v * 130, 40, v * 130, 8);
    g.fill();
  });
  for (let i = 0; i < 3; i++) {
    g.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(g, 182, 280 + i * 34, 420 - i * 60, 14, 7);
    g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,0.9)';
  g.font = `bold 24px ${HAND_FONT}`;
  g.textAlign = 'left';
  g.fillText('Hello, desktop!', 182, 84);
  return toTexture(c, { wrap: false });
}

export function runeTexture(color = '#7be0ff') {
  const size = 512;
  const c = makeCanvas(size);
  const g = c.getContext('2d');
  g.clearRect(0, 0, size, size);
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineCap = 'round';
  g.shadowColor = color;
  g.shadowBlur = 14;
  const cx = size / 2;
  [[236, 6], [198, 3], [120, 4]].forEach(([r, wd]) => {
    g.lineWidth = wd;
    g.beginPath();
    g.arc(cx, cx, r, 0, 7);
    g.stroke();
  });
  const rnd = mulberry(3);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    g.save();
    g.translate(cx + Math.cos(a) * 217, cx + Math.sin(a) * 217);
    g.rotate(a + Math.PI / 2);
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0, -12);
    g.lineTo(rnd() * 12 - 6, 0);
    g.lineTo(0, 12);
    g.moveTo(-8, 0);
    g.lineTo(8, rnd() * 10 - 5);
    g.stroke();
    g.restore();
  }
  g.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    const a0 = (i / 3) * Math.PI * 2 - Math.PI / 2;
    g.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = a0 + (k / 3) * Math.PI * 2;
      const x = cx + Math.cos(a) * 118;
      const y = cx + Math.sin(a) * 118;
      if (k === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    g.stroke();
  }
  return toTexture(c, { wrap: false });
}

export function balloonTexture() {
  const w = 256;
  const h = 256;
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  const cols = ['#ff7b7b', '#fff1c9', '#7bc4ff', '#fff1c9'];
  const sw = w / 8;
  for (let i = 0; i < 8; i++) {
    g.fillStyle = cols[i % 4];
    g.fillRect(i * sw, 0, sw + 1, h);
  }
  const rnd = mulberry(9);
  g.globalAlpha = 0.18;
  for (let i = 0; i < 200; i++) {
    g.strokeStyle = i % 2 ? '#fff' : '#9a5a3a';
    g.lineWidth = 3;
    const x = rnd() * w;
    const y = rnd() * h;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rnd() - 0.5) * 8, y + 20 + rnd() * 20);
    g.stroke();
  }
  return toTexture(c);
}

// Cream book page with a painted heading and scribbled text lines.
export function bookPageTexture(variant = 0) {
  const w = 256;
  const h = 340;
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  const rnd = mulberry(500 + variant * 17);
  g.fillStyle = ['#fff6dd', '#fdeccb', '#f6f0d8'][variant % 3];
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(150,110,60,${0.02 + rnd() * 0.04})`;
    g.fillRect(rnd() * w, rnd() * h, 30 + rnd() * 60, 2 + rnd() * 5);
  }
  g.fillStyle = '#5a381f';
  g.font = `700 30px ${HAND_FONT}`;
  g.fillText(['Notes', 'Ideas', 'Field log', 'Recipes'][variant % 4], 26, 56);
  g.fillStyle = '#e0584f';
  g.fillRect(26, 66, 90, 5);
  g.strokeStyle = 'rgba(90,56,31,0.55)';
  g.lineWidth = 3;
  g.lineCap = 'round';
  for (let y = 100; y < h - 30; y += 22) {
    const len = 120 + rnd() * 90;
    g.beginPath();
    g.moveTo(26, y);
    for (let x = 26; x < 26 + len; x += 12) g.lineTo(x, y + (rnd() - 0.5) * 4);
    g.stroke();
  }
  g.fillStyle = 'rgba(95,174,58,0.8)';
  g.beginPath();
  g.ellipse(w - 56, h - 64, 18, 28, 0.6, 0, Math.PI * 2);
  g.fill();
  return toTexture(c, { wrap: false });
}

// Speech-bubble label that floats above a character.
export function bubbleTexture(text) {
  const w = 512;
  const h = 200;
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  g.fillStyle = '#fff6dd';
  g.strokeStyle = '#5a381f';
  g.lineWidth = 8;
  g.lineJoin = 'round';
  g.beginPath();
  g.roundRect(14, 14, w - 28, 128, 40);
  g.moveTo(w / 2 - 22, 140);
  g.lineTo(w / 2, 186);
  g.lineTo(w / 2 + 22, 140);
  g.fill();
  g.stroke();
  g.fillStyle = '#fff6dd';
  g.fillRect(w / 2 - 20, 136, 40, 10);
  g.fillStyle = '#5a381f';
  g.font = `700 52px ${HAND_FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, w / 2, 80);
  return toTexture(c, { wrap: false });
}
