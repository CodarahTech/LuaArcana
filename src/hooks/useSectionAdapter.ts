import { useLayoutEffect, useSyncExternalStore } from 'react';
import type { SectionAdapter } from './sectionRegistry';
import {
  getSectionScroll,
  registerSectionAdapter,
  subscribeSectionScroll,
} from './sectionScrollAccess';

const noSnapshot = () => undefined;
const noSubscription = () => () => {};
const unmanaged = () => 'visible' as const;

function inMediaWindow(id: string, activeId: string) {
  const parent = document.getElementById(id)?.parentElement;
  if (!parent) {
    return false;
  }
  const sections = [...parent.querySelectorAll(':scope > section[id]')];
  const own = sections.findIndex((section) => section.id === id);
  const active = sections.findIndex((section) => section.id === activeId);
  return own >= 0 && active >= 0 && Math.abs(own - active) <= 1;
}

export function useSectionAdapter(adapter: SectionAdapter) {
  useLayoutEffect(() => registerSectionAdapter(adapter), [adapter]);
  const controller = useSyncExternalStore(subscribeSectionScroll, getSectionScroll, noSnapshot);
  const activity = useSyncExternalStore(
    controller?.subscribe ?? noSubscription,
    () => {
      const snapshot = controller?.getSnapshot();
      if (!snapshot?.activeId) {
        return unmanaged();
      }
      // A focused section may stay registered while its media falls outside the window.
      if (snapshot.targetId !== adapter.id && !inMediaWindow(adapter.id, snapshot.activeId)) {
        return 'outside';
      }
      if (snapshot.visibleIds.includes(adapter.id)) {
        return 'visible';
      }
      return 'nearby';
    },
    unmanaged,
  );
  return { controller, mounted: activity !== 'outside', visible: activity === 'visible' };
}
