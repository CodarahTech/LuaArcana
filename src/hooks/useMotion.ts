import { useEffect, type RefObject } from 'react';
import { SECTION_SCROLL_ENABLED } from './sectionScrollConfig';
import { publishSectionScroll } from './sectionScrollAccess';
import type { createSectionScroll } from './sectionScroll';

export function useMotion(ref: RefObject<HTMLElement | null>, enabled = SECTION_SCROLL_ENABLED) {
  useEffect(() => {
    const root = ref.current;
    if (!root) {
      return;
    }

    const grain = document.createElement('div');
    grain.className = 'grain';
    grain.setAttribute('aria-hidden', 'true');
    document.body.appendChild(grain);

    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let cancelled = false;
    let dispose: (() => void) | undefined;
    let controller: ReturnType<typeof createSectionScroll> | undefined;

    async function configure() {
      dispose?.();
      dispose = undefined;
      if (enabled && !controller) {
        const { createSectionScroll: create } = await import('./sectionScroll');
        if (cancelled || !root) {
          return;
        }
        if (!controller) {
          controller = create(root);
          publishSectionScroll(controller);
        }
      }
      if (preference.matches) {
        return;
      }
      const { startMotion } = await import('./startMotion');
      if (!cancelled && !preference.matches && root && !dispose) {
        dispose = startMotion(root, controller);
      }
    }

    function syncPreference() {
      void configure().catch((error: unknown) => {
        if (!cancelled) {
          console.error('Não foi possível iniciar o movimento da página.', error);
        }
      });
    }

    preference.addEventListener('change', syncPreference);
    syncPreference();
    return () => {
      cancelled = true;
      preference.removeEventListener('change', syncPreference);
      dispose?.();
      if (controller) {
        controller.dispose();
        publishSectionScroll();
      }
      grain.remove();
    };
  }, [enabled, ref]);
}
