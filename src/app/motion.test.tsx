import { StrictMode, useRef } from 'react';
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { useMotion } from '../hooks/useMotion';

function MotionFixture() {
  const root = useRef<HTMLElement>(null);
  useMotion(root);
  return (
    <main ref={root}>
      <p data-reveal>Lua Arcana</p>
    </main>
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test('remove recursos do app ao desmontar e remontar em StrictMode', async () => {
  // JSDOM has no layout. Keep the one-shot reveal below the fold until unmount.
  const getBounds = HTMLElement.prototype.getBoundingClientRect;
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    if (this.hasAttribute('data-reveal')) {
      return new DOMRect(0, 2000, 300, 80);
    }
    return getBounds.call(this);
  });

  const observers = new Set<ResizeObserver>();
  const frames = new Set<number>();
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {
        observers.add(this as unknown as ResizeObserver);
      }
      unobserve() {}
      disconnect() {
        observers.delete(this as unknown as ResizeObserver);
      }
    },
  );
  const requestFrame = window.requestAnimationFrame.bind(window);
  const cancelFrame = window.cancelAnimationFrame.bind(window);
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    const fromLenis = new Error().stack?.includes('lenis') ?? false;
    const frame = requestFrame((time) => {
      frames.delete(frame);
      callback(time);
    });
    if (fromLenis) {
      frames.add(frame);
    }
    return frame;
  });
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((frame) => {
    frames.delete(frame);
    cancelFrame(frame);
  });
  // Resolve the dependencies through the module loaded by useMotion.
  const { gsap, Lenis, ScrollTrigger } = await import('../hooks/startMotion');
  gsap.registerPlugin(ScrollTrigger);
  const tickerCallbacks = new Set<gsap.TickerCallback>();
  const start = gsap.ticker.add.bind(gsap.ticker);
  const stop = gsap.ticker.remove.bind(gsap.ticker);
  vi.spyOn(gsap.ticker, 'add').mockImplementation((callback, once, prioritize) => {
    // GSAP removes the previous registration inside add before inserting the new one.
    const registered = start(callback, once, prioritize);
    tickerCallbacks.add(registered);
    return registered;
  });
  vi.spyOn(gsap.ticker, 'remove').mockImplementation((callback) => {
    tickerCallbacks.delete(callback);
    stop(callback);
  });
  const subscriptions = new Set<InstanceType<typeof Lenis>>();
  const on = Lenis.prototype.on;
  const destroy = Lenis.prototype.destroy;
  vi.spyOn(Lenis.prototype, 'on').mockImplementation(function (
    this: InstanceType<typeof Lenis>,
    ...args
  ) {
    subscriptions.add(this);
    return on.apply(this, args);
  });
  vi.spyOn(Lenis.prototype, 'destroy').mockImplementation(function (
    this: InstanceType<typeof Lenis>,
  ) {
    destroy.call(this);
    subscriptions.delete(this);
  });

  // Lenis always observes the content. It also observes a wrapper that is not a Window.
  const observersPerInstance = 1 + Number(!(window instanceof Window));

  function expectResources(expected: number) {
    expect(subscriptions.size, 'Lenis').toBe(expected);
    expect(tickerCallbacks.size, 'GSAP ticker').toBe(expected);
    expect(observers.size, 'ResizeObserver').toBe(expected * observersPerInstance);
    expect(frames.size, 'RAF Lenis').toBe(0);
    expect(ScrollTrigger.getAll(), 'ScrollTrigger').toHaveLength(expected);
  }

  function logResources(cycle: number, phase: string) {
    console.log(
      'StrictMode ciclo %d (%s): Lenis=%d ticker=%d observers=%d RAF Lenis=%d ScrollTrigger=%d',
      cycle,
      phase,
      subscriptions.size,
      tickerCallbacks.size,
      observers.size,
      frames.size,
      ScrollTrigger.getAll().length,
    );
  }

  for (const cycle of [1, 2]) {
    const page = render(
      <StrictMode>
        <MotionFixture />
      </StrictMode>,
    );
    await waitFor(() => expectResources(1));
    const lenis = subscriptions.values().next().value;
    if (!lenis) {
      throw new Error('Lenis não iniciou.');
    }
    const advanceFrame = vi.spyOn(lenis, 'raf');
    gsap.ticker.tick();
    expect(advanceFrame).toHaveBeenCalled();
    logResources(cycle, 'montado');

    page.unmount();
    advanceFrame.mockClear();
    gsap.ticker.tick();
    expect(advanceFrame).not.toHaveBeenCalled();
    expectResources(0);
    logResources(cycle, 'desmontado');
  }
});
