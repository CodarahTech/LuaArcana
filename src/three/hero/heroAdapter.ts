import * as THREE from 'three';
import { getQuality, markHeroRendered, subscribeQuality, type Quality } from '../../app/quality';
import type { FrameProfile, SceneOptions } from '../hostTypes';
import { disposeTree } from '../runScene';
import { createFakeWater } from './fakeWater';
import {
  clearHeroControls,
  markHeroSceneReady,
  notifyHeroControls,
  type HeroSceneControls,
} from './heroBridge';
import {
  applyMoonExitProgress,
  createHeroStep,
  createPointerTracker,
  updateHeroViewport,
} from './heroCamera';
import { createMoonMesh, getMoonScreenPos } from './moon';
import { createHeroIncense } from './plate';
import { createAirMotes, createSkyDome, createStars, HERO_COLORS } from './sky';
import { Smoke, type SmokeMouseState } from './smoke';
import { clipMoonAtWater, createWaterMirror, createMistPlanes, HERO_WATER_Y } from './water';

export interface HeroSharedState {
  readonly mobile: boolean;
  readonly camBase: THREE.Vector3;
  readonly lookAt: THREE.Vector3;
  readonly moonPos: THREE.Vector3;
  readonly moonDir: THREE.Vector3;
  moonBaseY: number;
  readonly incenseBase: THREE.Vector3;
  exitProgress: number;
  readonly uTime: THREE.IUniform<number>;
  readonly uIntro: THREE.IUniform<number>;
  readonly uExposure: THREE.IUniform<number>;
  readonly state: HeroSceneControls['state'];
}

type HeroProfile = FrameProfile & { label: Quality; stars: number; smoke: number; motes: number };

function resolveProfile(quality: Quality, mobile: boolean, still: boolean): HeroProfile {
  if (quality === 'baixo') {
    return { label: quality, dpr: 0.85, fps: 30, still, stars: 180, smoke: 120, motes: 0 };
  }
  if (quality === 'medio') {
    return { label: quality, dpr: 1, still, stars: 450, smoke: 260, motes: 0 };
  }
  if (mobile) {
    return { label: quality, dpr: 1.5, still, stars: 900, smoke: 650, motes: 60 };
  }
  return { label: quality, dpr: 2, still, stars: 2200, smoke: 1400, motes: 140 };
}

function setupSceneLighting(scene: THREE.Scene) {
  const moonLight = new THREE.DirectionalLight(0xbcd0ee, 2.2);
  moonLight.position.set(-2, 8, -12);
  const fill = new THREE.DirectionalLight(0x6f8fbf, 0.35);
  fill.position.set(4, 2, 6);
  scene.add(new THREE.HemisphereLight(0x2a3a66, 0x05060a, 0.9), moonLight, fill);
}

function createControls(
  host: HTMLElement,
  shared: HeroSharedState,
  camera: THREE.PerspectiveCamera,
  moon: THREE.Object3D,
): HeroSceneControls {
  return {
    uIntro: shared.uIntro,
    state: shared.state,
    moonScreen() {
      const width = host.clientWidth || window.innerWidth;
      const height = host.clientHeight || window.innerHeight;
      return getMoonScreenPos(camera, shared.moonPos, width, height);
    },
    setExitProgress: (progress) => applyMoonExitProgress(shared, moon, progress),
    setGyro(x, y) {
      shared.state.gyro = { x, y };
    },
  };
}

function createHeroGroup(shared: HeroSharedState, initial: HeroProfile) {
  const { uTime, uIntro, uExposure } = shared;
  const group = new THREE.Group();
  const moon = createMoonMesh(uTime, uIntro, shared.moonPos);
  clipMoonAtWater(moon);
  const incense = createHeroIncense(uTime);
  const maxStars = resolveProfile('alto', shared.mobile, initial.still).stars;
  const stars = createStars(maxStars, initial.dpr, uTime, uIntro);
  let smoke = new Smoke({ count: initial.smoke, pixelRatio: initial.dpr });
  let mirror: ReturnType<typeof createWaterMirror> | null = null;
  let highEffects: THREE.Group | null = null;
  let motes: ReturnType<typeof createAirMotes> | undefined;
  let fakeWater: ReturnType<typeof createFakeWater> | null = null;
  group.add(createSkyDome(uTime, uIntro, shared.moonDir, uExposure), moon, incense.root, stars, smoke.points);

  function disposeMirror() {
    mirror?.removeFromParent();
    mirror?.geometry.dispose();
    mirror?.dispose();
    mirror = null;
  }

  function syncEnvironment(next: HeroProfile) {
    if (next.label === 'alto' && !mirror) {
      mirror = createWaterMirror(uTime, uExposure);
      motes = createAirMotes(next.motes, HERO_WATER_Y, next.dpr, uTime, uIntro);
      highEffects = new THREE.Group().add(motes, ...createMistPlanes(uTime, uIntro, uExposure));
      group.add(mirror, highEffects);
      if (fakeWater) {
        disposeTree(fakeWater);
        fakeWater = null;
      }
    } else if (next.label !== 'alto' && !fakeWater) {
      fakeWater = createFakeWater(shared);
      group.add(fakeWater);
      disposeMirror();
      if (highEffects) {
        disposeTree(highEffects);
        highEffects = null;
        motes = undefined;
      }
    }
  }

  function applyProfile(next: HeroProfile) {
    syncEnvironment(next);
    stars.geometry.setDrawRange(0, next.stars);
    if (next.smoke !== smoke.count) {
      const replacement = new Smoke({ count: next.smoke, pixelRatio: next.dpr });
      disposeTree(smoke.points);
      smoke = replacement;
      group.add(smoke.points);
    }
  }

  function updatePixelRatio(dpr: number) {
    for (const material of [stars.material, smoke.material, motes?.material]) {
      if (material?.uniforms.uPR) {
        material.uniforms.uPR.value = dpr;
      }
    }
  }

  applyProfile(initial);
  return {
    group, moon, incense, applyProfile, disposeMirror, updatePixelRatio,
    getMirror: () => mirror,
    getSmoke: () => smoke,
  };
}

