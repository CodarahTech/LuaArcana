import type { Dispatch, RefObject, SetStateAction } from 'react';
import { getAmbient } from '../../app/audio';
import { cartas, type CartaTarot } from '../../data/cartas.ts';
import type { Tier } from '../../three/tiers';
import { STAGE_CARD_COUNT, pickRandomCardIndex, prepareCardFace } from './tarotData';
import type { TarotMotionController } from './tarotMotion';

export interface TarotDeckState {
  readonly drawnCard: CartaTarot | null;
  readonly chosenSlot: number | null;
  readonly revealed: boolean;
  readonly busy: boolean;
}

export function createInitialDeckState(): TarotDeckState {
  return {
    drawnCard: null,
    chosenSlot: null,
    revealed: false,
    busy: false,
  };
}

export function subscribeNoop(): () => void {
  return () => {};
}

export function subscribeTier(onChange: () => void): () => void {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  media.addEventListener('change', onChange);
  window.addEventListener('resize', onChange);
  return () => {
    media.removeEventListener('change', onChange);
    window.removeEventListener('resize', onChange);
  };
}

export function subscribeReducedMotion(onChange: () => void): () => void {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  media.addEventListener('change', onChange);
  return () => {
    media.removeEventListener('change', onChange);
  };
}

export function getServerTier(): Tier {
  return 'estatico';
}

export function getClientReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function getServerReducedMotion(): boolean {
  return true;
}

function focusCardHeading(
  moveFocus: boolean,
  root: HTMLElement | null,
  heading: HTMLHeadingElement | null,
  signal: AbortSignal,
) {
  const shouldMove =
    moveFocus &&
    (document.activeElement === document.body || Boolean(root?.contains(document.activeElement)));
  if (!shouldMove) {
    return;
  }
  window.requestAnimationFrame(() => {
    if (!signal.aborted) {
      heading?.focus({ preventScroll: true });
    }
  });
}

export interface DrawRequest {
  readonly controller: TarotMotionController | null;
  readonly root: HTMLElement | null;
  readonly headingRef: RefObject<HTMLHeadingElement | null>;
  readonly clickedSlot: number | undefined;
  readonly lastIndexRef: { current: number | undefined };
  readonly state: TarotDeckState;
  readonly setState: Dispatch<SetStateAction<TarotDeckState>>;
  readonly signal: AbortSignal;
  readonly onConfirm: (result: TarotDeckState) => void;
}

export function performTarotDraw(req: DrawRequest) {
  if (!req.controller || req.state.busy) {
    return;
  }
  const moveFocus = Boolean(req.root && req.root.contains(document.activeElement));
  let targetSlot = Math.floor(Math.random() * STAGE_CARD_COUNT);
  if (req.clickedSlot !== undefined) {
    targetSlot = req.clickedSlot;
  }
  const ambient = getAmbient();
  if (ambient.playing) {
    ambient.chime(220);
  }

  let nextIndex: number | undefined;
  let nextCard: CartaTarot | undefined;
  const started = req.controller.draw({
    chosenSlot: targetSlot,
    previousSlot: req.state.chosenSlot,
    prepareFace: async () => {
      nextIndex = pickRandomCardIndex(req.lastIndexRef.current);
      nextCard = cartas[nextIndex];
      if (nextCard) {
        return prepareCardFace(nextCard.id, req.signal);
      }
      return null;
    },
    onResult: () => {
      req.lastIndexRef.current = nextIndex;
      const drawnCard = nextCard ?? null;
      const result = {
        drawnCard,
        chosenSlot: targetSlot,
        revealed: true,
        busy: false,
      };
      req.onConfirm(result);
      req.setState({ ...result, busy: true });
    },
    onComplete: () => {
      req.setState((prev) => ({ ...prev, busy: false }));
      focusCardHeading(moveFocus, req.root, req.headingRef.current, req.signal);
    },
  });
  if (started) {
    req.setState((prev) => ({ ...prev, busy: true, revealed: false }));
  }
}
