import { bindSectionInput } from './sectionInput';
import { type Direction } from './sectionIntent';
import { createSectionNavigation, type SectionScrollDriver } from './sectionNavigation';
import {
  createSectionRegistry, sectionAt, sectionOffset, type Progress, type SectionAdapter, type SectionBounds,
} from './sectionRegistry';
import { createSectionRebound } from './sectionRebound';
import { sectionScrollConfig as config } from './sectionScrollConfig';
import { bindAnchors, bindObservers } from './sectionScrollDom';
import { createSectionStore } from './sectionScrollStore';
import { createSectionVisibility, type ScrollState } from './sectionVisibility';

export interface SectionProgressController {
  setProgress(id: string, progress: Progress, options?: { hash?: string }): boolean;
}

const nativeDriver: SectionScrollDriver = {
  scroll(top, _instant, complete, progress) {
    window.scrollTo({ top, behavior: 'instant' });
    progress?.(1);
    complete?.();
  },
  cancel() {},
};

class SectionScroll {
  private readonly registry;
  private readonly visibility = createSectionVisibility();
  private readonly motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly rebound = createSectionRebound();
  readonly store = createSectionStore();
  readonly subscribe = this.visibility.subscribe;
  readonly getSnapshot = this.visibility.getSnapshot;
  readonly setProgress: SectionProgressController['setProgress'] = () => false;
  private sections: SectionBounds[];
  private active: number;
  private target = -1;
  private state: ScrollState = 'idle';
  private driver = nativeDriver;
  private input?: ReturnType<typeof bindSectionInput>;
  private frame?: number;
  private travel?: Direction;
  private readonly nav;
  private readonly unobserve;
  private readonly unlink;

  constructor(root: HTMLElement) {
    this.registry = createSectionRegistry(root);
    this.sections = this.registry.measure();
    this.active = Math.max(0, sectionAt(this.sections, window.scrollY));
    this.nav = createSectionNavigation({
      sections: () => this.sections, active: () => this.active, driver: () => this.driver,
      reduced: () => this.motion.matches, begin: this.begin, finish: this.finish,
    });
    this.unobserve = bindObservers(root, this.scheduleMeasure, this.sync);
    this.unlink = bindAnchors(root, this.navigate, (id) =>
      this.sections.some((section) => section.id === id && !!section.adapter));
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
      if (current?.tall && (this.state !== 'edge-armed' ||
        (window.scrollY > current.start + config.edgePx && window.scrollY < current.end - config.edgePx))) {
        this.state = 'inside-tall';
      }
    }
    this.publish();
  };

  private begin = (index: number) => {
    this.rebound.clear();
    this.target = index;
    this.state = 'transitioning';
    this.publish();
  };

  private finish = (index: number) => {
    this.active = index;
    this.target = -1;
    this.state = 'idle';
    if (this.sections[index]?.tall) {
      this.state = 'inside-tall';
    }
    if (this.travel) {
      this.input?.settle(this.travel, performance.now());
    }
    this.travel = undefined;
    this.publish();
  };

  private cancel = () => {
    this.nav.cancel();
    this.target = -1;
    this.travel = undefined;
    this.input?.reset();
    this.rebound.clear();
    this.state = 'idle';
    this.sync();
  };

  private boundary = (direction: Direction, delta?: number) => {
    if (this.target >= 0) {
      return 'claim';
    }
    const current = this.sections[this.active];
    if (!current?.adapter || !this.sections[this.active + direction]) {
      return 'free';
    }
    let edge = current.end;
    if (direction < 0) {
      edge = current.start;
    }
    const remaining = (edge - window.scrollY) * direction;
    if (!current.tall || remaining <= config.edgePx) {
      this.state = 'edge-armed';
      this.publish();
      return 'claim';
    }
    this.state = 'inside-tall';
    this.publish();
    if (delta !== undefined && Math.abs(delta) >= remaining) {
      this.state = 'edge-armed';
      this.publish();
      this.driver.scroll(edge, true);
      return 'stop';
    }
    return 'free';
  };

  private advance = (direction: Direction, wheel = false) => {
    if (this.target >= 0 || !this.sections[this.active + direction]) {
      return false;
    }
    if (wheel) {
      this.travel = direction;
    }
    return this.nav.move(this.active + direction, { bottom: direction < 0 });
  };

  private homeEnd = (end: boolean) => {
    let index = 0;
    if (end) {
      index = this.sections.length - 1;
    }
    if (index === this.active && this.target < 0) {
      return false;
    }
    let hash = '#topo';
    const section = this.sections[index];
    if (end && section) {
      hash = '#' + encodeURIComponent(section.id);
    }
    return this.nav.move(index, { hash });
  };

  private measure(preserve: boolean, force = true) {
    const measured = this.registry.measure();
    if (!force && measured.length === this.sections.length && measured.every((section, index) => {
      const previous = this.sections[index];
      return section.element === previous?.element && section.start === previous.start &&
        section.end === previous.end && section.tall === previous.tall;
    })) {
      return;
    }
    const previous = this.sections[this.active];
    const fraction = previous && sectionOffset(previous, window.scrollY);
    const moving = this.target >= 0;
    const position = window.scrollY;
    this.cancel();
    this.sections = measured;
    this.registry.snap(false);
    const next = this.sections.find((section) => section.id === previous?.id);
    if (preserve && next?.adapter && (moving || previous?.tall) && fraction !== undefined) {
      const top = next.start + fraction * (next.end - next.start);
      if (Math.abs(top - position) > 0.5) {
        this.driver.scroll(top, true);
      }
    }
    this.sync();
  }

  private scheduleMeasure = () => {
    if (this.frame !== undefined) {
      cancelAnimationFrame(this.frame);
    }
    this.frame = requestAnimationFrame(() => {
      this.frame = undefined;
      this.measure(true, false);
    });
  };

  private preference = () => {
    this.input?.dispose();
    this.input = undefined;
    this.measure(true);
    if (!this.motion.matches) {
      this.input = bindSectionInput({
        boundary: this.boundary, advance: this.advance, homeEnd: this.homeEnd, escape: this.cancel,
        preview: (delta) => {
          if (this.target < 0) {
            const current = this.sections[this.active];
            const layer = current?.adapter?.presentation ?? current?.element.querySelector<HTMLElement>(':scope > div');
            this.rebound.preview(layer ?? undefined, delta);
          }
        },
        rebound: this.rebound.returnToRest,
      });
    }
  };

  navigate = (hash: string) => {
    this.travel = undefined;
    this.input?.reset();
    return this.nav.navigate(hash);
  };

  setDriver(next = nativeDriver) {
    if (next !== this.driver) {
      this.cancel();
      this.driver = next;
    }
  }
  register(adapter: SectionAdapter) {
    const unregister = this.registry.register(adapter);
    this.measure(false);
    return () => { unregister(); this.measure(false); };
  }

  dispose() {
    this.input?.dispose();
    this.motion.removeEventListener('change', this.preference);
    this.unobserve();
    this.unlink();
    this.rebound.clear();
    this.nav.dispose();
    this.registry.snap(false);
    if (this.frame !== undefined) {
      cancelAnimationFrame(this.frame);
    }
  }
}

export function createSectionScroll(root: HTMLElement) {
  return new SectionScroll(root);
}
