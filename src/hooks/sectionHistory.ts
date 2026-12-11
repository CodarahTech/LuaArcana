import { anchorId, type SectionBounds, sectionOffset } from './sectionRegistry';

const historyKey = 'luaArcanaSection';
export type SectionLocation = { sectionId: string; fraction: number; step?: string };

function locationKey() {
  return window.location.hash + JSON.stringify(history.state?.[historyKey] ?? null);
}

export function createSectionHistory(navigate: (hash: string, restore?: SectionLocation, initial?: boolean) => void) {
  let handled = '';
  let frame: number | undefined;
  const restoration = history.scrollRestoration;
  history.scrollRestoration = 'manual';

  function cancelRequest() {
    if (frame !== undefined) {
      cancelAnimationFrame(frame);
      frame = undefined;
    }
  }

  function schedule(initial = false) {
    cancelRequest();
    frame = requestAnimationFrame(() => {
      frame = undefined;
      const key = locationKey();
      if (key === handled) {
        return;
      }
      handled = key;
      let restore: SectionLocation | undefined;
      if (!initial) {
        restore = history.state?.[historyKey] as SectionLocation | undefined;
      }
      navigate(window.location.hash, restore, initial);
    });
  }

  const request = () => schedule();
  window.addEventListener('popstate', request);
  window.addEventListener('hashchange', request);

  return {
    initial: () => schedule(true),
    remember(section: SectionBounds | undefined, step?: string) {
      cancelRequest();
      if (!section) {
        return;
      }
      const id = anchorId(window.location.hash);
      if (document.getElementById(id)?.closest('section[id]') !== section.element &&
        !(id === 'topo' && section.element.previousElementSibling === null)) {
        return;
      }
      const offset: SectionLocation = { sectionId: section.id, fraction: sectionOffset(section, window.scrollY), step };
      history.replaceState({ ...history.state, [historyKey]: offset }, '');
      handled = locationKey();
    },
    push(hash: string) {
      if (window.location.hash !== hash) {
        const state = { ...history.state };
        delete state[historyKey];
        history.pushState(state, '', hash);
      }
      handled = locationKey();
    },
    dispose() {
      cancelRequest();
      history.scrollRestoration = restoration;
      window.removeEventListener('popstate', request);
      window.removeEventListener('hashchange', request);
    },
  };
}
