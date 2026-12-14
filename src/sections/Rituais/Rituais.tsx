import { useQuality } from '../../app/quality';
import { fases } from '../../data/fases';
import { OrganicMoonRing } from '../../components/MoonRing/OrganicMoonRing';
import { PhasePanel, RitualTimeline, SuggestedIncenseList } from './RituaisParts';
import { PhaseMoonDisk } from './PhaseMoonDisk';
import { ritualSteps, useRitualPhase } from './ritualProgress';
import styles from './Rituais.module.scss';

const LIT_MOON_INDICES = [2, 5, 6, 9] as const;

export function Rituais() {
  const quality = useQuality();
  const { activeIndex, animate, selectLocal, turn, illumination } = useRitualPhase();
  let ringTurn = turn;
  if (quality === 'baixo') {
    ringTurn = activeIndex / Math.max(1, fases.length - 1);
  }

  return (
    <section id="rituais" className={styles.rituais} data-full-bleed aria-labelledby="rituais-titulo">
      <div className={styles.anchors} aria-hidden="true">
        {ritualSteps.map((step) => (
          <span key={step} id={step} className={styles.anchor} />
        ))}
      </div>
      <div className={styles.sticky} data-animate-phase={quality !== 'baixo' && animate}>
        <div className={styles.bg} style={{ opacity: (0.28 + 0.42 * illumination).toFixed(3) }} />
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
            <div className={styles.ring} style={{ transform: `rotate(${-ringTurn * 270}deg)` }}>
              <OrganicMoonRing activeMoon={LIT_MOON_INDICES[activeIndex] ?? 2} />
            </div>
            <PhaseMoonDisk frame={activeIndex * 2} animate={animate} />
          </div>
          <SuggestedIncenseList fases={fases} activeIndex={activeIndex} />
        </div>
        <RitualTimeline fases={fases} activeIndex={activeIndex} turn={turn} select={selectLocal} />
      </div>
    </section>
  );
}
