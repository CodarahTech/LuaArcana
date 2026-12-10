import { useEffect, useRef } from 'react';
import styles from './ScrollMoon.module.scss';

const PHASES = [-44, -62, -80, -101, -125, -151, 180, 152, 124, 100, 77, 60, 41];

function scrollProgress(): number {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  if (max <= 0) {
    return 0;
  }
  return Math.min(1, Math.max(0, window.scrollY / max));
}

export function ScrollMoon() {
  const root = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = root.current;
    if (!svg) {
      return;
    }
    const fills = Array.from(svg.querySelectorAll<SVGCircleElement>('[data-fill]'));
    let frame = 0;

    function update() {
      frame = 0;
      const progress = scrollProgress();
      const lit = Math.round(progress * fills.length);
      fills.forEach((fill, index) => {
        fill.style.opacity = '0';
        if (index < lit) {
          fill.style.opacity = '0.95';
        }
      });
    }

    function schedule() {
      if (frame === 0) {
        frame = window.requestAnimationFrame(update);
      }
    }

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame !== 0) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, []);

  return (
    <a className={styles.moon} href="#topo" aria-label="Voltar ao topo" title="Voltar ao topo">
      <svg ref={root} viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="5">
        <circle cx="100" cy="100" r="88" />
        <circle cx="100" cy="100" r="54" />
        {PHASES.map((angle) => {
          const radians = (angle * Math.PI) / 180;
          const cx = 100 + 71 * Math.cos(radians);
          const cy = 100 + 71 * Math.sin(radians);
          return (
            <g key={angle}>
              <circle cx={cx} cy={cy} r="11" />
              <circle data-fill cx={cx} cy={cy} r="11" fill="currentColor" style={{ opacity: 0 }} />
            </g>
          );
        })}
      </svg>
    </a>
  );
}
