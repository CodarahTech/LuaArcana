import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  buildStageLayout,
  cardHomeTransform,
  type CardSlotLayout,
  type DrawAnimationOptions,
  type StageNodes,
} from './tarotLayout';
import { runReducedDraw } from './tarotSelection';
import { runFullDraw } from './tarotTimelines';

export interface TarotMotionController {
  readonly draw: (options: DrawAnimationOptions) => boolean;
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

function initStageContext(
  nodes: StageNodes,
  layout: readonly CardSlotLayout[],
  reduced: boolean,
  restored: boolean,
) {
  let entranceTween: gsap.core.Tween | null = null;
  function onVisibilityChange(active: boolean) {
    nodes.stage.toggleAttribute(
      'data-tarot-idle',
      active && !reduced && nodes.stage.hasAttribute('data-tarot-flat'),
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
      onToggle: (self) => onVisibilityChange(self.isActive),
      onRefresh: (self) => onVisibilityChange(self.isActive),
    });
  }, nodes.root);
  return { context, getEntrance: () => entranceTween };
}

export function createTarotMotion(
  nodes: StageNodes,
  reduced: boolean,
  restored = false,
): TarotMotionController {
  gsap.registerPlugin(ScrollTrigger);
  const layout = buildStageLayout(nodes.cards.length);
  let busy = false;
  let activeDraw: gsap.core.Timeline | null = null;
  const { context, getEntrance } = initStageContext(nodes, layout, reduced, restored);
  function onResize() {
    if (nodes.stage.hasAttribute('data-tarot-flat')) {
      placeFloatingCards(nodes, layout);
    }
  }
  window.addEventListener('resize', onResize);

  return {
    draw(options) {
      if (busy) {
        return false;
      }
      busy = true;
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
      if (reduced) {
        activeDraw = runReducedDraw(nodes, options, finish);
        return true;
      }
      activeDraw = runFullDraw(nodes, layout, options, finish);
      return true;
    },
    destroy() {
      activeDraw?.kill();
      activeDraw = null;
      delete nodes.stage.dataset.tarotIdle;
      delete nodes.stage.dataset.tarotFlat;
      window.removeEventListener('resize', onResize);
      context.revert();
    },
  };
}
