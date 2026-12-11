import type { Observer } from 'gsap/Observer';
import type { SectionInputActions } from './sectionInput';
import { directionOf, swipeDirection, type Point } from './sectionIntent';
import { sectionScrollConfig as config } from './sectionScrollConfig';
import { ignoredInput } from './sectionScrollDom';
import { dragStage, releaseStage } from './sectionStageInput';

function verticalTravel(start: Point, tip: Touch, target: EventTarget | null) {
  const delta = start.y - tip.clientY;
  if (!delta || Math.abs(delta) < Math.abs(start.x - tip.clientX) * config.verticalRatio ||
    ignoredInput(target, directionOf(delta))) {
    return 0;
  }
  return delta;
}

function isTouchPress(event: Event) {
  return !event.type.startsWith('mouse') &&
    (!(event instanceof PointerEvent) || event.pointerType === 'touch') &&
    (!(event instanceof TouchEvent) || event.touches.length === 1);
}

export function bindTouch(actions: SectionInputActions) {
  let start: Point | undefined;
  let latest: Point | undefined;
  let samples: Point[] = [];
  let target: EventTarget | null = null;
  let claimed = false;
  let staged = false;

  function reset() {
    start = undefined;
    latest = undefined;
    samples = [];
    claimed = false;
    staged = false;
  }

  function onPress({ event, x, y }: Observer) {
    reset();
    if (actions.locked() || !isTouchPress(event) || x === undefined || y === undefined) {
      return;
    }
    const first = { x, y, time: performance.now() };
    start = first;
    target = event.target;
    const stage = dragStage(target);
    staged = !!stage?.closest('[data-section-steps]') && actions.stageActive(stage);
    samples = [first];
  }

  function gate(event: TouchEvent) {
    if (actions.locked() && event.touches.length === 1) {
      event.preventDefault();
      reset();
      return;
    }
    const tip = event.touches[0];
    if (!start || !tip || event.touches.length !== 1 || !event.cancelable) {
      reset();
      return;
    }
    const delta = verticalTravel(start, tip, target);
    if (staged) {
      if (delta) { event.preventDefault(); }
      return;
    }
    if (!delta || actions.boundary(directionOf(delta)) !== 'claim') {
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
    const tip = event instanceof TouchEvent && event.changedTouches[0];
    if (staged && start && tip && event.type === 'touchend') {
      releaseStage(actions, start, { x: tip.clientX, y: tip.clientY, time: performance.now() }, target);
    } else if (claimed && start && latest && !event.type.endsWith('cancel')) {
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
