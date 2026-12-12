import { useEffect, useRef, type RefObject } from 'react';
import { useSectionAdapter } from '../../hooks/useSectionAdapter';
import { heroScrollPose, setupHeroMotion } from './heroMotion';

export function useHeroAdapter(
  rootRef: RefObject<HTMLElement | null>,
  hostRef: RefObject<HTMLDivElement | null>,
) {
  const motion = useRef<ReturnType<typeof setupHeroMotion> | null>(null);
  const pose = useRef(heroScrollPose(0));
  const { mounted } = useSectionAdapter({ id: 'hero' });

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
      const next = Math.max(0, Math.min(1,
        -root.getBoundingClientRect().top / Math.max(1, root.offsetHeight - window.innerHeight * 0.25)));
      if (next !== pose.current.progress) {
        pose.current = heroScrollPose(next);
        motion.current?.seek(pose.current);
      }
    };
    window.addEventListener('scroll', sync, { passive: true });
    sync();
    return () => {
      window.removeEventListener('scroll', sync);
    };
  }, [rootRef]);

  return { mounted };
}
