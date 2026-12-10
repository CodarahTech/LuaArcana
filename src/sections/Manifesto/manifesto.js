import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './manifesto.css';

/** Manifesto: palavras acendem com o scroll (0.15 → 1) e cinzas/brasas flutuam ao fundo. */
export function initManifesto({ reduced, mobile }) {
  const root = document.getElementById('manifesto');
  const text = root.querySelector('[data-manifesto]');
  const split = SplitText.create(text, { type: 'words', wordsClass: 'mf-word' });

  gsap.set(split.words, { opacity: 0.15 });
  gsap.to(split.words, {
    opacity: 1,
    stagger: 0.1,
    ease: 'none',
    scrollTrigger: { trigger: text, start: 'top 78%', end: 'bottom 42%', scrub: true },
  });
  // as palavras em itálico ganham um brilho morno no fim
  gsap.to(text.querySelectorAll('em .mf-word, em'), {
    color: '#ffffff',
    textShadow: '0 0 30px rgba(40,112,151,.8)',
    scrollTrigger: { trigger: text, start: 'bottom 60%', end: 'bottom 40%', scrub: true },
  });

  // ---- cinzas e brasas ----
  const canvas = root.querySelector('[data-ash]');
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const N = reduced ? 30 : mobile ? 60 : 120;
  let W = 0, H = 0;
  const parts = [];
  const resize = () => {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
  };
  resize();
  addEventListener('resize', resize);
  for (let i = 0; i < N; i++) {
    const ember = Math.random() < 0.18;
    parts.push({
      x: Math.random() * W,
      y: Math.random() * H,
      r: ember ? 1 + Math.random() * 1.6 : 0.6 + Math.random() * 1.8,
      vy: -(4 + Math.random() * 12),
      ph: Math.random() * 10,
      ember,
    });
  }
  let active = false;
  ScrollTrigger.create({ trigger: root, start: 'top bottom', end: 'bottom top', onToggle: (s) => (active = s.isActive) });
  gsap.ticker.add((t, dtMs) => {
    if (!active) return;
    const dt = Math.min(dtMs / 1000, 0.05);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.y += p.vy * dt;
      p.x += Math.sin(t * 0.4 + p.ph) * 6 * dt;
      if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
      const flick = 0.5 + 0.5 * Math.sin(t * (p.ember ? 3 : 1) + p.ph);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      if (p.ember) {
        ctx.fillStyle = `rgba(232,162,92,${0.35 + flick * 0.55})`;
        ctx.shadowColor = 'rgba(232,162,92,.9)';
        ctx.shadowBlur = 8;
      } else {
        ctx.fillStyle = `rgba(186,198,214,${0.08 + flick * 0.18})`;
        ctx.shadowBlur = 0;
      }
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  });
}
