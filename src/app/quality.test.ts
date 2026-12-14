import { createElement, StrictMode } from 'react';
import { act } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

interface RafController {
  step: (dtMs: number) => void;
  advance: (totalMs: number, stepMs: number) => void;
  hasPending: () => boolean;
}

function setupEnvironment(options: {
  reducedMotion?: boolean;
  saveData?: boolean;
  webgl2?: boolean;
  url?: string;
  stored?: string | null;
} = {}) {
  const {
    reducedMotion = false,
    saveData = false,
    webgl2 = true,
    url = '/',
    stored = null,
  } = options;

  window.sessionStorage.clear();
  if (stored !== null) {
    window.sessionStorage.setItem('lua:qualidade:v1', stored);
  }
  window.history.replaceState({}, '', url);

  let motionMatches = reducedMotion;
  const motionListeners = new Set<() => void>();
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('prefers-reduced-motion') && motionMatches,
    media: query,
    addEventListener: (_type: string, cb: () => void) => {
      motionListeners.add(cb);
    },
    removeEventListener: (_type: string, cb: () => void) => {
      motionListeners.delete(cb);
    },
  }));

  let currentSaveData = saveData;
  const connListeners = new Set<() => void>();
  Object.defineProperty(navigator, 'connection', {
    configurable: true,
    value: {
      get saveData() {
        return currentSaveData;
      },
      addEventListener: (_type: string, cb: () => void) => {
        connListeners.add(cb);
      },
      removeEventListener: (_type: string, cb: () => void) => {
        connListeners.delete(cb);
      },
    },
  });

  if (webgl2) {
    vi.stubGlobal('WebGL2RenderingContext', function WebGL2Mock() {});
  } else {
    vi.stubGlobal('WebGL2RenderingContext', undefined);
  }

  let visibleState: DocumentVisibilityState = 'visible';
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => visibleState,
  });

  let now = 1000;
  let nextRafId = 1;
  const rafQueue = new Map<number, FrameRequestCallback>();
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    const id = nextRafId;
    nextRafId += 1;
    rafQueue.set(id, cb);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    rafQueue.delete(id);
  });

  const raf: RafController = {
    step(dtMs: number) {
      now += dtMs;
      const entries = [...rafQueue.entries()];
      rafQueue.clear();
      for (const [, cb] of entries) {
        cb(now);
      }
    },
    advance(totalMs: number, stepMs: number) {
      const steps = Math.ceil(totalMs / stepMs);
      for (let i = 0; i < steps; i += 1) {
        this.step(stepMs);
      }
    },
    hasPending() {
      return rafQueue.size > 0;
    },
  };

  return {
    raf,
    setReducedMotion(next: boolean) {
      motionMatches = next;
      for (const cb of motionListeners) {
        cb();
      }
    },
    setSaveData(next: boolean) {
      currentSaveData = next;
      for (const cb of connListeners) {
        cb();
      }
    },
    setVisibility(next: DocumentVisibilityState) {
      visibleState = next;
      document.dispatchEvent(new Event('visibilitychange'));
    },
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules();
  vi.spyOn(console, 'debug').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.sessionStorage.clear();
  window.history.replaceState({}, '', '/');
});

test('inicia em alto quando todos os sinais permitem e SSR usa alto', async () => {
  setupEnvironment();
  const mod = await import('./quality');
  function Probe() {
    return createElement('span', null, mod.useQuality());
  }
  expect(renderToString(createElement(Probe))).toContain('alto');

  mod.initQuality();
  expect(mod.getQuality()).toBe('alto');
  expect(window.sessionStorage.getItem('lua:qualidade:v1')).toBe('alto');
});

test('cada sinal explícito força baixo imediatamente e remoção não promove', async () => {
  const env1 = setupEnvironment({ reducedMotion: true });
  let mod = await import('./quality');
  mod.initQuality();
  expect(mod.getQuality()).toBe('baixo');
  env1.setReducedMotion(false);
  expect(mod.getQuality()).toBe('baixo');

  vi.resetModules();
  setupEnvironment({ saveData: true });
  mod = await import('./quality');
  mod.initQuality();
  expect(mod.getQuality()).toBe('baixo');

  vi.resetModules();
  setupEnvironment({ webgl2: false });
  mod = await import('./quality');
  mod.initQuality();
  expect(mod.getQuality()).toBe('baixo');

  vi.resetModules();
  const envLive = setupEnvironment();
  mod = await import('./quality');
  mod.initQuality();
  expect(mod.getQuality()).toBe('alto');
  envLive.setSaveData(true);
  expect(mod.getQuality()).toBe('baixo');
});

