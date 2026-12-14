import * as THREE from 'three';
import type { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import type { HeroSharedState } from './heroAdapter';
import type { HeroIncenseAssembly } from './plate';
import type { Smoke, SmokeMouseState } from './smoke';
import { HERO_WATER_Y } from './water';

export function applyMoonExitProgress(
  shared: Pick<HeroSharedState, 'camBase' | 'moonPos' | 'moonDir' | 'moonBaseY' | 'exitProgress' | 'uExposure'>,
  moonMesh: THREE.Object3D | null,
  progress = shared.exitProgress,
) {
  shared.exitProgress = progress;
  shared.moonPos.y = shared.moonBaseY + (HERO_WATER_Y - 4.1 - shared.moonBaseY) * progress;
  shared.moonDir.copy(shared.moonPos).sub(shared.camBase).normalize();
  shared.uExposure.value = 1 - progress;
  moonMesh?.position.copy(shared.moonPos);
}

export interface RingInfo {
  cx: number;
  cy: number;
  r: number;
}

export function resolveMobileViewportPose(w: number, h: number) {
  let fov = 35;
  let moonX = -7.4;
  let moonY = 6.2;
  let incenseX = 0;
  let incenseZ = 0;
  if (w / h < 0.8) {
    fov = 42;
    if (w <= 600) {
      moonX = -2.6;
      moonY = 7.6;
      // Keep the dish above water and stage the stick beside the portrait copy.
      incenseX = Math.min(1.32, (2.8 * w) / h);
      incenseZ = -2.55;
    } else {
      moonX = -3.4;
    }
  }
  return { fov, moonX, moonY, incenseX, incenseY: -0.98, incenseZ };
}

export function updateHeroViewport(
  host: HTMLElement,
  renderer: THREE.WebGLRenderer,
  camera: THREE.PerspectiveCamera,
  shared: Pick<HeroSharedState, 'camBase' | 'lookAt' | 'moonPos' | 'moonDir' | 'moonBaseY' | 'incenseBase' | 'exitProgress' | 'uExposure'>,
  moonMesh: THREE.Object3D | null,
  mirror: Reflector | null,
  mirrorScale: number,
  ringInfo: RingInfo,
  smoke: Smoke | null,
) {
  const w = host.clientWidth || window.innerWidth;
  const h = host.clientHeight || window.innerHeight;
  const dpr = renderer.getPixelRatio();
  const { fov, moonX, moonY, incenseX, incenseY, incenseZ } = resolveMobileViewportPose(w, h);
  camera.fov = fov;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  shared.moonPos.x = moonX;
  shared.moonBaseY = moonY;
  shared.incenseBase.set(incenseX, incenseY, incenseZ);
  applyMoonExitProgress(shared, moonMesh);

  if (mirror) {
    const reflScale = Math.min(dpr * mirrorScale, 512 / Math.max(w, h));
    mirror.getRenderTarget().setSize(
      Math.max(1, Math.round(w * reflScale)),
      Math.max(1, Math.round(h * reflScale)),
    );
  }

  const halfH = Math.tan((fov * Math.PI) / 360) * shared.camBase.z;
  const halfW = halfH * camera.aspect;
  ringInfo.r = Math.min(0.7, halfW * 0.6, halfH * 0.32);
  ringInfo.cy = shared.lookAt.y + halfH * 0.48;
  if (smoke) {
    smoke.setScale(h, fov);
    smoke.setRing(ringInfo.cx, ringInfo.cy, ringInfo.r);
  }
}

export function createPointerTracker(
  renderer: THREE.WebGLRenderer,
  camera: THREE.PerspectiveCamera,
  pointerTarget: THREE.Vector2,
  mouse: SmokeMouseState,
  incenseBase: THREE.Vector3,
) {
  const ray = new THREE.Raycaster();
  const hitPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3();
  const ndc = new THREE.Vector2();
  let lastWorld: { x: number; y: number; t: number } | null = null;

  return (clientX: number, clientY: number) => {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }
    ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    pointerTarget.copy(ndc);
    ray.setFromCamera(ndc, camera);
    hitPlane.constant = -incenseBase.z;
    if (ray.ray.intersectPlane(hitPlane, hit)) {
      const now = performance.now();
      if (lastWorld) {
        const pDt = Math.max(8, now - lastWorld.t) / 1000;
        const vx = THREE.MathUtils.clamp((hit.x - lastWorld.x) / pDt, -12, 12);
        const vy = THREE.MathUtils.clamp((hit.y - lastWorld.y) / pDt, -12, 12);
        mouse.vx += (vx - mouse.vx) * 0.5;
        mouse.vy += (vy - mouse.vy) * 0.5;
      }
      mouse.x = hit.x;
      mouse.y = hit.y;
      mouse.active = true;
      mouse.lastMove = now;
      lastWorld = { x: hit.x, y: hit.y, t: now };
    }
  };
}

