import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import type { Tier } from '../../three/tiers';
import { TarotCard } from './TarotCard';
import { TarotReveal } from './TarotReveal';
import { resolveTarotTier } from './tarotData';
import {
  createInitialDeckState,
  getClientReducedMotion,
  getServerReducedMotion,
  getServerTier,
  performTarotDraw,
  subscribeNoop,
  subscribeReducedMotion,
  subscribeTier,
  type TarotDeckState,
} from './tarotDraw';
import { createTarotMotion, type TarotMotionController } from './tarotMotion';
import styles from './Tarot.module.scss';

function TarotTitleOverlay({
  titleWrapRef,
  inert,
  disabled,
  onDraw,
}: {
  readonly titleWrapRef: RefObject<HTMLDivElement | null>;
  readonly inert: boolean;
  readonly disabled: boolean;
  readonly onDraw: () => void;
}) {
  return (
    <div ref={titleWrapRef} className={styles['title-wrap']} inert={inert}>
      <h2 id="tarot-titulo" className={styles.title}>
        O que a lua
        <br />
        tem pra <em>você?</em>
      </h2>
      <button
        type="button"
        className={`${styles.btn} ${styles.draw}`}
        data-magnetic
        disabled={disabled}
        onClick={onDraw}
      >
        Tirar minha carta
      </button>
    </div>
  );
}

function TarotStage({
  stageRef,
  titleWrapRef,
  state,
  tier,
  hydrated,
  controlsDisabled,
  onDraw,
}: {
  readonly stageRef: RefObject<HTMLDivElement | null>;
  readonly titleWrapRef: RefObject<HTMLDivElement | null>;
  readonly state: TarotDeckState;
  readonly tier: Tier;
  readonly hydrated: boolean;
  readonly controlsDisabled: boolean;
  readonly onDraw: (clickedSlot?: number) => void;
}) {
  return (
    <div className={styles.scene}>
      <div ref={stageRef} className={styles.stage}>
        <TarotTitleOverlay
          titleWrapRef={titleWrapRef}
          inert={state.revealed || state.busy}
          disabled={controlsDisabled}
          onDraw={() => onDraw()}
        />
        {state.stageCards.map((carta, index) => (
          <TarotCard
            key={index}
            slotIndex={index}
            carta={carta}
            tier={tier}
            hydrated={hydrated}
            disabled={controlsDisabled}
            isChosen={state.chosenSlot === index}
            onSelect={onDraw}
          />
        ))}
      </div>
    </div>
  );
}

export function Tarot() {
  const tier = useSyncExternalStore(subscribeTier, resolveTarotTier, getServerTier);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getClientReducedMotion,
    getServerReducedMotion,
  );
  const hydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  const [state, setState] = useState<TarotDeckState>(createInitialDeckState);

  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const titleWrapRef = useRef<HTMLDivElement>(null);
  const revealRef = useRef<HTMLElement>(null);
  const cardNameRef = useRef<HTMLHeadingElement>(null);
  const motionRef = useRef<TarotMotionController | null>(null);
  const lastCardIndexRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    const titleWrap = titleWrapRef.current;
    const reveal = revealRef.current;
    if (!root || !stage || !titleWrap || !reveal) {
      return;
    }
    const cards = Array.from(stage.querySelectorAll<HTMLButtonElement>('[data-tarot-card]'));
    const inners = Array.from(stage.querySelectorAll<HTMLElement>('[data-tarot-inner]'));
    const controller = createTarotMotion(
      { root, stage, titleWrap, reveal, cards, inners },
      reducedMotion,
    );
    motionRef.current = controller;
    return () => {
      motionRef.current = null;
      controller.destroy();
    };
  }, [reducedMotion]);

  function startDraw(clickedSlot?: number) {
    performTarotDraw({
      controller: motionRef.current,
      root: rootRef.current,
      headingRef: cardNameRef,
      clickedSlot,
      lastIndexRef: lastCardIndexRef,
      state,
      setState,
    });
  }

  let sectionClass = styles.tarot;
  if (state.revealed) {
    sectionClass = `${styles.tarot} ${styles['is-revealed']}`;
  }

  return (
    <section id="tarot" ref={rootRef} className={sectionClass} aria-labelledby="tarot-titulo">
      <div className={styles.bg} data-eclipse="circle" aria-hidden="true" />
      <TarotStage
        stageRef={stageRef}
        titleWrapRef={titleWrapRef}
        state={state}
        tier={tier}
        hydrated={hydrated}
        controlsDisabled={!hydrated || state.revealed || state.busy}
        onDraw={startDraw}
      />
      <TarotReveal
        revealRef={revealRef}
        cardNameRef={cardNameRef}
        carta={state.drawnCard}
        revealed={state.revealed}
        busy={state.busy}
        onRedraw={() => startDraw()}
      />
    </section>
  );
}
