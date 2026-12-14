import gsap from 'gsap';
import { resolveRevealTarget, type DrawAnimationOptions, type StageNodes } from './tarotLayout';

function revealedFace(nodes: StageNodes, slot: number) {
  return nodes.inners[slot]?.querySelector('[data-tarot-reveal-face]');
}

export function resolveFlatRevealTarget() {
  const base = resolveRevealTarget(false);
  const depthScale = 1400 / (1400 - base.z);
  return {
    x: base.x * depthScale,
    y: base.y * depthScale,
    z: 0,
    scale: base.scale * depthScale,
  };
}

export function clearFace(nodes: StageNodes, slot: number | null) {
  if (slot !== null) {
    revealedFace(nodes, slot)?.replaceChildren();
  }
}

export function fadePreviousDraw(
  timeline: gsap.core.Timeline,
  nodes: StageNodes,
  slot: number,
  duration: number,
) {
  timeline.to(nodes.reveal, { autoAlpha: 0, duration }, 0);
  const card = nodes.cards[slot];
  if (card) {
    timeline.to(card, { autoAlpha: 0, duration }, 0);
  }
}

function waitForFace(
  timeline: gsap.core.Timeline,
  face: Element | null | undefined,
  prepareFace: DrawAnimationOptions['prepareFace'],
  onReady: (hasFace: boolean) => void,
) {
  timeline.addPause(undefined, () => {
    void prepareFace().then((image) => {
      if (!timeline.parent) {
        return;
      }
      if (face && image) {
        face.append(image);
      }
      onReady(Boolean(face && image));
      timeline.resume();
    });
  });
}

export function appendSelection(
  timeline: gsap.core.Timeline,
  nodes: StageNodes,
  options: DrawAnimationOptions,
) {
  const { chosenSlot, prepareFace, onResult } = options;
  const card = nodes.cards[chosenSlot];
  const inner = nodes.inners[chosenSlot];
  if (!card || !inner) {
    return;
  }
  const target = resolveRevealTarget(false);
  let hasFace = false;

  timeline
    .to(
      card,
      { ...target, rotationZ: 0, rotationX: 0, duration: 0.85, ease: 'expo.inOut' },
      'travel',
    )
    .to(
      inner,
      {
        rotationY: () => Math.round(Number(gsap.getProperty(inner, 'rotationY')) / 360) * 360,
        duration: 0.85,
        ease: 'sine.inOut',
      },
      'travel',
    );
  waitForFace(timeline, revealedFace(nodes, chosenSlot), prepareFace, (ready) => {
    hasFace = ready;
    // GSAP can initialize the following tween at the pause boundary.
    turn.invalidate();
  });
  const turn = timeline
    .to(inner, {
      rotationY: () => {
        const start = Number(gsap.getProperty(inner, 'rotationY'));
        if (hasFace) {
          return start + 180;
        }
        return start;
      },
      duration: 0.7,
      ease: 'sine.inOut',
    })
    .recent() as gsap.core.Tween;
  timeline.addLabel('result').call(onResult, [], 'result');
  timeline.fromTo(
    nodes.reveal,
    { autoAlpha: 0, y: 16 },
    { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power2.out', immediateRender: false },
    'result',
  );
}

export function runReducedDraw(
  nodes: StageNodes,
  options: DrawAnimationOptions,
  onFinished: () => void,
): gsap.core.Timeline {
  const { chosenSlot, previousSlot, prepareFace, onResult, onComplete } = options;
  const card = nodes.cards[chosenSlot];
  const inner = nodes.inners[chosenSlot];
  const timeline = gsap.timeline({
    onComplete: () => {
      onFinished();
      onComplete();
    },
  });
  if (!card || !inner) {
    return timeline;
  }

  if (previousSlot !== null) {
    fadePreviousDraw(timeline, nodes, previousSlot, 0.15);
  } else {
    timeline.to(nodes.titleWrap, { autoAlpha: 0, duration: 0.2 }, 0);
  }
  nodes.cards.forEach((node, index) => {
    if (index !== chosenSlot && index !== previousSlot) {
      timeline.to(node, { autoAlpha: 0, duration: 0.18 }, 0);
    }
  });
  timeline
    .call(() => clearFace(nodes, previousSlot))
    .set(card, { ...resolveFlatRevealTarget(), rotationX: 0, rotationZ: 0, autoAlpha: 0 })
    .set(inner, { rotationY: 0 });
  waitForFace(timeline, revealedFace(nodes, chosenSlot), prepareFace, (hasFace) => {
    if (hasFace) {
      gsap.set(inner, { rotationY: 180 });
    }
    onResult();
  });
  return timeline
    .addLabel('fadeIn')
    .to(card, { autoAlpha: 1, duration: 0.25, ease: 'power1.out' }, 'fadeIn')
    .fromTo(
      nodes.reveal,
      { autoAlpha: 0, y: 0 },
      { autoAlpha: 1, y: 0, duration: 0.25, ease: 'power1.out', immediateRender: false },
      'fadeIn',
    );
}
