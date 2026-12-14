import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { afterEach, expect, test, vi } from 'vitest';
import type { Quality } from '../../app/quality';
import { gsap } from '../../hooks/startMotion';
import { runScene } from '../runScene';
import { createHeroSetup } from './heroAdapter';

const quality = vi.hoisted(() => ({
  value: 'alto' as Quality,
  listeners: new Set<(next: Quality) => void>(),
  rendered: vi.fn(),
}));

vi.mock('../../app/quality', () => ({
  getQuality: () => quality.value,
  markHeroRendered: quality.rendered,
  subscribeQuality(listener: (next: Quality) => void) {
    quality.listeners.add(listener);
    return () => quality.listeners.delete(listener);
  },
}));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  quality.value = 'alto';
  quality.listeners.clear();
  quality.rendered.mockClear();
});

function createFixture() {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const host = document.body.appendChild(document.createElement('div'));
  Object.defineProperties(host, { clientWidth: { value: 1200 }, clientHeight: { value: 800 } });
  const canvas = document.createElement('canvas');
  const motion = new EventTarget();
  let reduced = false;
  Object.defineProperty(motion, 'matches', { get: () => reduced });
  vi.stubGlobal('matchMedia', () => motion);
  vi.stubGlobal('devicePixelRatio', 2);
  let resize: () => void = () => {};
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: () => void) { resize = callback; }
    observe() {}
    disconnect() {}
  });
  const clock = new Set<gsap.TickerCallback>();
  vi.spyOn(gsap.ticker, 'add').mockImplementation((callback) => {
    clock.add(callback);
    return callback;
  });
  vi.spyOn(gsap.ticker, 'remove').mockImplementation((callback) => { clock.delete(callback); });
  const now = vi.spyOn(performance, 'now').mockReturnValue(0);
  const tick = (ms: number) => {
    now.mockReturnValue(ms);
    for (const callback of clock) {
      callback(ms / 1000, 0, 0, 0);
    }
  };
  let dpr = 1;
  const renderer = {
    domElement: canvas,
    getPixelRatio: () => dpr,
    setPixelRatio(value: number) { dpr = value; },
    setSize: vi.fn(),
    compile: vi.fn<(scene: THREE.Scene, camera: THREE.Camera) => void>((scene) => {
      const objects = new Set<THREE.Object3D>();
      scene.traverse((node) => objects.add(node));
      expect([...objects].some((node) => node instanceof THREE.Points)).toBe(true);
    }),
    render: vi.fn<(scene: THREE.Scene, camera: THREE.Camera) => void>(),
    dispose: vi.fn(),
  };
  const createRenderer = vi.fn(() => renderer);
  const options = {
    host,
    tier: 'alto' as const,
    forced: false,
    signal: new AbortController().signal,
    onFallback: vi.fn(),
  };
  const shared = {
    mobile: false,
    camBase: new THREE.Vector3(0, 0.55, 8),
    lookAt: new THREE.Vector3(0, 0.45, 0),
    moonPos: new THREE.Vector3(-7.4, 6.2, -34),
    moonDir: new THREE.Vector3(),
    moonBaseY: 6.2,
    incenseBase: new THREE.Vector3(0, -0.98, 0),
    exitProgress: 0.21,
    uTime: { value: 0 },
    uIntro: { value: 1 },
    uExposure: { value: 1 },
    state: { progress: 0.21, form: 0, dissolve: 0, heat: 1, gyro: null },
  };
  const runtime = runScene(options, {
    createRenderer,
    setup: () => createHeroSetup(options, shared, renderer as unknown as THREE.WebGLRenderer),
  });

  return {
    host, canvas, motion, resize: () => resize(), clock, tick, renderer, createRenderer, shared, runtime,
    setReduced: () => { reduced = true; },
    getDpr: () => dpr,
    onFallback: options.onFallback,
    dispose() {
      runtime.dispose();
      host.remove();
    },
  };
}

function setQuality(next: Quality) {
  quality.value = next;
  for (const listener of quality.listeners) {
    listener(next);
  }
}

