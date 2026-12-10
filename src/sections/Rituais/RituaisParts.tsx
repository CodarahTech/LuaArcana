import { useId, type MouseEvent, type RefObject } from 'react';
import type { FaseRitual } from '../../data/fases';
import { MoonPhase } from '../../components/MoonPhase/MoonPhase';
import { phasePath } from '../../components/MoonPhase/moonPhasePath';
import { IncenseArt } from './IncenseArt';
import { INITIAL_MOON_PHASE } from './ritualProgress';
import styles from './Rituais.module.scss';

export function PhaseMoonDisk({
  phasePathRef,
}: {
  readonly phasePathRef: RefObject<SVGPathElement | null>;
}) {
  const litId = useId();
  const maskId = useId();
  const textureId = useId();

  return (
    <svg className={styles.disk} viewBox="0 0 300 300" aria-hidden="true">
      <defs>
        <radialGradient id={litId} cx="40%" cy="38%" r="70%">
          <stop offset="0" stopColor="#fcf7ec" />
          <stop offset="0.55" stopColor="#dfe6f0" />
          <stop offset="1" stopColor="#7E99B7" />
        </radialGradient>
        <mask id={maskId}>
          <path ref={phasePathRef} fill="#fff" d={phasePath(150, 150, 118, INITIAL_MOON_PHASE)} />
        </mask>
        <g id={textureId} fill="#405370">
          <path d="M85 94c12-12 26-8 33 2 12-8 23 0 23 13 12 6 18 20 9 31-11 17-31 12-43 3-17 5-31-8-27-22-9-7-6-20 5-27Z" />
          <path d="M194 67c15 1 22 10 23 20 13 2 18 18 8 27-9 8-26 4-34-5-13 2-22-9-17-21 3-12 9-18 20-21Z" />
          <path d="M168 153c12-5 21-3 28 7 14 0 22 10 15 24-5 8-14 12-25 9-9 10-25 6-33-4-8-13 1-30 15-36Z" />
          <circle cx="100" cy="187" r="19" opacity="0.4" />
          <circle cx="130" cy="217" r="12" opacity="0.34" />
          <circle cx="217" cy="205" r="16" opacity="0.44" />
          <circle cx="163" cy="66" r="9" opacity="0.37" />
          <circle cx="69" cy="153" r="10" opacity="0.31" />
        </g>
      </defs>
      <circle cx="150" cy="150" r="118" fill="#141c30" />
      <use href={'#' + textureId} opacity="0.28" />
      <g mask={'url(#' + maskId + ')'}>
        <circle cx="150" cy="150" r="118" fill={'url(#' + litId + ')'} />
        <use href={'#' + textureId} opacity="0.2" />
      </g>
      <circle cx="150" cy="150" r="118" fill="none" stroke="#7e99b7" strokeOpacity="0.42" />
    </svg>
  );
}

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
  return (
    <div className={styles.product}>
      <p className={styles.suggest}>Incenso sugerido</p>
      <div className={styles.products}>
        {fases.map((fase, index) => {
          const active = index === activeIndex;
          let tabIndex = -1;
          if (active) {
            tabIndex = 0;
          }
          return (
            <a
              key={fase.id}
              className={styles.card}
              data-active={active}
              href={fase.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={tabIndex}
              aria-hidden={!active}
            >
              <div className={styles['card-art']}>
                <IncenseArt color={fase.cor} />
              </div>
              <div className={styles['card-meta']}>
                <strong>{fase.incensoNome}</strong>
                <span>{fase.incensoNotas.join(' · ')}</span>
                <span className={styles.cta}>Pedir no WhatsApp</span>
              </div>
            </a>
          );
        })}
      </div>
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
