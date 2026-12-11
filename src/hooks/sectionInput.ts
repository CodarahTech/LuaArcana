import gsap from 'gsap';
import { Observer } from 'gsap/Observer';
import { createWheelIntent, directionOf, keyDirection, normalizeWheel, swipeDirection, type Direction, type Point } from './sectionIntent';
import { sectionScrollConfig as config } from './sectionScrollConfig';
import { pageHeight } from './sectionRegistry';
import { ignoredInput } from './sectionScrollDom';

type Boundary = 'free' | 'claim' | 'stop';
export interface SectionInputActions {
  boundary(direction: Direction, delta?: number): Boundary;
  advance(direction: Direction, wheel?: boolean): boolean;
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
      event.ctrlKey || event.metaKey || event.altKey || ignoredInput(event.target, directionOf(event.deltaY))) {
      intent.clear();
      actions.rebound();
      return;
    }

    const { delta, trackpad } = normalizeWheel(event, pageHeight());
    if (!event.cancelable) {
      intent.sample(delta, trackpad, performance.now(), false);
      return;
    }
    const now = performance.now();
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

function bindTouch(actions: SectionInputActions) {
  let start: Point | undefined;
  let latest: Point | undefined;
  let samples: Point[] = [];
  let target: EventTarget | null = null;
  let claimed = false;

  function reset() {
    start = undefined;
    latest = undefined;
    samples = [];
    claimed = false;
  }

  function onPress({ event, x, y }: Observer) {
    reset();
    if (event.type.startsWith('mouse') || (event instanceof PointerEvent && event.pointerType !== 'touch')) {
      return;
    }
    if (event instanceof TouchEvent && event.touches.length !== 1) {
      return;
    }
    if (x === undefined || y === undefined) {
      return;
    }
    const first = { x, y, time: performance.now() };
    start = first;
    target = event.target;
    samples = [first];
  }

  function gate(event: TouchEvent) {
    const tip = event.touches[0];
    if (!start || !tip || event.touches.length !== 1 || !event.cancelable) {
      reset();
      return;
    }
    const delta = start.y - tip.clientY;
    if (Math.abs(delta) < Math.abs(start.x - tip.clientX) * config.verticalRatio ||
      ignoredInput(target, directionOf(delta)) || actions.boundary(directionOf(delta)) !== 'claim') {
      reset();
      return;
    }
    event.preventDefault();
    claimed = true;
    latest = { x: tip.clientX, y: tip.clientY, time: performance.now() };
    samples.push(latest);
    samples = samples.filter((point) => latest && latest.time - point.time <= config.touchVelocityMs);
    actions.preview(delta);
  }

  function onRelease({ event }: Observer) {
    if (claimed && start && latest && !event.type.endsWith('cancel')) {
      const end = { ...latest, time: performance.now() };
      const recent = samples.find((point) => end.time - point.time <= config.touchVelocityMs);
      if (recent) {
        const direction = swipeDirection(start, recent, end);
        if (direction) {
          actions.advance(direction);
        }
      }
    }
    reset();
    actions.rebound();
  }

  window.addEventListener('touchmove', gate, { passive: false, capture: true });
  return {
    onPress,
    onRelease,
    reset,
    dispose() { window.removeEventListener('touchmove', gate, true); },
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
    if (ignoredInput(event.target, direction || 1)) {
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
    reset() {
      wheel.reset();
      touch.reset();
    },
    dispose() {
      observer.kill();
      wheel.dispose();
      touch.dispose();
      unbindKeys();
    },
  };
}
