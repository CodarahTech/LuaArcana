import { type MouseEvent, type RefObject } from 'react';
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
  return (
    <article className={styles.panel} data-active={active} aria-hidden={!active}>
      <h3 className={styles.name}>{fase.nome}</h3>
      <p className={styles.intent}>{fase.intencao}</p>
      <p className={styles.text}>{fase.texto}</p>
      <p className={styles.ritual}>{fase.ritual}</p>
    </article>
  );
}

export function SuggestedIncenseList({
  fases,
  activeIndex,
}: {
  readonly fases: readonly FaseRitual[];
  readonly activeIndex: number;
}) {
  const product = fases[activeIndex]?.incenso;
  if (!product) {
    return null;
  }

  return (
    <div className={styles.product}>
      <p className={styles.suggest}>Incenso sugerido</p>
      <a
        className={styles.card}
        aria-label={product.nome + ', ' + product.preco + '. Pedir no WhatsApp'}
        data-incense-card
        href={product.whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        <IncenseArt product={product} />
        <div className={styles['card-meta']}>
          <strong>{product.nome}</strong>
          <span>{product.preco}</span>
          <span className={styles.cta}>Pedir no WhatsApp</span>
        </div>
      </a>
    </div>
  );
}

function delegateToLenis(event: MouseEvent<HTMLAnchorElement>) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return;
  }
  if (document.documentElement.classList.contains('lenis')) {
    // Lenis handles hash links on window with anchors enabled. Leave the event bubbling.
    event.preventDefault();
  }
}

export function RitualTimeline({
  fases,
  activeIndex,
  barRef,
}: {
  readonly fases: readonly FaseRitual[];
  readonly activeIndex: number;
  readonly barRef: RefObject<HTMLElement | null>;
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
            onClick={delegateToLenis}
          >
            <span className={styles['tick-moon']}>
              <MoonPhase phase={iconPhase} />
            </span>
            {fase.nome}
          </a>
        );
      })}
      <div className={styles.bar} aria-hidden="true">
        <i ref={barRef} />
      </div>
    </nav>
  );
}
