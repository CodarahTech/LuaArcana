import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  buildStageLayout,
  cardHomeTransform,
  isMobileViewport,
  seededUnit,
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

type CardHome = ReturnType<typeof cardHomeTransform>;

function startIdleTweens(
  nodes: StageNodes,
  homes: readonly CardHome[],
  idleTweens: gsap.core.Tween[],
  reduced: boolean,
  isPaused: () => boolean,
) {
  if (reduced || idleTweens.length > 0 || isPaused() || document.hidden) {
    return;
  }
  nodes.cards.forEach((card, index) => {
    const inner = nodes.inners[index];
    const home = homes[index];
    if (!inner || !home) {
      return;
    }
    let sway = 15 + seededUnit(index + 41) * 10;
    if (Number(gsap.getProperty(inner, 'rotationY')) > 0) {
      sway = -sway;
    }
    const drift = {
      x: Number(gsap.getProperty(card, 'x')) - home.x,
      y: Number(gsap.getProperty(card, 'y')) - home.y,
      tilt: Number(gsap.getProperty(card, 'rotationX')),
    };
    const position = gsap.quickSetter(card, 'css');
    idleTweens.push(
      gsap.to(inner, {
        rotationY: sway,
        duration: 4 + seededUnit(index + 52) * 3,
        yoyo: true,
        repeat: -1,
        ease: 'sine.inOut',
      }),
      gsap.to(drift, {
        x: (seededUnit(index + 63) - 0.5) * 24,
        y: 18 + seededUnit(index + 74) * 16,
        tilt: 8,
        duration: 3 + seededUnit(index + 85) * 2,
        yoyo: true,
        repeat: -1,
        ease: 'sine.inOut',
        onUpdate: () => {
          const anchor = homes[index] ?? home;
          position({ x: anchor.x + drift.x, y: anchor.y + drift.y, rotationX: drift.tilt });
        },
      }),
    );
  });
}

function bindStageListeners(
  nodes: StageNodes,
  layout: readonly CardSlotLayout[],
  homes: CardHome[],
  reduced: boolean,
  getFlags: () => { busy: boolean; drawn: boolean; activeInView: boolean },
  onResumeIdle: () => void,
  onPauseIdle: () => void,
): () => void {
  const rx = gsap.quickTo(nodes.stage, 'rotationX', { duration: 1.2, ease: 'power3.out' });
  const ry = gsap.quickTo(nodes.stage, 'rotationY', { duration: 1.2, ease: 'power3.out' });

  function onPointerMove(event: PointerEvent) {
    const flags = getFlags();
    if (reduced || isMobileViewport() || flags.busy || flags.drawn) {
      return;
    }
    const nx = event.clientX / window.innerWidth - 0.5;
    const ny = event.clientY / window.innerHeight - 0.5;
    ry(nx * 14);
    rx(-ny * 10);
  }
  function onResize() {
    const flags = getFlags();
    if (flags.drawn || flags.busy) {
      return;
    }
    nodes.cards.forEach((card, index) => {
      const home = cardHomeTransform(layout, index);
      const previous = homes[index] ?? home;
      homes[index] = home;
      gsap.set(card, {
        x: Number(gsap.getProperty(card, 'x')) + home.x - previous.x,
        y: Number(gsap.getProperty(card, 'y')) + home.y - previous.y,
      });
    });
  }
  function onVisibilityChange() {
    if (document.hidden) {
      onPauseIdle();
      return;
    }
    const flags = getFlags();
    if (flags.activeInView && !flags.busy && !flags.drawn) {
      onResumeIdle();
    }
  }

  nodes.root.addEventListener('pointermove', onPointerMove);
  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVisibilityChange);
  return () => {
    rx.tween.kill();
    ry.tween.kill();
    nodes.root.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}

function initStageContext(
  nodes: StageNodes,
  layout: readonly CardSlotLayout[],
  reduced: boolean,
  onViewChange: (active: boolean) => void,
) {
  let entranceTween: gsap.core.Tween | null = null;
  const context = gsap.context(() => {
    nodes.cards.forEach((card, index) => {
      const home = cardHomeTransform(layout, index);
      gsap.set(card, { x: home.x, y: home.y, z: home.z, rotationZ: home.rotationZ });
      const inner = nodes.inners[index];
      const slot = layout[index];
      if (inner && slot) {
        const faceAngle = ((slot.ry + 90) % 180) - 90;
        gsap.set(inner, { rotationY: faceAngle * 0.6 });
      }
    });
    gsap.set(nodes.reveal, { autoAlpha: 0 });
    if (!reduced) {
      entranceTween = gsap.from(nodes.cards, {
        z: -1600,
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
      onToggle: (self) => onViewChange(self.isActive),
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
  const homes = nodes.cards.map((_, index) => cardHomeTransform(layout, index));
  const idleTweens: gsap.core.Tween[] = [];
  let busy = false;
  let drawn = restored;
  let activeInView = false;
  let activeDraw: gsap.core.Timeline | null = null;

  const stopIdle = () => {
    idleTweens.forEach((tween) => tween.kill());
    idleTweens.length = 0;
  };
  const resumeIdle = () => {
    startIdleTweens(nodes, homes, idleTweens, reduced, () => busy || drawn);
    idleTweens.forEach((tween) => tween.resume());
  };
  const pauseIdle = () => {
    idleTweens.forEach((tween) => tween.pause());
  };

  const { context, getEntrance } = initStageContext(
    nodes,
    layout,
    reduced || restored,
    (active) => {
      activeInView = active;
      if (active && !document.hidden) {
        resumeIdle();
      } else {
        pauseIdle();
      }
    },
  );

  const unbindListeners = bindStageListeners(
    nodes,
    layout,
    homes,
    reduced,
    () => ({ busy, drawn, activeInView }),
    resumeIdle,
    pauseIdle,
  );

  return {
    draw(options) {
      if (busy) {
        return false;
      }
      busy = true;
      stopIdle();
      const entrance = getEntrance();
      entrance?.scrollTrigger?.kill(false, true);
      entrance?.kill();
      const finish = () => {
        busy = false;
        drawn = true;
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
      stopIdle();
      unbindListeners();
      context.revert();
    },
  };
}
