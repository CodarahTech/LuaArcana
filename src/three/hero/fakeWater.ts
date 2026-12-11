import * as THREE from 'three';
import type { HeroSharedState } from './heroAdapter';
import { HERO_WATER_Y } from './water';

export function createFakeWater({ moonPos, uExposure }: HeroSharedState) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uMoon: { value: moonPos },
      uExposure,
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uMoon;
      uniform float uExposure;
      varying vec3 vWorld;
      void main() {
        vec3 view = normalize(cameraPosition - vWorld);
        vec3 reflection = vec3(-view.x, view.y, -view.z);
        float horizon = 1.0 - smoothstep(0.0, 0.45, view.y);
        float alignment = dot(normalize(uMoon - vWorld), reflection);
        float glint = smoothstep(0.96, 1.0, alignment);
        glint *= smoothstep(0.4, 2.0, uMoon.y) * horizon;
        vec3 water = mix(vec3(0.012, 0.016, 0.035), vec3(0.036, 0.049, 0.087), horizon);
        water += vec3(0.07, 0.085, 0.11) * glint;
        gl_FragColor = vec4(water * uExposure, 1.0);
      }
    `,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), material) as THREE.Mesh & { visible: boolean };
  water.rotation.x = -Math.PI / 2;
  water.position.y = HERO_WATER_Y;
  water.visible = false;
  return water;
}
