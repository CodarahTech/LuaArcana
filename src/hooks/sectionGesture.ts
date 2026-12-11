import type { createSectionProgress } from './sectionProgress';
import type { Direction, SectionBounds } from './sectionRegistry';
import { sectionScrollConfig as config } from './sectionScrollConfig';
import type { ScrollState } from './sectionVisibility';

interface GestureOptions {
  current(): SectionBounds | undefined;
  neighbor(direction: Direction): boolean;
  locked(): boolean;
  state(state: ScrollState): void;
  scroll(top: number): void;
  projectedScroll(): number;
  settle(direction: Direction): void;
  move(direction: Direction, wheel: boolean): boolean;
  progress: ReturnType<typeof createSectionProgress>;
}

function onStage(section: SectionBounds) {
  return !section.tall || Math.abs(window.scrollY - section.start) <= config.edgePx;
}

export function createSectionGesture(options: GestureOptions) {
  return {
    stageActive(stage: Element) {
      return options.current()?.element.contains(stage) ?? false;
    },
    boundary(direction: Direction, delta?: number) {
      if (options.locked()) {
        return 'claim';
      }
      const current = options.current();
      if (!current?.adapter) {
        return 'free';
      }
      if (onStage(current) && options.progress.hasStep(current.adapter, direction)) {
        return 'claim';
      }
      if (!options.neighbor(direction)) {
        return 'free';
      }
      let edge = current.end;
      if (direction < 0) {
        edge = current.start;
      }
      const remaining = (edge - window.scrollY) * direction;
      const projected = (edge - options.projectedScroll()) * direction;
      if (current.tall && delta !== undefined && remaining > 1 &&
        (remaining <= config.edgePx || Math.abs(delta) >= Math.min(remaining, projected))) {
        options.state('edge-armed');
        options.scroll(edge);
        options.settle(direction);
        return 'stop';
      }
      if (!current.tall || remaining <= config.edgePx) {
        options.state('edge-armed');
        return 'claim';
      }
      options.state('inside-tall');
      return 'free';
    },
    readStage(direction: Direction, distance: number) {
      const current = options.current();
      if (!current?.adapter?.progress || !current.tall) {
        return false;
      }
      const top = Math.max(current.start, Math.min(current.end, window.scrollY + distance * direction));
      options.scroll(top);
      return true;
    },
    advance(direction: Direction, wheel = false) {
      if (options.locked()) {
        return false;
      }
      const current = options.current();
      if (current?.adapter && onStage(current) && options.progress.advance(current.adapter, direction)) {
        options.settle(direction);
        return true;
      }
      return options.neighbor(direction) && options.move(direction, wheel);
    },
  };
}