function createFrameProfiles(mobile: boolean) {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const readProfile = () => resolveProfile(getQuality(), mobile, motion.matches);
  return {
    initialProfile: readProfile(),
    subscribeProfile(queue: (profile: HeroProfile) => void) {
      const update = () => queue(readProfile());
      const unsubscribe = subscribeQuality(update);
      motion.addEventListener('change', update);
      return () => {
        motion.removeEventListener('change', update);
        unsubscribe();
      };
    },
  };
}

export function createHeroSetup(
  options: SceneOptions,
  shared: HeroSharedState,
  renderer: THREE.WebGLRenderer,
) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 400);
  camera.position.copy(shared.camBase);
  setupSceneLighting(scene);
  const profiles = createFrameProfiles(shared.mobile);
  const built = createHeroGroup(shared, profiles.initialProfile);
  const pointerTarget = new THREE.Vector2();
  const mouse: SmokeMouseState = { x: 0, y: 0, vx: 0, vy: 0, active: false, lastMove: 0 };
  let pendingPointer: PointerEvent | undefined;
  const onPointerMove = (event: PointerEvent) => {
    pendingPointer = event;
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  const syncDimensions = createDimensionSync(options.host, renderer, camera, shared, built);
  const beforeRender = createHeroStep({
    mobile: shared.mobile,
    camBase: shared.camBase,
    lookAt: shared.lookAt,
    camera,
    uTime: shared.uTime,
    uExposure: shared.uExposure,
    incense: built.incense,
    incenseBase: shared.incenseBase,
    pointer: new THREE.Vector2(),
    pointerTarget,
    mouse,
    state: shared.state,
    getSmoke: built.getSmoke,
    syncDimensions,
    applyPointer: createPointerTracker(renderer, camera, pointerTarget, mouse, shared.incenseBase),
    consumePointer: () => {
      const event = pendingPointer;
      pendingPointer = undefined;
      return event;
    },
  });
  return {
    ...profiles,
    scene, camera, beforeRender,
    load: () => built.group,
    applyProfile: built.applyProfile,
    disposeBeforeScene: built.disposeMirror,
    prepareFirstRender() {
      syncDimensions();
      renderer.compile(scene, camera);
      notifyHeroControls(options.host, createControls(options.host, shared, camera, built.moon));
      markHeroSceneReady();
    },
    onFirstRender: markHeroRendered,
    close() {
      window.removeEventListener('pointermove', onPointerMove);
      clearHeroControls(options.host);
    },
  };
}

function createDimensionSync(
  host: HTMLElement,
  renderer: THREE.WebGLRenderer,
  camera: THREE.PerspectiveCamera,
  shared: HeroSharedState,
  built: ReturnType<typeof createHeroGroup>,
) {
  const ringInfo = { cx: 0, cy: 1.95, r: 1.3 };
  let lastViewport: { size: string; smoke: Smoke; mirror: ReturnType<typeof built.getMirror> } | undefined;
  return () => {
    const smoke = built.getSmoke();
    const mirror = built.getMirror();
    const dpr = renderer.getPixelRatio();
    const size = `${host.clientWidth}x${host.clientHeight}x${dpr}`;
    if (size !== lastViewport?.size || smoke !== lastViewport.smoke || mirror !== lastViewport.mirror) {
      updateHeroViewport(host, renderer, camera, shared, built.moon, mirror, 0.4, ringInfo, smoke);
      built.updatePixelRatio(dpr);
      lastViewport = { size, smoke, mirror };
    }
  };
}

export function createHeroRenderer(quality: Quality) {
  const renderer = new THREE.WebGLRenderer({
    antialias: quality === 'alto',
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(HERO_COLORS.night, 1);
  return renderer;
}
