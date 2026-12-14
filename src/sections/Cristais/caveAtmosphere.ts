import type { Quality } from '../../app/quality';

function createMotes(count: number) {
  return Array.from({ length: count }, () => ({
    x: Math.random(),
    y: Math.random(),
    radius: 0.35 + Math.random() * 1.25,
    speed: 0.005 + Math.random() * 0.015,
    phase: Math.random() * 6,
  }));
}

function resolveMoteConfig(quality: Quality) {
  const mobile = matchMedia('(max-width: 820px), (pointer: coarse)').matches;
  if (quality === 'medio') {
    return { moteCount: 24, frameInterval: 50 };
  }
  if (mobile) {
    return { moteCount: 24, frameInterval: 48 };
  }
  return { moteCount: 48, frameInterval: 32 };
}

export function bindCaveAtmosphere(
  layer: HTMLDivElement,
  canvas: HTMLCanvasElement,
  quality: Quality = 'alto',
) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const context = canvas.getContext('2d');
  if (quality === 'baixo') {
    layer.dataset.active = 'false';
    if (context) {
      context.clearRect(0, 0, canvas.width, canvas.height);
    }
    return () => {};
  }
  const { moteCount, frameInterval } = resolveMoteConfig(quality);
  const motes = createMotes(moteCount);
  let frame = 0;
  let last = 0;
  let intersecting = false;

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  }

  function draw(now: number) {
    frame = requestAnimationFrame(draw);
    if (!context || now - last < frameInterval) {
      return;
    }
    last = now;
    const time = now / 1000;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#96c3eb';
    for (const mote of motes) {
      const x = mote.x + Math.sin(time * 0.3 + mote.phase) * 0.012;
      const y = 1 - ((mote.y + time * mote.speed) % 1);
      const beam = Math.max(0, Math.sin((x * 3 - y * 1.4) * Math.PI + 0.6));
      context.globalAlpha = 0.1 + beam * (0.38 + Math.sin(time * 2 + mote.phase) * 0.16);
      context.beginPath();
      context.arc(x * canvas.width, y * canvas.height, mote.radius, 0, Math.PI * 2);
      context.fill();
    }
  }

  function sync() {
    const active = intersecting && !document.hidden && !motion.matches;
    layer.dataset.active = String(active);
    if (active) {
      layer.dataset.entered = 'true';
      if (!frame && context) {
        resize();
        frame = requestAnimationFrame(draw);
      }
    } else if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  const intersection = new IntersectionObserver(([entry]) => {
    intersecting = Boolean(entry?.isIntersecting && entry.intersectionRatio > 0);
    sync();
  });
  const dimensions = new ResizeObserver(resize);
  intersection.observe(layer);
  dimensions.observe(canvas);
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  return () => {
    cancelAnimationFrame(frame);
    intersection.disconnect();
    dimensions.disconnect();
    motion.removeEventListener('change', sync);
    document.removeEventListener('visibilitychange', sync);
  };
}
