import * as THREE from 'three';
import { getRingGeometry } from '../../sections/Loader/moonRingGeometry';

export function sampleRingPoints(count: number): Float32Array {
  const g = getRingGeometry();
  const segs: Array<[readonly [number, number], readonly [number, number], number, number]> = [];
  let total = 0;
  for (const stroke of g.strokes) {
    for (let i = 1; i < stroke.pts.length; i += 1) {
      const a = stroke.pts[i - 1];
      const b = stroke.pts[i];
      if (!a || !b) {
        continue;
      }
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      segs.push([a, b, total, len]);
      total += len;
    }
  }
  const out = new Float32Array(count * 2);
  const dotShare = Math.floor(count * 0.03);
  const lineN = count - dotShare;
  let si = 0;
  for (let i = 0; i < lineN; i += 1) {
    const d = (i / Math.max(1, lineN)) * total;
    while (si < segs.length - 1) {
      const cur = segs[si];
      if (!cur || cur[2] + cur[3] >= d) {
        break;
      }
      si += 1;
    }
    const seg = segs[si];
    if (!seg) {
      continue;
    }
    const [a, b, s0, len] = seg;
    let t = 0;
    if (len > 0) {
      t = (d - s0) / len;
    }
    out[i * 2] = a[0] + (b[0] - a[0]) * t;
    out[i * 2 + 1] = a[1] + (b[1] - a[1]) * t;
  }
  for (let i = lineN; i < count; i += 1) {
    const dot = g.dots[i % g.dots.length];
    if (!dot) {
      continue;
    }
    const angle = Math.random() * Math.PI * 2;
    const rr = Math.sqrt(Math.random()) * dot.r;
    out[i * 2] = dot.x + Math.cos(angle) * rr;
    out[i * 2 + 1] = dot.y + Math.sin(angle) * rr;
  }
  for (let i = count - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const ax = out[i * 2] ?? 0;
    const ay = out[i * 2 + 1] ?? 0;
    out[i * 2] = out[j * 2] ?? 0;
    out[i * 2 + 1] = out[j * 2 + 1] ?? 0;
    out[j * 2] = ax;
    out[j * 2 + 1] = ay;
  }
  return out;
}

export function createSmokeMaterial(pixelRatio: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uScale: { value: 500 },
      uPixelRatio: { value: pixelRatio },
      uColor: { value: new THREE.Color('#BAC6D6') },
      uCool: { value: new THREE.Color('#7E99B7') },
      uWarm: { value: new THREE.Color('#E8A25C') },
      uGlobal: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute float aAlpha; attribute float aSize; attribute float aWarm; attribute float aSeed;
      uniform float uScale; uniform float uPixelRatio;
      varying float vAlpha; varying float vWarm; varying float vSeed; varying float vH;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = max(1.0, aSize * uScale * uPixelRatio / -mv.z);
        vAlpha = aAlpha; vWarm = aWarm; vSeed = aSeed; vH = position.y;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform vec3 uCool; uniform vec3 uWarm; uniform float uGlobal;
      varying float vAlpha; varying float vWarm; varying float vSeed; varying float vH;
      void main(){
        vec2 c = gl_PointCoord - 0.5;
        float ang = vSeed * 6.2831;
        c = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * c;
        c.x *= 1.0 + vSeed * 0.5;
        float d = length(c) * 2.0;
        float a = smoothstep(1.0, 0.0, d);
        a *= a;
        vec3 col = mix(uCool, uColor, clamp(vH * 0.25 + 0.5, 0.0, 1.0));
        col = mix(col, uWarm, vWarm);
        gl_FragColor = vec4(col * a * vAlpha * uGlobal, 1.0);
      }
    `,
  });
}

export function computeSmokeAppearance(
  a: number,
  lam: number,
  h: number,
  sd: number,
  hold: number,
  dissolve: number,
): [number, number, number] {
  const haze = sd < 0.22;
  const fadeIn = Math.min(1, a / 0.03);
  const fadeOut = (1 - a) ** 1.4;
  let al = fadeIn * fadeOut * (0.04 + lam * 0.06);
  let sz = 0.032 + Math.pow(a, 0.8) * (0.1 + sd * 0.12) * (1 + lam * 2.4);
  let targetAl = 0.22;
  let targetSz = 0.045 + sd * 0.02;
  if (haze) {
    al = fadeIn * fadeOut * 0.03 * lam;
    sz = 0.1 + Math.pow(a, 0.7) * 0.9;
    targetAl = 0.03;
    targetSz = 0.14;
  }
  if (h < 0.05) {
    al *= h / 0.05;
  }
  const alpha = (al + (targetAl - al) * hold) * (1 - dissolve * 0.35);
  const size = sz + (targetSz - sz) * hold;
  const warm = Math.max(0, 1 - h / 0.22) * 0.8 * (1 - hold);
  return [alpha, size, warm];
}
