import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { getQuality, subscribeQuality, type Quality } from '../app/quality';

export { gsap, Lenis, ScrollTrigger, SplitText };

let activeLenis: Lenis | null = null;

export function getLenis(): Lenis | null {
  return activeLenis;
}

function initReveals(root: HTMLElement): void {
  const elements = gsap.utils.toArray<HTMLElement>('[data-reveal]', root);
  for (const el of elements) {
    const type = el.dataset.reveal;
    if (type === 'fade') {
      gsap.from(el, {
        autoAlpha: 0,
        y: 24,
        duration: 1.2,
        ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      });
      continue;
    }
    let splitType: 'lines' | 'words,lines' = 'lines';
    let stagger = 0.1;
    if (type === 'words') {
      splitType = 'words,lines';
      stagger = 0.04;
    }
    SplitText.create(el, {
      type: splitType,
      mask: 'lines',
      linesClass: 'split-line',
      onSplit(self) {
        let targets: Element[] = self.lines;
        if (type === 'words') {
          targets = self.words;
        }
        if (targets.length === 0) {
          return gsap.from(el, {
            autoAlpha: 0,
            y: 24,
            duration: 1.2,
            ease: 'expo.out',
            scrollTrigger: { trigger: el, start: 'top 88%', once: true },
          });
        }
        return gsap.from(targets, {
          yPercent: 115,
          rotate: 2,
          duration: 1.4,
          ease: 'expo.out',
          stagger,
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        });
      },
    });
  }
}

function initCounters(root: HTMLElement): () => void {
  const elements = gsap.utils.toArray<HTMLElement>('[data-count-to]', root);
  const restores: Array<() => void> = [];

  for (const el of elements) {
    const rawTarget = Number.parseFloat(el.dataset.countTo ?? '0');
    let targetValue = 0;
    if (!Number.isNaN(rawTarget)) {
      targetValue = rawTarget;
    }
    const suffix = el.dataset.suffix ?? '';
    const originalText = el.textContent ?? `${targetValue}${suffix}`;
    const counter = { value: 0 };

    gsap.to(counter, {
      value: targetValue,
      duration: 2.2,
      ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 85%', once: true },
      onStart() {
        el.textContent = `0${suffix}`;
      },
      onUpdate() {
        el.textContent = `${Math.round(counter.value)}${suffix}`;
      },
    });

    restores.push(() => {
      el.textContent = originalText;
    });
  }

  return () => {
    for (const restore of restores) {
      restore();
    }
  };
}

function initEclipses(root: HTMLElement, quality: Quality): void {
  const elements = gsap.utils.toArray<HTMLElement>('[data-eclipse]', root);
  for (const el of elements) {
    if (quality === 'medio') {
      gsap.fromTo(
        el,
        { opacity: 0.45 },
        {
          opacity: 1,
          ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 65%', scrub: true },
        },
      );
      continue;
    }
    const mode = el.dataset.eclipse || 'circle';
    if (mode === 'phase') {
      gsap.fromTo(
        el,
        { clipPath: 'ellipse(0% 70% at 100% 50%)' },
        {
          clipPath: 'ellipse(150% 150% at 50% 50%)',
          ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 10%', scrub: true },
        },
      );
    } else {
      gsap.fromTo(
        el,
        { clipPath: 'circle(8% at 50% 60%)' },
        {
          clipPath: 'circle(110% at 50% 50%)',
          ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 5%', scrub: true },
        },
      );
    }
  }
}

function initMagnetic(scope: Document | HTMLElement): () => void {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    return () => {};
  }
  const cleanups: Array<() => void> = [];
  const elements = Array.from(scope.querySelectorAll<HTMLElement>('[data-magnetic]'));

  for (const el of elements) {
    const parsed = Number.parseFloat(el.dataset.magnetic ?? '');
    let strength = 0.35;
    if (!Number.isNaN(parsed) && parsed > 0) {
      strength = parsed;
    }
    const qx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' });
    const qy = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' });

    const onMove = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        return;
      }
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      qx(dx * strength);
      qy(dy * strength);
      el.style.setProperty('--hx', `${((event.clientX - rect.left) / rect.width) * 100}%`);
      el.style.setProperty('--hy', `${((event.clientY - rect.top) / rect.height) * 100}%`);
    };

    const onLeave = () => {
      gsap.to(el, { x: 0, y: 0, duration: 1.1, ease: 'elastic.out(1, 0.35)' });
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    cleanups.push(() => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      gsap.killTweensOf(el);
      gsap.set(el, { clearProps: 'transform' });
      el.style.removeProperty('--hx');
      el.style.removeProperty('--hy');
    });
  }

  return () => {
    for (const stop of cleanups) {
      stop();
    }
  };
}

function startSmoothScroll(): () => void {
  const lenis = new Lenis({
    autoRaf: false,
    lerp: 0.085,
    wheelMultiplier: 0.9,
    anchors: true,
  });
  activeLenis = lenis;
  const tick = (seconds: number) => lenis.raf(seconds * 1000);
  const update = () => ScrollTrigger.update();
  lenis.on('scroll', update);
  gsap.ticker.add(tick);
  return () => {
    gsap.ticker.remove(tick);
    lenis.off('scroll', update);
    activeLenis = null;
    lenis.destroy();
  };
}

export function startMotion(root: HTMLElement) {
  gsap.registerPlugin(ScrollTrigger, SplitText);

  let restoreCounters: (() => void) | null = null;
  const context = gsap.context(() => {
    initReveals(root);
    restoreCounters = initCounters(root);
  }, root);
  let eclipseContext: ReturnType<typeof gsap.context> | undefined;
  let stopSmoothScroll: (() => void) | undefined;
  let stopMagnetic: (() => void) | undefined;
  const stopOptionalMotion = () => {
    stopSmoothScroll?.();
    stopSmoothScroll = undefined;
    stopMagnetic?.();
    stopMagnetic = undefined;
  };
  const applyQuality = (quality: Quality) => {
    eclipseContext?.revert();
    eclipseContext = undefined;
    if (quality === 'baixo') {
      stopOptionalMotion();
      return;
    }
    stopSmoothScroll ??= startSmoothScroll();
    stopMagnetic ??= initMagnetic(root.ownerDocument);
    eclipseContext = gsap.context(() => initEclipses(root, quality), root);
  };
  applyQuality(getQuality());
  const unsubscribe = subscribeQuality(applyQuality);
  return () => {
    unsubscribe();
    stopOptionalMotion();
    eclipseContext?.revert();
    context.revert();
    restoreCounters?.();
  };
}
