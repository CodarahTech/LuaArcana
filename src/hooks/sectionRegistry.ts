import type { Direction } from './sectionIntent';
import { sectionScrollConfig as config } from './sectionScrollConfig';

export type { Direction } from './sectionIntent';

export type Progress = { kind: 'steps'; step: string };
export type ProgressSpec = { kind: 'steps'; ids: readonly [string, ...string[]] };

export type SectionProgressEvent = {
  progress: Progress;
  phase: 'prepare' | 'commit';
  source: 'entry' | 'gesture' | 'control' | 'anchor' | 'restore';
  direction: Direction | 0;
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
  readonly onReadingProgress?: (fraction: number) => void;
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

export function viewportTop() {
  return window.visualViewport?.offsetTop ?? 0;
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

export function sectionTerminus(sections: readonly SectionBounds[], end: boolean) {
  const index = end && sections.length - 1 || 0;
  const section = end && sections[index];
  return { index, hash: section && '#' + encodeURIComponent(section.id) || '#topo' };
}

export function sameSectionBounds(first: readonly SectionBounds[], second: readonly SectionBounds[], tolerance = 0) {
  return first.length === second.length && first.every((section, index) => {
    const other = second[index];
    return section.element === other?.element && Math.abs(section.start - other.start) <= tolerance &&
      Math.abs(section.end - other.end) <= tolerance && (tolerance > 0 || section.tall === other.tall);
  });
}

export function resizedSectionTop(
  previous: SectionBounds | undefined, measured: readonly SectionBounds[], position: number, moving: boolean,
) {
  if (!previous || (!previous.tall && !moving)) {
    return undefined;
  }
  const next = measured.find(({ id }) => id === previous.id);
  if (!next?.adapter) {
    return undefined;
  }
  const top = next.start + sectionOffset(previous, position) * (next.end - next.start);
  if (Math.abs(top - position) > 0.5) {
    return top;
  }
  return undefined;
}

export function createSectionRegistry(root: HTMLElement) {
  const adapters = new Map<string, SectionAdapter>();
  let sections: SectionBounds[] = [];
  let inset = '';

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
      const nextInset = `${Math.max(0, sectionHeaderOffset() - viewportTop())}px`;
      if (inset !== nextInset) {
        inset = nextInset;
        root.style.setProperty('--section-content-inset', inset);
      }
      const elements = [...root.querySelectorAll<HTMLElement>(':scope > section[id]')];
      for (const element of elements) {
        const adapter = adapters.get(element.id);
        element.toggleAttribute('data-section-registered', !!adapter);
        element.toggleAttribute('data-section-steps', !!adapter?.progress);
      }
      sections = elements.map((element) => {
        const rect = element.getBoundingClientRect();
        const start = clampScroll(rect.top + window.scrollY - viewportTop());
        const tall = rect.height > pageHeight() + 0.5;
        const end = Math.max(start, clampScroll(rect.bottom + window.scrollY - viewportTop() - pageHeight()));
        return { id: element.id, element, start, end, tall, adapter: adapters.get(element.id) };
      });
      return sections;
    },
    snap(enabled: boolean) {
      const html = document.documentElement;
      html.toggleAttribute('data-section-scroll-snap', enabled);
      if (enabled) {
        html.style.setProperty('--section-snap-offset', '0');
      } else {
        html.style.removeProperty('--section-snap-offset');
      }
      for (const section of sections) {
        section.element.toggleAttribute('data-section-scroll-stop', enabled && !!section.adapter && !section.tall);
      }
    },
    dispose() {
      root.style.removeProperty('--section-content-inset');
      for (const { element } of sections) {
        element.removeAttribute('data-section-registered');
        element.removeAttribute('data-section-steps');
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

export function hasLocalSectionAnchor(root: HTMLElement, hash: string) {
  const anchor = hash && document.getElementById(anchorId(hash));
  const section = anchor && anchor.closest('section[id]');
  return !!section && section.parentElement === root && section !== anchor;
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
