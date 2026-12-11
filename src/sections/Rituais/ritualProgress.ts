import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const LAST_PHASE = 3;
const LAST_FRAME = 7;

interface RitualProgress {
  readonly root: HTMLElement;
  readonly sticky: HTMLElement;
  readonly ring: HTMLDivElement | null;
  readonly light: HTMLDivElement | null;
  readonly bar: HTMLElement | null;
  readonly onPhaseChange: (index: number) => void;
  readonly onMoonFrameChange: (frame: number) => void;
}

export function phaseAt(progress: number) {
  return Math.min(LAST_PHASE, Math.max(0, Math.round(progress * LAST_PHASE)));
}

export function ritualAnchorProgress(index: number) {
  return (index * 2) / LAST_FRAME;
}

function updateStyle(el: HTMLElement | null, property: 'opacity' | 'transform', value: string) {
  if (el && el.style[property] !== value) {
    el.style[property] = value;
  }
}

function nativeProgress(root: HTMLElement, sticky: HTMLElement) {
  const distance = root.offsetHeight - sticky.offsetHeight;
  return Math.min(1, Math.max(0, -root.getBoundingClientRect().top / Math.max(1, distance)));
}

function bindProgressUpdates(
  root: HTMLElement,
  sticky: HTMLElement,
  motion: MediaQueryList,
  update: (state: { progress: number }) => void,
) {
  function updateNative() {
    if (motion.matches) {
      update({ progress: nativeProgress(root, sticky) });
    }
  }

  function syncAnchors() {
    const scrollPadding = Number.parseFloat(
      getComputedStyle(document.documentElement).scrollPaddingTop,
    );
    root.style.setProperty('--ritual-anchor-offset', (scrollPadding || 0) + 'px');
  }

  function updateAnimated(state: { progress: number }) {
    if (!motion.matches) {
      update(state);
    }
  }

  const trigger = ScrollTrigger.create({
    trigger: root,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: updateAnimated,
    onRefresh(self) {
      syncAnchors();
      updateAnimated(self);
      updateNative();
    },
  });

  function syncMotion() {
    updateAnimated(trigger);
    updateNative();
  }

  syncAnchors();
  syncMotion();
  motion.addEventListener('change', syncMotion);
  window.addEventListener('scroll', updateNative, { passive: true });
  window.addEventListener('resize', updateNative);
  return () => {
    motion.removeEventListener('change', syncMotion);
    window.removeEventListener('scroll', updateNative);
    window.removeEventListener('resize', updateNative);
    trigger.kill();
  };
}

export function bindRitualProgress({
  root,
  sticky,
  ring,
  light,
  bar,
  onPhaseChange,
  onMoonFrameChange,
}: RitualProgress) {
  gsap.registerPlugin(ScrollTrigger);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let previousIndex = 0;
  let previousFrame = 0;
  let previousVisual: number | undefined;

  function update({ progress }: { progress: number }) {
    const cycle = Math.min(1, progress / ritualAnchorProgress(LAST_PHASE));
    const index = phaseAt(cycle);
    let frame = Math.round(progress * LAST_FRAME);
    let visual = cycle;
    if (motion.matches) {
      frame = index * 2;
      visual = index / LAST_PHASE;
    }

    if (visual !== previousVisual) {
      const phase = visual * 0.75 + 0.012;
      const illumination = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);
      updateStyle(ring, 'transform', 'rotate(' + (-visual * 270).toFixed(3) + 'deg)');
      updateStyle(light, 'opacity', (0.28 + 0.42 * illumination).toFixed(3));
      updateStyle(bar, 'transform', 'scaleX(' + visual.toFixed(4) + ')');
      previousVisual = visual;
    }

    if (frame !== previousFrame) {
      previousFrame = frame;
      onMoonFrameChange(frame);
    }

    if (index !== previousIndex) {
      previousIndex = index;
      onPhaseChange(index);
    }
  }

  return bindProgressUpdates(root, sticky, motion, update);
}
