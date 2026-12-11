import { useCallback, useEffect, useMemo, useState } from 'react';
import { fases } from '../../data/fases';
import type { Progress, SectionAdapter } from '../../hooks/sectionRegistry';
import { useSectionAdapter } from '../../hooks/useSectionAdapter';

export const ritualSteps = ['ritual-nova', 'ritual-crescente', 'ritual-cheia', 'ritual-minguante'] as const;
const lastPhase = fases.length - 1;

function resolveProgressAnchor(anchor: string): Progress | undefined {
  const step = ritualSteps.find((id) => id === anchor);
  if (step) {
    return { kind: 'steps', step };
  }
  return undefined;
}

export function useRitualPhase() {
  const [{ activeIndex, initialIndex, animate }, setPhase] = useState({ activeIndex: 0, initialIndex: 0, animate: false });
  const select = useCallback((step: string, animate: boolean) => {
    const index = ritualSteps.findIndex((id) => id === step);
    if (index >= 0) {
      setPhase((previous) => {
        if (animate) {
          return { ...previous, activeIndex: index, animate };
        }
        return { activeIndex: index, initialIndex: index, animate };
      });
    }
  }, []);

  const adapter = useMemo<SectionAdapter>(() => ({
    id: 'rituais',
    progress: { kind: 'steps', ids: ritualSteps },
    resolveProgressAnchor,
    onProgress({ progress, phase, reducedMotion }) {
      select(progress.step, phase === 'commit' && !reducedMotion);
    },
  }), [select]);
  const { controller } = useSectionAdapter(adapter);

  useEffect(() => {
    if (controller) {
      return;
    }
    function syncAnchor() {
      select(location.hash.slice(1), false);
    }
    syncAnchor();
    window.addEventListener('hashchange', syncAnchor);
    return () => window.removeEventListener('hashchange', syncAnchor);
  }, [controller, select]);

  function selectLocal(index: number) {
    const step = ritualSteps[index];
    if (!step) {
      return;
    }
    const hash = '#' + step;
    if (controller) {
      controller.setProgress('rituais', { kind: 'steps', step }, { hash });
      return;
    }
    select(step, true);
    if (location.hash !== hash) {
      history.pushState(null, '', hash);
    }
  }

  const turn = activeIndex / lastPhase;
  const illumination = 0.5 - 0.5 * Math.cos((turn * 0.75 + 0.012) * Math.PI * 2);
  return { activeIndex, initialIndex, animate, selectLocal, turn, illumination };
}
