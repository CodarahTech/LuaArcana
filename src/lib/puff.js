import gsap from 'gsap';

/**
 * Lufada de fumaça 2D num canvas (hover nos produtos).
 * Retorna { burst(x, y, amount) } — coordenadas relativas ao canvas.
 */
export function createPuff(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 96;
  const g = sprite.getContext('2d');
  const gr = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  gr.addColorStop(0, 'rgba(220,228,240,0.5)');
  gr.addColorStop(0.5, 'rgba(160,180,210,0.16)');
  gr.addColorStop(1, 'rgba(126,153,183,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 96, 96);

  const parts = [];
  let running = false;
  let W = 0, H = 0;
  const size = () => {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
  };
  size();
  addEventListener('resize', size);

  function loop(t, dtMs) {
    const dt = Math.min(dtMs / 1000, 0.05);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life += dt;
      if (p.life < 0) continue;
      const a = p.life / p.max;
      if (a >= 1) { parts.splice(i, 1); continue; }
      p.vx += Math.sin(t * 2 + p.ph + p.y * 0.02) * 30 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy *= 0.995;
      const r = p.r * (1 + a * 4.5);
      ctx.globalAlpha = Math.sin(a * Math.PI) * 0.22;
      ctx.drawImage(sprite, p.x - r, p.y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
    if (!parts.length) {
      running = false;
      gsap.ticker.remove(loop);
      ctx.clearRect(0, 0, W, H);
    }
  }

  return {
    resize: size,
    burst(x, y, amount = 40, spread = 30) {
      if (!W) size();
      for (let i = 0; i < amount; i++) {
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
    },
  };
}
