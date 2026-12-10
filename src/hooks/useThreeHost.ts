import { useEffect, type RefObject } from 'react';
import { initialTier, type Tier } from '../three/tiers';
import type { LoadScene, SceneHandle } from '../three/hostTypes';

type Options = { load: LoadScene; onFallback?: () => void; allowTierOverride?: boolean };

function readOverride(allowed: boolean): Tier | undefined {
  if (!allowed) {
    return undefined;
  }
  const value = new URLSearchParams(location.search).get('tier');
  if (value === 'estatico' || value === 'moderado' || value === 'alto') {
    return value;
  }
}

function scheduleIdle(action: () => void) {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(action, { timeout: 500 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(action, 0);
  return () => window.clearTimeout(id);
}

export function useThreeHost(
  ref: RefObject<HTMLElement | null>,
  { load, onFallback, allowTierOverride = import.meta.env.DEV }: Options,
) {
  useEffect(() => {
    const host = ref.current;
    if (host) {
      return observeHost(host, load, allowTierOverride, onFallback);
    }
  }, [ref, load, onFallback, allowTierOverride]);
}

function observeHost(
  host: HTMLElement,
  load: LoadScene,
  allowTierOverride: boolean,
  onFallback?: () => void,
) {
  const controller = new AbortController();
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let loading = false;
  let scene: SceneHandle | undefined;
  let cancelScheduled: (() => void) | undefined;
  const canRun = () => visible && !document.hidden && !motion.matches;

  function fallback() {
    controller.abort();
    scene?.dispose();
    scene = undefined;
    onFallback?.();
  }

  async function start() {
    loading = true;
    try {
      const created = await loadScene(
        host,
        load,
        motion.matches,
        allowTierOverride,
        controller.signal,
        fallback,
      );
      if (controller.signal.aborted) {
        created?.dispose();
        return;
      }
      scene = created;
      scene?.setVisible(canRun());
    } catch {
      if (!controller.signal.aborted) {
        fallback();
      }
    } finally {
      loading = false;
    }
  }

  function update() {
    scene?.setVisible(canRun());
    cancelScheduled?.();
    cancelScheduled = undefined;
    if (motion.matches && !controller.signal.aborted) {
      fallback();
      return;
    }
    if (!scene && !loading && canRun() && !controller.signal.aborted) {
      const frame = requestAnimationFrame(function afterPaint() {
        cancelScheduled = scheduleIdle(() => {
          cancelScheduled = undefined;
          if (canRun() && !controller.signal.aborted) {
            void start();
          }
        });
      });
      cancelScheduled = () => cancelAnimationFrame(frame);
    }
  }

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    update();
  });
  intersection.observe(host);
  document.addEventListener('visibilitychange', update);
  motion.addEventListener('change', update);
  return () => {
    controller.abort();
    cancelScheduled?.();
    intersection.disconnect();
    document.removeEventListener('visibilitychange', update);
    motion.removeEventListener('change', update);
    scene?.dispose();
  };
}

async function loadScene(
  host: HTMLElement,
  load: LoadScene,
  reducedMotion: boolean,
  allowTierOverride: boolean,
  signal: AbortSignal,
  onFallback: () => void,
) {
  const signals = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const override = readOverride(allowTierOverride);
  const tier = initialTier({
    reducedMotion,
    saveData: signals.connection?.saveData,
    memory: signals.deviceMemory,
    override,
  });
  if (tier === 'estatico' || !window.WebGL2RenderingContext) {
    onFallback();
    return;
  }
  const create = await load();
  if (!signal.aborted) {
    return create({ host, tier, forced: Boolean(override), signal, onFallback });
  }
}
