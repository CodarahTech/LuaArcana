import { useEffect, type RefObject } from 'react';
import type { LoadScene } from '../../three/hostTypes';
import { initialTier } from '../../three/tiers';

export function useCrystalPreload(ref: RefObject<HTMLElement | null>, load: LoadScene) {
  useEffect(() => {
    const target = ref.current;
    if (!target || !window.WebGL2RenderingContext) {
      return;
    }
    const device = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const observer = new IntersectionObserver(
      ([entry]) => {
        const tier = initialTier({
          reducedMotion: motion.matches,
          memory: device.deviceMemory,
          saveData: device.connection?.saveData,
        });
        const staticOverride =
          import.meta.env.DEV && new URLSearchParams(location.search).get('tier') === 'estatico';
        if (entry?.isIntersecting && tier !== 'estatico' && !staticOverride && !document.hidden) {
          observer.disconnect();
          void load().catch(() => {
            // The host retries the import on entry and owns the static fallback.
          });
        }
      },
      { rootMargin: '200px 0px' },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [ref, load]);
}
