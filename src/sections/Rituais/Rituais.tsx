import { useEffect, useRef, useState } from 'react';
import { fases } from '../../data/fases';
import { OrganicMoonRing } from '../../components/MoonRing/OrganicMoonRing';
import { PhasePanel, RitualTimeline, SuggestedIncenseList } from './RituaisParts';
import { PhaseMoonDisk } from './PhaseMoonDisk';
import { bindRitualProgress, ritualAnchorProgress } from './ritualProgress';
import styles from './Rituais.module.scss';

const LIT_MOON_INDICES = [2, 5, 6, 9] as const;

export function Rituais() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [moonFrame, setMoonFrame] = useState(0);
  const rootRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const sticky = stickyRef.current;
    if (root && sticky) {
      return bindRitualProgress({
        root,
        sticky,
        ring: ringRef.current,
        light: lightRef.current,
        bar: barRef.current,
        onPhaseChange: setActiveIndex,
        onMoonFrameChange: setMoonFrame,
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
                ritualAnchorProgress(index) * 100 +
                '% + var(--ritual-anchor-offset, 0px))',
            }}
          />
        ))}
      </div>
      <div ref={stickyRef} className={styles.sticky}>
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
            <PhaseMoonDisk frame={moonFrame} />
          </div>
          <SuggestedIncenseList fases={fases} activeIndex={activeIndex} />
        </div>
        <RitualTimeline fases={fases} activeIndex={activeIndex} barRef={barRef} />
      </div>
    </section>
  );
}
