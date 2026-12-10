import { useEffect, useRef, useState } from 'react';
import { fases } from '../../data/fases';
import { OrganicMoonRing } from '../../components/MoonRing/OrganicMoonRing';
import { PhaseMoonDisk, PhasePanel, RitualTimeline, SuggestedIncenseList } from './RituaisParts';
import { bindRitualProgress } from './ritualProgress';
import styles from './Rituais.module.scss';

const LIT_MOON_INDICES = [2, 5, 6, 9] as const;

export function Rituais() {
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const phasePathRef = useRef<SVGPathElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (root) {
      return bindRitualProgress({
        root,
        ring: ringRef.current,
        moonPath: phasePathRef.current,
        light: lightRef.current,
        bar: barRef.current,
        onPhaseChange: setActiveIndex,
      });
    }
  }, []);

  return (
    <section id="rituais" ref={rootRef} className={styles.rituais} aria-labelledby="rituais-titulo">
      <div className={styles.anchors} aria-hidden="true">
        {fases.map((fase, index) => (
          <span
            key={fase.id}
            id={'ritual-' + fase.id}
            className={styles.anchor}
            style={{
              top:
                'calc(' +
                (index * 100) / (fases.length - 1) +
                '% + var(--ritual-anchor-offset, 0px))',
            }}
          />
        ))}
      </div>
      <div className={styles.sticky}>
        <div ref={lightRef} className={styles.bg} />
        <h2 id="rituais-titulo" className={styles.title} data-reveal="lines">
          Cada fase pede <em>um ritual.</em>
        </h2>
        <div className={styles.grid}>
          <div className={styles.panels}>
            {fases.map((fase, index) => (
              <PhasePanel key={fase.id} fase={fase} active={index === activeIndex} />
            ))}
          </div>
          <div className={styles.moon}>
            <div ref={ringRef} className={styles.ring}>
              <OrganicMoonRing activeMoon={LIT_MOON_INDICES[activeIndex] ?? 2} />
            </div>
            <PhaseMoonDisk phasePathRef={phasePathRef} />
          </div>
          <SuggestedIncenseList fases={fases} activeIndex={activeIndex} />
        </div>
        <RitualTimeline fases={fases} activeIndex={activeIndex} barRef={barRef} />
      </div>
    </section>
  );
}