test('descida exige duas avaliações elegíveis consecutivas e respeita cooldown e nunca sobe', async () => {
  const { raf } = setupEnvironment();
  const mod = await import('./quality');
  const seen: string[] = [];
  mod.subscribeQuality((q) => seen.push(q));
  mod.initQuality();
  mod.markLoaderExited();
  mod.markHeroRendered();

  // 1500 ms initial grace
  raf.advance(1600, 16);
  expect(mod.getQuality()).toBe('alto');

  // 1100 ms of 30 ms frames followed by 2000 ms of 16 ms frames:
  // at 3.1s eval, >10% of window is 30 ms -> 1st hit; 1s later at 4.1s, 30 ms frames have aged out -> streak resets
  raf.advance(1100, 30);
  raf.advance(2000, 16);
  expect(mod.getQuality()).toBe('alto');
  raf.advance(1100, 16);
  expect(mod.getQuality()).toBe('alto');

  // Two consecutive bad evaluations (>= 1s apart) -> medio
  raf.advance(1100, 30);
  expect(mod.getQuality()).toBe('alto');
  raf.advance(1100, 30);
  expect(mod.getQuality()).toBe('medio');

  // During 4000 ms cooldown, bad frames do not drop to baixo
  raf.advance(3200, 45);
  expect(mod.getQuality()).toBe('medio');

  // Finish cooldown + two bad evaluations > 36 ms -> baixo
  raf.advance(1000, 45);
  raf.advance(3100, 45);
  expect(mod.getQuality()).toBe('medio');
  raf.advance(1100, 45);
  expect(mod.getQuality()).toBe('baixo');
  expect(seen).toEqual(['medio', 'baixo']);

  // Never steps up even with 16 ms frames; sampler stops
  raf.advance(5000, 16);
  expect(mod.getQuality()).toBe('baixo');
  expect(raf.hasPending()).toBe(false);
});

test('intervalo >250 ms limpa janela e exige nova carência de 1000 ms', async () => {
  const { raf } = setupEnvironment();
  const mod = await import('./quality');
  mod.initQuality();
  mod.markLoaderExited();
  mod.markHeroRendered();

  raf.advance(1600, 16);
  // First bad evaluation
  raf.advance(3100, 30);
  expect(mod.getQuality()).toBe('alto');

  // Gap > 250 ms invalidates window and streak
  raf.step(300);
  // Resume grace (1000 ms) + single bad window is not enough for step-down
  raf.advance(1050, 30);
  raf.advance(3100, 30);
  expect(mod.getQuality()).toBe('alto');
});

test('aba oculta pausa medição e retoma com carência visível', async () => {
  const { raf, setVisibility } = setupEnvironment();
  const mod = await import('./quality');
  mod.initQuality();
  mod.markLoaderExited();
  mod.markHeroRendered();

  raf.advance(1600, 16);
  raf.advance(3100, 30);
  expect(mod.getQuality()).toBe('alto');

  setVisibility('hidden');
  expect(raf.hasPending()).toBe(false);

  setVisibility('visible');
  expect(raf.hasPending()).toBe(true);
  // Single window after resume is not enough because streak cleared on hide
  raf.advance(1050, 30);
  raf.advance(3100, 30);
  expect(mod.getQuality()).toBe('alto');
});

test('restauração de sessão combina menor nível entre storage e sinais atuais', async () => {
  setupEnvironment({ stored: 'medio' });
  let mod = await import('./quality');
  mod.initQuality();
  expect(mod.getQuality()).toBe('medio');

  vi.resetModules();
  setupEnvironment({ stored: 'medio', saveData: true });
  mod = await import('./quality');
  mod.initQuality();
  expect(mod.getQuality()).toBe('baixo');

  vi.resetModules();
  setupEnvironment({ stored: 'invalido' });
  mod = await import('./quality');
  mod.initQuality();
  expect(mod.getQuality()).toBe('alto');
});