export interface HeroStepParams {
  readonly mobile: boolean;
  readonly camBase: THREE.Vector3;
  readonly lookAt: THREE.Vector3;
  readonly camera: THREE.PerspectiveCamera;
  readonly uTime: THREE.IUniform<number>;
  readonly uExposure: THREE.IUniform<number>;
  readonly incense: HeroIncenseAssembly;
  readonly incenseBase: THREE.Vector3;
  readonly pointer: THREE.Vector2;
  readonly pointerTarget: THREE.Vector2;
  readonly mouse: SmokeMouseState;
  readonly state: {
    progress: number;
    form: number;
    dissolve: number;
    heat: number;
    gyro: { x: number; y: number } | null;
  };
  readonly getSmoke: () => Smoke | null;
  readonly syncDimensions: () => void;
  readonly applyPointer: (x: number, y: number) => void;
  readonly consumePointer: () => PointerEvent | undefined;
}

export function createHeroStep(params: HeroStepParams) {
  const emitterPos = new THREE.Vector3();
  let lastClock = performance.now();
  let elapsed = 0;
  let lastSmoke: Smoke | null = null;

  return (still: boolean) => {
    params.syncDimensions();
    const now = performance.now();
    const dt = Number(!still) * Math.min((now - lastClock) / 1000, 0.05);
    lastClock = now;
    const ptrEvent = params.consumePointer();
    if (ptrEvent && !still) {
      params.applyPointer(ptrEvent.clientX, ptrEvent.clientY);
    }
    elapsed += dt;
    params.uTime.value = elapsed;
    if (now - params.mouse.lastMove > 120) {
      params.mouse.vx *= 0.9;
      params.mouse.vy *= 0.9;
    }
    if (params.state.gyro) {
      params.pointerTarget.set(params.state.gyro.x, params.state.gyro.y);
    } else if (params.mobile) {
      params.pointerTarget.set(Math.sin(elapsed * 0.25) * 0.5, Math.sin(elapsed * 0.17) * 0.3);
    }
    if (!still) {
      params.pointer.lerp(params.pointerTarget, 0.045);
    }
    const p = params.state.progress;
    params.camera.position.set(
      params.camBase.x + params.pointer.x * 0.42,
      params.camBase.y + params.pointer.y * 0.2 + p * 0.25,
      params.camBase.z - p * 0.9,
    );
    params.camera.lookAt(
      params.lookAt.x + params.pointer.x * 0.08,
      params.lookAt.y + p * 0.35,
      params.lookAt.z,
    );
    params.incense.root.position.copy(params.incenseBase);
    params.incense.root.position.y += Math.sin(elapsed * 0.6) * 0.035;
    params.incense.root.rotation.y = Math.sin(elapsed * 0.2) * 0.25 + 0.4;
    params.incense.root.rotation.z = Math.sin(elapsed * 0.45) * 0.015;

    const pulse = 0.82 + 0.18 * Math.sin(elapsed * 2.3) * Math.sin(elapsed * 3.7 + 1);
    const heat = params.state.heat * params.uExposure.value;
    const heatUniform = params.incense.emberMat.uniforms.uHeat;
    if (heatUniform) {
      heatUniform.value = heat;
    }
    params.incense.glow.material.opacity = heat * (0.7 + 0.3 * pulse);
    params.incense.glow.scale.setScalar(0.32 + 0.1 * pulse * heat);
    params.incense.emberLight.intensity = heat * 1.3 * pulse;

    params.incense.ember.getWorldPosition(emitterPos);
    const smoke = params.getSmoke();
    if (smoke) {
      smoke.emitting = params.state.heat;
      if (still && smoke !== lastSmoke) {
        // Seed a stationary plume on the first frame without keeping a simulation clock.
        for (let i = 0; i < 60; i += 1) {
          smoke.update(1 / 30, i / 30, emitterPos, params.mouse, params.state.form, params.state.dissolve);
        }
      } else if (!still) {
        smoke.update(dt, elapsed, emitterPos, params.mouse, params.state.form, params.state.dissolve);
      }
      lastSmoke = smoke;
    }
  };
}
