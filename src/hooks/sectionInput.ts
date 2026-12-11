import gsap from 'gsap';
import { Observer } from 'gsap/Observer';
import { createWheelIntent, directionOf, keyDirection, normalizeWheel, type Direction } from './sectionIntent';
import { sectionScrollConfig as config } from './sectionScrollConfig';
import { pageHeight } from './sectionRegistry';
import { ignoredInput } from './sectionScrollDom';
import { bindStageMouse } from './sectionStageInput';
import { bindTouch } from './sectionTouchInput';

type Boundary = 'free' | 'claim' | 'stop';
export interface SectionInputActions {
  locked(): boolean;
  choreographed(): boolean;
  stageActive(stage: Element): boolean;
  boundary(direction: Direction, delta?: number): Boundary;
  advance(direction: Direction, wheel?: boolean): boolean;
  readStage(direction: Direction, distance: number): boolean;
  homeEnd(end: boolean): boolean;
  escape(): void;
  preview(delta: number): void;
  rebound(): void;
}

function bindWheel(actions: SectionInputActions) {
  const intent = createWheelIntent();
  const claimed = new WeakMap<WheelEvent, Boundary>();
  let timer: number | undefined;

  function gate(event: WheelEvent) {
    if (!event.deltaY || Math.abs(event.deltaY) <= Math.abs(event.deltaX) ||
      event.ctrlKey || event.metaKey || event.altKey) {
      intent.clear();
      actions.rebound();
      return;
    }

    const { delta, trackpad } = normalizeWheel(event, pageHeight());
    const now = performance.now();
    const direction = directionOf(delta);
    if (actions.locked()) {
      event.preventDefault();
      intent.discard(direction, now);
      return;
    }
    if (ignoredInput(event.target, direction)) {
      intent.clear();
      actions.rebound();
      return;
    }
    if (!event.cancelable) {
      intent.sample(delta, trackpad, performance.now(), false);
      return;
    }
    if (intent.suppresses(directionOf(delta), now)) {
      event.preventDefault();
      intent.sample(delta, trackpad, now, true);
      return;
    }
    const boundary = actions.boundary(directionOf(delta), delta);
    if (event.cancelable && boundary !== 'free') {
      event.preventDefault();
      claimed.set(event, boundary);
    } else {
      intent.sample(delta, trackpad, performance.now(), false);
      actions.rebound();
    }
  }

  function onWheel({ event }: Observer) {
    if (!(event instanceof WheelEvent)) {
      return;
    }
    const mode = claimed.get(event);
    if (!mode) {
      return;
    }
    const { delta, trackpad } = normalizeWheel(event, pageHeight());
    window.clearTimeout(timer);
    const direction = intent.sample(delta, trackpad, performance.now(), mode === 'claim');
    if (direction && actions.advance(direction, true)) {
      actions.rebound();
      return;
    }
    if (mode === 'claim') {
      actions.preview(delta);
      timer = window.setTimeout(() => {
        intent.clear();
        actions.rebound();
      }, config.quietMs);
    }
  }

  window.addEventListener('wheel', gate, { passive: false, capture: true });
  return {
    onWheel,
    settle: intent.settle,
    reset() {
      window.clearTimeout(timer);
      intent.clear();
    },
    dispose() {
      window.clearTimeout(timer);
      window.removeEventListener('wheel', gate, true);
    },
  };
}

function bindKeys(actions: SectionInputActions) {
  function keydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && !event.defaultPrevented &&
      !document.querySelector('#loader, header[data-open="true"]')) {
      actions.escape();
      return;
    }
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
      (event.shiftKey && event.key !== ' ')) {
      return;
    }
    const direction = keyDirection(event);
    const end = event.key === 'End';
    if (actions.choreographed() && event.key === 'Tab') {
      event.preventDefault();
      return;
    }
    if (ignoredInput(event.target, direction || 1)) {
      return;
    }
    if (actions.locked() && (direction || end || event.key === 'Home')) {
      event.preventDefault();
      return;
    }
    if (event.key === 'Home' || end) {
      if (!event.repeat && actions.homeEnd(end)) {
        event.preventDefault();
      }
      return;
    }
    if (!direction) {
      return;
    }
    const boundary = actions.boundary(direction);
    if (boundary === 'claim') {
      event.preventDefault();
      if (!event.repeat) {
        actions.advance(direction);
      }
    }
  }
  window.addEventListener('keydown', keydown);
  return () => window.removeEventListener('keydown', keydown);
}

export function bindSectionInput(actions: SectionInputActions) {
  const wheel = bindWheel(actions);
  const touch = bindTouch(actions);
  const mouse = bindStageMouse(actions);
  gsap.registerPlugin(Observer);
  const observer = Observer.create({
    target: window,
    capture: true,
    type: 'wheel,touch',
    debounce: false,
    preventDefault: false,
    onWheel: wheel.onWheel,
    onPress: touch.onPress,
    onRelease: touch.onRelease,
  });
  const unbindKeys = bindKeys(actions);
  return {
    settle: wheel.settle,
    interruptTouch() {
      touch.reset();
      mouse.reset();
    },
    reset() {
      wheel.reset();
      touch.reset();
      mouse.reset();
    },
    dispose() {
      observer.kill();
      wheel.dispose();
      touch.dispose();
      mouse.dispose();
      unbindKeys();
    },
  };
}
