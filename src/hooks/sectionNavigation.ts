import { createSectionHistory, type SectionLocation } from './sectionHistory';
import { anchorId, clampScroll, pageHeight, sectionHeaderOffset, sectionHeading, type SectionBounds } from './sectionRegistry';

export interface SectionScrollDriver {
  scroll(top: number, instant: boolean, complete?: () => void, progress?: (value: number) => void): void;
  cancel(): void;
}

interface NavigationOptions {
  sections(): readonly SectionBounds[];
  active(): number;
  driver(): SectionScrollDriver;
  reduced(): boolean;
  begin(target: number): void;
  finish(target: number): void;
}

interface NavigationRequest {
  hash?: string;
  byHistory?: boolean;
  restore?: SectionLocation;
  bottom?: boolean;
}

function landing(section: SectionBounds, anchor: HTMLElement | null, request: NavigationRequest) {
  if (anchor?.dataset.navOffset === 'trigger-end') {
    return clampScroll(anchor.getBoundingClientRect().bottom + window.scrollY - pageHeight());
  }
  if (anchor && anchor !== section.element && !section.adapter?.selectAnchor) {
    return clampScroll(anchor.getBoundingClientRect().top + window.scrollY - sectionHeaderOffset());
  }
  if (request.restore?.sectionId === section.id && Number.isFinite(request.restore.fraction)) {
    return section.start + (section.end - section.start) * Math.max(0, Math.min(1, request.restore.fraction));
  }
  if (request.bottom) {
    return section.end;
  }
  return section.start;
}

export function createSectionNavigation(options: NavigationOptions) {
  const history = createSectionHistory((hash, restore) => { navigate(hash, { byHistory: true, restore }); });
  let operation = 0;
  let activeDriver: SectionScrollDriver | undefined;

  function cancel() {
    operation += 1;
    activeDriver?.cancel();
    activeDriver = undefined;
  }

  function move(index: number, request: NavigationRequest = {}, anchor: HTMLElement | null = null) {
    const sections = options.sections();
    const section = sections[index];
    if (!section) {
      return false;
    }
    cancel();
    const source = sections[options.active()];
    const oldIndex = options.active();
    const local = !!anchor && anchor !== section.element && !!section.adapter?.selectAnchor;
    const position = window.scrollY;
    if (!request.byHistory) {
      history.remember(source);
    }
    const driver = options.driver();
    const current = operation;
    const hash = request.hash ?? '#' + encodeURIComponent(section.id);
    let top = landing(section, anchor, request);
    if (local && oldIndex === index && !request.byHistory) {
      top = position;
    }
    options.begin(index);
    if (local) {
      section.adapter?.selectAnchor?.(anchor.id);
    }
    activeDriver = driver;
    driver.scroll(top, options.reduced() || request.byHistory === true, () => {
      if (operation !== current) {
        return;
      }
      activeDriver = undefined;
      if (!request.byHistory) {
        history.push(hash);
      }
      if (oldIndex !== index || (!local && !!request.hash) || request.byHistory) {
        sectionHeading(section);
      }
      options.finish(index);
    }, (progress) => {
      if (operation === current && source !== section && Math.abs(position - top) > 0.5) {
        source?.adapter?.onTransitionProgress?.(progress, false);
        section.adapter?.onTransitionProgress?.(progress, true);
      }
    });
    return true;
  }

  function navigate(hash: string, request: NavigationRequest = {}) {
    const id = anchorId(hash);
    const anchor = document.getElementById(id);
    const index = options.sections().findIndex((section) => !!anchor && section.element.contains(anchor));
    if (index >= 0) {
      return move(index, { ...request, hash: '#' + encodeURIComponent(id) }, anchor);
    }
    if (id === 'topo' || request.byHistory) {
      return move(0, { ...request, hash: '#topo' });
    }
    return false;
  }

  return { move, navigate, cancel, initial: history.request, dispose() { cancel(); history.dispose(); } };
}
