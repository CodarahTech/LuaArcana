import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { useQuality } from '../app/quality';

interface TrailPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  max: number;
}

const INTERACTIVE_SELECTOR =
  'a, button:not(:disabled), [data-cursor], input, select, label, summary, [role="button"]';

function createTrailSprite(): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = 64;
  sprite.height = 64;
  const g = sprite.getContext('2d');
  if (!g) {
    return sprite;
  }
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(200,212,230,0.55)');
  gr.addColorStop(0.45, 'rgba(150,170,200,0.18)');
  gr.addColorStop(1, 'rgba(126,153,183,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return sprite;
}

function appendMovementPuffs(
  puffs: TrailPuff[],
  last: { x: number; y: number },
  pos: { x: number; y: number },
): boolean {
  const dx = pos.x - last.x;
  const dy = pos.y - last.y;
  const dist = Math.hypot(dx, dy);
  const steps = Math.min(6, Math.floor(dist / 6));
  for (let i = 0; i < steps; i += 1) {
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
  if (puffs.length > 140) {
    puffs.splice(0, puffs.length - 140);
  }
  return steps > 0;
}

function renderTrailPuffs(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  puffs: TrailPuff[],
  dpr: number,
  dt: number,
): void {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  if (puffs.length === 0) {
    return;
  }
  ctx.globalCompositeOperation = 'lighter';
  for (let i = puffs.length - 1; i >= 0; i -= 1) {
    const p = puffs[i];
    if (!p) {
      continue;
    }
    p.life += dt;
    const progress = p.life / p.max;
    if (progress >= 1) {
      puffs.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt + Math.sin(p.life * 6 + p.y * 0.05) * 0.3;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    const radius = p.r + progress * 22;
    ctx.globalAlpha = (1 - progress) * (1 - progress) * 0.5;
    ctx.drawImage(sprite, p.x - radius, p.y - radius, radius * 2, radius * 2);
  }
  ctx.globalAlpha = 1;
}

function attachCursorDom(target: HTMLDivElement, withTrail: boolean) {
  document.documentElement.classList.add('has-cursor');
  target.classList.add('cursor');
  const dot = document.createElement('span');
  dot.className = 'cursor-dot';
  dot.setAttribute('aria-hidden', 'true');
  target.appendChild(dot);

  if (!withTrail) {
    return { dot, canvas: null, ctx: null };
  }
  const canvas = document.createElement('canvas');
  canvas.className = 'cursor-trail';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);

  return { dot, canvas, ctx: canvas.getContext('2d') };
}

function bindCursorDomEvents(
  target: HTMLDivElement,
  onResize: () => void,
  onMove: (event: PointerEvent) => void,
  isShown: () => boolean,
): () => void {
  const onLeave = () => {
    target.style.opacity = '0';
  };
  const onEnter = () => {
    if (isShown()) {
      target.style.opacity = '1';
    }
  };
  const onDown = () => target.classList.add('is-down');
  const onUp = () => target.classList.remove('is-down');
  const isInteractive = (target: EventTarget | null) =>
    target instanceof Element && target.closest(INTERACTIVE_SELECTOR) !== null;
  const onOver = (event: PointerEvent) => {
    if (isInteractive(event.target)) {
      target.classList.add('is-hover');
    }
  };
  const onOut = (event: PointerEvent) => {
    if (isInteractive(event.target) && !isInteractive(event.relatedTarget)) {
      target.classList.remove('is-hover');
    }
  };

  window.addEventListener('resize', onResize);
  window.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerleave', onLeave);
  document.addEventListener('pointerenter', onEnter);
  window.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  document.addEventListener('pointerover', onOver);
  document.addEventListener('pointerout', onOut);

  return () => {
    window.removeEventListener('resize', onResize);
    window.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerleave', onLeave);
    document.removeEventListener('pointerenter', onEnter);
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    document.removeEventListener('pointerover', onOver);
    document.removeEventListener('pointerout', onOut);
  };
}

function startCursorSession(target: HTMLDivElement, withTrail: boolean): () => void {
  const { dot, canvas, ctx } = attachCursorDom(target, withTrail);
  const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
  const sprite = ctx && createTrailSprite();
  const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const goal = { x: pos.x, y: pos.y };
  let last = { x: pos.x, y: pos.y };
  const puffs: TrailPuff[] = [];
  let shown = false;
  let running = false;

  const resize = () => {
    if (canvas) {
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
    }
  };
  resize();

  const tick = (_time: number, dtMs: number) => {
    const dt = Math.min(dtMs / 1000, 0.05);
    const k = 1 - Math.pow(0.0001, dt);
    pos.x += (goal.x - pos.x) * k;
    pos.y += (goal.y - pos.y) * k;
    if (Math.abs(goal.x - pos.x) < 0.1) {
      pos.x = goal.x;
    }
    if (Math.abs(goal.y - pos.y) < 0.1) {
      pos.y = goal.y;
    }
    target.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;

    if (ctx && appendMovementPuffs(puffs, last, pos)) {
      last = { x: pos.x, y: pos.y };
    }
    if (ctx && sprite) {
      renderTrailPuffs(ctx, sprite, puffs, dpr, dt);
    }
    if (pos.x === goal.x && pos.y === goal.y && puffs.length === 0) {
      running = false;
      gsap.ticker.remove(tick);
    }
  };

  const onMove = (event: PointerEvent) => {
    if (event.pointerType && event.pointerType !== 'mouse') {
      return;
    }
    goal.x = event.clientX;
    goal.y = event.clientY;
    if (!shown) {
      shown = true;
      pos.x = goal.x;
      pos.y = goal.y;
      last = { x: pos.x, y: pos.y };
      target.style.opacity = '1';
    }
    if (!running) {
      running = true;
      gsap.ticker.add(tick);
    }
  };

  const stopEvents = bindCursorDomEvents(target, resize, onMove, () => shown);
  return () => {
    gsap.ticker.remove(tick);
    stopEvents();
    canvas?.remove();
    dot.remove();
    target.classList.remove('cursor', 'is-hover', 'is-down');
    target.style.removeProperty('transform');
    target.style.removeProperty('opacity');
    document.documentElement.classList.remove('has-cursor');
  };
}

export function useCursor(ref: RefObject<HTMLDivElement | null>) {
  const quality = useQuality();
  useEffect(() => {
    const target = ref.current;
    if (!target || quality === 'baixo' || typeof window.matchMedia !== 'function') {
      return;
    }
    const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let stopSession: (() => void) | null = null;

    function sync() {
      stopSession?.();
      stopSession = null;
      if (pointerQuery.matches && !reducedQuery.matches && target) {
        stopSession = startCursorSession(target, quality === 'alto');
      }
    }

    pointerQuery.addEventListener('change', sync);
    reducedQuery.addEventListener('change', sync);
    sync();

    return () => {
      pointerQuery.removeEventListener('change', sync);
      reducedQuery.removeEventListener('change', sync);
      stopSession?.();
      stopSession = null;
    };
  }, [quality, ref]);
}
