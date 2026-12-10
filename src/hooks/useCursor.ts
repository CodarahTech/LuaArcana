import { useEffect, type RefObject } from 'react';

export function useCursor(ref: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const target = ref.current;
    const media = window.matchMedia(
      '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
    );
    if (!target) {
      return;
    }
    const ring = target;
    const hide = () => ring.removeAttribute('data-active');
    function move(event: PointerEvent) {
      if (!media.matches || event.pointerType !== 'mouse' || !(event.target instanceof Element)) {
        hide();
        return;
      }
      if (!event.target.closest('a, button:not(:disabled), [data-cursor]')) {
        hide();
        return;
      }
      ring.style.transform =
        'translate3d(' + (event.clientX + 10) + 'px,' + (event.clientY + 10) + 'px,0)';
      ring.setAttribute('data-active', '');
    }
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', hide);
    media.addEventListener('change', hide);
    return () => {
      window.removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', hide);
      media.removeEventListener('change', hide);
      hide();
      ring.style.removeProperty('transform');
    };
  }, [ref]);
}
