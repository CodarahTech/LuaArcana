import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fases } from '../../data/fases';
import { getSectionScroll } from '../../hooks/sectionScrollAccess';
import { useSectionAdapter } from '../../hooks/useSectionAdapter';

const anchorPrefix = 'ritual-';
const lastPhase = fases.length - 1;

function anchorPhase(anchor: string) {
  return fases.findIndex(({ id }) => anchor === anchorPrefix + id);
}

export function useRitualPhase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const selected = useRef(0);

  const select = useCallback((index: number) => {
    const phase = fases[index];
    if (phase) {
      selected.current = index;
      setActiveIndex(index);
      getSectionScroll()?.store.save('rituais', { phase: phase.id });
    }
  }, []);

  const adapter = useMemo(() => ({
    id: 'rituais',
    selectAnchor(anchor: string) {
      select(anchorPhase(anchor));
    },
  }), [select]);
  const { controller } = useSectionAdapter(adapter);

  useEffect(() => {
    function syncAnchor() {
      const index = anchorPhase(location.hash.slice(1));
      if (index < 0) {
        return false;
      }
      select(index);
      return true;
    }
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled || syncAnchor() || !controller) {
        return;
      }
      const saved = controller.store.read('rituais');
      if (saved) {
        select(fases.findIndex(({ id }) => id === saved.phase));
      } else {
        select(selected.current);
      }
    });
    if (!controller) {
      window.addEventListener('hashchange', syncAnchor);
    }
    return () => {
      cancelled = true;
      window.removeEventListener('hashchange', syncAnchor);
    };
  }, [controller, select]);

  function selectLocal(index: number) {
    const phase = fases[index];
    if (!phase) {
      return;
    }
    select(index);
    const hash = '#' + anchorPrefix + phase.id;
    if (location.hash !== hash) {
      history.pushState(null, '', hash);
    }
  }

  const turn = activeIndex / lastPhase;
  const illumination = 0.5 - 0.5 * Math.cos((turn * 0.75 + 0.012) * Math.PI * 2);
  return { activeIndex, selectLocal, turn, illumination };
}
