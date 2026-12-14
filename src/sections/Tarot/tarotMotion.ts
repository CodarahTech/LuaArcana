import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Quality } from '../../app/quality';
import {
  buildStageLayout,
  cardHomeTransform,
  resolveRevealTarget,
  type CardSlotLayout,
  type DrawAnimationOptions,
  type StageNodes,
} from './tarotLayout';
import { appendSelection, clearFace, fadePreviousDraw, runReducedDraw } from './tarotSelection';
import { runFullDraw } from './tarotTimelines';
import styles from './Tarot.module.scss';

export interface TarotMotionController {
  readonly draw: (options: DrawAnimationOptions) => boolean;
  readonly setQuality: (quality: Quality) => void;
  readonly destroy: () => void;
}

function placeFloatingCards(nodes: StageNodes, layout: readonly CardSlotLayout[]) {
  nodes.cards.forEach((card, index) => {
    const home = cardHomeTransform(layout, index);
    // Project the old depth lanes once so idle cards keep the same layout in 2D.
    const scale = 1400 / (1400 - home.z);
    gsap.set(card, {
      x: home.x * scale,
      y: home.y * scale,
      z: 0,
      rotationZ: home.rotationZ,
      scale,
      zIndex: home.z + 1000,
      force3D: false,
    });
  });
}

function restoreDrawLayout(nodes: StageNodes, layout: readonly CardSlotLayout[]) {
  delete nodes.stage.dataset.tarotFlat;
  nodes.cards.forEach((card, index) => {
    gsap.set(card, { ...cardHomeTransform(layout, index), zIndex: 'auto', force3D: 'auto' });
  });
}

function freezeFloatingFaces(stage: HTMLElement) {
  if (!stage.hasAttribute('data-tarot-idle')) {
    return [];
  }
  const faces = [...stage.querySelectorAll<HTMLElement>(`.${styles.face}:not(.${styles['face-front']})`)];
  const transforms = faces.map((face) => getComputedStyle(face).transform);
  return faces.filter((face, index) => {
    const transform = transforms[index];
    if (!transform || transform === 'none') {
      return false;
    }
    face.style.transform = transform;
    return true;
  });
}

function runMediumDraw(
  nodes: StageNodes,
  options: DrawAnimationOptions,
  onFinished: () => void,
): gsap.core.Timeline {
  const { chosenSlot, previousSlot } = options;
  const timeline = gsap.timeline({
    onComplete: () => {
      onFinished();
      options.onComplete();
    },
  });
  nodes.stage.dataset.tarotPhase = 'gather';
  if (previousSlot !== null) {
    fadePreviousDraw(timeline, nodes, previousSlot, 0.22);
    timeline.call(() => clearFace(nodes, previousSlot));
  } else {
    timeline.to(nodes.titleWrap, { autoAlpha: 0, duration: 0.22 }, 0);
  }
  const chosen = nodes.cards[chosenSlot];
  const neighborA = nodes.cards[(chosenSlot + 1) % nodes.cards.length];
  const neighborB = nodes.cards[(chosenSlot + nodes.cards.length - 1) % nodes.cards.length];
  const movers = [chosen, neighborA, neighborB].filter((c): c is HTMLButtonElement => Boolean(c));
  timeline.to(movers, { y: '-=18', duration: 0.25, stagger: 0.05, ease: 'sine.inOut' }, 'gather');
  nodes.cards.forEach((card, index) => {
    if (index !== chosenSlot) {
      timeline.to(card, { autoAlpha: 0, duration: 0.26, ease: 'power1.out' }, 'gather+=0.15');
    }
  });
  if (chosen) {
    const target = resolveRevealTarget(false);
    timeline.set(chosen, { z: target.z, autoAlpha: 1 }, 'gather+=0.2');
  }
  timeline.addLabel('travel');
  nodes.stage.dataset.tarotPhase = 'reveal';
  appendSelection(timeline, nodes, options);
  timeline.call(() => {
    nodes.stage.dataset.tarotPhase = 'result';
  }, [], 'result');
  return timeline;
}

function initStageContext(
  nodes: StageNodes,
  layout: readonly CardSlotLayout[],
  reduced: boolean,
  restored: boolean,
  getQualityValue: () => Quality,
) {
  let entranceTween: gsap.core.Tween | null = null;
  let inView = false;
  function syncIdle() {
    nodes.stage.toggleAttribute(
      'data-tarot-idle',
      inView && !reduced && getQualityValue() === 'alto' && nodes.stage.hasAttribute('data-tarot-flat'),
    );
  }
  const context = gsap.context(() => {
    gsap.set(nodes.reveal, { autoAlpha: 0 });
    if (restored) {
      return;
    }
    nodes.stage.dataset.tarotFlat = '';
    placeFloatingCards(nodes, layout);
    if (!reduced) {
      entranceTween = gsap.from(nodes.cards, {
        opacity: 0,
        duration: 2,
        ease: 'expo.out',
        stagger: 0.06,
        scrollTrigger: { trigger: nodes.root, start: 'top 60%' },
      });
    }
    ScrollTrigger.create({
      trigger: nodes.root,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => {
        inView = self.isActive;
        syncIdle();
      },
      onRefresh: (self) => {
        inView = self.isActive;
        syncIdle();
      },
    });
  }, nodes.root);
  return { context, syncIdle, getEntrance: () => entranceTween };
}

export function createTarotMotion(
  nodes: StageNodes,
  reduced: boolean,
  restored = false,
  initialQuality: Quality = 'alto',
): TarotMotionController {
  gsap.registerPlugin(ScrollTrigger);
  const layout = buildStageLayout(nodes.cards.length);
  let quality = initialQuality;
  let busy = false;
  let activeDraw: gsap.core.Timeline | null = null;
  let frozenFaces: HTMLElement[] = [];
  const { context, syncIdle, getEntrance } = initStageContext(
    nodes,
    layout,
    reduced,
    restored,
    () => quality,
  );
  function onResize() {
    if (nodes.stage.hasAttribute('data-tarot-flat')) {
      placeFloatingCards(nodes, layout);
    }
  }
  window.addEventListener('resize', onResize);

  return {
    setQuality(next) {
      quality = next;
      syncIdle();
    },
    draw(options) {
      if (busy) {
        return false;
      }
      busy = true;
      frozenFaces = freezeFloatingFaces(nodes.stage);
      delete nodes.stage.dataset.tarotIdle;
      const entrance = getEntrance();
      entrance?.scrollTrigger?.kill(false, true);
      entrance?.kill();
      if (nodes.stage.hasAttribute('data-tarot-flat')) {
        restoreDrawLayout(nodes, layout);
      }
      const finish = () => {
        busy = false;
      };
      if (reduced || quality === 'baixo') {
        activeDraw = runReducedDraw(nodes, options, finish);
        return true;
      }
      if (quality === 'medio') {
        activeDraw = runMediumDraw(nodes, options, finish);
        return true;
      }
      activeDraw = runFullDraw(nodes, layout, options, finish);
      if (frozenFaces.length) {
        activeDraw.to(frozenFaces, {
          transform: 'none',
          duration: 0.1,
          ease: 'sine.inOut',
          clearProps: 'transform',
        }, 'gather');
      }
      return true;
    },
    destroy() {
      activeDraw?.kill();
      activeDraw = null;
      frozenFaces.forEach((face) => face.style.removeProperty('transform'));
      delete nodes.stage.dataset.tarotIdle;
      delete nodes.stage.dataset.tarotFlat;
      window.removeEventListener('resize', onResize);
      context.revert();
    },
  };
}
