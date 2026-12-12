import * as THREE from 'three';
import type { SceneOptions } from '../hostTypes';
import {
  clearHeroControls,
  markHeroSceneReady,
  notifyHeroControls,
  type HeroSceneControls,
} from './heroBridge';
import { createHeroStep, createPointerTracker, updateHeroViewport } from './heroCamera';
import { createMoonMesh, getMoonScreenPos } from './moon';
import { createHeroIncense, type HeroIncenseAssembly } from './plate';
import { createAirMotes, createSkyDome, createStars, HERO_COLORS } from './sky';
import { Smoke, type SmokeMouseState } from './smoke';
import { createWaterMirror, createMistPlanes, HERO_WATER_Y } from './water';

export interface HeroSharedState {
  readonly mobile: boolean;
  readonly camBase: THREE.Vector3;
  readonly lookAt: THREE.Vector3;
  readonly moonPos: THREE.Vector3;
  readonly moonDir: THREE.Vector3;
  readonly uTime: THREE.IUniform<number>;
  readonly uIntro: THREE.IUniform<number>;
  readonly uExposure: THREE.IUniform<number>;
  readonly state: HeroSceneControls['state'];
}

function setupSceneLighting(scene: THREE.Scene) {
  scene.add(new THREE.HemisphereLight(0x2a3a66, 0x05060a, 0.9));
  const moonLight = new THREE.DirectionalLight(0xbcd0ee, 2.2);
  moonLight.position.set(-2, 8, -12);
  scene.add(moonLight);
  const fill = new THREE.DirectionalLight(0x6f8fbf, 0.35);
  fill.position.set(4, 2, 6);
  scene.add(fill);
}

function resolveTierConfig(tier: 'moderado' | 'alto', mobile: boolean) {
  if (tier === 'alto' && !mobile) {
    return { stars: 2200, smoke: 1400, motes: 140, mirrorScale: 0.4 };
  }
  if (mobile) {
    return { stars: 520, smoke: 360, motes: 36, mirrorScale: 0.18 };
  }
  return { stars: 900, smoke: 650, motes: 60, mirrorScale: 0.25 };
}

function createControlsProxy(
  options: SceneOptions,
  shared: HeroSharedState,
  camera: THREE.PerspectiveCamera,
  getMoon: () => THREE.Object3D | null,
): HeroSceneControls {
  const moonHeight = shared.moonPos.y;
  return {
    uIntro: shared.uIntro,
    state: shared.state,
    moonScreen: () =>
      getMoonScreenPos(
        camera,
        shared.moonPos,
        options.host.clientWidth || window.innerWidth,
        options.host.clientHeight || window.innerHeight,
      ),
    setExitProgress(progress) {
      const horizon = HERO_WATER_Y;
      shared.moonPos.y = moonHeight + (horizon - moonHeight) * progress;
      shared.moonDir.copy(shared.moonPos).sub(shared.camBase).normalize();
      shared.uExposure.value = 1 - 0.7 * progress;
      getMoon()?.position.copy(shared.moonPos);
    },
    setGyro(x, y) {
      shared.state.gyro = { x, y };
    },
  };
}

function assembleHeroGroup(
  shared: HeroSharedState,
  dpr: number,
  cfg: { stars: number; smoke: number; motes: number },
  mirror: THREE.Object3D,
  incense: HeroIncenseAssembly,
) {
  const smoke = new Smoke({ count: cfg.smoke, pixelRatio: dpr });
  const moonMesh = createMoonMesh(shared.uTime, shared.uIntro, shared.moonPos);
  const group = new THREE.Group();
  group.add(
    createSkyDome(shared.uTime, shared.uIntro, shared.moonDir, shared.uExposure),
    createStars(cfg.stars, dpr, shared.uTime, shared.uIntro),
    moonMesh,
    mirror,
    ...createMistPlanes(shared.uTime, shared.uIntro, shared.uExposure),
    incense.root,
    smoke.points,
    createAirMotes(cfg.motes, HERO_WATER_Y, dpr, shared.uTime, shared.uIntro),
  );
  return { group, smoke, moonMesh };
}

