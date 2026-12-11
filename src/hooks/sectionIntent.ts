import { sectionScrollConfig as config } from './sectionScrollConfig';

export type Direction = -1 | 1;
export type Point = { x: number; y: number; time: number };

export function directionOf(delta: number): Direction {
  if (delta < 0) {
    return -1;
  }
  return 1;
}

export function normalizeWheel(event: WheelEvent, pageHeight: number) {
  let scale = 1;
  if (event.deltaMode === 1) {
    scale = config.linePx;
  } else if (event.deltaMode === 2) {
    scale = pageHeight;
  }
  return { delta: event.deltaY * scale, trackpad: event.deltaMode === 0 &&
    (Math.abs(event.deltaY) < config.trackpadSamplePx || !Number.isInteger(event.deltaY)) };
}

export function createWheelIntent() {
  let start = 0;
  let last = -Infinity;
  let total = 0;
  let samples = 0;
  let trackpad = false;
  let passedThrough = false;
  let cooldownUntil = -Infinity;
  let tail: Direction | undefined;
  let lastMagnitude = 0;

  function clear() {
    total = 0;
    samples = 0;
    trackpad = false;
  }

  return {
    clear,
    discard(delta: number, now: number) {
      clear();
      tail = directionOf(delta);
      lastMagnitude = Math.abs(delta);
      last = now;
    },
    settle(direction: Direction, now: number) {
      clear();
      tail = direction;
      last = now;
      cooldownUntil = now + config.cooldownMs;
    },
    suppresses(delta: number, now: number, fine = false) {
      const gap = now - last;
      const decaying = fine && gap < config.trackpadWindowMs && Math.abs(delta) <= lastMagnitude;
      return now < cooldownUntil || (tail === directionOf(delta) && (gap < config.quietMs || decaying));
    },
    continueTail(delta: number, now: number) {
      if (tail === directionOf(delta)) {
        lastMagnitude = Math.abs(delta);
        last = now;
      }
    },
    sample(delta: number, fine: boolean, now: number, claimed: boolean) {
      const direction = directionOf(delta);
      const quiet = now - last >= config.quietMs;
      last = now;
      lastMagnitude = Math.abs(delta);
      if (quiet) {
        clear();
        passedThrough = false;
        tail = undefined;
      }
      if (!claimed) {
        passedThrough = true;
        clear();
        return 0;
      }
      if (passedThrough || now < cooldownUntil || tail === direction) {
        return 0;
      }

      const fineBurst = trackpad || fine;
      let windowMs: number = config.wheelWindowMs;
      if (fineBurst) {
        windowMs = config.trackpadWindowMs;
      }
      if (!total || direction !== directionOf(total) || now - start > windowMs) {
        clear();
        start = now;
      }
      trackpad ||= fine;
      total += delta;
      samples += 1;
      if (trackpad && samples >= config.trackpadSamples && Math.abs(total) >= config.trackpadPx) {
        return direction;
      }
      if (!trackpad && Math.abs(total) >= config.wheelPx) {
        return direction;
      }
      return 0;
    },
  };
}

export function swipeDirection(start: Point, recent: Point, end: Point): Direction | 0 {
  const travel = start.y - end.y;
  const trailing = recent.y - end.y;
  const velocity = trailing / Math.max(1, end.time - recent.time);
  if (Math.abs(travel) < config.touchPx || Math.abs(travel) < Math.abs(start.x - end.x) * config.verticalRatio ||
    Math.abs(velocity) < config.touchPxPerMs || directionOf(velocity) !== directionOf(travel)) {
    return 0;
  }
  return directionOf(travel);
}

export function stageDirection(start: Point, end: Point): Direction | 0 {
  const travel = start.y - end.y;
  if (Math.abs(travel) < config.stageTouchPx || Math.abs(travel) < Math.abs(start.x - end.x) * config.verticalRatio) {
    return 0;
  }
  return directionOf(travel);
}

export function keyDirection(event: KeyboardEvent): Direction | 0 {
  if (event.key === 'PageUp' || event.key === 'ArrowUp' || (event.key === ' ' && event.shiftKey)) {
    return -1;
  }
  if (event.key === 'PageDown' || event.key === 'ArrowDown' || event.key === ' ') {
    return 1;
  }
  return 0;
}
