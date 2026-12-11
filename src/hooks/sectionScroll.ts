import { bindSectionInput } from './sectionInput';
import { type Direction } from './sectionIntent';
import { createSectionNavigation, nativeSectionDriver } from './sectionNavigation';
import {
  createSectionRegistry, hasLocalSectionAnchor, resizedSectionTop, sameSectionBounds, sectionAt, sectionTerminus,
  type Progress, type SectionAdapter, type SectionBounds,
} from './sectionRegistry';
import { createSectionRebound } from './sectionRebound';
import { createSectionGesture } from './sectionGesture';
import { createSectionProgress } from './sectionProgress';
import { createSectionReading } from './sectionReading';
import { sectionScrollConfig as config } from './sectionScrollConfig';
import { bindAnchors, bindObservers } from './sectionScrollDom';
import { createSectionStore } from './sectionScrollStore';
import { createSectionVisibility, type ScrollState } from './sectionVisibility';

export interface SectionProgressController {
  setProgress(id: string, progress: Progress, options?: { hash?: string }): boolean;
}

const TRAVEL_BOUNDS_TOLERANCE_PX = 2;

class SectionScroll {
  private readonly registry;
  private readonly visibility = createSectionVisibility();
  private readonly motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly rebound = createSectionRebound();
  readonly store = createSectionStore();
  private readonly progress = createSectionProgress(this.store, () => this.motion.matches);
  private readonly reading = createSectionReading();
  readonly subscribe = this.visibility.subscribe;
  readonly getSnapshot = this.visibility.getSnapshot;
  private sections: SectionBounds[];
  private active: number;
  private target = -1;
  private state: ScrollState = 'idle';
  private driver = nativeSectionDriver;
  private input?: ReturnType<typeof bindSectionInput>;
  private travel?: Direction;
  private travelBounds?: readonly SectionBounds[];
  private readonly nav;
  private readonly unobserve;
  private readonly unlink;

  constructor(root: HTMLElement) {
    if (!hasLocalSectionAnchor(root, window.location.hash)) {
      this.store.clearSteps();
    }
    this.registry = createSectionRegistry(root);
    this.sections = this.registry.measure();
    this.active = Math.max(0, sectionAt(this.sections, window.scrollY));
    this.nav = createSectionNavigation({
      sections: () => this.sections, active: () => this.active, driver: () => this.driver,
      reduced: () => this.motion.matches, begin: this.begin, finish: this.finish, abort: this.cancel,
      step: this.progress.current,
      prepare: (section, entry, fraction) => {
        if (section.adapter) {
          this.progress.prepare(section.adapter, entry);
          this.reading.prepare(section, fraction);
        }
      },
    });
    this.unobserve = bindObservers(root, () => this.measure(true, false), this.sync);
    this.unlink = bindAnchors(root, this.navigate, (id) =>
      this.sections.some((section) => section.id === id && (!!section.adapter || this.nav.isChoreographed())));
    this.motion.addEventListener('change', this.preference);
    this.preference();
    if (window.location.hash) {
      this.nav.initial();
    }
  }
  private publish() {
    this.visibility.update(this.sections, this.active, this.state, this.target);
  }
  private sync = () => {
    if (this.target < 0) {
      const next = Math.max(0, sectionAt(this.sections, window.scrollY));
      if (this.active !== next) {
        this.active = next;
        this.state = 'idle';
        this.rebound.clear();
      }
      const current = this.sections[this.active];
      this.reading.sync(current, window.scrollY);
      if (current?.tall && (this.state !== 'edge-armed' ||
        (window.scrollY > current.start + config.edgePx && window.scrollY < current.end - config.edgePx))) {
        this.state = 'inside-tall';
      }
    }
    this.publish();
  };

  private begin = (index: number) => {
    this.rebound.clear();
    this.input?.interruptTouch();
    this.target = index;
    this.travelBounds = this.sections;
    this.state = 'transitioning';
    this.publish();
  };

  private finish = (index: number) => {
    this.active = index;
    this.target = -1;
    this.travelBounds = undefined;
    this.state = this.sections[index]?.tall && 'inside-tall' || 'idle';
    if (this.travel) {
      this.input?.settle(this.travel, performance.now());
    }
    this.travel = undefined;
    this.publish();
  };

