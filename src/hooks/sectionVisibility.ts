import type { SectionBounds } from './sectionRegistry';

export type ScrollState = 'idle' | 'inside-tall' | 'edge-armed' | 'transitioning';

function initialSnapshot() {
  return {
    activeId: null as string | null,
    targetId: null as string | null,
    mountedIds: [] as readonly string[],
    visibleIds: [] as readonly string[],
    state: 'idle' as ScrollState,
  };
}

export function createSectionVisibility() {
  const listeners = new Set<() => void>();
  let snapshot = initialSnapshot();

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    getSnapshot: () => snapshot,
    update(sections: readonly SectionBounds[], active: number, state: ScrollState, target: number) {
      const activeId = sections[active]?.id ?? null;
      const targetId = sections[target]?.id ?? null;
      const mountedIds = sections.filter((section, index) =>
        Math.abs(index - active) <= 1 || index === target ||
        section.element.contains(document.activeElement)).map(({ id }) => id);
      const visibleIds = sections.filter(({ element }, index) => {
        if (document.hidden) {
          return false;
        }
        if (index === target || (state === 'transitioning' && index === active)) {
          return true;
        }
        const box = element.getBoundingClientRect();
        return box.bottom > 0 && box.top < window.innerHeight;
      }).map(({ id }) => id);
      if (snapshot.activeId !== activeId || snapshot.targetId !== targetId || snapshot.state !== state ||
        snapshot.mountedIds.join(' ') !== mountedIds.join(' ') ||
        snapshot.visibleIds.join(' ') !== visibleIds.join(' ')) {
        snapshot = { activeId, targetId, state, mountedIds, visibleIds };
        for (const listener of listeners) {
          listener();
        }
      }
    },
  };
}
