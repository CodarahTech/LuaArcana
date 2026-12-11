import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useSectionAdapter } from '../../hooks/useSectionAdapter';
import { setupHeroMotion } from './heroMotion';

export function useHeroAdapter(
  rootRef: RefObject<HTMLElement | null>,
  hostRef: RefObject<HTMLDivElement | null>,
) {
  const motion = useRef<ReturnType<typeof setupHeroMotion> | null>(null);
  const pose = useRef(0);
  const adapter = useMemo(() => ({
    id: 'hero',
    onTransitionProgress(progress: number, entering: boolean) {
      let next = progress;
      if (entering) {
        next = 1 - progress;
      }
      pose.current = next;
      motion.current?.seek(next);
    },
  }), []);
  const { controller, mounted } = useSectionAdapter(adapter);

  useEffect(() => {
    const root = rootRef.current;
    const host = hostRef.current;
    if (!root || !host) {
      return;
    }
    const current = setupHeroMotion(root, host);
    motion.current = current;
    current.seek(pose.current);
    return () => {
      motion.current = null;
      current.dispose();
    };
  }, [rootRef, hostRef]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) {
      return;
    }
    const sync = () => {
      const snapshot = controller?.getSnapshot();
      if (snapshot?.state === 'transitioning') {
        return;
      }
      let next = Math.max(0, Math.min(1, -root.getBoundingClientRect().top / Math.max(1, root.offsetHeight)));
      if (snapshot?.activeId && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        next = Number(snapshot.activeId !== 'hero');
      }
      if (next !== pose.current) {
        pose.current = next;
        motion.current?.seek(next);
      }
      if (snapshot?.activeId) {
        controller?.store.save('hero', { progress: next });
      }
    };
    const unsubscribe = controller?.subscribe(sync);
    window.addEventListener('scroll', sync, { passive: true });
    sync();
    return () => {
      unsubscribe?.();
      window.removeEventListener('scroll', sync);
    };
  }, [rootRef, controller]);

  return { mounted };
}
