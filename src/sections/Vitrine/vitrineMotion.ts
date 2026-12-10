import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { attachHoverPuff } from './puff';

export interface VitrineMotionOptions {
  readonly root: HTMLElement;
  readonly hoverClass: string;
  readonly watermarks: readonly string[];
  readonly onActiveChange: (nextIndex: number, prevIndex: number) => void;
  readonly onWatermarkChange: (text: string) => void;
  readonly onExitComplete: (exitedIndex: number) => void;
}

interface StageDom {
  readonly root: HTMLElement;
  readonly sticky: HTMLElement | null;
  readonly stage: HTMLElement | null;
  readonly puffCanvas: HTMLCanvasElement | null;
  readonly selectEl: HTMLSelectElement | null;
  readonly wordEl: HTMLElement | null;
  readonly items: readonly HTMLElement[];
  readonly floats: readonly HTMLElement[];
  readonly arts: readonly HTMLElement[];
  readonly names: readonly HTMLElement[];
  readonly details: readonly HTMLElement[];
}

function queryStageDom(root: HTMLElement): StageDom {
  return {
    root,
    sticky: root.querySelector<HTMLElement>('[data-vt-sticky]'),
    stage: root.querySelector<HTMLElement>('[data-vt-stage]'),
    puffCanvas: root.querySelector<HTMLCanvasElement>('[data-vt-puff]'),
    selectEl: root.querySelector<HTMLSelectElement>('[data-vt-select]'),
    wordEl: root.querySelector<HTMLElement>('[data-vt-word]'),
    items: Array.from(root.querySelectorAll<HTMLElement>('[data-vt-item]')),
    floats: Array.from(root.querySelectorAll<HTMLElement>('[data-vt-float]')),
    arts: Array.from(root.querySelectorAll<HTMLElement>('[data-vt-art]')),
    names: Array.from(root.querySelectorAll<HTMLElement>('[data-vt-name]')),
    details: Array.from(root.querySelectorAll<HTMLElement>('[data-vt-detail]')),
  };
}

function duration(reduced: boolean, seconds: number): number {
  if (reduced) {
    return 0;
  }
  return seconds;
}

function initStageElements(dom: StageDom): void {
  for (let i = 0; i < dom.floats.length; i += 1) {
    const floatEl = dom.floats[i];
    if (floatEl) {
      gsap.set(floatEl, { rotate: -16 + (i % 3) * 6 });
    }
  }
  gsap.set(dom.items, { autoAlpha: 0, xPercent: 60, rotate: 30, scale: 0.7 });
  gsap.set(dom.names, { autoAlpha: 0, yPercent: 40 });
  gsap.set(dom.details, { autoAlpha: 0 });
  for (const detail of dom.details) {
    detail.inert = true;
  }
}

function animateExit(
  dom: StageDom,
  prevIndex: number,
  dir: number,
  reduced: boolean,
  onExitComplete: (exitedIndex: number) => void,
): void {
  const prevDetail = dom.details[prevIndex];
  if (prevDetail && prevDetail.contains(document.activeElement)) {
    dom.selectEl?.focus({ preventScroll: true });
  }
  if (prevDetail) {
    prevDetail.inert = true;
    gsap.to(prevDetail, { autoAlpha: 0, duration: duration(reduced, 0.2), overwrite: true });
  }
  const prevItem = dom.items[prevIndex];
  if (prevItem) {
    gsap.to(prevItem, {
      xPercent: -70 * dir, yPercent: -10, rotate: -40 * dir, scale: 0.7, autoAlpha: 0,
      duration: duration(reduced, 0.55), ease: 'expo.inOut', overwrite: true,
      onComplete: () => onExitComplete(prevIndex),
    });
  }
  const prevName = dom.names[prevIndex];
  if (prevName) {
    gsap.to(prevName, { yPercent: -32 * dir, autoAlpha: 0, duration: duration(reduced, 0.16), ease: 'power2.in', overwrite: true });
  }
}

function animateEnter(dom: StageDom, nextIndex: number, dir: number, reduced: boolean): void {
  const nextItem = dom.items[nextIndex];
  if (nextItem) {
    gsap.fromTo(
      nextItem,
      { xPercent: 70 * dir, yPercent: 10, rotate: 40 * dir, scale: 0.7, autoAlpha: 0 },
      { xPercent: 0, yPercent: 0, rotate: 0, scale: 1, autoAlpha: 1, duration: duration(reduced, 0.65), ease: 'expo.inOut', overwrite: true },
    );
  }
  const nextName = dom.names[nextIndex];
  if (nextName) {
    gsap.fromTo(
      nextName,
      { yPercent: 32 * dir, autoAlpha: 0 },
      { yPercent: 0, autoAlpha: 1, delay: duration(reduced, 0.16), duration: duration(reduced, 0.38), ease: 'expo.out', overwrite: true },
    );
  }
  const nextDetail = dom.details[nextIndex];
  if (nextDetail) {
    nextDetail.inert = false;
    gsap.to(nextDetail, { autoAlpha: 1, duration: duration(reduced, 0.25), overwrite: true });
  }
}