  private cancel = () => {
    try {
      this.nav.cancel();
    } finally {
      this.target = -1;
      this.travelBounds = undefined;
      this.travel = undefined;
      this.input?.reset();
      this.progress.unlock();
      this.rebound.clear();
      this.state = 'idle';
      this.sync();
    }
  };

  private readonly locked = () => this.target >= 0 || this.progress.locked();

  private readonly gesture = createSectionGesture({
    current: () => this.sections[this.active],
    neighbor: (direction) => !!this.sections[this.active + direction],
    locked: this.locked,
    state: (state) => { this.state = state; this.publish(); },
    scroll: (top) => this.driver.scroll(top, true),
    projectedScroll: () => this.driver.projectedScroll?.() ?? window.scrollY,
    settle: (direction) => this.input?.settle(direction, performance.now()),
    move: (direction, wheel) => {
      if (wheel) {
        this.travel = direction;
      }
      return this.nav.move(this.active + direction, { bottom: direction < 0, direction });
    },
    progress: this.progress,
  });

  private homeEnd = (end: boolean) => {
    const { index, hash } = sectionTerminus(this.sections, end);
    if (index === this.active && this.target < 0) {
      return false;
    }
    return this.nav.move(index, { hash });
  };

  private measure(preserve: boolean, force = true) {
    const measured = this.registry.measure();
    if (!force && sameSectionBounds(measured, this.sections)) {
      return;
    }
    if (!force && this.travelBounds && sameSectionBounds(measured, this.travelBounds, TRAVEL_BOUNDS_TOLERANCE_PX)) {
      this.sections = measured;
      this.publish();
      return;
    }
    const top = preserve && resizedSectionTop(this.sections[this.active], measured, window.scrollY, this.target >= 0);
    if (force || this.target >= 0) {
      this.cancel();
    }
    this.sections = measured;
    if (typeof top === 'number') {
      this.driver.scroll(top, true);
    }
    this.sync();
  }

  private preference = () => {
    this.input?.dispose();
    this.input = undefined;
    this.measure(true);
    if (!this.motion.matches) {
      this.input = bindSectionInput({
        ...this.gesture, homeEnd: this.homeEnd, escape: this.cancel,
        locked: this.locked, choreographed: this.nav.isChoreographed,
        preview: (delta) => this.rebound.preview(this.target < 0 && this.sections[this.active] || undefined, delta),
        rebound: this.rebound.returnToRest,
      });
    }
  };

  navigate = (hash: string) => {
    // A navbar link can close the drawer immediately before navigation.
    this.measure(true, false);
    this.travel = undefined;
    this.input?.reset();
    return this.nav.navigate(hash);
  };

  readonly setProgress: SectionProgressController['setProgress'] = (id, progress, options) => {
    const section = this.sections.find((candidate) => candidate.id === id);
    const hash = options?.hash;
    if (this.target >= 0 || this.progress.locked() || !section?.adapter || progress.kind !== 'steps' ||
      !section.adapter.progress?.ids.includes(progress.step) || (hash && !hash.startsWith('#'))) {
      return false;
    }
    if (hash) {
      this.nav.remember(section);
    }
    this.progress.set(section.adapter, progress);
    if (hash) {
      this.nav.push(hash);
    }
    return true;
  };

  setDriver(next = nativeSectionDriver) {
    if (next !== this.driver) {
      this.cancel();
      this.driver = next;
    }
  }
  register(adapter: SectionAdapter) {
    const unregister = this.registry.register(adapter);
    this.refreshAdapters();
    const section = this.sections.find((candidate) => candidate.id === adapter.id);
    this.progress.prepare(adapter);
    this.reading.sync(section, window.scrollY);
    return () => { unregister(); this.refreshAdapters(); };
  }

  private refreshAdapters() {
    this.sections = this.registry.measure();
    this.sync();
  }

  dispose() {
    this.input?.dispose();
    this.motion.removeEventListener('change', this.preference);
    this.unobserve();
    this.unlink();
    this.rebound.clear();
    this.nav.dispose();
    this.registry.snap(false);
    this.registry.dispose();
  }
}

export function createSectionScroll(root: HTMLElement) {
  return new SectionScroll(root);
}
