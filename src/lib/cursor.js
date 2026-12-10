import gsap from 'gsap';
import { ringSVG } from './moonRing.js';

/**
 * Cursor: ponto de brasa com rastro curto de fumaça.
 * Sobre links e botões vira um anel lunar.
 */
export function initCursor({ reduced }) {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  document.documentElement.classList.add('has-cursor');

  const el = document.querySelector('.cursor');
  const ring = el.querySelector('[data-cursor-ring]');
  ring.innerHTML = ringSVG({ spikes: true, strokeScale: 2.6 });
  const canvas = document.querySelector('.cursor-trail');
  const ctx = canvas.getContext('2d');
  let dpr = Math.min(devicePixelRatio || 1, 1.25);

  const resize = () => {
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
  };
  resize();
  addEventListener('resize', resize);

  // sprite de fumaça pré-renderizado
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 64;
  {
    const g = sprite.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(200,212,230,0.55)');
    gr.addColorStop(0.45, 'rgba(150,170,200,0.18)');
    gr.addColorStop(1, 'rgba(126,153,183,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
  }

  const pos = { x: innerWidth / 2, y: innerHeight / 2 };
  const target = { x: pos.x, y: pos.y };
  const puffs = [];
  let last = { x: pos.x, y: pos.y };
  let shown = false;

  addEventListener(
    'pointermove',
    (e) => {
      target.x = e.clientX;
      target.y = e.clientY;
      if (!shown) {
        shown = true;
        pos.x = target.x; pos.y = target.y;
        last = { ...pos };
        gsap.to(el, { opacity: 1, duration: 0.4 });
      }
    },
    { passive: true }
  );
  document.addEventListener('pointerleave', () => gsap.to(el, { opacity: 0, duration: 0.3 }));
  document.addEventListener('pointerenter', () => shown && gsap.to(el, { opacity: 1, duration: 0.3 }));
  addEventListener('pointerdown', () => el.classList.add('is-down'));
  addEventListener('pointerup', () => el.classList.remove('is-down'));

  const SEL = 'a, button:not(:disabled), [data-cursor], input, select, label, summary, [role="button"]';
  document.addEventListener('pointerover', (e) => {
    if (e.target.closest(SEL)) el.classList.add('is-hover');
  });
  document.addEventListener('pointerout', (e) => {
    const from = e.target.closest(SEL);
    const to = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest(SEL);
    if (from && !to) el.classList.remove('is-hover');
  });

  gsap.ticker.add((_, dtMs) => {
    if (!shown || (pos.x === target.x && pos.y === target.y && !puffs.length)) return;
    const dt = Math.min(dtMs / 1000, 0.05);
    const k = 1 - Math.pow(0.0001, dt); // segue rápido, mas suave
    pos.x += (target.x - pos.x) * k;
    pos.y += (target.y - pos.y) * k;
    if (Math.abs(target.x - pos.x) < 0.1) pos.x = target.x;
    if (Math.abs(target.y - pos.y) < 0.1) pos.y = target.y;
    el.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;

    // emite fumaça conforme o deslocamento
    if (!reduced) {
      const dx = pos.x - last.x, dy = pos.y - last.y;
      const dist = Math.hypot(dx, dy);
      const steps = Math.min(6, Math.floor(dist / 6));
      for (let i = 0; i < steps; i++) {
        const t = i / Math.max(1, steps);
        puffs.push({
          x: last.x + dx * t,
          y: last.y + dy * t,
          vx: (Math.random() - 0.5) * 12 - dx * 0.6,
          vy: -10 - Math.random() * 18,
          r: 4 + Math.random() * 3,
          life: 0,
          max: 0.7 + Math.random() * 0.5,
        });
      }
      if (steps) last = { x: pos.x, y: pos.y };
      if (puffs.length > 140) puffs.splice(0, puffs.length - 140);
    }

    if (!puffs.length) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.life += dt;
      const a = p.life / p.max;
      if (a >= 1) {
        puffs.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt + Math.sin(p.life * 6 + p.y * 0.05) * 0.3;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      const r = p.r + a * 22;
      ctx.globalAlpha = (1 - a) * (1 - a) * 0.5;
      ctx.drawImage(sprite, p.x - r, p.y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
  });
}
