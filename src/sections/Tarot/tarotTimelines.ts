import gsap from 'gsap';
import {
  buildWheel,
  cardHomeTransform,
  resolveRevealTarget,
  wheelPose,
  type CardSlotLayout,
  type DrawAnimationOptions,
  type StageNodes,
  type WheelSlot,
} from './tarotLayout';
import { appendSelection, clearFace, fadePreviousDraw } from './tarotSelection';

function markPhase(timeline: gsap.core.Timeline, nodes: StageNodes, phase: string) {
  timeline.addLabel(phase).call(
    () => {
      nodes.stage.dataset.tarotPhase = phase;
    },
    [],
    phase,
  );
}

function prepareRedraw(
  timeline: gsap.core.Timeline,
  nodes: StageNodes,
  layout: readonly CardSlotLayout[],
  previousSlot: number,
) {
  fadePreviousDraw(timeline, nodes, previousSlot, 0.28);
  timeline.call(() => clearFace(nodes, previousSlot));
  // The previous result and the other cards are fully hidden before reclaiming their home poses.
  nodes.cards.forEach((card, index) => {
    timeline.set(card, { ...cardHomeTransform(layout, index), autoAlpha: 0 }, '>');
    const inner = nodes.inners[index];
    if (inner) {
      timeline.set(inner, { rotationY: 0 }, '<');
    }
  });
}

function appendGather(
  timeline: gsap.core.Timeline,
  nodes: StageNodes,
  wheel: readonly WheelSlot[],
) {
  markPhase(timeline, nodes, 'gather');
  // All depths interpolate together so staggering the positions cannot swap the stacking order.
  wheel.forEach((slot, index) => {
    const card = nodes.cards[index];
    const inner = nodes.inners[index];
    if (!card || !inner) {
      return;
    }
    const { x, y, z, rotationZ } = wheelPose(slot, 0);
    const arrival = `gather+=${0.1 + index * 0.035}`;
    timeline
      .to(card, { z, rotationX: 0, duration: 0.55, ease: 'power2.inOut' }, 'gather')
      .to(inner, { rotationY: 0, duration: 0.36, ease: 'sine.inOut' }, 'gather')
      .to(card, { autoAlpha: 1, duration: 0.22 }, arrival)
      .to(card, { x, y, rotationZ, duration: 0.55, ease: 'power2.inOut' }, arrival);
  });
}

function appendWhirl(timeline: gsap.core.Timeline, nodes: StageNodes, wheel: readonly WheelSlot[]) {
  const setters = nodes.cards.map((card) => gsap.quickSetter(card, 'css'));
  const spin = { progress: 0 };

  markPhase(timeline, nodes, 'shuffle');
  timeline.to(
    spin,
    {
      progress: 1,
      duration: 1.55,
      ease: 'sine.inOut',
      onUpdate: () => {
        wheel.forEach((slot, index) => {
          setters[index]?.(wheelPose(slot, spin.progress));
        });
      },
    },
    'shuffle',
  );
}

function appendExit(
  timeline: gsap.core.Timeline,
  nodes: StageNodes,
  options: DrawAnimationOptions,
  wheel: readonly WheelSlot[],
) {
  markPhase(timeline, nodes, 'disperse');
  nodes.cards.forEach((card, index) => {
    const slot = wheel[index];
    if (index !== options.chosenSlot && slot) {
      const { x, y } = wheelPose(slot, 1);
      timeline.to(
        card,
        { x: x * 1.35, y: y * 1.35, autoAlpha: 0, duration: 0.38, ease: 'power2.inOut' },
        'disperse',
      );
    }
  });

  markPhase(timeline, nodes, 'approach');
  const chosen = nodes.cards[options.chosenSlot];
  if (chosen) {
    // Advance past the other depth lanes only after the rest of the deck has left view.
    timeline.to(chosen, {
      z: resolveRevealTarget(false).z,
      duration: 0.65,
      ease: 'sine.inOut',
    });
  }
  markPhase(timeline, nodes, 'travel');
  appendSelection(timeline, nodes, {
    ...options,
    prepareFace: () => {
      nodes.stage.dataset.tarotPhase = 'reveal';
      return options.prepareFace();
    },
  });
  timeline.call(
    () => {
      nodes.stage.dataset.tarotPhase = 'result';
    },
    [],
    'result',
  );
}

export function runFullDraw(
  nodes: StageNodes,
  layout: readonly CardSlotLayout[],
  options: DrawAnimationOptions,
  onFinished: () => void,
): gsap.core.Timeline {
  const timeline = gsap.timeline({
    onComplete: () => {
      onFinished();
      options.onComplete();
    },
  });
  timeline.to(nodes.stage, { rotationX: 0, rotationY: 0, duration: 0.28, overwrite: true }, 0);
  if (options.previousSlot !== null) {
    prepareRedraw(timeline, nodes, layout, options.previousSlot);
  } else {
    timeline.to(nodes.titleWrap, { autoAlpha: 0, duration: 0.28 }, 0);
  }
  const wheel = buildWheel(layout);
  appendGather(timeline, nodes, wheel);
  appendWhirl(timeline, nodes, wheel);
  appendExit(timeline, nodes, options, wheel);
  return timeline;
}
