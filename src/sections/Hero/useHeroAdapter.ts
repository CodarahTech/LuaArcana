import { useCallback, useEffect, useMemo, useRef, type RefObject } from 'react';
import type { SectionAdapter } from '../../hooks/sectionRegistry';
import { useSectionAdapter } from '../../hooks/useSectionAdapter';
import { createHeroExitTimeline, type HeroExitPose } from './heroExitTimeline';
import { heroScrollPose, setupHeroMotion } from './heroMotion';

export function useHeroAdapter(
  rootRef: RefObject<HTMLElement | null>,
  hostRef: RefObject<HTMLDivElement | null>,
) {
  const motion = useRef<ReturnType<typeof setupHeroMotion> | null>(null);
  const pose = useRef(heroScrollPose(0));
  const seek = useCallback((next: HeroExitPose) => {
    pose.current = next;
    motion.current?.seek(next);
  }, []);
  const adapter = useMemo<SectionAdapter>(() => ({
    id: 'hero',
    createExitTimeline: (transition) => createHeroExitTimeline(transition, seek),
    onTransitionProgress(progress: number, entering: boolean) {
      let next = progress;
      if (entering) {
        next = 1 - progress;
      }
      seek(heroScrollPose(next));
    },
  }), [seek]);
  const { controller, mounted } = useSectionAdapter(adapter);

  useEffect(() => {
    const root = rootRef.current;
    const host = hostRef.current;
    if (!root || !host) {
      return;
    }
    const current = setupHeroMotion(root, host);
    motion.current = current;
    current.syncStage();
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
      motion.current?.syncStage();
      const snapshot = controller?.getSnapshot();
      if (snapshot?.state === 'transitioning') {
        return;
      }
      let next = Math.max(0, Math.min(1, -root.getBoundingClientRect().top / Math.max(1, root.offsetHeight)));
      if (snapshot?.activeId) {
        next = Number(snapshot.activeId !== 'hero');
      } else if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        next = 0;
      }
      if (next !== pose.current.progress) {
        seek(heroScrollPose(next));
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
  }, [rootRef, controller, seek]);

  return { mounted };
}
