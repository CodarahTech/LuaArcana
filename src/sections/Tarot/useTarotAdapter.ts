import gsap from 'gsap';
import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { cartaPorId, cartas } from '../../data/cartas.ts';
import { useSectionAdapter } from '../../hooks/useSectionAdapter';
import { prepareCardFace } from './tarotData';
import { createInitialDeckState, performTarotDraw, type TarotDeckState } from './tarotDraw';
import {
  buildStageLayout,
  cardHomeTransform,
  resolveRevealTarget,
  type StageNodes,
} from './tarotLayout';
import { createTarotMotion, type TarotMotionController } from './tarotMotion';

const adapter = { id: 'tarot' };

interface StageRefs {
  readonly rootRef: RefObject<HTMLElement | null>;
  readonly stageRef: RefObject<HTMLDivElement | null>;
  readonly titleWrapRef: RefObject<HTMLDivElement | null>;
  readonly revealRef: RefObject<HTMLElement | null>;
  readonly cardNameRef: RefObject<HTMLHeadingElement | null>;
}

function readNodes(refs: StageRefs): StageNodes | undefined {
  const { rootRef, stageRef, titleWrapRef, revealRef } = refs;
  const { current: root } = rootRef;
  const { current: stage } = stageRef;
  const { current: titleWrap } = titleWrapRef;
  const { current: reveal } = revealRef;
  if (!root || !stage || !titleWrap || !reveal) {
    return;
  }
  return {
    root,
    stage,
    titleWrap,
    reveal,
    cards: [...stage.querySelectorAll<HTMLButtonElement>('[data-tarot-card]')],
    inners: [...stage.querySelectorAll<HTMLElement>('[data-tarot-inner]')],
  };
}

function restoreStage(nodes: StageNodes, slot: number | null, reduced: boolean, visible: boolean) {
  gsap.set(nodes.stage, { rotationX: 0, rotationY: 0 });
  gsap.set(nodes.titleWrap, { autoAlpha: 1 });
  gsap.set(nodes.reveal, { autoAlpha: 0, y: 0 });
  gsap.set(nodes.cards, { autoAlpha: 1, scale: 1, rotationX: 0 });
  for (const inner of nodes.inners) {
    inner.querySelector('[data-tarot-reveal-face]')?.replaceChildren();
  }
  delete nodes.stage.dataset.tarotPhase;
  if (slot === null) {
    if (!visible) {
      const layout = buildStageLayout(nodes.cards.length);
      nodes.cards.forEach((card, index) => {
        gsap.set(card, cardHomeTransform(layout, index));
      });
      gsap.set(nodes.inners, { rotationY: 0 });
    }
    return;
  }
  const card = nodes.cards[slot];
  const inner = nodes.inners[slot];
  if (card && inner) {
    gsap.set(nodes.cards, { autoAlpha: 0 });
    gsap.set(card, { ...resolveRevealTarget(reduced), rotationX: 0, rotationZ: 0, autoAlpha: 1 });
    gsap.set(inner, { rotationY: 0 });
    gsap.set(nodes.titleWrap, { autoAlpha: 0 });
    gsap.set(nodes.reveal, { autoAlpha: 1 });
    nodes.stage.dataset.tarotPhase = 'result';
  }
}

function restoreFace(nodes: StageNodes, result: TarotDeckState, image: HTMLImageElement | null) {
  const slot = result.chosenSlot;
  if (slot === null || !image) {
    return;
  }
  const inner = nodes.inners[slot];
  if (inner) {
    inner.querySelector('[data-tarot-reveal-face]')?.append(image);
    gsap.set(inner, { rotationY: 180 });
  }
}

function storedReading(
  controller: NonNullable<ReturnType<typeof useSectionAdapter>['controller']>,
) {
  const saved = controller.store.read('tarot');
  if (!saved) {
    return;
  }
  let card;
  if (saved.result) {
    card = cartaPorId(saved.result);
  }
  const index = cartas.findIndex(({ id }) => id === saved.lastCard);
  let lastIndex: number | undefined;
  if (index >= 0) {
    lastIndex = index;
  }
  let result = createInitialDeckState();
  if (card) {
    result = { drawnCard: card, chosenSlot: 0, revealed: true, busy: false };
  }
  return { result, lastIndex };
}

function bindRestoredFace(
  nodes: StageNodes,
  result: TarotDeckState,
  visible: boolean,
  art: RefObject<HTMLImageElement | null | undefined>,
) {
  if (art.current !== undefined) {
    restoreFace(nodes, result, art.current);
  } else if (visible && result.drawnCard) {
    const restore = new AbortController();
    void prepareCardFace(result.drawnCard.id, restore.signal).then((image) => {
      if (!restore.signal.aborted) {
        art.current = image;
        restoreFace(nodes, result, image);
      }
    });
    return restore;
  }
  return null;
}

export function useTarotAdapter(refs: StageRefs, reduced: boolean) {
  const { rootRef, stageRef, titleWrapRef, revealRef, cardNameRef } = refs;
  const { controller, visible } = useSectionAdapter(adapter);
  const [state, setState] = useState<TarotDeckState>(createInitialDeckState);
  const confirmed = useRef<TarotDeckState>(createInitialDeckState());
  const lastIndex = useRef<number | undefined>(undefined);
  const owner = useRef<typeof controller>(undefined);
  const art = useRef<HTMLImageElement | null | undefined>(undefined);
  const motion = useRef<TarotMotionController | null>(null);
  const lease = useRef<AbortController | null>(null);
  const restoringArt = useRef<AbortController | null>(null);

  useLayoutEffect(() => {
    const nodes = readNodes({ rootRef, stageRef, titleWrapRef, revealRef, cardNameRef });
    if (!nodes) {
      return;
    }
    const lifetime = new AbortController();
    lease.current = lifetime;

    if (controller && controller !== owner.current) {
      const saved = storedReading(controller);
      if (saved) {
        confirmed.current = saved.result;
        lastIndex.current = saved.lastIndex;
        art.current = undefined;
      }
      owner.current = controller;
    }

    const result = confirmed.current;
    restoreStage(nodes, result.chosenSlot, reduced, visible);
    if (visible) {
      motion.current = createTarotMotion(nodes, reduced, result.revealed);
      if (result.revealed) {
        restoreStage(nodes, result.chosenSlot, reduced, true);
      }
    }
    queueMicrotask(() => {
      if (!lifetime.signal.aborted) {
        setState(result);
      }
    });
    restoringArt.current = bindRestoredFace(nodes, result, visible, art);
    return () => {
      lifetime.abort();
      restoringArt.current?.abort();
      restoringArt.current = null;
      lease.current = null;
      motion.current?.destroy();
      motion.current = null;
    };
  }, [cardNameRef, controller, reduced, revealRef, rootRef, stageRef, titleWrapRef, visible]);

  function startDraw(clickedSlot?: number) {
    if (!lease.current || !motion.current || state.busy) {
      return;
    }
    restoringArt.current?.abort();
    performTarotDraw({
      controller: motion.current,
      root: rootRef.current,
      headingRef: cardNameRef,
      clickedSlot,
      lastIndexRef: lastIndex,
      state,
      setState,
      signal: lease.current.signal,
      onConfirm(result) {
        confirmed.current = result;
        art.current =
          rootRef.current?.querySelector<HTMLImageElement>('[data-tarot-front]') ?? null;
        const lastCard = cartas[lastIndex.current ?? -1];
        controller?.store.save('tarot', {
          result: result.drawnCard?.id ?? null,
          lastCard: lastCard?.id ?? null,
        });
      },
    });
  }

  return { state, startDraw };
}