test('override ?qualidade=baixo em dev força baixo sem gravar no sessionStorage e desativa medidor', async () => {
  const { raf } = setupEnvironment({ url: '/?qualidade=baixo' });
  const mod = await import('./quality');
  mod.initQuality();
  mod.markLoaderExited();
  mod.markHeroRendered();

  expect(mod.getQuality()).toBe('baixo');
  expect(window.sessionStorage.getItem('lua:qualidade:v1')).toBeNull();
  expect(raf.hasPending()).toBe(false);
});

test('timeout de segurança de 8 s após saída do Loader inicia medição sem markHeroRendered', async () => {
  const { raf } = setupEnvironment();
  const mod = await import('./quality');
  mod.initQuality();
  mod.markLoaderExited();
  expect(raf.hasPending()).toBe(false);

  vi.advanceTimersByTime(8000);
  expect(raf.hasPending()).toBe(true);
});

test('Loader não chama markLoaderExited na hidratação em / e chama em ?direto', async () => {
  vi.useRealTimers();
  setupEnvironment({ url: '/' });
  const mod = await import('./quality');
  const markSpy = vi.spyOn(mod, 'markLoaderExited');
  const { Loader } = await import('../sections/Loader/Loader');
  const container = document.createElement('div');
  document.body.appendChild(container);
  try {
    const app = createElement(StrictMode, null, createElement(Loader));
    container.innerHTML = renderToString(app);
    let root: ReturnType<typeof hydrateRoot> | undefined;
    await act(async () => {
      root = hydrateRoot(container, app);
    });
    expect(markSpy).not.toHaveBeenCalled();
    await act(async () => {
      root?.unmount();
    });

    window.history.replaceState({}, '', '/?direto');
    const appDirect = createElement(StrictMode, null, createElement(Loader));
    container.innerHTML = renderToString(appDirect);
    await act(async () => {
      root = hydrateRoot(container, appDirect);
    });
    expect(markSpy).toHaveBeenCalledTimes(2);
    await act(async () => {
      root?.unmount();
    });
  } finally {
    container.remove();
  }
});

test('markHeroUnavailable força baixo mesmo após markHeroRendered', async () => {
  setupEnvironment();
  const mod = await import('./quality');
  mod.initQuality();
  mod.markLoaderExited();
  mod.markHeroRendered();
  expect(mod.getQuality()).toBe('alto');

  mod.markHeroUnavailable();
  expect(mod.getQuality()).toBe('baixo');
});

test('prontidão com aba oculta preserva carência inicial de 1500 ms no primeiro rAF visível', async () => {
  const { raf, setVisibility } = setupEnvironment();
  setVisibility('hidden');
  const mod = await import('./quality');
  mod.initQuality();
  mod.markLoaderExited();
  mod.markHeroRendered();
  expect(raf.hasPending()).toBe(false);

  setVisibility('visible');
  expect(raf.hasPending()).toBe(true);
  raf.advance(5050, 25);
  expect(mod.getQuality()).toBe('alto');

  raf.advance(500, 25);
  expect(mod.getQuality()).toBe('medio');
});

test('listeners são removidos ao atingir baixo e não são registrados se iniciar em baixo', async () => {
  const docAdd = vi.spyOn(document, 'addEventListener');
  const docRemove = vi.spyOn(document, 'removeEventListener');
  setupEnvironment({ reducedMotion: true });
  let mod = await import('./quality');
  mod.initQuality();
  expect(docAdd).not.toHaveBeenCalledWith('visibilitychange', expect.any(Function));

  vi.resetModules();
  docAdd.mockClear();
  docRemove.mockClear();
  const { raf } = setupEnvironment();
  mod = await import('./quality');
  mod.initQuality();
  expect(docAdd).toHaveBeenCalledWith('visibilitychange', expect.any(Function));

  mod.markLoaderExited();
  mod.markHeroRendered();
  raf.advance(1600, 16);
  raf.advance(4200, 30);
  raf.advance(4200, 45);
  raf.advance(4200, 45);
  expect(mod.getQuality()).toBe('baixo');
  expect(docRemove).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
});
