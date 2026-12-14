import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Quality } from '../../app/quality';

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
  useShadowBlur: boolean,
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
      if (useShadowBlur) {
        ctx.shadowColor = 'rgba(232,162,92,.9)';
        ctx.shadowBlur = 8;
      } else {
        ctx.shadowBlur = 0;
      }
    } else {
      ctx.fillStyle = `rgba(186,198,214,${0.08 + flick * 0.18})`;
      ctx.shadowBlur = 0;
    }
    ctx.fill();
  }
  ctx.shadowBlur = 0;
}

function startAshCanvas(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  mobile: boolean,
  quality: Quality,
): () => void {
  if (quality === 'baixo') {
    return () => {};
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return () => {};
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let particleCount = 120;
  if (mobile) {
    particleCount = 60;
  }
  if (quality === 'medio') {
    particleCount = 45;
  }
  const useShadowBlur = quality === 'alto';
  let minFrameMs = 0;
  if (quality === 'medio') {
    minFrameMs = 1000 / 30;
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
  let elapsedMs = 0;
  const tick = (time: number, dtMs: number) => {
    if (minFrameMs > 0) {
      elapsedMs += dtMs;
      if (elapsedMs < minFrameMs) {
        return;
      }
      const stepSec = Math.min(elapsedMs / 1000, 0.05);
      elapsedMs = 0;
      drawAshFrame(ctx, parts, width, height, dpr, time, stepSec, useShadowBlur);
      return;
    }
    drawAshFrame(ctx, parts, width, height, dpr, time, Math.min(dtMs / 1000, 0.05), useShadowBlur);
  };
  const bounds = root.getBoundingClientRect();
  let inView = bounds.top < window.innerHeight && bounds.bottom > 0;
  const updateTicker = () => {
    if (inView && !document.hidden) {
      gsap.ticker.add(tick);
    } else {
      gsap.ticker.remove(tick);
    }
  };
  let observer: IntersectionObserver | undefined;
  if (typeof IntersectionObserver === 'function') {
    observer = new IntersectionObserver(([entry]) => {
      inView = !!entry?.isIntersecting && entry.intersectionRatio > 0;
      updateTicker();
    });
    observer.observe(root);
  }
  updateTicker();
  document.addEventListener('visibilitychange', updateTicker);

  return () => {
    gsap.ticker.remove(tick);
    observer?.disconnect();
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', updateTicker);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
  };
}

export function setupManifestoMotion(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  text: HTMLParagraphElement,
  quality: Quality = 'alto',
): () => void {
  if (quality === 'baixo') {
    return () => {};
  }
  gsap.registerPlugin(ScrollTrigger);
  const mobile = window.matchMedia('(max-width: 768px)').matches;
  const stats = [...root.querySelectorAll<HTMLElement>('[data-stat-to]')].map((el) => ({
    el,
    original: el.textContent,
  }));

  const context = gsap.context(() => {
    gsap.fromTo(
      Array.from(text.children),
      { opacity: 0.15 },
      {
        opacity: 1,
        duration: 1,
        stagger: 1,
        ease: 'none',
        scrollTrigger: { trigger: text, start: 'top 88%', end: 'bottom 54%', scrub: true },
      },
    );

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

  const stopAsh = startAshCanvas(root, canvas, mobile, quality);
  return () => {
    stopAsh();
    context.revert();
    for (const { el, original } of stats) {
      el.textContent = original;
    }
  };
}