function swapWatermark(
  wordEl: HTMLElement | null,
  text: string,
  dir: number,
  reduced: boolean,
  hasPrev: boolean,
  onWatermarkChange: (text: string) => void,
): void {
  if (!wordEl || reduced || !hasPrev) {
    onWatermarkChange(text);
    return;
  }
  gsap.to(wordEl, {
    yPercent: -30 * dir,
    autoAlpha: 0,
    duration: 0.25,
    ease: 'power2.in',
    overwrite: true,
    onComplete: () => {
      onWatermarkChange(text);
      gsap.fromTo(
        wordEl,
        { yPercent: 30 * dir, autoAlpha: 0 },
        { yPercent: 0, autoAlpha: 1, duration: 0.5, ease: 'expo.out', overwrite: true },
      );
    },
  });
}

function collectKillTargets(dom: StageDom): Array<HTMLElement> {
  const targets = [...dom.items, ...dom.names, ...dom.details, ...dom.floats];
  if (dom.sticky) {
    targets.push(dom.sticky);
  }
  if (dom.wordEl) {
    targets.push(dom.wordEl);
  }
  return targets;
}

function bindUnpinFade(dom: StageDom, reducedQuery: MediaQueryList): ScrollTrigger | null {
  const sticky = dom.sticky;
  if (!sticky) {
    return null;
  }
  if (reducedQuery.matches) {
    return ScrollTrigger.create({
      trigger: dom.root,
      start: 'bottom bottom',
      end: 'bottom 45%',
      onUpdate: (self) => {
        if (self.progress > 0.05) {
          gsap.set(sticky, { autoAlpha: 0 });
        } else {
          gsap.set(sticky, { autoAlpha: 1 });
        }
      },
    });
  }
  const tween = gsap.fromTo(
    sticky,
    { autoAlpha: 1 },
    { autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: dom.root, start: 'bottom bottom', end: 'bottom 45%', scrub: true } },
  );
  return tween.scrollTrigger ?? null;
}

export function bindVitrineMotion(options: VitrineMotionOptions): () => void {
  const dom = queryStageDom(options.root);
  const count = dom.items.length;
  if (count === 0 || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  gsap.registerPlugin(ScrollTrigger);
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current = -1;
  let currentWatermark = options.watermarks[0] ?? '';
  let floatingTween: gsap.core.Tween | null = null;
  initStageElements(dom);

  function updateFloat(active: boolean) {
    floatingTween?.revert();
    floatingTween = null;
    const floatTarget = dom.floats[current];
    if (active && !reducedQuery.matches && floatTarget) {
      floatingTween = gsap.to(floatTarget, { y: -14, rotate: '+=4', duration: 2.8, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    }
  }

  function go(index: number, active: boolean) {
    if (index === current || index < 0 || index >= count) {
      return;
    }
    let dir = -1;
    if (index > current) {
      dir = 1;
    }
    const prev = current;
    current = index;
    options.onActiveChange(index, prev);
    updateFloat(active);
    const nextWatermark = options.watermarks[index] ?? '';
    if (nextWatermark !== currentWatermark) {
      currentWatermark = nextWatermark;
      swapWatermark(dom.wordEl, nextWatermark, dir, reducedQuery.matches, prev >= 0, options.onWatermarkChange);
    }
    if (prev >= 0) {
      animateExit(dom, prev, dir, reducedQuery.matches, options.onExitComplete);
    }
    animateEnter(dom, index, dir, reducedQuery.matches);
  }

  const trigger = ScrollTrigger.create({
    trigger: dom.root,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => go(Math.min(count - 1, Math.floor(self.progress * count)), self.isActive),
    onToggle: (self) => updateFloat(self.isActive),
  });
  const unpinTrigger = bindUnpinFade(dom, reducedQuery);
  go(Math.min(count - 1, Math.floor(trigger.progress * count)), trigger.isActive);
  const stopPuff = attachHoverPuff({ ...dom, hoverClass: options.hoverClass, isReduced: () => reducedQuery.matches, getCurrent: () => current });
  const onReducedChange = () => updateFloat(trigger.isActive);
  reducedQuery.addEventListener('change', onReducedChange);

  return () => {
    reducedQuery.removeEventListener('change', onReducedChange);
    stopPuff();
    floatingTween?.revert();
    unpinTrigger?.kill();
    trigger.kill();
    gsap.killTweensOf(collectKillTargets(dom));
  };
}
