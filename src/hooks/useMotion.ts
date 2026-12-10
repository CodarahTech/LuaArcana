import { useEffect, type RefObject } from 'react';

export function useMotion(ref: RefObject<HTMLElement | null>) {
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

    async function configure() {
      dispose?.();
      dispose = undefined;
      if (preference.matches) {
        return;
      }
      const { startMotion } = await import('./startMotion');
      if (!cancelled && !preference.matches && root && !dispose) {
        dispose = startMotion(root);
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
      grain.remove();
    };
  }, [ref]);
}
