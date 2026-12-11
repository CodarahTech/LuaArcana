import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { glslNoise } from './noise3d';
import { HERO_COLORS } from './sky';

export const HERO_WATER_Y = -1.28;
// The far water horizon projects above the water plane at the moon's depth.
const MOON_HORIZON_Y = 0.4;

export function clipMoonAtWater(moon: THREE.Mesh) {
  const material = moon.material as THREE.ShaderMaterial & { vertexShader: string; fragmentShader: string };
  material.vertexShader = material.vertexShader.replace(
    'void main(){',
    'varying float vWorldY; void main(){ vWorldY = (modelMatrix * vec4(position, 1.0)).y;',
  );
  material.fragmentShader = material.fragmentShader.replace(
    'void main(){',
    `varying float vWorldY; void main(){ if (vWorldY < ${MOON_HORIZON_Y.toFixed(2)}) discard;`,
  );
}

export function createWaterMirror(
  uTime: THREE.IUniform<number>,
  uExposure: THREE.IUniform<number>,
): Reflector {
  const waterShader = {
    name: 'LuaWater',
    uniforms: {
      color: { value: null },
      tDiffuse: { value: null },
      textureMatrix: { value: null },
      uTime: { value: 0 },
      uExposure: { value: 1 },
    },
    vertexShader: /* glsl */ `
      uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vWorld;
      void main(){
        vUv = textureMatrix * vec4(position, 1.0);
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${glslNoise}
      uniform sampler2D tDiffuse; uniform vec3 color; uniform float uTime;
      uniform float uExposure;
      varying vec4 vUv; varying vec3 vWorld;
      void main(){
        vec2 w = vWorld.xz;
        float n1 = snoise(vec3(w.x * 0.35, w.y * 1.6 - uTime * 0.12, uTime * 0.08));
        float n2 = snoise(vec3(w.x * 1.6, w.y * 5.0 + uTime * 0.35, uTime * 0.25));
        vec4 uv = vUv;
        uv.x += (n1 * 0.7 + n2 * 0.3) * 0.045 * uv.w;
        uv.y += n2 * 0.012 * uv.w;
        vec3 refl = texture2DProj(tDiffuse, uv).rgb;
        float dist = length(vWorld - cameraPosition);
        float fres = clamp(1.0 - abs(normalize(cameraPosition - vWorld).y), 0.0, 1.0);
        vec3 base = vec3(0.012, 0.016, 0.035);
        vec3 col = base + refl * color * (0.25 + 0.55 * fres);
        col += vec3(0.5, 0.6, 0.75) * smoothstep(0.62, 0.9, n2) * 0.05 * fres;
        col *= smoothstep(0.0, 6.0, dist);
        gl_FragColor = vec4(col * uExposure, 1.0);
      }
    `,
  };

  const mirror = new Reflector(new THREE.PlaneGeometry(400, 400), {
    textureWidth: 512,
    textureHeight: 512,
    clipBias: 0.003,
    color: 0x9fb2c9,
    shader: waterShader,
    multisample: 0,
  });
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.y = HERO_WATER_Y;
  const mat = mirror.material as THREE.ShaderMaterial;
  mat.uniforms.uTime = uTime;
  mat.uniforms.uExposure = uExposure;
  return mirror;
}

const MIST_PLANES = [
  [-3, 1.5, 0.22, 0.012, 1.0, 40],
  [-9, 2.3, 0.2, -0.008, 1.7, 70],
  [-18, 3.4, 0.16, 0.006, 2.3, 110],
  [1.6, 0.9, 0.1, 0.016, 3.1, 20],
] as const;

export function createMistPlanes(
  uTime: THREE.IUniform<number>,
  uIntro: THREE.IUniform<number>,
  uExposure: THREE.IUniform<number>,
): THREE.Mesh[] {
  return MIST_PLANES.map(([z, hgt, alpha, speed, scale, width]) => {
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime,
        uIntro,
        uExposure,
        uAlpha: { value: alpha },
        uSpeed: { value: speed },
        uScaleN: { value: scale },
        uCol: { value: HERO_COLORS.mist },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv; varying vec3 vW;
        void main(){ vUv = uv; vW = (modelMatrix*vec4(position,1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
      `,
      fragmentShader: /* glsl */ `
        ${glslNoise}
        uniform float uTime; uniform float uIntro; uniform float uAlpha; uniform float uSpeed; uniform float uScaleN; uniform vec3 uCol;
        uniform float uExposure;
        varying vec2 vUv; varying vec3 vW;
        void main(){
          vec2 p = vec2(vW.x * 0.12 * uScaleN + uTime * uSpeed, vUv.y * 1.4);
          float n = fbm(vec3(p, uTime * 0.03 + uScaleN));
          float m = smoothstep(-0.15, 0.6, n);
          float v = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.35, 1.0, vUv.y));
          float hfade = smoothstep(0.0, 0.2, vUv.x) * (1.0 - smoothstep(0.8, 1.0, vUv.x));
          gl_FragColor = vec4(uCol * m * v * hfade * uAlpha * (0.4 + 0.6 * uIntro) * uExposure, 1.0);
        }
      `,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, hgt), mat);
    mesh.position.set(0, HERO_WATER_Y + hgt * 0.32, z);
    mesh.renderOrder = 6;
    return mesh;
  });
}
