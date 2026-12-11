import type Lenis from 'lenis';
import gsap from 'gsap';
import { directionOf } from './sectionIntent';
import { ignoredInput } from './sectionScrollDom';
import type { SectionScrollDriver } from './sectionNavigation';
import { sectionScrollConfig as config } from './sectionScrollConfig';

export function sectionVirtualScroll({ event, deltaX, deltaY }: { event: Event; deltaX: number; deltaY: number }) {
  return !event.defaultPrevented && Math.abs(deltaY) > Math.abs(deltaX) &&
    !ignoredInput(event.target, directionOf(deltaY), event.type === 'wheel' && 'wheel' || 'direct');
}

export function createSectionLenisDriver(lenis: Lenis): SectionScrollDriver {
  let unsubscribe: (() => void) | undefined;
  function detach() {
    unsubscribe?.();
    unsubscribe = undefined;
  }
  return {
    projectedScroll: () => lenis.targetScroll,
    lock() {
      detach();
      lenis.stop();
      return () => lenis.start();
    },
    scroll(top, instant, complete, progress) {
      detach();
      const origin = window.scrollY;
      const distance = top - origin;
      if (progress && Math.abs(distance) > 0.5 && !instant) {
        unsubscribe = lenis.on('scroll', () => {
          progress(Math.min(1, Math.max(0, (window.scrollY - origin) / distance)));
        });
      }
      lenis.scrollTo(top, {
        immediate: instant,
        force: true,
        lock: !instant,
        duration: config.transitionMs / 1000,
        easing: gsap.parseEase(config.transitionEase),
        onComplete() {
          detach();
          progress?.(1);
          complete?.();
        },
      });
    },
    cancel() {
      detach();
      lenis.stop();
      lenis.start();
    },
  };
}
