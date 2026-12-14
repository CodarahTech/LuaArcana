import gsap from 'gsap';
import { useEffect, useLayoutEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import type { Quality } from '../../app/quality';
import { cartaPorId, cartas } from '../../data/cartas.ts';
import { useSectionAdapter } from '../../hooks/useSectionAdapter';
import { prepareCardFace } from './tarotData';
import { createInitialDeckState, performTarotDraw, type TarotDeckState } from './tarotDraw';
import { buildStageLayout, cardHomeTransform, resolveRevealTarget, type StageNodes } from './tarotLayout';
import { createTarotMotion, type TarotMotionController } from './tarotMotion';
import { resolveFlatRevealTarget } from './tarotSelection';

const adapter = { id: 'tarot' };

interface StageRefs {
  readonly rootRef: RefObject<HTMLElement | null>;
  readonly stageRef: RefObject<HTMLDivElement | null>;
  readonly titleWrapRef: RefObject<HTMLDivElement | null>;
  readonly revealRef: RefObject<HTMLElement | null>;
  readonly cardNameRef: RefObject<HTMLHeadingElement | null>;
}

function readNodes(refs: StageRefs): StageNodes | undefined {
  const { current: root } = refs.rootRef;
  const { current: stage } = refs.stageRef;
  const { current: titleWrap } = refs.titleWrapRef;
  const { current: reveal } = refs.revealRef;
  if (!root || !stage || !titleWrap || !reveal) { return; }
  const cards = [...stage.querySelectorAll<HTMLButtonElement>('[data-tarot-card]')];
  const inners = [...stage.querySelectorAll<HTMLElement>('[data-tarot-inner]')];
  return { root, stage, titleWrap, reveal, cards, inners };
}

function restoreStage(nodes: StageNodes, slot: number | null, flat: boolean, visible: boolean) {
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
    const target = [resolveRevealTarget(false), resolveFlatRevealTarget()][Number(flat)];
    gsap.set(nodes.cards, { autoAlpha: 0 });
    gsap.set(card, { ...target, rotationX: 0, rotationZ: 0, autoAlpha: 1 });
    gsap.set(inner, { rotationY: 0 });
    gsap.set(nodes.titleWrap, { autoAlpha: 0 });
    gsap.set(nodes.reveal, { autoAlpha: 1 });
    nodes.stage.dataset.tarotPhase = 'result';
  }
}

function restoreFace(nodes: StageNodes, result: TarotDeckState, image: HTMLImageElement | null) {
  const slot = result.chosenSlot;
  if (slot !== null && image) {
    const inner = nodes.inners[slot];
    if (inner) {
      inner.querySelector('[data-tarot-reveal-face]')?.append(image);
      gsap.set(inner, { rotationY: 180 });
    }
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
  const lastIndex = [index].find((value) => value >= 0);
  const result = createInitialDeckState();
  if (card) {
    return { result: { drawnCard: card, chosenSlot: 0, revealed: true, busy: false }, lastIndex };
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

function syncSavedReading(
  controller: ReturnType<typeof useSectionAdapter>['controller'],
  owner: RefObject<ReturnType<typeof useSectionAdapter>['controller'] | undefined>,
  confirmed: RefObject<TarotDeckState>,
  lastIndex: RefObject<number | undefined>,
  art: RefObject<HTMLImageElement | null | undefined>,
) {
  if (!controller || controller === owner.current) {
    return;
  }
  const saved = storedReading(controller);
  if (saved) {
    confirmed.current = saved.result;
    lastIndex.current = saved.lastIndex;
    art.current = undefined;
  }
  owner.current = controller;
}

function syncState(
  setState: Dispatch<SetStateAction<TarotDeckState>>,
  result: TarotDeckState,
  signal: AbortSignal,
) {
  queueMicrotask(() => {
    if (!signal.aborted) {
      setState((prev) => {
        if (prev.busy) {
          return prev;
        }
        return result;
      });
    }
  });
}

function useDeferredReduced(reduced: boolean, busy: boolean) {
  const [activeReduced, setActiveReduced] = useState(reduced);
  const drawingRef = useRef(false);

  useEffect(() => {
    if (busy) {
      drawingRef.current = true;
      return;
    }
    if (activeReduced === reduced) {
      drawingRef.current = false;
      return;
    }
    if (!drawingRef.current) {
      setActiveReduced(reduced);
      return;
    }
    drawingRef.current = false;
    let inner = 0;
    const outer = window.requestAnimationFrame(() => {
      inner = window.requestAnimationFrame(() => setActiveReduced(reduced));
    });
    return () => {
      window.cancelAnimationFrame(outer);
      window.cancelAnimationFrame(inner);
    };
  }, [activeReduced, busy, reduced]);

  return { activeReduced, drawingRef };
}

export function useTarotAdapter(refs: StageRefs, reduced: boolean, quality: Quality = 'alto') {
  const { rootRef, stageRef, titleWrapRef, revealRef, cardNameRef } = refs;
  const { controller, visible } = useSectionAdapter(adapter);
  const [state, setState] = useState<TarotDeckState>(createInitialDeckState);
  const { activeReduced, drawingRef } = useDeferredReduced(reduced, state.busy);
  const confirmed = useRef<TarotDeckState>(createInitialDeckState());
  const lastIndex = useRef<number | undefined>(undefined);
  const owner = useRef<typeof controller>(undefined);
  const art = useRef<HTMLImageElement | null | undefined>(undefined);
  const motion = useRef<TarotMotionController | null>(null);
  const lease = useRef<AbortController | null>(null);
  const restoringArt = useRef<AbortController | null>(null);
  const qualityRef = useRef<Quality>(quality);
  useLayoutEffect(() => {
    const nodes = readNodes({ rootRef, stageRef, titleWrapRef, revealRef, cardNameRef });
    if (!nodes) {
      return;
    }
    const lifetime = new AbortController();
    lease.current = lifetime;
    syncSavedReading(controller, owner, confirmed, lastIndex, art);
    const result = confirmed.current;
    const flat = activeReduced || qualityRef.current === 'baixo';
    restoreStage(nodes, result.chosenSlot, flat, visible);
    if (visible) {
      motion.current = createTarotMotion(nodes, activeReduced, result.revealed, qualityRef.current);
      if (result.revealed) {
        restoreStage(nodes, result.chosenSlot, flat, true);
      }
    }
    syncState(setState, result, lifetime.signal);
    restoringArt.current = bindRestoredFace(nodes, result, visible, art);
    return () => {
      drawingRef.current = false;
      lifetime.abort();
      restoringArt.current?.abort();
      restoringArt.current = null;
      lease.current = null;
      motion.current?.destroy();
      motion.current = null;
    };
  }, [activeReduced, cardNameRef, controller, drawingRef, revealRef, rootRef, stageRef, titleWrapRef, visible]);

  useEffect(() => {
    qualityRef.current = quality;
    motion.current?.setQuality(quality);
  }, [quality]);

  function startDraw(clickedSlot?: number) {
    if (!lease.current || !motion.current || state.busy) {
      return;
    }
    drawingRef.current = true;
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
