import * as THREE from 'three';
import { glslNoise } from './noise3d';

export const HERO_COLORS = {
  night: new THREE.Color('#0A0C14'),
  indigo: new THREE.Color('#121831'),
  brand: new THREE.Color('#287097'),
  mist: new THREE.Color('#7E99B7'),
  silver: new THREE.Color('#BAC6D6'),
  ember: new THREE.Color('#E8A25C'),
};

export function createSkyDome(
  uTime: THREE.IUniform<number>,
  uIntro: THREE.IUniform<number>,
  moonDir: THREE.Vector3,
  uExposure: THREE.IUniform<number>,
): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.SphereGeometry(180, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime,
        uIntro,
        uExposure,
        uMoonDir: { value: moonDir },
        uTop: { value: new THREE.Color('#06070d') },
        uHorizon: { value: new THREE.Color('#1a2250') },
        uBrand: { value: HERO_COLORS.brand },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
      `,
      fragmentShader: /* glsl */ `
        ${glslNoise}
        uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uBrand; uniform vec3 uMoonDir; uniform float uTime; uniform float uIntro;
        uniform float uExposure;
        varying vec3 vDir;
        void main(){
          vec3 d = normalize(vDir);
          float h = clamp(d.y, -0.2, 1.0);
          vec3 col = mix(uHorizon, uTop, smoothstep(-0.02, 0.55, h));
          float n = fbm(vec3(d.x * 2.2 + uTime * 0.004, d.y * 5.0, d.z * 2.2));
          col += vec3(0.05, 0.07, 0.13) * smoothstep(0.1, 0.7, n) * smoothstep(0.0, 0.35, h) * (1.0 - smoothstep(0.5, 0.9, h));
          float m = max(dot(d, uMoonDir), 0.0);
          col += uBrand * (pow(m, 18.0) * 0.55 + pow(m, 4.0) * 0.12) * uIntro;
          col += vec3(0.08, 0.1, 0.2) * exp(-abs(h) * 22.0) * 0.6;
          gl_FragColor = vec4(col * (0.35 + 0.65 * uIntro) * uExposure, 1.0);
        }
      `,
    }),
  );
}

export function createStars(
  count: number,
  dpr: number,
  uTime: THREE.IUniform<number>,
  uIntro: THREE.IUniform<number>,
): THREE.Points {
  const pos = new Float32Array(count * 3);
  const aSize = new Float32Array(count);
  const aPhase = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const u = Math.random() * Math.PI * 2;
    const y = Math.pow(Math.random(), 0.7) * 0.95 + 0.03;
    const r = Math.sqrt(1 - y * y);
    pos.set([Math.cos(u) * r * 160, y * 160, Math.sin(u) * r * 160], i * 3);
    let size = 0.7 + Math.random() * 1.4;
    if (Math.random() < 0.04) {
      size = 2.6 + Math.random() * 2;
    }
    aSize[i] = size;
    aPhase[i] = Math.random() * 100;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(aPhase, 1));
  const points = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime, uIntro, uPR: { value: dpr } },
      vertexShader: /* glsl */ `
        attribute float aSize; attribute float aPhase; uniform float uTime; uniform float uPR;
        varying float vTw; varying float vBig;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position,1.0);
          gl_Position = projectionMatrix * mv;
          vTw = 0.55 + 0.45 * sin(uTime * (0.6 + fract(aPhase) * 2.2) + aPhase);
          vBig = step(2.5, aSize);
          gl_PointSize = aSize * uPR * (0.8 + 0.4 * vTw);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uIntro; varying float vTw; varying float vBig;
        void main(){
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c);
          float a = smoothstep(0.5, 0.0, d);
          float cross = vBig * (smoothstep(0.06, 0.0, abs(c.x)) + smoothstep(0.06, 0.0, abs(c.y))) * smoothstep(0.5, 0.0, d) * 0.6;
          vec3 col = mix(vec3(0.72, 0.8, 1.0), vec3(1.0), vTw);
          gl_FragColor = vec4(col * (a * a + cross) * vTw * uIntro, 1.0);
        }
      `,
    }),
  );
  points.renderOrder = 1;
  return points;
}

export function createAirMotes(
  count: number,
  waterY: number,
  dpr: number,
  uTime: THREE.IUniform<number>,
  uIntro: THREE.IUniform<number>,
): THREE.Points {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    positions.set(
      [(Math.random() - 0.5) * 14, waterY + Math.random() * 5, -Math.random() * 10 + 2],
      i * 3,
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime, uIntro, uPR: { value: dpr } },
      vertexShader: /* glsl */ `
        uniform float uTime; uniform float uPR; varying float vA;
        void main(){
          vec3 p = position;
          p.y += mod(uTime * 0.05 + p.x * 3.1, 5.0) - 2.5 + 2.5;
          p.y = mod(p.y + 1.28, 5.0) - 1.28;
          p.x += sin(uTime * 0.2 + p.z) * 0.2;
          vec4 mv = modelViewMatrix * vec4(p,1.0);
          gl_Position = projectionMatrix * mv;
          vA = 0.5 + 0.5 * sin(uTime * 1.2 + position.x * 10.0);
          gl_PointSize = uPR * 18.0 / -mv.z;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uIntro; varying float vA;
        void main(){ float d = length(gl_PointCoord-0.5); float a = smoothstep(0.5,0.0,d);
          gl_FragColor = vec4(vec3(0.75,0.82,0.95) * a * a * vA * 0.5 * uIntro, 1.0); }
      `,
    }),
  );
  points.renderOrder = 8;
  return points;
}
