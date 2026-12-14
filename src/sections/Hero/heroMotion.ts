import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { getQuality, subscribeQuality } from '../../app/quality';
import {
  onHeroSceneControls,
  registerHeroBridge,
  type HeroSceneControls,
} from '../../three/hero/heroBridge';
import { createGyroAttacher } from './heroGyro';
import styles from './Hero.module.scss';

interface HeroExitPose {
  readonly progress: number;
  readonly drop: number;
  readonly contentOpacity: number;
}

function smooth(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export function heroScrollPose(progress: number): HeroExitPose {
  return { progress, drop: smooth(0, 1, progress), contentOpacity: 1 - smooth(0, 0.45, progress) };
}

function applySceneProgress(controls: HeroSceneControls, { progress, drop }: HeroExitPose) {
  controls.state.progress = progress;
  controls.state.form = smooth(0.08, 0.34, progress) * (1 - smooth(0.58, 0.78, progress));
  controls.state.dissolve = smooth(0.56, 0.84, progress);
  controls.setExitProgress(drop);
}

function queryHeroDom(root: HTMLElement) {
  return {
    backdrop: root.querySelector<HTMLElement>(`.${styles.backdrop}`),
    posterSky: root.querySelector<HTMLElement>(`.${styles['poster-sky']} .${styles.poster}`),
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

function playTitleIntro(dom: ReturnType<typeof queryHeroDom>, reduced: boolean) {
  if (!dom.title) {
    return;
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
  const titleEffect: gsap.TweenVars = {};
  const blurTitle = getQuality() !== 'baixo';
  if (blurTitle) {
    titleEffect.filter = 'blur(12px)';
  }
  tl.from(
    split.chars,
    {
      yPercent: 120,
      rotateX: -80,
      opacity: 0,
      ...titleEffect,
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
  if (blurTitle) {
    return subscribeQuality((quality) => {
      if (quality === 'baixo') {
        tl.killTweensOf(split.chars, 'filter');
        gsap.set(split.chars, { clearProps: 'filter' });
      }
    });
  }
}

function renderExit(dom: ReturnType<typeof queryHeroDom>, pose: HeroExitPose) {
  dom.posterSky?.style.setProperty('--hero-poster-drop', `${pose.drop * 38}%`);
  if (dom.exitFade) {
    dom.exitFade.style.opacity = String(pose.drop);
  }
  if (dom.content) {
    gsap.set(dom.content, { autoAlpha: pose.contentOpacity });
  }
}

function playSceneIntro(controls: HeroSceneControls, immediate: boolean) {
  if (immediate) {
    controls.uIntro.value = 1;
    controls.state.heat = 1;
    return;
  }
  gsap.to(controls.uIntro, { value: 1, duration: 2.2, ease: 'power2.inOut' });
  gsap.to(controls.state, { heat: 1, duration: 1.8, ease: 'power2.in' });
}

function watchIntroMotion(motion: MediaQueryList, readControls: () => HeroSceneControls | null) {
  const finish = () => {
    const controls = readControls();
    if (motion.matches && controls) {
      gsap.killTweensOf(controls.uIntro);
      gsap.killTweensOf(controls.state, 'heat');
      playSceneIntro(controls, true);
    }
  };
  motion.addEventListener('change', finish);
  return () => motion.removeEventListener('change', finish);
}

export function setupHeroMotion(root: HTMLElement, host: HTMLDivElement) {
  gsap.registerPlugin(SplitText);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 820px), (pointer: coarse)').matches;
  const direto = new URLSearchParams(window.location.search).has('direto');
  const dom = queryHeroDom(root);

  let controls: HeroSceneControls | null = null;
  let pose = heroScrollPose(0);
  let introPlayed = false;
  let unsubscribeTitle: (() => void) | undefined;
  const gyro = createGyroAttacher(() => controls);

  const runIntro = () => {
    if (introPlayed) {
      return;
    }
    introPlayed = true;
    unsubscribeTitle = playTitleIntro(dom, motion.matches);
  };

  const context = gsap.context(() => {
    if (dom.caption) {
      gsap.set(dom.caption, { autoAlpha: 0 });
    }
    runIntro();
  }, root);

  const unsubscribeControls = onHeroSceneControls(host, (ctrl) => {
    applySceneProgress(ctrl, pose);
    if (controls === ctrl) {
      return;
    }
    const restoring = controls !== null || pose.progress > 0;
    controls = ctrl;
    playSceneIntro(ctrl, motion.matches || direto || restoring);
  });

  const unsubscribeMotion = watchIntroMotion(motion, () => controls);

  const unregisterBridge = registerHeroBridge({
    getMoonTarget: () =>
      controls?.moonScreen() ?? {
        x: window.innerWidth * 0.5,
        y: window.innerHeight * 0.38,
        r: Math.min(window.innerWidth, window.innerHeight) * 0.16,
      },
    triggerIntro: runIntro,
    enableGyro: () => {
      if (mobile && !motion.matches) {
        gyro.attach();
      }
    },
    isReady: () => Boolean(controls),
  });

  return {
    syncStage() {
      const offset = Math.max(0, -root.getBoundingClientRect().top);
      dom.backdrop?.style.setProperty('--hero-stage-offset', `${offset}px`);
    },
    seek(next: HeroExitPose) {
      pose = next;
      renderExit(dom, next);
      if (controls) {
        applySceneProgress(controls, next);
      }
    },
    dispose() {
      unregisterBridge();
      unsubscribeControls();
      unsubscribeTitle?.();
      unsubscribeMotion();
      gyro.detach();
      context.revert();
      dom.posterSky?.style.removeProperty('--hero-poster-drop');
      dom.backdrop?.style.removeProperty('--hero-stage-offset');
      dom.exitFade?.style.removeProperty('opacity');
      dom.content?.style.removeProperty('opacity');
      dom.content?.style.removeProperty('visibility');
    },
  };
}
