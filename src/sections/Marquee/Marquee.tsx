import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import styles from './Marquee.module.scss';

const AROMAS = [
  'Lavanda',
  'Sálvia',
  'Palo Santo',
  'Mirra',
  'Olíbano',
  'Arruda',
  'Canela',
  'Alecrim',
] as const;

interface TrackItemProps {
  readonly aroma: string;
  readonly outline: boolean;
  readonly gradient: boolean;
}

function TrackItem({ aroma, outline, gradient }: TrackItemProps) {
  let itemClass = styles.item;
  if (outline) {
    itemClass = `${styles.item} ${styles['item-outline']}`;
  } else if (gradient) {
    itemClass = `${styles.item} ${styles['item-gradient']}`;
  }
  return (
    <>
      <span className={itemClass}>{aroma}</span>
      <span className={styles.star}>✦</span>
    </>
  );
}

interface TrackListProps {
  readonly offset: number;
  readonly gradient: boolean;
}

function TrackList({ offset, gradient }: TrackListProps) {
  return (
    <>
      {AROMAS.map((aroma, index) => (
        <TrackItem
          key={`a-${aroma}`}
          aroma={aroma}
          outline={(index + offset) % 2 === 1}
          gradient={gradient}
        />
      ))}
      {AROMAS.map((aroma, index) => (
        <TrackItem
          key={`b-${aroma}`}
          aroma={aroma}
          outline={(index + offset) % 2 === 1}
          gradient={gradient}
        />
      ))}
    </>
  );
}

function setupMarqueeMotion(
  root: HTMLElement,
  trackA: HTMLDivElement,
  trackB: HTMLDivElement,
): () => void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    return () => {};
  }

  gsap.registerPlugin(ScrollTrigger);

  const rows = [
    { dir: 1, track: trackA, x: 0, half: 0 },
    { dir: -1, track: trackB, x: 0, half: 0 },
  ];

  const measure = () => {
    for (const row of rows) {
      row.half = row.track.scrollWidth / 2;
    }
  };
  measure();
  window.addEventListener('resize', measure);

  let boost = 0;
  let active = false;
  let lastScrollY = window.scrollY;

  const trigger = ScrollTrigger.create({
    trigger: root,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => {
      active = self.isActive;
    },
  });

  const tick = (_time: number, dtMs: number) => {
    if (!active) {
      return;
    }
    const dt = Math.min(dtMs / 1000, 0.05);
    const currentY = window.scrollY;
    const velocity = (currentY - lastScrollY) / Math.max(dt, 0.016) / 60;
    lastScrollY = currentY;
    boost += (velocity * 2.2 - boost) * Math.min(1, dt * 6);

    for (const row of rows) {
      const half = row.half;
      if (half <= 0) {
        continue;
      }
      const speed = 60 + Math.abs(boost) * 40;
      let sign = 1;
      if (boost < -0.5) {
        sign = -1;
      }
      row.x -= row.dir * sign * speed * dt;
      if (row.x <= -half) {
        row.x += half;
      }
      if (row.x > 0) {
        row.x -= half;
      }
      const skew = gsap.utils.clamp(-12, 12, -boost * 0.6 * row.dir);
      row.track.style.transform = `translate3d(${row.x}px,0,0) skewX(${skew}deg)`;
    }
  };

  gsap.ticker.add(tick);

  return () => {
    gsap.ticker.remove(tick);
    trigger.kill();
    window.removeEventListener('resize', measure);
  };
}

export function Marquee() {
  const rootRef = useRef<HTMLElement>(null);
  const trackARef = useRef<HTMLDivElement>(null);
  const trackBRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const trackA = trackARef.current;
    const trackB = trackBRef.current;
    if (!root || !trackA || !trackB) {
      return;
    }
    return setupMarqueeMotion(root, trackA, trackB);
  }, []);

  return (
    <section id="aromas" ref={rootRef} className={styles.marquee} aria-labelledby="aromas-titulo">
      <h2 id="aromas-titulo" className={styles['sr-only']}>
        Aromas da Lua Arcana: {AROMAS.join(', ')}
      </h2>
      <div className={styles.row} aria-hidden="true">
        <div ref={trackARef} className={styles.track}>
          <TrackList offset={0} gradient={false} />
        </div>
      </div>
      <div className={`${styles.row} ${styles['row-second']}`} aria-hidden="true">
        <div ref={trackBRef} className={styles.track}>
          <TrackList offset={1} gradient />
        </div>
      </div>
    </section>
  );
}
