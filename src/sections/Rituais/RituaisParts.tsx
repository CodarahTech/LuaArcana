import { type MouseEvent, useEffect, useRef } from 'react';
import { useQuality } from '../../app/quality';
import type { FaseRitual } from '../../data/fases';
import { MoonPhase } from '../../components/MoonPhase/MoonPhase';
import { IncenseArt } from './IncenseArt';
import styles from './Rituais.module.scss';

export function PhasePanel({
  fase,
  active,
}: {
  readonly fase: FaseRitual;
  readonly active: boolean;
}) {
  const quality = useQuality();
  return (
    <article
      className={styles.panel}
      data-active={active}
      data-quality={quality}
      aria-hidden={!active}
    >
      <h3 className={styles.name}>{fase.nome}</h3>
      <p className={styles.intent}>{fase.intencao}</p>
      <p className={styles.text}>{fase.texto}</p>
      <p className={styles.ritual}>{fase.ritual}</p>
    </article>
  );
}

function animateCrossfade(element: HTMLElement | null, reduced: boolean): Animation | null {
  if (!element || typeof element.animate !== 'function') {
    return null;
  }
  if (reduced) {
    return element.animate([{ opacity: 0.35 }, { opacity: 1 }], {
      duration: 120,
      easing: 'ease',
    });
  }
  return element.animate(
    [
      { opacity: 0.15, transform: 'translateY(4px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ],
    {
      duration: 520,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    },
  );
}

function useCardCrossfade(activeIndex: number) {
  const quality = useQuality();
  const innerRef = useRef<HTMLDivElement>(null);
  const incenseRef = useRef<HTMLImageElement>(null);
  const prevIndexRef = useRef(activeIndex);
  const animsRef = useRef<Animation[]>([]);

  useEffect(() => {
    if (prevIndexRef.current === activeIndex) {
      return;
    }
    prevIndexRef.current = activeIndex;
    for (const anim of animsRef.current) {
      anim.cancel();
    }
    if (quality === 'baixo') {
      animsRef.current = [];
      return;
    }
    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    animsRef.current = [innerRef.current, incenseRef.current]
      .map((el) => animateCrossfade(el, reduced))
      .filter((anim): anim is Animation => anim !== null);
  }, [activeIndex, quality]);

  useEffect(() => () => {
    for (const anim of animsRef.current) {
      anim.cancel();
    }
  }, []);

  return { innerRef, incenseRef };
}

export function SuggestedIncenseList({
  fases,
  activeIndex,
}: {
  readonly fases: readonly FaseRitual[];
  readonly activeIndex: number;
}) {
  const { innerRef, incenseRef } = useCardCrossfade(activeIndex);

  useEffect(() => {
    for (const fase of fases) {
      const preload = new Image();
      preload.src = `${import.meta.env.BASE_URL}rituais/incenso-canto-${fase.incenso.slug}.webp`;
    }
  }, [fases]);

  const product = fases[activeIndex]?.incenso;
  if (!product) {
    return null;
  }

  let orderProps = {};
  let status = <span>Fora de estoque</span>;
  if (product.emEstoque !== false) {
    orderProps = {
      'aria-label': product.nome + ', ' + product.preco + '. Pedir no WhatsApp',
      href: product.whatsappUrl,
      target: '_blank',
      rel: 'noopener noreferrer',
    };
    status = <span className={styles.cta}>Pedir no WhatsApp</span>;
  }

  return (
    <div className={styles.product}>
      <p className={styles.suggest}>Incenso sugerido</p>
      <div className={styles['card-wrap']}>
        <a className={styles.card} data-incense-card {...orderProps}>
          <div ref={innerRef} className={styles['card-inner']}>
            <IncenseArt product={product} />
            <div className={styles['card-meta']}>
              <strong>{product.nome}</strong>
              <span>{product.preco}</span>
              {status}
            </div>
          </div>
        </a>
        <img
          key={product.slug}
          ref={incenseRef}
          className={styles['card-incense']}
          src={`${import.meta.env.BASE_URL}rituais/incenso-canto-${product.slug}.webp`}
          alt=""
          width="282"
          height="776"
          aria-hidden="true"
          loading="eager"
          decoding="async"
        />
      </div>
    </div>
  );
}

function activatePhase(event: MouseEvent<HTMLAnchorElement>, select: () => void) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return;
  }
  event.preventDefault();
  select();
}

export function RitualTimeline({
  fases,
  activeIndex,
  turn,
  select,
}: {
  readonly fases: readonly FaseRitual[];
  readonly activeIndex: number;
  readonly turn: number;
  readonly select: (index: number) => void;
}) {
  return (
    <nav className={styles.timeline} aria-label="Fases da lua">
      {fases.map((fase, index) => {
        let iconPhase = fase.fase;
        if (iconPhase === 0) {
          iconPhase = 0.03;
        }
        return (
          <a
            key={fase.id}
            className={styles.tick}
            href={'#ritual-' + fase.id}
            aria-current={index === activeIndex && 'step'}
            onClick={(event) => activatePhase(event, () => select(index))}
          >
            <span className={styles['tick-moon']}>
              <MoonPhase phase={iconPhase} />
            </span>
            {fase.nome}
          </a>
        );
      })}
      <div className={styles.bar} aria-hidden="true">
        <i style={{ transform: `scaleX(${turn})` }} />
      </div>
    </nav>
  );
}
