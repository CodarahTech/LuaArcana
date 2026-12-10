import gsap from 'gsap';
import { getHeroMoonTarget, waitForHeroReady } from '../../three/hero/heroBridge';

function queryLoaderElements(root: HTMLElement) {
  const ringWrap = root.querySelector<HTMLElement>('[data-loader-ring]');
  const enterWrap = root.querySelector<HTMLElement>('[data-loader-enter]');
  return { ringWrap, enterWrap };
}

function drawRingProgress(strokes: readonly SVGPathElement[], progress: number): void {
  const total = strokes.length;
  for (let i = 0; i < total; i += 1) {
    const stroke = strokes[i];
    if (!stroke) {
      continue;
    }
    const start = (i / Math.max(1, total)) * 0.72;
    const local = Math.min(1, Math.max(0, (progress - start) / 0.28));
    stroke.style.strokeDashoffset = String(1 - local);
  }
}

function completeRingIntro(
  context: gsap.Context,
  prog: { value: number },
  strokes: readonly SVGPathElement[],
  extras: readonly SVGElement[],
  svg: SVGSVGElement,
  isCancelled: () => boolean,
  onReady: () => void,
): void {
  if (isCancelled()) {
    return;
  }
  context.add(() => {
    gsap.to(prog, {
      value: 1,
      duration: 0.6,
      ease: 'power3.out',
      onUpdate: () => drawRingProgress(strokes, prog.value),
      onComplete: () => {
        if (isCancelled()) {
          return;
        }
        onReady();
        context.add(() => {
          gsap.to(extras, {
            opacity: 1,
            scale: 1,
            duration: 0.6,
            stagger: 0.04,
            ease: 'back.out(2)',
          });
          gsap.to(svg, { rotate: 360, duration: 120, ease: 'none', repeat: -1 });
        });
      },
    });
  });
}

export function startIntroTimeline(root: HTMLElement, onReady: () => void): () => void {
  const { ringWrap } = queryLoaderElements(root);
  const svg = ringWrap?.querySelector('svg');
  if (!ringWrap || !svg) {
    onReady();
    return () => {};
  }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const strokes = Array.from(svg.querySelectorAll<SVGPathElement>('.ring-stroke'));
  const extras = Array.from(svg.querySelectorAll<SVGElement>('.ring-dot, .ring-spike'));

  let heroTimeout = 700;
  if (reduced) {
    heroTimeout = 50;
  }
  const readyPromise = Promise.all([
    document.fonts?.ready ?? Promise.resolve(),
    waitForHeroReady(heroTimeout),
  ]);

  let cancelled = false;
  const context = gsap.context(() => {
    if (reduced) {
      onReady();
      return;
    }
    strokes.forEach((stroke) => {
      stroke.style.strokeDasharray = '1 1';
      stroke.style.strokeDashoffset = '1';
    });
    gsap.set(extras, { opacity: 0, scale: 0, transformOrigin: 'center', transformBox: 'fill-box' });

    const prog = { value: 0 };
    gsap
      .timeline()
      .to(prog, {
        value: 0.86,
        duration: 1.4,
        ease: 'power2.inOut',
        onUpdate: () => drawRingProgress(strokes, prog.value),
      })
      .add(() => {
        void readyPromise.then(() =>
          completeRingIntro(context, prog, strokes, extras, svg, () => cancelled, onReady),
        );
      });
  }, root);

  return () => {
    cancelled = true;
    context.revert();
  };
}

export function playExitTimeline(
  root: HTMLElement,
  onComplete: () => void,
  onReveal?: () => void,
): () => void {
  const { ringWrap } = queryLoaderElements(root);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fontsReady = document.fonts?.ready ?? Promise.resolve();
  let cancelled = false;
  let timeline: gsap.core.Timeline | null = null;

  void fontsReady.finally(() => {
    if (cancelled) {
      return;
    }
    onReveal?.();
    if (reduced || !ringWrap) {
      onComplete();
      return;
    }

    const target = getHeroMoonTarget();
    const rect = ringWrap.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = (target.x - cx) * 0.12;
    const dy = (target.y - cy) * 0.12;

    timeline = gsap.timeline({ onComplete });
    timeline
      .to(
        ringWrap,
        { x: dx, y: dy, scale: 1.15, opacity: 0, duration: 0.45, ease: 'power2.in' },
        0,
      )
      .to(root, { autoAlpha: 0, y: 12, duration: 0.4, ease: 'power2.in' }, 0.05);
  });

  return () => {
    cancelled = true;
    timeline?.kill();
  };
}
