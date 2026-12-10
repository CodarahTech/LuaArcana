import * as THREE from 'three';
import { glslNoise } from './noise3d';
import { HERO_COLORS } from './sky';

export const HERO_MOON_RADIUS = 2.9;
const HALO_SCALE = 7.5;

export function createMoonMesh(
  uTime: THREE.IUniform<number>,
  uIntro: THREE.IUniform<number>,
  moonPos: THREE.Vector3,
): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime,
      uIntro,
      uScale: { value: HALO_SCALE },
      uBrand: { value: HERO_COLORS.brand },
      uPhase: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
    `,
    fragmentShader: /* glsl */ `
      ${glslNoise}
      uniform float uTime; uniform float uIntro; uniform float uScale; uniform vec3 uBrand;
      varying vec2 vUv;
      void main(){
        vec2 p = (vUv - 0.5) * uScale;
        float r = length(p);
        float disk = smoothstep(1.0, 0.992, r);
        vec3 sp = vec3(p * 0.85, 2.0);
        float n = fbm(sp + vec3(4.1, 1.7, 0.0));
        float maria = smoothstep(-0.15, 0.55, n);
        float fine = fbm(vec3(p * 4.0, 7.0)) * 0.5 + 0.5;
        vec3 surf = mix(vec3(0.93, 0.94, 0.96), vec3(0.66, 0.71, 0.8), maria * 0.5 + fine * 0.12);
        float z = sqrt(max(0.0, 1.0 - r * r));
        surf *= 0.72 + 0.28 * z;
        float g = smoothstep(-1.2, 1.2, -p.x * 0.7 - p.y);
        surf = mix(surf, surf * vec3(0.55, 0.75, 0.95), g * 0.45);
        float e = max(r - 1.0, 0.0);
        float halo = exp(-e * 1.4) * 0.22 + exp(-e * 9.0) * 0.28;
        vec3 haloCol = mix(uBrand, vec3(1.0), exp(-e * 3.5));
        float ang = atan(p.y, p.x);
        float rays = 0.8 + 0.2 * sin(ang * 13.0 + uTime * 0.07) * sin(ang * 7.0 - uTime * 0.05 + 1.3);
        float edge = 1.0 - smoothstep(uScale * 0.3, uScale * 0.5, r);
        vec3 col = surf * disk * 0.86 + haloCol * halo * rays * (1.0 - disk) * edge;
        gl_FragColor = vec4(col * uIntro, 1.0);
      }
    `,
  });

  const moon = new THREE.Mesh(
    new THREE.PlaneGeometry(HERO_MOON_RADIUS * HALO_SCALE, HERO_MOON_RADIUS * HALO_SCALE),
    mat,
  );
  moon.position.copy(moonPos);
  moon.renderOrder = 2;
  return moon;
}

export function getMoonScreenPos(
  camera: THREE.PerspectiveCamera,
  moonPos: THREE.Vector3,
  width: number,
  height: number,
) {
  camera.updateMatrixWorld();
  const center = moonPos.clone().project(camera);
  const edge = moonPos
    .clone()
    .add(new THREE.Vector3(HERO_MOON_RADIUS, 0, 0))
    .project(camera);
  return {
    x: (center.x * 0.5 + 0.5) * width,
    y: (-center.y * 0.5 + 0.5) * height,
    r: Math.abs(edge.x - center.x) * 0.5 * width,
  };
}