test('applies two Hero profile changes between frames and keeps one canvas and camera', async () => {
  const fixture = createFixture();
  const { host, canvas, motion, resize, clock, tick, renderer, createRenderer, shared, runtime } = fixture;
  try {
    runtime.setVisible(true);
    await Promise.resolve();
    expect(quality.rendered).not.toHaveBeenCalled();
    tick(0);
    expect(host.firstChild).toBe(canvas);
    expect(quality.rendered).toHaveBeenCalledTimes(1);
    const [scene, camera] = renderer.render.mock.calls[0]!;
    expect(renderer.compile).toHaveBeenCalledWith(scene, camera);
    expect(renderer.compile.mock.invocationCallOrder[0]).toBeLessThan(renderer.render.mock.invocationCallOrder[0]!);
    expect(renderer.render.mock.invocationCallOrder[0]).toBeLessThan(quality.rendered.mock.invocationCallOrder[0]!);

    const inspect = () => {
      const result = { mirror: 0, mist: 0, reflection: 0, stars: 0, smoke: 0 };
      scene.traverse((node) => {
        if (node instanceof Reflector) {
          result.mirror += 1;
        }
        if (node instanceof THREE.Mesh && node.material.uniforms?.uAlpha) {
          result.mist += 1;
        }
        if (node instanceof THREE.Mesh && node.material.uniforms?.uWaterY) {
          result.reflection += 1;
        }
        if (node instanceof THREE.Points) {
          const geometry = node.geometry as THREE.BufferGeometry & {
            attributes: Record<string, { count: number }>;
            drawRange: { count: number };
          };
          if (geometry.attributes.aPhase) {
            result.stars = Math.min(geometry.drawRange.count, geometry.attributes.aPhase.count);
          }
          if (geometry.attributes.aAlpha) {
            result.smoke = geometry.attributes.aAlpha.count;
          }
        }
      });
      return result;
    };
    expect(inspect()).toEqual({ mirror: 1, mist: 4, reflection: 0, stars: 2200, smoke: 1400 });
    const moonY = shared.moonPos.y;
    const disposed: ReturnType<typeof vi.spyOn>[] = [];
    scene.traverse((node) => {
      if (node instanceof Reflector || node instanceof THREE.Points) {
        disposed.push(vi.spyOn(node.geometry, 'dispose'));
      }
    });

    setQuality('medio');
    expect(canvas.dataset.tier).toBe('alto');
    tick(17);
    expect(canvas.dataset.tier).toBe('medio');
    expect(fixture.getDpr()).toBe(1);
    expect(inspect()).toEqual({ mirror: 0, mist: 0, reflection: 1, stars: 450, smoke: 260 });
    expect(disposed.filter((spy) => spy.mock.calls.length === 1)).toHaveLength(3);
    expect(host.firstChild).toBe(canvas);

    setQuality('baixo');
    tick(34);
    expect(canvas.dataset.tier).toBe('medio');
    tick(51);
    expect(canvas.dataset.tier).toBe('baixo');
    expect(fixture.getDpr()).toBe(0.85);
    expect(inspect()).toEqual({ mirror: 0, mist: 0, reflection: 1, stars: 180, smoke: 120 });
    expect(host.firstChild).toBe(canvas);
    expect(shared.moonPos.y).toBe(moonY);
    expect(createRenderer).toHaveBeenCalledTimes(1);
    expect(renderer.compile).toHaveBeenCalledTimes(1);
    expect(renderer.render.mock.calls.every(([s, c]) => s === scene && c === camera)).toBe(true);

    fixture.setReduced();
    motion.dispatchEvent(new Event('change'));
    tick(52);
    expect(clock.size).toBe(0);
    const time = shared.uTime.value;
    const frames = renderer.render.mock.calls.length;
    resize();
    tick(102);
    expect(renderer.render).toHaveBeenCalledTimes(frames + 1);
    expect(shared.uTime.value).toBe(time);
    expect(clock.size).toBe(0);
    expect(fixture.onFallback).not.toHaveBeenCalled();
  } finally {
    fixture.dispose();
  }
  expect(renderer.dispose).toHaveBeenCalledTimes(1);
  expect(quality.listeners.size).toBe(0);
});

test.each([
  ['through medio', ['medio', 'alto']],
  ['directly', ['alto']],
] satisfies [string, Quality[]][])('restores the alto Hero profile %s from baixo', async (_, path) => {
  quality.value = 'baixo';
  const fixture = createFixture();
  const { runtime, tick, host, canvas, renderer, createRenderer } = fixture;
  try {
    runtime.setVisible(true);
    await Promise.resolve();
    tick(0);
    expect(canvas.dataset.tier).toBe('baixo');
    const [scene, camera] = renderer.render.mock.calls[0]!;
    type Reflection = THREE.Mesh & { parent: THREE.Mesh };
    let reflection: Reflection | undefined;
    scene.traverse((node) => {
      if (node instanceof THREE.Mesh && node.material.uniforms?.uWaterY) {
        reflection = node as Reflection;
      }
    });
    expect(reflection).toBeDefined();
    const fakeWater = reflection!.parent;
    const fakeDisposals = [fakeWater, reflection!].flatMap((mesh) => [
      vi.spyOn(mesh.geometry, 'dispose'),
      vi.spyOn(mesh.material, 'dispose'),
    ]);

    for (const [index, tier] of path.entries()) {
      setQuality(tier);
      tick((index + 1) * 17);
      expect(canvas.dataset.tier).toBe(tier);
      expect(host.firstChild).toBe(canvas);
      for (const spy of fakeDisposals) {
        expect(spy).toHaveBeenCalledTimes(Number(tier === 'alto'));
      }
    }

    const nodes = new Set<THREE.Object3D>();
    scene.traverse((node) => nodes.add(node));
    expect(nodes.has(fakeWater)).toBe(false);
    expect(nodes.has(reflection!)).toBe(false);
    const mirrors = [...nodes].filter((node) => node instanceof Reflector);
    expect(mirrors).toHaveLength(1);
    expect(mirrors[0]!.getRenderTarget()).toMatchObject({ width: 512, height: 341 });
    expect([...nodes].filter((node) => node instanceof THREE.Mesh && node.material.uniforms?.uAlpha))
      .toHaveLength(4);
    const points = [...nodes].filter((node) => node instanceof THREE.Points);
    expect(points).toHaveLength(3);
    const counts = points.map(({ geometry }) => {
      const buffers = geometry as THREE.BufferGeometry & {
        attributes: { position: { count: number } };
        drawRange: { count: number };
      };
      return Math.min(buffers.attributes.position.count, buffers.drawRange.count);
    });
    expect(counts.sort((a, b) => a - b)).toEqual([140, 1400, 2200]);
    expect(fixture.getDpr()).toBe(2);
    expect(createRenderer).toHaveBeenCalledTimes(1);
    expect(renderer.render.mock.calls.every(([s, c]) => s === scene && c === camera)).toBe(true);
    expect(fixture.onFallback).not.toHaveBeenCalled();
  } finally {
    fixture.dispose();
  }
});
