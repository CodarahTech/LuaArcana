import gsap from 'gsap';
import type { SectionScrollDriver } from './sectionNavigation';
import type { Choreography, SectionBounds, Transition } from './sectionRegistry';
import { sectionScrollConfig as config } from './sectionScrollConfig';

export function resolveChoreography(source: SectionBounds, target: SectionBounds, transition: Transition) {
  const exit = source.adapter?.createExitTimeline?.(transition);
  if (exit) {
    return { choreography: exit, reverse: false };
  }
  if (transition.direction < 0) {
    const entrance = target.adapter?.createExitTimeline?.(transition);
    if (entrance) {
      return { choreography: entrance, reverse: true };
    }
  }
  return undefined;
}

export function runChoreography(
  { timeline, scrollStart }: Choreography, reverse: boolean, destination: () => number, driver: SectionScrollDriver,
  complete: () => void, abort: () => void,
) {
  const origin = window.scrollY;
  const start = performance.now();
  const hold = Number.isFinite(scrollStart) && Math.max(0, Math.min(0.999, scrollStart)) || 0;
  const ease = gsap.parseEase(config.choreographyEase);
  const release = driver.lock?.();
  let frame = 0;
  let running = true;

  function stop(completed: boolean) {
    if (!running) {
      return;
    }
    running = false;
    cancelAnimationFrame(frame);
    try {
      if (!completed) {
        timeline.progress(Number(reverse), false);
        window.scrollTo({ top: origin, behavior: 'instant' });
      }
    } finally {
      try {
        timeline.kill();
      } finally {
        release?.();
      }
    }
  }

  function paint(progress: number) {
    let canonical = progress;
    if (reverse) {
      canonical = 1 - progress;
    }
    const scroll = ease(Math.max(0, (canonical - hold) / (1 - hold)));
    timeline.progress(canonical, false);
    const top = origin + (destination() - origin) * Math.abs(scroll - Number(reverse));
    window.scrollTo({ top, behavior: 'instant' });
  }

  function tick(now: number) {
    const progress = Math.max(0, Math.min(1, (now - start) / config.choreographyMs));
    try {
      paint(progress);
      if (running && progress < 1) {
        frame = requestAnimationFrame(tick);
        return;
      }
      if (running) {
        stop(true);
        complete();
      }
    } catch (error) {
      try {
        stop(false);
      } finally {
        abort();
      }
      throw error;
    }
  }

  try {
    timeline.pause().progress(Number(reverse), false);
    frame = requestAnimationFrame(tick);
  } catch (error) {
    try {
      stop(false);
    } finally {
      abort();
    }
    throw error;
  }
  return () => stop(false);
}
