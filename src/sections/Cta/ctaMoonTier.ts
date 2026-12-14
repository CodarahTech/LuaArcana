import { useLayoutEffect, type RefObject } from 'react';
import { useQuality, type Quality } from '../../app/quality';

const MOON_SWEEP_END = 0.9;
// The settled disk radius is 38% of the moon width and its center sits 4% lower.
const CENTERED_DISK_RADIUS = 0.34;

function syncMoonSize(sticky: HTMLDivElement, title: HTMLHeadingElement): void {
  const stage = sticky.getBoundingClientRect();
  const heading = title.getBoundingClientRect();
  const centerX = stage.left + stage.width / 2;
  const centerY = stage.top + stage.height / 2;
  let safeRadius = 0;
  for (const word of title.querySelectorAll('span')) {
    const left = heading.left + word.offsetLeft;
    const top = heading.top + word.offsetTop;
    const x = Math.max(Math.abs(left - centerX), Math.abs(left + word.offsetWidth - centerX));
    const y = Math.max(
      Math.abs(top - word.offsetHeight * 0.16 - centerY),
      Math.abs(top + word.offsetHeight - centerY),
    );
    safeRadius = Math.max(safeRadius, Math.hypot(x, y));
  }
  sticky.style.setProperty(
    '--cta-moon-min-size',
    String(Math.ceil((safeRadius + 8) / CENTERED_DISK_RADIUS)) + 'px',
  );
}

export function useCtaMoonTier(
  ctaRef: RefObject<HTMLElement | null>,
  stickyRef: RefObject<HTMLDivElement | null>,
  titleRef: RefObject<HTMLHeadingElement | null>,
): Quality {
  const quality = useQuality();
  useLayoutEffect(() => {
    const section = ctaRef.current;
    const sticky = stickyRef.current;
    const title = titleRef.current;
    if (!section || !sticky || !title) {
      return;
    }
    let latched = false;
    let frame: number | undefined;
    let previousFraction: number | undefined;
    const clearReveal = () => section.removeAttribute('data-cta-reveal');
    const update = () => {
      frame = undefined;
      if (latched) {
        return;
      }
      const viewportHeight = Math.max(sticky.offsetHeight, window.innerHeight);
      const distance = Math.max(1, section.offsetHeight - viewportHeight) * MOON_SWEEP_END;
      const fraction = Math.max(0, Math.min(1, -section.getBoundingClientRect().top / distance));
      if (fraction === previousFraction) {
        return;
      }
      previousFraction = fraction;
      const sweeping = fraction < 1;
      if (!sweeping) {
        latched = true;
        window.removeEventListener('scroll', schedule);
        section.style.setProperty('--cta-reading', '1');
        const wasSweeping = section.hasAttribute('data-cta-sweeping');
        section.removeAttribute('data-cta-sweeping');
        if (wasSweeping && !section.matches(':focus-within')) {
          section.setAttribute('data-cta-reveal', '');
        }
        return;
      }
      section.style.setProperty('--cta-reading', String(fraction));
      section.setAttribute('data-cta-sweeping', '');
      clearReveal();
    };
    const schedule = () => {
      if (!latched && frame === undefined) {
        frame = window.requestAnimationFrame(update);
      }
    };
    const syncSize = () => {
      syncMoonSize(sticky, title);
      if (frame !== undefined) {
        window.cancelAnimationFrame(frame);
      }
      update();
    };
    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(syncSize);
      observer.observe(sticky);
      observer.observe(title);
    }
    section.addEventListener('focusin', clearReveal);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', syncSize);
    syncSize();
    return () => {
      observer?.disconnect();
      section.removeEventListener('focusin', clearReveal);
      if (frame !== undefined) {
        window.cancelAnimationFrame(frame);
      }
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', syncSize);
    };
  }, [ctaRef, stickyRef, titleRef]);
  return quality;
}
