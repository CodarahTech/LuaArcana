import type { Direction } from './sectionIntent';
import { sectionScrollConfig as config } from './sectionScrollConfig';

export type { Direction } from './sectionIntent';

export type Progress = { kind: 'steps'; step: string } | { kind: 'scrub'; value: number };
export type ProgressSpec =
  | { kind: 'steps'; ids: readonly [string, ...string[]] }
  | { kind: 'scrub'; increment: number };

export type SectionProgressEvent = {
  progress: Progress;
  phase: 'prepare' | 'preview' | 'commit' | 'revert';
  source: 'entry' | 'gesture' | 'control' | 'anchor' | 'restore';
  direction: Direction | 0;
  reducedMotion: boolean;
};

export type SectionReadingEvent = {
  fraction: number;
  phase: 'prepare' | 'scroll' | 'settle';
  reducedMotion: boolean;
};

export type Transition = { fromId: string; toId: string; direction: Direction };
export type Choreography = { timeline: ReturnType<typeof import('gsap').default.timeline>; scrollStart: number };

export interface SectionAdapter {
  readonly id: string;
  readonly presentation?: HTMLElement;
  readonly selectAnchor?: (id: string) => void;
  readonly onTransitionProgress?: (progress: number, entering: boolean) => void;
  readonly progress?: ProgressSpec;
  readonly resolveProgressAnchor?: (id: string) => Progress | undefined;
  readonly onProgress?: (event: SectionProgressEvent) => void;
  readonly onReadingProgress?: (event: SectionReadingEvent) => void;
  readonly createExitTimeline?: (transition: Transition) => Choreography | undefined;
}

export interface SectionBounds {
  readonly id: string;
  readonly element: HTMLElement;
  readonly adapter?: SectionAdapter;
  readonly start: number;
  readonly end: number;
  readonly tall: boolean;
}

export function sectionHeaderOffset() {
  const bottom = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
  if (bottom > 0) {
    return bottom + config.headerGapPx;
  }
  return 0;
}

export function pageHeight() {
  return window.visualViewport?.height ?? window.innerHeight;
}

export function clampScroll(position: number) {
  return Math.max(0, Math.min(position, document.documentElement.scrollHeight - window.innerHeight));
}

export function sectionAt(sections: readonly SectionBounds[], position: number) {
  for (let index = sections.length - 1; index >= 0; index -= 1) {
    if ((sections[index]?.start ?? Infinity) <= position + 0.5) {
      return index;
    }
  }
  return -1;
}

export function sectionOffset(section: SectionBounds, position: number) {
  if (!section.tall || section.end <= section.start) {
    return 0;
  }
  return Math.max(0, Math.min(1, (position - section.start) / (section.end - section.start)));
}

export function createSectionRegistry(root: HTMLElement) {
  const adapters = new Map<string, SectionAdapter>();
  let sections: SectionBounds[] = [];

  return {
    register(adapter: SectionAdapter) {
      adapters.set(adapter.id, adapter);
      return () => {
        if (adapters.get(adapter.id) === adapter) {
          adapters.delete(adapter.id);
        }
      };
    },
    measure() {
      const top = sectionHeaderOffset();
      const available = Math.max(0, pageHeight() - top);
      sections = [...root.querySelectorAll<HTMLElement>(':scope > section[id]')].map((element) => {
        const rect = element.getBoundingClientRect();
        const start = clampScroll(rect.top + window.scrollY - top);
        const tall = rect.height > available + 0.5;
        const end = Math.max(start, clampScroll(rect.bottom + window.scrollY - pageHeight()));
        return { id: element.id, element, start, end, tall, adapter: adapters.get(element.id) };
      });
      return sections;
    },
    snap(enabled: boolean) {
      const html = document.documentElement;
      html.toggleAttribute('data-section-scroll-snap', enabled);
      if (enabled) {
        html.style.setProperty('--section-snap-offset', sectionHeaderOffset() + 'px');
      } else {
        html.style.removeProperty('--section-snap-offset');
      }
      for (const section of sections) {
        section.element.toggleAttribute('data-section-scroll-stop', enabled && !!section.adapter && !section.tall);
      }
    },
  };
}

export function anchorId(hash: string) {
  try {
    return decodeURIComponent(hash.replace(/^#/, '')) || 'topo';
  } catch {
    return 'topo';
  }
}

export function sectionHeading(section: SectionBounds) {
  const label = section.element.getAttribute('aria-labelledby')?.split(/\s+/)[0];
  const heading = document.getElementById(label ?? '') ?? section.element.querySelector<HTMLElement>('h1,h2,h3');
  if (heading) {
    if (!heading.hasAttribute('tabindex')) {
      heading.tabIndex = -1;
    }
    heading.focus({ preventScroll: true });
  }
}
