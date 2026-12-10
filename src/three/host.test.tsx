import { StrictMode, useRef } from 'react';
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { instrumentedScene } from './fixtures/instrumentedScene';
import { gsap, Lenis, ScrollTrigger } from '../hooks/startMotion';
import { useMotion } from '../hooks/useMotion';
import { useThreeHost } from '../hooks/useThreeHost';
import type { LoadScene } from './hostTypes';
import { runScene } from './runScene';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test('StrictMode releases the shared clock, 3D renderer, canvas and GPU resources', async () => {
  const intersection = new Set<object>();
  const resize = new Set<object>();
  const frames = new Map<number, FrameRequestCallback>();
  const ticker = new Set<gsap.TickerCallback>();
  const lenis = new Set<object>();
  let sequence = 0;
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));
  vi.stubGlobal('WebGL2RenderingContext', class {});
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(private readonly notify: (entries: { isIntersecting: boolean }[]) => void) {}
      observe() {
        intersection.add(this);
        this.notify([{ isIntersecting: true }]);
      }
      disconnect() {
        intersection.delete(this);
      }
    },
  );
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {
        resize.add(this);
      }
      disconnect() {
        resize.delete(this);
      }
    },
  );
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    const id = ++sequence;
    // GSAP keeps a library-level clock. Track the hook's paint gate separately.
    if (callback.name === 'afterPaint') {
      frames.set(id, callback);
    }
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    frames.delete(id);
  });
  gsap.registerPlugin(ScrollTrigger);
  const add = gsap.ticker.add.bind(gsap.ticker);
  const remove = gsap.ticker.remove.bind(gsap.ticker);
  vi.spyOn(gsap.ticker, 'add').mockImplementation((callback, once, prioritize) => {
    const registered = add(callback, once, prioritize);
    ticker.add(registered);
    return registered;
  });
  vi.spyOn(gsap.ticker, 'remove').mockImplementation((callback) => {
    remove(callback);
    ticker.delete(callback);
  });
  const on = Lenis.prototype.on;
  const destroy = Lenis.prototype.destroy;
  vi.spyOn(Lenis.prototype, 'on').mockImplementation(function (this: Lenis, ...args) {
    lenis.add(this);
    return on.apply(this, args);
  });
  vi.spyOn(Lenis.prototype, 'destroy').mockImplementation(function (this: Lenis) {
    destroy.call(this);
    lenis.delete(this);
  });

  const active = new Set<HTMLCanvasElement>();
  const memory = { geometries: 0, textures: 0 };
  const load: LoadScene = async () => (options) =>
    runScene(options, {
      createRenderer() {
        const canvas = document.createElement('canvas');
        active.add(canvas);
        return {
          domElement: canvas,
          capabilities: { maxTextureSize: 2048 },
          info: { memory },
          render() {},
          setSize() {},
          setPixelRatio() {},
          dispose() {
            active.delete(canvas);
          },
        };
      },
      setup() {
        return instrumentedScene(memory);
      },
    });

  function Fixture() {
    const root = useRef<HTMLDivElement>(null);
    useMotion(root);
    useThreeHost(root, { load });
    return <div ref={root} />;
  }

  for (const cycle of [1, 2]) {
    const view = render(
      <StrictMode>
        <Fixture />
      </StrictMode>,
    );
    expect(frames.size).toBe(1);
    for (const [id, callback] of frames) {
      frames.delete(id);
      callback(16);
    }
    await waitFor(() => {
      expect(active.size).toBe(1);
      expect(ticker.size).toBe(2);
      expect(lenis.size).toBe(1);
      expect(memory).toEqual({ geometries: 1, textures: 1 });
    });
    gsap.ticker.tick();
    expect(view.container.querySelectorAll('canvas')).toHaveLength(1);
    view.unmount();
    expect(active.size).toBe(0);
    expect(document.querySelectorAll('canvas')).toHaveLength(0);
    expect(memory).toEqual({ geometries: 0, textures: 0 });
    expect(intersection.size).toBe(0);
    expect(resize.size).toBe(0);
    expect(ticker.size).toBe(0);
    expect(lenis.size).toBe(0);
    expect(frames.size).toBe(0);
    expect(ScrollTrigger.getAll()).toHaveLength(0);
    console.log(
      'StrictMode ciclo %d: renderer/canvas 1→0; geometries/textures/Lenis/ticker/observer/RAF/ScrollTrigger=0',
      cycle,
    );
  }
});
