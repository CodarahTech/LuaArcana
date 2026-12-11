import * as THREE from 'three';
import type { HeroSharedState } from './heroAdapter';
import { HERO_WATER_Y } from './water';

function createMoonReflection({ moonPos, uTime, uExposure }: HeroSharedState) {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uMoon: { value: moonPos },
      uWaterY: { value: HERO_WATER_Y },
      uTime,
      uExposure,
    },
    vertexShader: /* glsl */ `
      uniform vec3 uMoon;
      uniform float uWaterY;
      varying vec2 vStreak;
      varying float vMoonlight;
      void main() {
        vec2 ray = uMoon.xz - cameraPosition.xz;
        float eyeHeight = cameraPosition.y - uWaterY;
        float moonHeight = max(0.0, uMoon.y - uWaterY);
        // Intersect the ray to the mirrored moon with the water plane.
        vec2 center = cameraPosition.xz + ray * eyeHeight / max(0.01, eyeHeight + moonHeight);
        vec2 along = normalize(ray);
        vec2 across = vec2(along.y, -along.x);
        vMoonlight = smoothstep(0.4, 3.2, uMoon.y);
        vStreak = position.xy;
        vec2 water = center
          + across * vStreak.x * mix(0.4, 1.15, vMoonlight)
          - along * vStreak.y * mix(1.0, 6.0, vMoonlight);
        gl_Position = projectionMatrix * viewMatrix * vec4(water.x, uWaterY + 0.004, water.y, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uExposure;
      varying vec2 vStreak;
      varying float vMoonlight;
      void main() {
        float wave = sin(vStreak.y * 28.0 - uTime * 2.0);
        float ripple = sin(vStreak.y * 64.0 + uTime * 1.35);
        float sway = wave * 0.10 + ripple * 0.06;
        float width = 0.61 + wave * 0.16 + ripple * 0.08;
        float column = 1.0 - smoothstep(0.10, width, abs(vStreak.x + sway));
        float ends = 1.0 - smoothstep(0.08, 1.0, abs(vStreak.y));
        float bands = 0.65 + 0.22 * wave + 0.13 * ripple;
        float glow = column * column * ends * bands * vMoonlight * uExposure;
        gl_FragColor = vec4(0.30, 0.41, 0.60, glow);
      }
    `,
  });
  const reflection = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material) as THREE.Mesh & { frustumCulled: boolean };
  reflection.frustumCulled = false;
  return reflection;
}

export function createFakeWater(shared: HeroSharedState) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uExposure: shared.uExposure,
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uExposure;
      varying vec3 vWorld;
      void main() {
        vec3 view = normalize(cameraPosition - vWorld);
        float horizon = 1.0 - smoothstep(0.0, 0.45, view.y);
        vec3 water = mix(vec3(0.012, 0.016, 0.035), vec3(0.036, 0.049, 0.087), horizon);
        gl_FragColor = vec4(water * uExposure, 1.0);
      }
    `,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), material) as THREE.Mesh & { visible: boolean };
  water.rotation.x = -Math.PI / 2;
  water.position.y = HERO_WATER_Y;
  water.visible = false;
  water.add(createMoonReflection(shared));
  return water;
}
