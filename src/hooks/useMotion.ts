import { useEffect, type RefObject } from 'react';
import { getQuality, subscribeQuality } from '../app/quality';

export function useMotion(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = ref.current;
    if (!root) {return;}
    const element: HTMLElement = root;
    const grain = document.createElement('div');
    grain.className = 'grain';
    grain.setAttribute('aria-hidden', 'true');
    document.body.appendChild(grain);
    const html = root.ownerDocument.documentElement;
    const applyQuality = () => {
      html.dataset.motionQuality = getQuality();
    };
    applyQuality();
    const unsubscribe = subscribeQuality(applyQuality);
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let cancelled = false;
    let revision = 0;
    let dispose: (() => void) | undefined;
    async function configure() {
      const current = ++revision;
      dispose?.();
      dispose = undefined;
      if (preference.matches) {return;}
      const { startMotion } = await import('./startMotion');
      if (!cancelled && current === revision && !preference.matches) {dispose = startMotion(element);}
    }
    const sync = () => void configure().catch((error: unknown) => {
      if (!cancelled) {console.error('Não foi possível iniciar o movimento da página.', error);}
    });
    preference.addEventListener('change', sync);
    sync();
    return () => {
      cancelled = true;
      revision += 1;
      preference.removeEventListener('change', sync);
      dispose?.();
      unsubscribe();
      delete html.dataset.motionQuality;
      grain.remove();
    };
  }, [ref]);
}
