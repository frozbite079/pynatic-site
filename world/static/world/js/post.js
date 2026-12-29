import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { paperTexture } from './textures.js';

// Watercolour / gouache finish: wobbling edges, paper grain, warm grade, vignette.
const PaintShader = {
  uniforms: {
    tDiffuse: { value: null },
    tPaper: { value: null },
    uRes: { value: new THREE.Vector2(1, 1) },
    uTime: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform sampler2D tPaper;
    uniform vec2 uRes; uniform float uTime;
    varying vec2 vUv;
    void main() {
      vec2 grain = vUv * uRes / 256.0;
      vec3 paper = texture2D(tPaper, grain).rgb;
      vec2 slow = texture2D(tPaper, vUv * uRes / 900.0 + uTime * 0.002).rg - 0.5;
      vec2 uv = vUv + slow * 0.006 + (paper.rg - 0.5) * 0.0016;
      vec2 px = 1.0 / uRes;
      vec3 c = texture2D(tDiffuse, uv).rgb * 0.5;
      c += texture2D(tDiffuse, uv + vec2(px.x, 0.0)).rgb * 0.125;
      c += texture2D(tDiffuse, uv - vec2(px.x, 0.0)).rgb * 0.125;
      c += texture2D(tDiffuse, uv + vec2(0.0, px.y)).rgb * 0.125;
      c += texture2D(tDiffuse, uv - vec2(0.0, px.y)).rgb * 0.125;
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, 1.18);
      c *= vec3(1.04, 1.01, 0.95);
      c *= mix(1.0, paper.r * 1.18, 0.16);
      vec2 d = vUv - 0.5;
      c *= 1.0 - dot(d, d) * 0.55;
      gl_FragColor = vec4(c, 1.0);
    }
  `,
};

// Depth of field: reads the scene's depth texture, derives a circle of confusion from the distance to
// the focus plane, and gathers a golden-angle disc of taps so far and near objects melt into soft bokeh.
class DepthOfFieldPass extends Pass {
  constructor(camera, taps) {
    super();
    this.camera = camera;
    this.needsSwap = true;
    this.material = new THREE.ShaderMaterial({
      defines: { TAPS: taps },
      uniforms: {
        tDiffuse: { value: null },
        tDepth: { value: null },
        uRes: { value: new THREE.Vector2(1, 1) },
        uNear: { value: camera.near },
        uFar: { value: camera.far },
        uFocus: { value: 30 },
        uRange: { value: 6 },
        uAperture: { value: 0.02 },
        uMaxBlur: { value: 0.0045 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse; uniform sampler2D tDepth;
        uniform vec2 uRes; uniform float uNear, uFar, uFocus, uRange, uAperture, uMaxBlur;
        varying vec2 vUv;
        float linearDepth(vec2 uv) {
          float z = texture2D(tDepth, uv).x * 2.0 - 1.0;
          return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear));
        }
        // Blur radius as a fraction of screen height; zero inside the in-focus range.
        float coc(float dist) {
          float off = max(abs(dist - uFocus) - uRange, 0.0);
          return min(uMaxBlur, uAperture * off / dist);
        }
        void main() {
          float centre = coc(linearDepth(vUv));
          vec3 sum = texture2D(tDiffuse, vUv).rgb;
          // In-focus pixels sample the same texel on every tap, so the result is the pixel itself.
          if (centre < 1e-5) { gl_FragColor = vec4(sum, 1.0); return; }
          float wsum = 1.0;
          float aspect = uRes.x / uRes.y;
          for (int i = 0; i < TAPS; i++) {
            float fi = float(i) + 0.5;
            float r = sqrt(fi / float(TAPS));
            float a = fi * 2.39996323;
            vec2 off = vec2(cos(a), sin(a)) * r;
            vec2 uv = vUv + off * centre * vec2(1.0 / aspect, 1.0);
            float c = coc(linearDepth(uv));
            // Skip sharper neighbours that don't reach this pixel, so in-focus objects keep clean edges.
            float reach = r * centre;
            float w = c >= reach * 0.8 ? 1.0 : c / max(reach, 1e-5);
            sum += texture2D(tDiffuse, uv).rgb * w;
            wsum += w;
          }
          gl_FragColor = vec4(sum / wsum, 1.0);
        }
      `,
    });
    this.quad = new FullScreenQuad(this.material);
  }

  setSize(w, h) { this.material.uniforms.uRes.value.set(w, h); }

  render(renderer, writeBuffer, readBuffer) {
    const u = this.material.uniforms;
    u.tDiffuse.value = readBuffer.texture;
    u.tDepth.value = readBuffer.depthTexture;
    u.uNear.value = this.camera.near;
    u.uFar.value = this.camera.far;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }

  dispose() { this.material.dispose(); this.quad.dispose(); }
}

export function createComposer(renderer, scene, camera, { bloom = true, dof = true, dofTaps = 16, samples = 4 } = {}) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const target = new THREE.WebGLRenderTarget(size.x, size.y, {
    type: THREE.HalfFloatType,
    samples,
    depthTexture: dof ? new THREE.DepthTexture(size.x, size.y) : null,
  });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  let dofPass = null;
  if (dof) {
    dofPass = new DepthOfFieldPass(camera, dofTaps);
    dofPass.setSize(size.x, size.y);
    composer.addPass(dofPass);
  }
  let bloomPass = null;
  if (bloom) {
    bloomPass = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.45, 0.7, 0.92);
    composer.addPass(bloomPass);
  }
  const paint = new ShaderPass(PaintShader);
  paint.uniforms.tPaper.value = paperTexture();
  paint.uniforms.uRes.value.set(size.x, size.y);
  composer.addPass(paint);
  composer.addPass(new OutputPass());

  return {
    composer,
    // dist: world distance to the sharp plane; range: depth band kept fully sharp; strength: 0 disables.
    setFocus(dist, range = 8, strength = 0.02) {
      if (!dofPass) return;
      const u = dofPass.material.uniforms;
      u.uFocus.value = dist;
      u.uRange.value = range;
      u.uAperture.value = strength;
    },
    setDofEnabled(on) { if (dofPass) dofPass.enabled = on; },
    setBloomEnabled(on) { if (bloomPass) bloomPass.enabled = on; },
    render(dt, t) {
      paint.uniforms.uTime.value = t;
      composer.render(dt);
    },
    resize(w, h, pixelRatio) {
      composer.setPixelRatio(pixelRatio);
      composer.setSize(w, h);
      paint.uniforms.uRes.value.set(w * pixelRatio, h * pixelRatio);
      dofPass?.setSize(w * pixelRatio, h * pixelRatio);
    },
  };
}
