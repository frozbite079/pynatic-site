import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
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

export function createComposer(renderer, scene, camera, { bloom = true } = {}) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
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
    render(dt, t) {
      paint.uniforms.uTime.value = t;
      composer.render(dt);
    },
    resize(w, h, pixelRatio) {
      composer.setPixelRatio(pixelRatio);
      composer.setSize(w, h);
      paint.uniforms.uRes.value.set(w * pixelRatio, h * pixelRatio);
    },
  };
}
