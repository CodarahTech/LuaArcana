import gsap from 'gsap';
import { sectionScrollConfig as config } from './sectionScrollConfig';

export function createSectionRebound() {
  let element: HTMLElement | undefined;
  let tween: gsap.core.Tween | undefined;
  const offset = '--section-rebound-y';

  function clear() {
    tween?.kill();
    element?.style.removeProperty(offset);
    element?.removeAttribute('data-section-rebound');
    element = undefined;
  }

  return {
    clear,
    preview(layer: HTMLElement | undefined, delta: number) {
      if (!layer) {
        return;
      }
      if (layer !== element) {
        clear();
        element = layer;
      }
      tween?.kill();
      const next = Math.max(-config.reboundPx, Math.min(config.reboundPx, -delta / 5));
      layer.setAttribute('data-section-rebound', '');
      layer.style.setProperty(offset, next + 'px');
    },
    returnToRest() {
      if (element && !tween?.isActive()) {
        tween = gsap.to(element, {
          [offset]: '0px',
          duration: config.reboundMs / 1000,
          ease: config.reboundEase,
          onComplete: clear,
        });
      }
    },
  };
}
