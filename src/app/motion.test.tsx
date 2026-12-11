import { StrictMode, useRef } from 'react';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { useCursor } from '../hooks/useCursor';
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

  // The page controller and Lenis each observe the content. Lenis also observes a non-Window wrapper.
  const observersPerInstance = 2 + Number(!(window instanceof Window));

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

function GlobalsFixture() {
  const root = useRef<HTMLElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  useMotion(root);
  useCursor(cursor);
  return (
    <>
      <main ref={root}>
        <h2 data-reveal="lines">Lua Arcana</h2>
        <p data-reveal="fade">Ritual</p>
        <div data-eclipse="circle" />
        <div data-eclipse="phase" />
        <strong data-count-to="28">28</strong>
        <button type="button" data-magnetic="0.3">
          Explorar
        </button>
      </main>
      <div ref={cursor} className="pointer-ring" aria-hidden="true">
        <svg viewBox="0 0 200 200" />
      </div>
    </>
  );
}

test('remove listeners do cursor, grão, eclipses, contadores e botões magnéticos em StrictMode', async () => {
  const getBounds = HTMLElement.prototype.getBoundingClientRect;
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    if (this.hasAttribute('data-magnetic')) {
      return new DOMRect(100, 100, 120, 44);
    }
    if (this.hasAttribute('data-reveal') || this.hasAttribute('data-count-to')) {
      return new DOMRect(0, 2000, 300, 80);
    }
    return getBounds.call(this);
  });

  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('pointer: fine'),
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );

  const trackedEvents = new Set([
    'pointermove',
    'pointerdown',
    'pointerup',
    'pointerover',
    'pointerout',
    'pointerleave',
    'pointerenter',
  ]);
  const activeListeners = new Map<string, number>();
  const bump = (key: string, delta: number) => {
    const next = (activeListeners.get(key) ?? 0) + delta;
    if (next <= 0) {
      activeListeners.delete(key);
    } else {
      activeListeners.set(key, next);
    }
  };

  const winAdd = window.addEventListener.bind(window);
  const winRem = window.removeEventListener.bind(window);
  const docAdd = document.addEventListener.bind(document);
  const docRem = document.removeEventListener.bind(document);
  vi.spyOn(window, 'addEventListener').mockImplementation((type, fn, opts) => {
    if (trackedEvents.has(type)) {
      bump(`win:${type}`, 1);
    }
    winAdd(type, fn, opts);
  });
  vi.spyOn(window, 'removeEventListener').mockImplementation((type, fn, opts) => {
    if (trackedEvents.has(type)) {
      bump(`win:${type}`, -1);
    }
    winRem(type, fn, opts);
  });
  vi.spyOn(document, 'addEventListener').mockImplementation((type, fn, opts) => {
    if (trackedEvents.has(type)) {
      bump(`doc:${type}`, 1);
    }
    docAdd(type, fn, opts);
  });
  vi.spyOn(document, 'removeEventListener').mockImplementation((type, fn, opts) => {
    if (trackedEvents.has(type)) {
      bump(`doc:${type}`, -1);
    }
    docRem(type, fn, opts);
  });

  const { ScrollTrigger, getLenis } = await import('../hooks/startMotion');

  for (const cycle of [1, 2]) {
    const page = render(
      <StrictMode>
        <GlobalsFixture />
      </StrictMode>,
    );

    await waitFor(() => {
      expect(getLenis()).not.toBeNull();
      expect(ScrollTrigger.getAll().length).toBeGreaterThanOrEqual(5);
    });

    expect(document.documentElement.classList.contains('has-cursor')).toBe(true);
    expect(document.querySelector('.grain')).not.toBeNull();
    expect(document.querySelector('.cursor-trail')).not.toBeNull();
    expect(document.querySelector('.cursor-dot')).not.toBeNull();

    const button = page.getByRole('button', { name: 'Explorar' });
    fireEvent.pointerMove(window, { clientX: 140, clientY: 120 });
    fireEvent.pointerMove(button, { clientX: 160, clientY: 122 });
    fireEvent.pointerOver(button);
    expect(page.container.querySelector('.cursor')?.classList.contains('is-hover')).toBe(true);
    fireEvent.pointerDown(window);
    expect(page.container.querySelector('.cursor')?.classList.contains('is-down')).toBe(true);
    fireEvent.pointerUp(window);
    expect(button.style.getPropertyValue('--hx')).toBe('50%');

    page.unmount();

    expect(getLenis()).toBeNull();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(document.documentElement.classList.contains('has-cursor')).toBe(false);
    expect(document.querySelector('.grain')).toBeNull();
    expect(document.querySelector('.cursor-trail')).toBeNull();
    expect(document.querySelector('.cursor-dot')).toBeNull();
    expect(Array.from(activeListeners.entries()), `StrictMode ciclo ${cycle}`).toEqual([]);
  }
});
