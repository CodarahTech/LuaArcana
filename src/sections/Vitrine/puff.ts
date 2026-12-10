import gsap from 'gsap';

interface PuffParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  max: number;
  ph: number;
}

export interface PuffController {
  readonly resize: () => void;
  readonly burst: (x: number, y: number, amount?: number, spread?: number) => void;
  readonly dispose: () => void;
}

function createSmokeSprite(): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = 96;
  sprite.height = 96;
  const g = sprite.getContext('2d');
  if (!g) {
    return sprite;
  }
  const gr = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  gr.addColorStop(0, 'rgba(220,228,240,0.5)');
  gr.addColorStop(0.5, 'rgba(160,180,210,0.16)');
  gr.addColorStop(1, 'rgba(126,153,183,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 96, 96);
  return sprite;
}

function stepParticle(p: PuffParticle, timeSec: number, dt: number): boolean {
  p.life += dt;
  if (p.life < 0) {
    return true;
  }
  if (p.life / p.max >= 1) {
    return false;
  }
  p.vx += Math.sin(timeSec * 2 + p.ph + p.y * 0.02) * 30 * dt;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.vy *= 0.995;
  return true;
}

function drawParticles(
  context: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  parts: PuffParticle[],
  width: number,
  height: number,
  dpr: number,
  timeSec: number,
  dt: number,
): void {
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  context.clearRect(0, 0, width, height);
  context.globalCompositeOperation = 'lighter';

  for (let i = parts.length - 1; i >= 0; i -= 1) {
    const p = parts[i];
    if (!p || !stepParticle(p, timeSec, dt)) {
      parts.splice(i, 1);
      continue;
    }
    if (p.life < 0) {
      continue;
    }
    const progress = p.life / p.max;
    const radius = p.r * (1 + progress * 4.5);
    context.globalAlpha = Math.sin(progress * Math.PI) * 0.22;
    context.drawImage(sprite, p.x - radius, p.y - radius, radius * 2, radius * 2);
  }
  context.globalAlpha = 1;
}

/**
 * Lufada de fumaça 2D em canvas para o hover dos produtos da Vitrine.
 */
export function createPuff(canvas: HTMLCanvasElement | null): PuffController | null {
  if (!canvas) {
    return null;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return null;
  }
  const context = ctx;
  const targetCanvas = canvas;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const sprite = createSmokeSprite();
  const parts: PuffParticle[] = [];
  let running = false;
  let width = 0;
  let height = 0;

  function resize() {
    width = targetCanvas.clientWidth;
    height = targetCanvas.clientHeight;
    targetCanvas.width = Math.round(width * dpr);
    targetCanvas.height = Math.round(height * dpr);
  }

  function loop(timeSec: number, dtMs: number) {
    const dt = Math.min(dtMs / 1000, 0.05);
    drawParticles(context, sprite, parts, width, height, dpr, timeSec, dt);
    if (parts.length === 0) {
      running = false;
      gsap.ticker.remove(loop);
      context.clearRect(0, 0, width, height);
    }
  }

  function burst(x: number, y: number, amount = 40, spread = 30) {
    if (width === 0) {
      resize();
    }
    for (let i = 0; i < amount; i += 1) {
      parts.push({
        x: x + (Math.random() - 0.5) * spread,
        y: y + Math.random() * 10,
        vx: (Math.random() - 0.5) * 50,
        vy: -40 - Math.random() * 70,
        r: 10 + Math.random() * 16,
        life: -Math.random() * 0.5,
        max: 1.6 + Math.random() * 1.2,
        ph: Math.random() * 10,
      });
    }
    if (!running) {
      running = true;
      gsap.ticker.add(loop);
    }
  }

  resize();
  let observer: ResizeObserver | null = null;
  if (typeof ResizeObserver === 'function') {
    observer = new ResizeObserver(resize);
    observer.observe(targetCanvas);
  }
  window.addEventListener('resize', resize);

  function dispose() {
    running = false;
    parts.length = 0;
    gsap.ticker.remove(loop);
    window.removeEventListener('resize', resize);
    observer?.disconnect();
    context.clearRect(0, 0, width, height);
  }

  return { resize, burst, dispose };
}

export function attachHoverPuff(options: {
  readonly root: HTMLElement;
  readonly stage: HTMLElement | null;
  readonly puffCanvas: HTMLCanvasElement | null;
  readonly items: readonly HTMLElement[];
  readonly arts: readonly HTMLElement[];
  readonly hoverClass: string;
  readonly isReduced: () => boolean;
  readonly getCurrent: () => number;
}): () => void {
  const { root, stage, puffCanvas, items, arts, hoverClass, isReduced, getCurrent } = options;
  const mobile = window.matchMedia('(max-width: 900px)').matches;
  let puff = null as PuffController | null;
  if (!isReduced() && !mobile) {
    puff = createPuff(puffCanvas);
  }
  const cleanups: Array<() => void> = [];

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const art = arts[i];
    if (!item) {
      continue;
    }
    const onEnter = () => {
      if (i !== getCurrent()) {
        return;
      }
      root.classList.add(hoverClass);
      if (puff && art && stage) {
        const r = art.getBoundingClientRect();
        const s = stage.getBoundingClientRect();
        puff.burst(r.left - s.left + r.width / 2, r.top - s.top + r.height * 0.15, 40, r.width * 0.3);
      }
    };
    const onLeave = () => root.classList.remove(hoverClass);
    item.addEventListener('pointerenter', onEnter);
    item.addEventListener('pointerleave', onLeave);
    cleanups.push(() => {
      item.removeEventListener('pointerenter', onEnter);
      item.removeEventListener('pointerleave', onLeave);
    });
  }

  return () => {
    root.classList.remove(hoverClass);
    for (const stop of cleanups) {
      stop();
    }
    puff?.dispose();
  };
}
