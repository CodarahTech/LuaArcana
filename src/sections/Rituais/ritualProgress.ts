import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { phasePath } from '../../components/MoonPhase/moonPhasePath';

const LAST_PHASE = 3;
export const INITIAL_MOON_PHASE = 0.012;

interface RitualProgress {
  readonly root: HTMLElement;
  readonly ring: HTMLDivElement | null;
  readonly moonPath: SVGPathElement | null;
  readonly light: HTMLDivElement | null;
  readonly bar: HTMLElement | null;
  readonly onPhaseChange: (index: number) => void;
}

export function phaseAt(progress: number) {
  return Math.min(LAST_PHASE, Math.max(0, Math.round(progress * LAST_PHASE)));
}

function updateAttribute(el: SVGPathElement | null, path: string) {
  if (el && el.getAttribute('d') !== path) {
    el.setAttribute('d', path);
  }
}

function updateStyle(el: HTMLElement | null, property: 'opacity' | 'transform', value: string) {
  if (el && el.style[property] !== value) {
    el.style[property] = value;
  }
}

export function bindRitualProgress({
  root,
  ring,
  moonPath,
  light,
  bar,
  onPhaseChange,
}: RitualProgress) {
  gsap.registerPlugin(ScrollTrigger);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let previousIndex = 0;
  let previousVisual: number | undefined;

  function update({ progress }: { progress: number }) {
    const index = phaseAt(progress);
    let visual = progress;
    if (motion.matches) {
      visual = index / LAST_PHASE;
    }

    if (visual !== previousVisual) {
      const phase = visual * 0.75 + INITIAL_MOON_PHASE;
      const illumination = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);
      updateAttribute(moonPath, phasePath(150, 150, 118, phase));
      updateStyle(ring, 'transform', 'rotate(' + (-visual * 270).toFixed(3) + 'deg)');
      updateStyle(light, 'opacity', (0.28 + 0.42 * illumination).toFixed(3));
      updateStyle(bar, 'transform', 'scaleX(' + visual.toFixed(4) + ')');
      previousVisual = visual;
    }

    if (index !== previousIndex) {
      previousIndex = index;
      onPhaseChange(index);
    }
  }

  function syncAnchors() {
    const scrollPadding = Number.parseFloat(
      getComputedStyle(document.documentElement).scrollPaddingTop,
    );
    root.style.setProperty('--ritual-anchor-offset', (scrollPadding || 0) + 'px');
  }

  const trigger = ScrollTrigger.create({
    trigger: root,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: update,
    onRefresh(self) {
      syncAnchors();
      update(self);
    },
  });
  function onMotionChange() {
    previousVisual = undefined;
    update(trigger);
  }
  motion.addEventListener('change', onMotionChange);
  syncAnchors();
  update(trigger);
  return () => {
    motion.removeEventListener('change', onMotionChange);
    trigger.kill();
  };
}