function makeDimensionSync(
  options: SceneOptions,
  renderer: THREE.WebGLRenderer,
  camera: THREE.PerspectiveCamera,
  shared: HeroSharedState,
  mirror: ReturnType<typeof createWaterMirror>,
  ringInfo: { cx: number; cy: number; r: number },
  getState: () => { mirrorScale: number; smoke: Smoke | null; moonMesh: THREE.Object3D | null },
) {
  let lastSizeKey = '';
  return (force = false) => {
    const w = options.host.clientWidth || window.innerWidth;
    const h = options.host.clientHeight || window.innerHeight;
    const { mirrorScale, smoke, moonMesh } = getState();
    const key = `${w}x${h}x${mirrorScale}`;
    if (!force && key === lastSizeKey) {
      return;
    }
    lastSizeKey = key;
    updateHeroViewport(
      options.host,
      renderer,
      camera,
      shared.camBase,
      shared.lookAt,
      shared.moonPos,
      shared.moonDir,
      moonMesh,
      mirror,
      mirrorScale,
      ringInfo,
      smoke,
    );
  };
}

function createRuntimeRefs(shared: HeroSharedState) {
  return {
    mirror: createWaterMirror(shared.uTime, shared.uExposure),
    incense: createHeroIncense(shared.uTime),
    pointer: new THREE.Vector2(0, 0),
    pointerTarget: new THREE.Vector2(0, 0),
    mouse: { x: 0, y: 0, vx: 0, vy: 0, active: false, lastMove: 0 } as SmokeMouseState,
    ringInfo: { cx: 0, cy: 1.95, r: 1.3 },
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
  const refs = createRuntimeRefs(shared);
  let pendingPointer: PointerEvent | undefined;
  let activeSmoke: Smoke | null = null;
  let activeMoon: THREE.Object3D | null = null;
  let activeMirrorScale = 0.4;
  const onPointerMove = (event: PointerEvent) => {
    pendingPointer = event;
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  const syncDimensions = makeDimensionSync(
    options,
    renderer,
    camera,
    shared,
    refs.mirror,
    refs.ringInfo,
    () => ({ mirrorScale: activeMirrorScale, smoke: activeSmoke, moonMesh: activeMoon }),
  );
  scene.onBeforeRender = createHeroStep({
    mobile: shared.mobile,
    camBase: shared.camBase,
    lookAt: shared.lookAt,
    camera,
    uTime: shared.uTime,
    uExposure: shared.uExposure,
    incense: refs.incense,
    pointer: refs.pointer,
    pointerTarget: refs.pointerTarget,
    mouse: refs.mouse,
    state: shared.state,
    getSmoke: () => activeSmoke,
    syncDimensions: () => syncDimensions(false),
    applyPointer: createPointerTracker(renderer, camera, refs.pointerTarget, refs.mouse),
    consumePointer: () => {
      const ev = pendingPointer;
      pendingPointer = undefined;
      return ev;
    },
  });
  const controls = createControlsProxy(options, shared, camera, () => activeMoon);
  const load = async (tier: 'moderado' | 'alto') => {
    const cfg = resolveTierConfig(tier, shared.mobile);
    activeMirrorScale = cfg.mirrorScale;
    const built = assembleHeroGroup(
      shared,
      renderer.getPixelRatio(),
      cfg,
      refs.mirror,
      refs.incense,
    );
    activeSmoke = built.smoke;
    activeMoon = built.moonMesh;
    syncDimensions(true);
    try {
      renderer.compile(scene, camera);
    } catch (error) {
      console.warn('Pré-compilação da cena 3D indisponível.', error);
    }
    notifyHeroControls(options.host, controls);
    markHeroSceneReady();
    return built.group;
  };
  const close = () => {
    window.removeEventListener('pointermove', onPointerMove);
    clearHeroControls(options.host);
    refs.mirror.dispose();
    activeSmoke?.dispose();
  };
  return { scene, camera, load, close };
}

export function createHeroRenderer(tier: 'moderado' | 'alto', mobile: boolean) {
  const renderer = new THREE.WebGLRenderer({
    antialias: tier === 'alto' && !mobile,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(HERO_COLORS.night, 1);
  return renderer;
}
