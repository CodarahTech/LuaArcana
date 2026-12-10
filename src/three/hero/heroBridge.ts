import type * as THREE from 'three';

export interface MoonScreenTarget {
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

export interface HeroSceneControls {
  readonly uIntro: THREE.IUniform<number>;
  readonly state: {
    progress: number;
    form: number;
    dissolve: number;
    heat: number;
    gyro: { x: number; y: number } | null;
  };
  readonly moonScreen: () => MoonScreenTarget;
  readonly setExitProgress: (progress: number) => void;
  readonly setGyro: (x: number, y: number) => void;
}

export interface HeroBridgeApi {
  readonly getMoonTarget: () => MoonScreenTarget;
  readonly triggerIntro: () => void;
  readonly enableGyro: () => void;
  readonly isReady: () => boolean;
}

let activeHero: HeroBridgeApi | null = null;
let pendingReveal = false;
let pendingGyro = false;
const readyWaiters = new Set<() => void>();
const sceneControlsByHost = new WeakMap<HTMLElement, HeroSceneControls>();
const sceneListeners = new WeakMap<HTMLElement, Set<(ctrl: HeroSceneControls) => void>>();

export function onHeroSceneControls(
  host: HTMLElement,
  listener: (ctrl: HeroSceneControls) => void,
): () => void {
  const existing = sceneControlsByHost.get(host);
  if (existing) {
    listener(existing);
  }
  let set = sceneListeners.get(host);
  if (!set) {
    set = new Set();
    sceneListeners.set(host, set);
  }
  set.add(listener);
  return () => {
    set?.delete(listener);
  };
}

export function notifyHeroControls(host: HTMLElement, ctrl: HeroSceneControls) {
  sceneControlsByHost.set(host, ctrl);
  const set = sceneListeners.get(host);
  if (set) {
    for (const listener of set) {
      listener(ctrl);
    }
  }
}

export function clearHeroControls(host: HTMLElement) {
  sceneControlsByHost.delete(host);
}

export function registerHeroBridge(api: HeroBridgeApi): () => void {
  activeHero = api;
  if (pendingReveal) {
    pendingReveal = false;
    api.triggerIntro();
  }
  if (pendingGyro) {
    pendingGyro = false;
    api.enableGyro();
  }
  if (api.isReady()) {
    flushReadyWaiters();
  }
  return () => {
    if (activeHero === api) {
      activeHero = null;
    }
  };
}

function flushReadyWaiters() {
  for (const resolve of readyWaiters) {
    resolve();
  }
  readyWaiters.clear();
}

export function markHeroSceneReady() {
  flushReadyWaiters();
}

export function waitForHeroReady(timeoutMs = 700): Promise<void> {
  if (activeHero?.isReady()) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      readyWaiters.delete(finish);
      resolve();
    };
    const timer = setTimeout(finish, timeoutMs);
    readyWaiters.add(finish);
  });
}

export function getHeroMoonTarget(): MoonScreenTarget {
  if (activeHero) {
    return activeHero.getMoonTarget();
  }
  const width = window.innerWidth;
  const height = window.innerHeight;
  return {
    x: width * 0.5,
    y: height * 0.38,
    r: Math.min(width, height) * 0.16,
  };
}

export function notifyHeroReveal() {
  if (activeHero) {
    activeHero.triggerIntro();
    return;
  }
  pendingReveal = true;
}

export function requestHeroGyro() {
  if (activeHero) {
    activeHero.enableGyro();
    return;
  }
  pendingGyro = true;
}
