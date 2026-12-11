import { resolveChoreography, runChoreography } from './sectionChoreography';
import { createSectionHistory, type SectionLocation } from './sectionHistory';
import type { StepEntry } from './sectionProgress';
import {
  anchorId, clampScroll, sectionHeaderOffset, sectionHeading, sectionOffset, viewportTop,
  type SectionBounds, type Transition,
} from './sectionRegistry';

export interface SectionScrollDriver {
  scroll(top: number, instant: boolean, complete?: () => void, progress?: (value: number) => void): void;
  cancel(): void;
  lock?(): () => void;
  projectedScroll?(): number;
}

export const nativeSectionDriver: SectionScrollDriver = {
  scroll(top, _instant, complete, progress) {
    window.scrollTo({ top, behavior: 'instant' });
    progress?.(1);
    complete?.();
  },
  cancel() {},
};

interface NavigationOptions {
  sections(): readonly SectionBounds[];
  active(): number;
  driver(): SectionScrollDriver;
  reduced(): boolean;
  step(id: string): string | undefined;
  prepare(section: SectionBounds, entry: StepEntry | undefined, fraction: number): void;
  begin(target: number): void;
  finish(target: number): void;
  abort(): void;
}

interface NavigationRequest {
  hash?: string;
  byHistory?: boolean;
  restore?: SectionLocation;
  bottom?: boolean;
  direction?: StepEntry['direction'];
  initial?: boolean;
}

function landing(section: SectionBounds, anchor: HTMLElement | null, request: NavigationRequest, local: boolean) {
  if (request.restore?.sectionId === section.id && Number.isFinite(request.restore.fraction)) {
    const fraction = Math.max(0, Math.min(1, request.restore.fraction));
    return { top: section.start + (section.end - section.start) * fraction, fraction };
  }
  if (anchor?.dataset.navOffset === 'trigger-end' || (request.bottom && !section.adapter?.progress)) {
    return { top: section.end, fraction: 1 };
  }
  if (anchor && anchor !== section.element && !local) {
    const offset = Math.max(viewportTop(), sectionHeaderOffset());
    const top = clampScroll(anchor.getBoundingClientRect().top + window.scrollY - offset);
    return { top, fraction: sectionOffset(section, top) };
  }
  return { top: section.start, fraction: 0 };
}

function localAnchor(section: SectionBounds, anchor: HTMLElement | null) {
  if (!anchor || anchor === section.element) {
    return undefined;
  }
  const adapter = section.adapter;
  const progress = adapter?.resolveProgressAnchor?.(anchor.id);
  if (progress || adapter?.selectAnchor) {
    return { id: anchor.id, progress };
  }
  return undefined;
}

function focusOnArrival(section: SectionBounds, changed: boolean, local: boolean, request: NavigationRequest) {
  if (changed || (!local && !!request.hash) || request.byHistory) {
    sectionHeading(section);
  }
}

function trackDestination(section: SectionBounds, top: number, latest: () => SectionBounds | undefined,
  resolve: (bounds: SectionBounds) => number,
) {
  let measured = section;
  return () => {
    const next = latest();
    if (next && next !== measured) {
      measured = next;
      top = resolve(next);
    }
    return top;
  };
}

function disposeNavigation(cancel: () => void, disposeHistory: () => void) {
  try {
    cancel();
  } finally {
    disposeHistory();
  }
}

function createNavigationMotion(options: NavigationOptions) {
  let operation = 0;
  let cancelMove: (() => void) | undefined;
  let choreographed = false;

  function cancel() {
    operation += 1;
    const stop = cancelMove;
    cancelMove = undefined;
    choreographed = false;
    stop?.();
  }

  function start(source: SectionBounds | undefined, target: SectionBounds, destination: () => number, direction: 1 | -1,
    instant: boolean, complete: () => void,
  ) {
    const driver = options.driver();
    const current = operation;
    const position = window.scrollY;
    const top = destination();
    const done = () => {
      if (operation === current) {
        cancelMove = undefined;
        choreographed = false;
        complete();
      }
    };
    let pair: ReturnType<typeof resolveChoreography>;
    if (source && source !== target && !instant) {
      const transition: Transition = { fromId: source.id, toId: target.id, direction };
      pair = resolveChoreography(source, target, transition);
    }
    if (pair) {
      choreographed = true;
      cancelMove = runChoreography(pair.choreography, pair.reverse, destination, driver, done, options.abort);
    } else {
      cancelMove = () => driver.cancel();
      driver.scroll(top, instant, () => {
        if (operation === current) {
          // Lenis keeps its original clock. Settle any small layout correction before unlocking.
          const adjusted = destination();
          if (adjusted !== top) {
            driver.scroll(adjusted, true);
          }
          done();
        }
      }, (progress) => {
        if (operation === current && source !== target && Math.abs(position - top) > 0.5) {
          source?.adapter?.onTransitionProgress?.(progress, false);
          target.adapter?.onTransitionProgress?.(progress, true);
        }
      });
    }
  }

  return { start, cancel, isChoreographed: () => choreographed };
}

export function createSectionNavigation(options: NavigationOptions) {
  const history = createSectionHistory((hash, restore, initial) => {
    navigate(hash, { byHistory: true, restore, initial });
  });
  const { start, cancel, isChoreographed } = createNavigationMotion(options);

  function remember(section: SectionBounds | undefined) {
    history.remember(section, section && options.step(section.id));
  }

  function move(index: number, request: NavigationRequest = {}, anchor: HTMLElement | null = null) {
    const sections = options.sections();
    const section = sections[index];
    if (!section) {
      return false;
    }
    const interrupted = isChoreographed();
    cancel();
    const oldIndex = options.active();
    const source = sections[oldIndex];
    const local = localAnchor(section, anchor);
    const stayInPlace = !!local && oldIndex === index && !request.byHistory;
    const position = window.scrollY;
    if (!request.byHistory) {
      remember(source);
    }
    const hash = request.hash ?? '#' + encodeURIComponent(section.id);
    let { top, fraction } = landing(section, anchor, request, !!local);
    if (stayInPlace) {
      top = position;
      fraction = sectionOffset(section, top);
    }
    let entry: StepEntry | undefined = { ...request, anchor: local?.progress, commitAnchor: oldIndex === index && !request.byHistory };
    if (oldIndex === index && !local && !request.byHistory) {
      entry = undefined;
    }
    const destination = trackDestination(section, top, () => !stayInPlace && options.sections()[index] || undefined,
      (bounds) => landing(bounds, anchor, request, !!local).top);
    try {
      options.prepare(section, entry, fraction);
      options.begin(index);
      if (local && !local.progress) {
        section.adapter?.selectAnchor?.(local.id);
      }
      const instant = options.reduced() || request.byHistory === true || interrupted;
      const direction = index >= oldIndex && 1 || -1;
      start(source, section, destination, direction, instant, () => {
        try {
          if (!request.byHistory) {
            history.push(hash);
          }
          focusOnArrival(section, oldIndex !== index, !!local, request);
        } finally {
          options.finish(index);
        }
      });
    } catch (error) {
      options.abort();
      throw error;
    }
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

  return {
    move, navigate, remember, cancel, isChoreographed, push: history.push, initial: history.initial,
    dispose: () => disposeNavigation(cancel, history.dispose),
  };
}
