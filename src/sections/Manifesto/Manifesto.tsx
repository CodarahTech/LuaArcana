import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useSectionAdapter } from '../../hooks/useSectionAdapter';
import styles from './Manifesto.module.scss';

const adapter = { id: 'manifesto' };

interface AshParticle {
  x: number;
  y: number;
  r: number;
  vy: number;
  ph: number;
  ember: boolean;
}

function createAshParticles(count: number, width: number, height: number): AshParticle[] {
  const particles: AshParticle[] = [];
  for (let i = 0; i < count; i += 1) {
    const ember = Math.random() < 0.18;
    let radius = 0.6 + Math.random() * 1.8;
    if (ember) {
      radius = 1 + Math.random() * 1.6;
    }
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      r: radius,
      vy: -(4 + Math.random() * 12),
      ph: Math.random() * 10,
      ember,
    });
  }
  return particles;
}

function drawAshFrame(
  ctx: CanvasRenderingContext2D,
  parts: readonly AshParticle[],
  width: number,
  height: number,
  dpr: number,
  time: number,
  dt: number,
) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  for (const part of parts) {
    part.y += part.vy * dt;
    part.x += Math.sin(time * 0.4 + part.ph) * 6 * dt;
    if (part.y < -10) {
      part.y = height + 10;
      part.x = Math.random() * width;
    }
    let freq = 1;
    if (part.ember) {
      freq = 3;
    }
    const flick = 0.5 + 0.5 * Math.sin(time * freq + part.ph);
    ctx.beginPath();
    ctx.arc(part.x, part.y, part.r, 0, Math.PI * 2);
    if (part.ember) {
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
}

function startAshCanvas(root: HTMLElement, canvas: HTMLCanvasElement, mobile: boolean): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return () => {};
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let particleCount = 120;
  if (mobile) {
    particleCount = 60;
  }
  let width = 0;
  let height = 0;
  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
  };
  resize();
  window.addEventListener('resize', resize);

  const parts = createAshParticles(particleCount, width, height);
  const tick = (time: number, dtMs: number) => {
    drawAshFrame(ctx, parts, width, height, dpr, time, Math.min(dtMs / 1000, 0.05));
  };
  const updateTicker = (active: boolean) => {
    if (active && !document.hidden) {
      gsap.ticker.add(tick);
    } else {
      gsap.ticker.remove(tick);
    }
  };
  const trigger = ScrollTrigger.create({
    trigger: root,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => {
      updateTicker(self.isActive);
    },
  });
  const onVisibility = () => updateTicker(trigger.isActive);
  onVisibility();
  document.addEventListener('visibilitychange', onVisibility);

  return () => {
    gsap.ticker.remove(tick);
    trigger.kill();
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}

function setupManifestoMotion(
  root: HTMLElement,
  textEl: HTMLParagraphElement,
  canvas: HTMLCanvasElement,
): () => void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    return () => {};
  }
  gsap.registerPlugin(ScrollTrigger, SplitText);
  const mobile = window.matchMedia('(max-width: 768px)').matches;
  const stats = [...root.querySelectorAll<HTMLElement>('[data-stat-to]')].map((el) => ({
    el,
    original: el.textContent,
  }));

  const context = gsap.context(() => {
    const split = SplitText.create(textEl, { type: 'words', wordsClass: styles.word });
    gsap.set(split.words, { opacity: 0.35 });
    gsap.to(split.words, {
      opacity: 1,
      stagger: 0.1,
      ease: 'none',
      scrollTrigger: { trigger: textEl, start: 'top 78%', end: 'bottom 58%', scrub: true },
    });
    gsap.to(textEl.querySelectorAll('em'), {
      color: '#ffffff',
      scrollTrigger: { trigger: textEl, start: 'bottom 68%', end: 'bottom 48%', scrub: true },
    });

    for (const { el } of stats) {
      const target = Number.parseFloat(el.dataset.statTo ?? '0');
      const suffix = el.dataset.suffix ?? '';
      const counter = { value: 0 };
      gsap.to(counter, {
        value: target,
        duration: 0.6,
        ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 92%', once: true },
        onStart() {
          el.textContent = `0${suffix}`;
        },
        onUpdate() {
          el.textContent = `${Math.round(counter.value)}${suffix}`;
        },
        onComplete() {
          el.textContent = `${target}${suffix}`;
        },
      });
    }
  }, root);

  const stopAsh = startAshCanvas(root, canvas, mobile);
  return () => {
    stopAsh();
    context.revert();
    for (const { el, original } of stats) {
      el.textContent = original;
    }
  };
}

export function Manifesto() {
  const { visible } = useSectionAdapter(adapter);
  const rootRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const textEl = textRef.current;
    const canvas = canvasRef.current;
    if (!visible || !root || !textEl || !canvas) {
      return;
    }
    return setupManifestoMotion(root, textEl, canvas);
  }, [visible]);

  return (
    <section
      id="manifesto"
      ref={rootRef}
      className={styles.manifesto}
      aria-labelledby="manifesto-titulo"
    >
      <canvas ref={canvasRef} className={styles.ash} aria-hidden="true" />
      <div className={styles.inner}>
        <h2 id="manifesto-titulo" className={styles['sr-only']}>
          Manifesto
        </h2>
        <p ref={textRef} className={styles.text}>
          Cada fumaça carrega <em>uma intenção</em>. Na Lua Arcana, cada incenso nasce para
          acompanhar um ciclo: <em>o da lua</em>, o seu, o da casa.
        </p>
        <div className={styles.stats}>
          <div>
            <strong data-stat-to="4">4</strong>
            <span>fases, quatro rituais</span>
          </div>
          <div>
            <strong data-stat-to="28">28</strong>
            <span>dias de um ciclo lunar</span>
          </div>
          <div>
            <strong data-stat-to="100" data-suffix="%">
              100%
            </strong>
            <span>feito à mão, com calma</span>
          </div>
        </div>
      </div>
    </section>
  );
}
