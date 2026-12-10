import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './marquee.css';

const AROMAS = ['Lavanda', 'Sálvia', 'Palo Santo', 'Mirra', 'Olíbano', 'Arruda', 'Canela', 'Alecrim'];

/** Duas faixas infinitas em direções opostas; a velocidade reage ao scroll. */
export function initMarquee({ reduced }, lenis) {
  const root = document.querySelector('[data-marquee]');
  const row = (outline) =>
    AROMAS.map((a, i) => `<span class="mq__item ${(i + outline) % 2 ? 'is-outline' : ''}">${a}</span><span class="mq__star">✦</span>`).join('');
  root.innerHTML = `
    <div class="mq__row" data-mq="1"><div class="mq__track">${row(0)}${row(0)}</div></div>
    <div class="mq__row mq__row--b" data-mq="-1"><div class="mq__track">${row(1)}${row(1)}</div></div>
  `;
  const rows = [...root.querySelectorAll('[data-mq]')].map((el) => ({
    dir: +el.dataset.mq,
    track: el.querySelector('.mq__track'),
    x: 0,
  }));
  if (reduced) return;
  const measure = () => rows.forEach((row) => { row.half = row.track.scrollWidth / 2; });
  measure();
  addEventListener('resize', measure);
  let boost = 0;
  let active = false;
  ScrollTrigger.create({ trigger: root, start: 'top bottom', end: 'bottom top', onToggle: (s) => (active = s.isActive) });

  gsap.ticker.add((_, dtMs) => {
    if (!active) return;
    const dt = Math.min(dtMs / 1000, 0.05);
    const v = lenis?.velocity ?? 0;
    boost += (v * 2.2 - boost) * Math.min(1, dt * 6);
    rows.forEach((r) => {
      const half = r.half;
      const speed = 60 + Math.abs(boost) * 40;
      const sign = boost < -0.5 ? -1 : 1; // rolar para cima inverte o sentido
      r.x -= r.dir * sign * speed * dt;
      if (r.x <= -half) r.x += half;
      if (r.x > 0) r.x -= half;
      r.track.style.transform = `translate3d(${r.x}px,0,0) skewX(${gsap.utils.clamp(-12, 12, -boost * 0.6 * r.dir)}deg)`;
    });
  });
}
