import { createElement, StrictMode } from 'react';
import { act } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

interface RafController {
  step: (dtMs: number, longTaskMs?: number) => void;
  advance: (totalMs: number, stepMs: number) => void;
  hasPending: () => boolean;
}

type LongTaskEntry = Pick<PerformanceEntry, 'startTime' | 'duration'>;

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
  let reportLongTask: ((entry: LongTaskEntry) => void) | undefined;
  class TestPerformanceObserver {
    static readonly supportedEntryTypes = ['longtask'];

    constructor(callback: (list: { getEntries: () => LongTaskEntry[] }) => void) {
      reportLongTask = (entry) => callback({ getEntries: () => [entry] });
    }

    observe() {}

    disconnect() {
      reportLongTask = undefined;
    }
  }
  vi.stubGlobal('PerformanceObserver', TestPerformanceObserver);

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
    step(dtMs: number, longTaskMs?: number) {
      const startTime = now;
      now += dtMs;
      if (longTaskMs !== undefined) {
        reportLongTask?.({ startTime, duration: longTaskMs });
      }
      const entries = [...rafQueue.entries()];
      rafQueue.clear();
      for (const [, cb] of entries) {
        cb(now);
      }
    },
    advance(totalMs: number, stepMs: number) {
      const end = now + totalMs;
      while (end - now > 0.001) {
        this.step(Math.min(end - now, stepMs));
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
  window.localStorage.clear();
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

test('intervalo >1000 ms limpa janela e exige nova carência de 1000 ms', async () => {
  const { raf } = setupEnvironment();
  const mod = await import('./quality');
  mod.initQuality();
  mod.markLoaderExited();
  mod.markHeroRendered();

  raf.advance(1600, 16);
  // First bad evaluation
  raf.advance(3100, 30);
  expect(mod.getQuality()).toBe('alto');

  // Huge gap > 1000 ms (sleep/debugger) invalidates window and streak
  raf.step(1200);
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

test('engasgos visíveis frequentes de 300 ms descem para medio e depois para baixo', async () => {
  const { raf } = setupEnvironment();
  const mod = await import('./quality');
  mod.initQuality();
  mod.markLoaderExited();
  mod.markHeroRendered();

  raf.advance(1600, 16);
  // Visible 300 ms hitches without visibilitychange -> medio after 2 evals
  raf.advance(4500, 300);
  expect(mod.getQuality()).toBe('medio');

  // Cooldown 4000 ms + two evals of 300 ms hitches -> baixo
  raf.advance(4200, 300);
  raf.advance(4500, 300);
  expect(mod.getQuality()).toBe('baixo');
});

test('intervalo único de 2 s com visibilitychange ainda reinicia janela e sequência', async () => {
  const { raf, setVisibility } = setupEnvironment();
  const mod = await import('./quality');
  mod.initQuality();
  mod.markLoaderExited();
  mod.markHeroRendered();

  raf.advance(1600, 16);
  raf.advance(3100, 30);
  expect(mod.getQuality()).toBe('alto');

  setVisibility('hidden');
  vi.advanceTimersByTime(2000);
  setVisibility('visible');

  // Resume grace + single bad window must not step down because streak was reset
  raf.advance(1050, 30);
  raf.advance(3100, 30);
  expect(mod.getQuality()).toBe('alto');
});

test('fluxo contínuo de 16.7 ms permanece em alto', async () => {
  const { raf } = setupEnvironment();
  const mod = await import('./quality');
  mod.initQuality();
  mod.markLoaderExited();
  mod.markHeroRendered();

  raf.advance(1600, 16.7);
  raf.advance(10000, 16.7);
  expect(mod.getQuality()).toBe('alto');
});

test('fluxo contínuo de 20 ms (50 fps) permanece em alto', async () => {
  const { raf } = setupEnvironment();
  const mod = await import('./quality');
  mod.initQuality();
  mod.markLoaderExited();
  mod.markHeroRendered();

  raf.advance(1600, 20);
  raf.advance(30000, 20);
  expect(mod.getQuality()).toBe('alto');
});

test('dois engasgos isolados de 300 ms não rebaixam um fluxo de 60 fps', async () => {
  const { raf } = setupEnvironment();
  const mod = await import('./quality');
  mod.initQuality();
  mod.markLoaderExited();
  mod.markHeroRendered();

  const frameMs = 1000 / 60;
  raf.advance(2800, frameMs);
  raf.step(300, 300);
  raf.advance(400, frameMs);
  raf.step(300, 300);
  raf.advance(10000, frameMs);
  expect(mod.getQuality()).toBe('alto');
});

test('quatro tarefas longas observadas rebaixam um fluxo de 60 fps', async () => {
  const { raf } = setupEnvironment();
  const mod = await import('./quality');
  mod.initQuality();
  mod.markLoaderExited();
  mod.markHeroRendered();

  const frameMs = 1000 / 60;
  raf.advance(2700, frameMs);
  for (let task = 0; task < 4; task += 1) {
    raf.step(120, 120);
    raf.advance(280, frameMs);
  }
  raf.advance(1400, frameMs);
  expect(mod.getQuality()).toBe('medio');
});

test('60 fps com uma tarefa de 120 ms a cada 3 s permanece em alto por 30 s', async () => {
  const { raf } = setupEnvironment();
  const mod = await import('./quality');
  mod.initQuality();
  mod.markLoaderExited();
  mod.markHeroRendered();

  const frameMs = 1000 / 60;
  raf.advance(1600, frameMs);
  for (let batch = 0; batch < 10; batch += 1) {
    raf.advance(2880, frameMs);
    raf.step(120, 120);
  }
  expect(mod.getQuality()).toBe('alto');
});

test('blur com um engasgo isolado de 300 ms mantém um fluxo de 60 fps em alto', async () => {
  const { raf } = setupEnvironment();
  const mod = await import('./quality');
  mod.initQuality();
  mod.markLoaderExited();
  mod.markHeroRendered();

  const frameMs = 1000 / 60;
  raf.advance(4650, frameMs);
  window.dispatchEvent(new Event('blur'));
  raf.step(300, 300);
  raf.advance(3000, frameMs);
  expect(mod.getQuality()).toBe('alto');
});

test('blur seguido de 300 ms preserva a sequência de avaliações da aba visível', async () => {
  const { raf } = setupEnvironment();
  const mod = await import('./quality');
  mod.initQuality();
  mod.markLoaderExited();
  mod.markHeroRendered();

  raf.advance(1600, 16);
  raf.advance(3050, 30);
  expect(mod.getQuality()).toBe('alto');

  window.dispatchEvent(new Event('blur'));
  raf.step(300);
  expect(mod.getQuality()).toBe('alto');
  raf.advance(1200, 30);
  expect(mod.getQuality()).toBe('medio');
});

test.each([
  ['pagehide', window],
  ['freeze', document],
] as const)('%s reinicia a janela mesmo com pausa de 200 ms', async (event, target) => {
  const { raf } = setupEnvironment();
  const mod = await import('./quality');
  mod.initQuality();
  mod.markLoaderExited();
  mod.markHeroRendered();

  raf.advance(1600, 16);
  raf.advance(3050, 30);
  expect(mod.getQuality()).toBe('alto');

  target.dispatchEvent(new Event(event));
  raf.step(200);
  raf.advance(4150, 30);
  expect(mod.getQuality()).toBe('alto');

  raf.advance(1100, 30);
  expect(mod.getQuality()).toBe('medio');
});

test('uma pausa de mais de 1 s durante a carência não conta como tempo visível', async () => {
  const { raf } = setupEnvironment();
  const mod = await import('./quality');
  mod.initQuality();
  mod.markLoaderExited();
  mod.markHeroRendered();

  raf.advance(1000, 25);
  raf.step(1200);
  raf.advance(4500, 25);
  expect(mod.getQuality()).toBe('alto');

  raf.advance(600, 25);
  expect(mod.getQuality()).toBe('medio');
});

test('seleção manual sobe e desce de nível sem substituir o nível automático da sessão', async () => {
  setupEnvironment({ stored: 'medio' });
  const mod = await import('./quality');
  mod.initQuality();
  const onQuality = vi.fn();
  const onMode = vi.fn();
  const unsubscribeQuality = mod.subscribeQuality(onQuality);
  const unsubscribeMode = mod.subscribeQualityMode(onMode);

  mod.setManualQuality('medio');
  expect(mod.getQualityMode()).toBe('manual');
  expect(onQuality).not.toHaveBeenCalled();
  expect(onMode).toHaveBeenCalledOnce();

  mod.setManualQuality('baixo');
  mod.setManualQuality('alto');
  expect(mod.getQuality()).toBe('alto');
  expect(onQuality.mock.calls).toEqual([['baixo'], ['alto']]);
  expect(window.sessionStorage.getItem('lua:qualidade:v1')).toBe('medio');
  expect(window.localStorage.getItem('lua:qualidade:manual:v1')).toBe('alto');

  unsubscribeMode();
  unsubscribeQuality();
});

test('preferência manual válida volta na recarga e valor desconhecido cai no automático', async () => {
  setupEnvironment({ stored: 'medio' });
  let mod = await import('./quality');
  mod.initQuality();
  mod.setManualQuality('baixo');

  vi.resetModules();
  const { raf } = setupEnvironment({ stored: 'medio' });
  mod = await import('./quality');
  mod.initQuality();
  mod.markLoaderExited();
  mod.markHeroRendered();
  expect(mod.getQualityMode()).toBe('manual');
  expect(mod.getQuality()).toBe('baixo');
  expect(raf.hasPending()).toBe(false);

  vi.resetModules();
  window.localStorage.setItem('lua:qualidade:manual:v1', 'invalido');
  mod = await import('./quality');
  mod.initQuality();
  expect(mod.getQualityMode()).toBe('auto');
  expect(mod.getQuality()).toBe('medio');
});

test('manual pausa a medição e null retoma o automático com uma nova janela', async () => {
  const { raf } = setupEnvironment();
  const mod = await import('./quality');
  mod.initQuality();
  mod.markLoaderExited();
  mod.markHeroRendered();
  raf.advance(1600, 16);
  raf.advance(3100, 30);
  expect(raf.hasPending()).toBe(true);

  mod.setManualQuality('alto');
  expect(raf.hasPending()).toBe(false);
  raf.advance(15000, 60);
  expect(mod.getQuality()).toBe('alto');

  mod.setManualQuality(null);
  expect(mod.getQualityMode()).toBe('auto');
  expect(window.localStorage.getItem('lua:qualidade:manual:v1')).toBeNull();
  expect(raf.hasPending()).toBe(true);
  raf.advance(4500, 30);
  expect(mod.getQuality()).toBe('alto');
  raf.advance(1500, 30);
  expect(mod.getQuality()).toBe('medio');
});

test('manual funciona em memória quando localStorage está indisponível', async () => {
  setupEnvironment({ stored: 'medio' });
  vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
    throw new DOMException('Storage disabled', 'SecurityError');
  });
  const mod = await import('./quality');
  mod.initQuality();
  mod.setManualQuality('alto');
  expect(mod.getQualityMode()).toBe('manual');
  expect(mod.getQuality()).toBe('alto');
  mod.setManualQuality(null);
  expect(mod.getQualityMode()).toBe('auto');
  expect(mod.getQuality()).toBe('medio');
});

test('override de desenvolvimento prevalece sobre escolhas manuais sem alterar a preferência salva', async () => {
  const { raf } = setupEnvironment({ url: '/?qualidade=baixo' });
  window.localStorage.setItem('lua:qualidade:manual:v1', 'medio');
  const mod = await import('./quality');
  mod.initQuality();
  mod.markLoaderExited();
  mod.markHeroRendered();
  mod.setManualQuality('alto');
  mod.setManualQuality(null);
  expect(window.localStorage.getItem('lua:qualidade:manual:v1')).toBe('medio');
  expect(mod.getQuality()).toBe('baixo');
  expect(raf.hasPending()).toBe(false);
});
