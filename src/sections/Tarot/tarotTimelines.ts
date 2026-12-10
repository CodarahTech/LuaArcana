import gsap from 'gsap';
import {
  cardHomeTransform,
  isMobileViewport,
  resolveRevealTarget,
  seededUnit,
  type CardSlotLayout,
  type DrawAnimationOptions,
  type StageNodes,
} from './tarotLayout';

function waitForFace(timeline: gsap.core.Timeline, ready: Promise<void>) {
  timeline.addPause(undefined, () => {
    void ready.then(() => {
      if (timeline.parent) {
        timeline.resume();
      }
    });
  });
}

export function runReducedDraw(
  nodes: StageNodes,
  options: DrawAnimationOptions,
  onFinished: () => void,
): gsap.core.Timeline {
  const { chosenSlot, isRedraw, onResult, onComplete } = options;
  const target = resolveRevealTarget(true);
  const chosenCard = nodes.cards[chosenSlot];
  const chosenInner = nodes.inners[chosenSlot];
  const timeline = gsap.timeline({
    onComplete: () => {
      onFinished();
      onComplete();
    },
  });

  if (isRedraw) {
    timeline.to(nodes.reveal, { autoAlpha: 0, duration: 0.15 }, 0);
  } else {
    timeline.to(nodes.titleWrap, { autoAlpha: 0, duration: 0.2 }, 0);
  }
  nodes.cards.forEach((card, index) => {
    if (index !== chosenSlot) {
      timeline.to(card, { autoAlpha: 0, duration: 0.18 }, 0);
    }
  });
  waitForFace(timeline, options.faceReady);
  timeline.add(() => {
    if (chosenCard && chosenInner) {
      gsap.set(chosenInner, { rotationY: 180 });
      gsap.set(chosenCard, {
        x: target.x,
        y: target.y,
        z: target.z,
        rotationX: 0,
        rotationZ: 0,
        scale: target.scale,
        autoAlpha: 0,
      });
    }
    onResult();
  });
  if (chosenCard) {
    timeline.to(chosenCard, { autoAlpha: 1, duration: 0.25, ease: 'power1.out' }, 'fadeIn');
  }
  return timeline.fromTo(
    nodes.reveal,
    { autoAlpha: 0, y: 0 },
    { autoAlpha: 1, y: 0, duration: 0.25, ease: 'power1.out', immediateRender: false },
    'fadeIn',
  );
}

function appendWhirl(
  timeline: gsap.core.Timeline,
  nodes: StageNodes,
  radius: number,
  baseAngles: readonly number[],
) {
  const setters = nodes.cards.map((card) => ({
    x: gsap.quickSetter(card, 'x', 'px'),
    y: gsap.quickSetter(card, 'y', 'px'),
    z: gsap.quickSetter(card, 'z', 'px'),
    rotation: gsap.quickSetter(card, 'rotationZ', 'deg'),
  }));
  const spin = { t: 0 };

  timeline.addLabel('shuffle').set(nodes.cards, { autoAlpha: 1 }, 'shuffle');
  timeline.to(
    nodes.inners,
    {
      rotationY: () => 180 * Math.round(seededUnit(Date.now() % 97)) + 360,
      duration: 1.5,
      ease: 'power2.inOut',
    },
    'shuffle',
  );
  timeline.to(
    spin,
    {
      t: 1,
      duration: 1.55,
      ease: 'power2.inOut',
      onUpdate: () => {
        const turn = spin.t * Math.PI * 5;
        const currentRadius = radius * (1 - Math.sin(spin.t * Math.PI) * 0.45);
        setters.forEach((set, index) => {
          const angle = (baseAngles[index] ?? 0) + turn;
          set.x(Math.cos(angle) * currentRadius);
          set.y(Math.sin(angle) * currentRadius * 0.55);
          set.z(Math.sin(angle) * 200 - 100);
          set.rotation((angle * 180) / Math.PI + 90);
        });
      },
    },
    'shuffle',
  );
}

function appendFlipAndResult(
  timeline: gsap.core.Timeline,
  nodes: StageNodes,
  options: DrawAnimationOptions,
  radius: number,
  baseAngles: readonly number[],
) {
  const { chosenSlot, onResult } = options;
  waitForFace(timeline, options.faceReady);
  timeline.addLabel('flip');
  nodes.cards.forEach((card, index) => {
    if (index === chosenSlot) {
      return;
    }
    const angle = (baseAngles[index] ?? 0) + Math.PI * 5;
    timeline.to(
      card,
      {
        x: Math.cos(angle) * radius * 2.1,
        y: Math.sin(angle) * radius,
        z: -900,
        rotationZ: 0,
        opacity: 0,
        duration: 0.85,
        ease: 'expo.out',
      },
      'flip',
    );
  });

  const target = resolveRevealTarget(false);
  const chosenCard = nodes.cards[chosenSlot];
  const chosenInner = nodes.inners[chosenSlot];
  if (chosenCard && chosenInner) {
    timeline
      .set(chosenInner, { rotationY: 0 }, 'flip')
      .to(
        chosenCard,
        {
          x: target.x,
          y: target.y,
          z: target.z,
          rotationZ: 0,
          rotationX: 0,
          scale: target.scale,
          duration: 0.85,
          ease: 'expo.inOut',
        },
        'flip',
      )
      .to(chosenInner, { rotationY: 180, duration: 0.85, ease: 'expo.inOut' }, 'flip');
  }

  timeline.addLabel('result').call(onResult, [], 'result');
  timeline.fromTo(
    nodes.reveal,
    { autoAlpha: 0, y: 16 },
    { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power2.out', immediateRender: false },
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
  timeline.to(nodes.stage, { rotationX: 0, rotationY: 0, duration: 0.55, overwrite: true }, 0);
  if (options.isRedraw) {
    timeline.to(nodes.reveal, { autoAlpha: 0, duration: 0.3 }, 0);
    nodes.cards.forEach((card, index) => {
      const inner = nodes.inners[index];
      const slot = layout[index];
      timeline.to(
        card,
        { ...cardHomeTransform(layout, index), duration: 0.6, ease: 'power2.inOut' },
        'return',
      );
      if (inner && slot) {
        timeline.to(inner, { rotationY: slot.ry, duration: 0.6, ease: 'power2.inOut' }, 'return');
      }
    });
  } else {
    timeline.to(
      nodes.titleWrap,
      { autoAlpha: 0, scale: 0.85, z: -300, duration: 0.6, ease: 'power3.in' },
      0,
    );
  }
  let radiusRatio = 0.3;
  if (isMobileViewport()) {
    radiusRatio = 0.34;
  }
  const radius = Math.min(window.innerWidth, window.innerHeight) * radiusRatio;
  const baseAngles = nodes.cards.map((_, i) => (i / nodes.cards.length) * Math.PI * 2);
  appendWhirl(timeline, nodes, radius, baseAngles);
  appendFlipAndResult(timeline, nodes, options, radius, baseAngles);
  return timeline;
}
