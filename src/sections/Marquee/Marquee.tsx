import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useQuality, type Quality } from '../../app/quality';
import { useSectionAdapter } from '../../hooks/useSectionAdapter';
import styles from './Marquee.module.scss';

const adapter = { id: 'aromas' };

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
}

function TrackItem({ aroma, outline }: TrackItemProps) {
  let itemClass = styles.item;
  if (outline) {
    itemClass = `${styles.item} ${styles['item-outline']}`;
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
}

function TrackList({ offset }: TrackListProps) {
  return (
    <>
      {AROMAS.map((aroma, index) => (
        <TrackItem key={`a-${aroma}`} aroma={aroma} outline={(index + offset) % 2 === 1} />
      ))}
      {AROMAS.map((aroma, index) => (
        <TrackItem key={`b-${aroma}`} aroma={aroma} outline={(index + offset) % 2 === 1} />
      ))}
    </>
  );
}

type MovingTrack = { track: HTMLDivElement; x: number; dir: number; half: number };

function moveTrack(row: MovingTrack, dt: number, boost: number, reactive: boolean) {
  if (row.half <= 0) {
    return;
  }
  const speed = 60 + Math.abs(boost) * 40;
  let sign = 1;
  if (boost < -0.5) {
    sign = -1;
  }
  row.x -= row.dir * sign * speed * dt;
  if (row.x <= -row.half) {
    row.x += row.half;
  }
  if (row.x > 0) {
    row.x -= row.half;
  }
  const translation = 'translate3d(' + row.x + 'px,0,0)';
  if (reactive) {
    const skew = gsap.utils.clamp(-12, 12, -boost * 0.6 * row.dir);
    row.track.style.transform = translation + ' skewX(' + skew + 'deg)';
    return;
  }
  row.track.style.transform = translation;
}

function setupMarqueeMotion(
  root: HTMLElement,
  trackA: HTMLDivElement,
  trackB: HTMLDivElement,
  offsets: [number, number],
  quality: Quality,
): () => void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    return () => {};
  }

  gsap.registerPlugin(ScrollTrigger);

  const rows = [
    { dir: 1, track: trackA, x: offsets[0], half: 0 },
    { dir: -1, track: trackB, x: offsets[1], half: 0 },
  ];

  const measure = () => {
    for (const row of rows) {
      row.half = row.track.scrollWidth / 2;
      row.x %= row.half || Infinity;
    }
  };
  measure();
  window.addEventListener('resize', measure);

  const reactive = quality === 'alto';
  let boost = 0;
  let lastScrollY = window.scrollY;

  const updateBoost = (dt: number) => {
    const currentY = window.scrollY;
    const velocity = (currentY - lastScrollY) / Math.max(dt, 0.016) / 60;
    lastScrollY = currentY;
    boost += (velocity * 2.2 - boost) * Math.min(1, dt * 6);
  };

  const tick = (_time: number, dtMs: number) => {
    const dt = Math.min(dtMs / 1000, 0.05);
    if (reactive) {
      updateBoost(dt);
    }
    for (const row of rows) {
      moveTrack(row, dt, boost, reactive);
    }
  };

  const updateTicker = (active: boolean) => {
    if (active && !document.hidden) {
      lastScrollY = window.scrollY;
      boost = 0;
      gsap.ticker.add(tick);
    } else {
      gsap.ticker.remove(tick);
    }
  };
  const trigger = ScrollTrigger.create({
    trigger: root,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => updateTicker(self.isActive),
  });
  const onVisibility = () => updateTicker(trigger.isActive);
  onVisibility();
  document.addEventListener('visibilitychange', onVisibility);
  return () => {
    gsap.ticker.remove(tick);
    trigger.kill();
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('resize', measure);
    offsets[0] = rows[0]?.x ?? 0;
    offsets[1] = rows[1]?.x ?? 0;
  };
}

export function Marquee() {
  const { visible } = useSectionAdapter(adapter);
  const quality = useQuality();
  const rootRef = useRef<HTMLElement>(null);
  const trackARef = useRef<HTMLDivElement>(null);
  const trackBRef = useRef<HTMLDivElement>(null);
  const offsets = useRef<[number, number]>([0, 0]);

  useEffect(() => {
    const root = rootRef.current;
    const trackA = trackARef.current;
    const trackB = trackBRef.current;
    if (quality === 'baixo' || !visible || !root || !trackA || !trackB) {
      return;
    }
    return setupMarqueeMotion(root, trackA, trackB, offsets.current, quality);
  }, [quality, visible]);

  return (
    <section
      id="aromas"
      ref={rootRef}
      className={styles.marquee}
      data-marquee-quality={quality}
      aria-labelledby="aromas-titulo"
    >
      <h2 id="aromas-titulo" className={styles['sr-only']}>
        Aromas da Lua Arcana: {AROMAS.join(', ')}
      </h2>
      <div className={styles.row} aria-hidden="true">
        <div ref={trackARef} className={styles.track}>
          <TrackList offset={0} />
        </div>
      </div>
      <div className={`${styles.row} ${styles['row-second']}`} aria-hidden="true">
        <div ref={trackBRef} className={styles.track}>
          <TrackList offset={1} />
        </div>
      </div>
    </section>
  );
}
