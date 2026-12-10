import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import {
  onHeroSceneControls,
  registerHeroBridge,
  type HeroSceneControls,
} from '../../three/hero/heroBridge';
import { createGyroAttacher } from './heroGyro';
import styles from './Hero.module.scss';

const EXIT_START = 0.8;

function smooth(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function exitProgress(progress: number): number {
  return Math.min(1, Math.max(0, (progress - EXIT_START) / (1 - EXIT_START)));
}

function applySceneProgress(controls: HeroSceneControls, progress: number) {
  controls.state.progress = progress;
  controls.state.form = smooth(0.08, 0.34, progress) * (1 - smooth(0.58, 0.78, progress));
  controls.state.dissolve = smooth(0.56, 0.84, progress);
  controls.setExitProgress(exitProgress(progress));
}

function queryHeroDom(root: HTMLElement) {
  return {
    content: root.querySelector<HTMLElement>('[data-hero-content]'),
    eyebrow: root.querySelector<HTMLElement>('[data-hero-eyebrow]'),
    title: root.querySelector<HTMLElement>('[data-hero-title]'),
    sub: root.querySelector<HTMLElement>('[data-hero-sub]'),
    phrase: root.querySelector<HTMLElement>('[data-hero-phrase]'),
    discover: root.querySelector<HTMLElement>('[data-hero-discover]'),
    caption: root.querySelector<HTMLElement>('[data-hero-caption]'),
    hint: root.querySelector<HTMLElement>('[data-hero-hint]'),
    exitFade: root.querySelector<HTMLElement>('[data-hero-exit]'),
  };
}

function playTitleIntro(
  dom: ReturnType<typeof queryHeroDom>,
  ctrl: HeroSceneControls | null,
  reduced: boolean,
) {
  if (!dom.title) {
    return;
  }
  if (ctrl) {
    if (reduced) {
      ctrl.uIntro.value = 1;
      ctrl.state.heat = 1;
    } else {
      gsap.to(ctrl.uIntro, { value: 1, duration: 2.6, ease: 'power2.inOut' });
      gsap.to(ctrl.state, { heat: 1, duration: 2.2, ease: 'power2.in', delay: 0.9 });
    }
  }
  if (reduced) {
    gsap.set([dom.eyebrow, dom.title, dom.sub, dom.phrase, dom.discover, dom.hint], {
      autoAlpha: 1,
    });
    return;
  }
  const split = SplitText.create(dom.title, { type: 'chars', charsClass: styles.char });
  const tw = dom.title.getBoundingClientRect();
  for (const ch of split.chars) {
    const r = ch.getBoundingClientRect();
    if (tw.width > 0 && tw.height > 0) {
      (ch as HTMLElement).style.backgroundSize = `${tw.width}px ${tw.height}px`;
      (ch as HTMLElement).style.backgroundPosition = `${tw.left - r.left}px ${tw.top - r.top}px`;
    }
  }
  gsap.set(dom.title, { autoAlpha: 1 });
  const tl = gsap.timeline();
  tl.from(
    split.chars,
    {
      yPercent: 120,
      rotateX: -80,
      opacity: 0,
      filter: 'blur(12px)',
      duration: 1.8,
      ease: 'expo.out',
      stagger: { each: 0.06, from: 'center' },
    },
    0.2,
  );
  if (dom.eyebrow) {
    tl.to(dom.eyebrow, { autoAlpha: 1, duration: 1.2, ease: 'power3.out' }, 0.7);
  }
  if (dom.sub) {
    tl.fromTo(
      dom.sub,
      { autoAlpha: 0, letterSpacing: '0.9em' },
      { autoAlpha: 1, letterSpacing: '0.55em', duration: 2, ease: 'expo.out' },
      0.8,
    );
  }
  if (dom.phrase) {
    tl.fromTo(
      dom.phrase,
      { autoAlpha: 0, y: 16 },
      { autoAlpha: 1, y: 0, duration: 1.4, ease: 'power3.out' },
      1.2,
    );
  }
  tl.to([dom.discover, dom.hint], { autoAlpha: 1, duration: 1.2, stagger: 0.2 }, 1.6);
}

function attachHeroScrollTrigger(
  root: HTMLElement,
  dom: ReturnType<typeof queryHeroDom>,
  onProgress: (progress: number) => void,
) {
  const renderScroll = (self: ScrollTrigger) => {
    const p = self.progress;
    onProgress(p);
    if (dom.content) {
      gsap.set(dom.content, { autoAlpha: 1 - smooth(0.0, 0.12, p), y: -p * 160 });
    }
    gsap.set([dom.discover, dom.hint], { autoAlpha: 1 - smooth(0, 0.04, p) });
    const cIn = smooth(0.24, 0.36, p) * (1 - smooth(0.6, 0.7, p));
    if (dom.caption) {
      gsap.set(dom.caption, { autoAlpha: cIn, y: (1 - cIn) * 20 });
    }
    if (dom.exitFade) {
      dom.exitFade.style.opacity = String(smooth(0.1, 1, exitProgress(p)));
    }
  };
  ScrollTrigger.create({
    trigger: root,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate: renderScroll,
    onRefresh: renderScroll,
  });
}

function attachReducedExit(root: HTMLElement, overlay: HTMLElement | null) {
  if (!overlay) {
    return;
  }
  gsap.to(overlay, {
    opacity: 1,
    ease: 'none',
    scrollTrigger: { trigger: root, start: 'bottom 55%', end: 'bottom 10%', scrub: true },
  });
}

export function setupHeroMotion(root: HTMLElement, host: HTMLDivElement): () => void {
  gsap.registerPlugin(ScrollTrigger, SplitText);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = window.matchMedia('(max-width: 820px), (pointer: coarse)').matches;
  const direto = new URLSearchParams(window.location.search).has('direto');
  const dom = queryHeroDom(root);

  let controls: HeroSceneControls | null = null;
  let progress = 0;
  let introPlayed = false;
  const gyro = createGyroAttacher(() => controls);

  const runIntro = () => {
    if (introPlayed) {
      return;
    }
    introPlayed = true;
    playTitleIntro(dom, controls, reduced);
  };

  const context = gsap.context(() => {
    if (dom.caption) {
      gsap.set(dom.caption, { autoAlpha: 0 });
    }
    runIntro();
    if (reduced) {
      attachReducedExit(root, dom.exitFade);
    } else {
      attachHeroScrollTrigger(root, dom, (next) => {
        progress = next;
        if (controls) {
          applySceneProgress(controls, progress);
        }
      });
    }
  }, root);

  const unsubscribeControls = onHeroSceneControls(host, (ctrl) => {
    applySceneProgress(ctrl, progress);
    if (controls === ctrl) {
      return;
    }
    const restoring = controls !== null || progress > 0;
    controls = ctrl;
    if (reduced || direto || restoring) {
      ctrl.uIntro.value = 1;
      ctrl.state.heat = 1;
    } else {
      gsap.to(ctrl.uIntro, { value: 1, duration: 2.2, ease: 'power2.inOut' });
      gsap.to(ctrl.state, { heat: 1, duration: 1.8, ease: 'power2.in' });
    }
  });

  const unregisterBridge = registerHeroBridge({
    getMoonTarget: () =>
      controls?.moonScreen() ?? {
        x: window.innerWidth * 0.5,
        y: window.innerHeight * 0.38,
        r: Math.min(window.innerWidth, window.innerHeight) * 0.16,
      },
    triggerIntro: runIntro,
    enableGyro: () => {
      if (mobile && !reduced) {
        gyro.attach();
      }
    },
    isReady: () => Boolean(controls),
  });

  return () => {
    unregisterBridge();
    unsubscribeControls();
    gyro.detach();
    context.revert();
    dom.exitFade?.style.removeProperty('opacity');
  };
}
