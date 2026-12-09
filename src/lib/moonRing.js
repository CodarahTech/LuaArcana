/**
 * Anel de fases da lua — redesenhado em SVG próprio a partir da logo Lua Arcana.
 * O arquivo original vem como formas preenchidas; aqui cada traço é um path com
 * stroke (pathLength = 1), o que permite desenhar traço a traço (stroke-dasharray).
 *
 * Espaço de coordenadas: 200 x 200, centro (100, 100).
 * Proporções medidas na logo vertical: anel externo R=88, anel interno 0.61R,
 * 13 luas a 0.81R, do crescente minguante (1h) passando pela esquerda até as 4h.
 */

const TAU = Math.PI * 2;
const C = 100;
const R_OUT = 88;
const R_IN = 53.6;
const R_MOONS = 71;

function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

/** multiplicador radial orgânico — dá o ar de traço feito à mão */
function wobble(seed, amp) {
  const r = rng(seed + 7);
  const k = [r() * TAU, r() * TAU, r() * TAU, r() * TAU];
  return (a) =>
    1 +
    amp *
      (0.5 * Math.sin(2 * a + k[0]) +
        0.3 * Math.sin(3 * a + k[1]) +
        0.14 * Math.sin(5 * a + k[2]) +
        0.06 * Math.sin(9 * a + k[3]));
}

function arc(cx, cy, r, a0, a1, seed, amp = 0.02) {
  const w = wobble(seed, amp);
  const n = Math.max(14, Math.ceil(Math.abs(a1 - a0) * r * 0.55));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    const rr = r * w(a);
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return pts;
}

function circleIntersectX(r, d, rho) {
  // círculo A (0,0,r) e B (d,0,rho): x da interseção
  const x = (r * r - rho * rho + d * d) / (2 * d);
  const y = Math.sqrt(Math.max(0, r * r - x * x));
  return [x, y];
}

// [ângulo (graus, y para baixo), raio relativo a R_OUT, tipo]
const MOONS = [
  [-44, 0.061, 'crescent', 0.62],
  [-62, 0.074, 'crescent', 0.55],
  [-80, 0.088, 'crescent', 0.48],
  [-101, 0.119, 'full'],
  [-125, 0.142, 'full'],
  [-151, 0.162, 'full'],
  [180, 0.176, 'gibbous', 0.18],
  [152, 0.162, 'gibbous', 0.2],
  [124, 0.135, 'gibbous', 0.22],
  [100, 0.119, 'full'],
  [77, 0.088, 'full'],
  [60, 0.07, 'full'],
  [41, 0.061, 'full'],
];

let cache = null;

/**
 * Retorna a geometria do anel:
 * strokes: [{ pts, w, group, moon? }]  — polilinhas em ordem de desenho
 * dots:    [{ x, y, r }]
 * spikes:  [{ pts }]  — as pontas afinadas da linha horizontal
 * moons:   [{ x, y, r, i }]
 */
export function ringGeometry() {
  if (cache) return cache;
  const strokes = [];
  const gOut = 3.6 / R_OUT;
  const gIn = 4.2 / R_IN;

  // anel externo (duas metades, com respiro onde a linha cruza)
  strokes.push({ pts: arc(C, C, R_OUT, Math.PI + gOut, TAU - gOut, 1, 0.012), w: 1.6, group: 'outer' });
  strokes.push({ pts: arc(C, C, R_OUT, gOut, Math.PI - gOut, 2, 0.012), w: 1.6, group: 'outer' });
  // anel interno
  strokes.push({ pts: arc(C, C, R_IN, Math.PI + gIn, TAU - gIn, 3, 0.014), w: 1.15, group: 'inner' });
  strokes.push({ pts: arc(C, C, R_IN, gIn, Math.PI - gIn, 4, 0.014), w: 1.15, group: 'inner' });

  const moons = [];
  MOONS.forEach(([deg, rr, type, k], i) => {
    const a = (deg * Math.PI) / 180;
    const r = rr * R_OUT;
    const x = C + Math.cos(a) * R_MOONS;
    const y = C + Math.sin(a) * R_MOONS;
    const seed = 20 + i * 3;
    moons.push({ x, y, r, i, type });
    if (type === 'full') {
      strokes.push({ pts: arc(x, y, r, -Math.PI / 2, TAU - Math.PI / 2, seed, 0.05), w: 1, group: 'moon', moon: i });
    } else if (type === 'crescent') {
      // crescente minguante: "C" aberto para a direita
      const d = k * r;
      const rho = 0.95 * r;
      const [ix, iy] = circleIntersectX(r, d, rho);
      const alpha = Math.atan2(iy, ix);
      const outer = arc(x, y, r, alpha, TAU - alpha, seed, 0.045);
      const b0 = Math.atan2(-iy, ix - d) + TAU; // ponto superior visto de B
      const b1 = Math.atan2(iy, ix - d); // ponto inferior visto de B
      // de cima para baixo pela esquerda: continua o traço de onde o arco externo terminou
      const inner = arc(x + d, y, rho, b0, b1, seed + 1, 0.03);
      strokes.push({ pts: outer.concat(inner), w: 1, group: 'moon', moon: i });
    } else {
      // gibosa: círculo + segundo contorno deslocado (traço duplo da logo)
      strokes.push({ pts: arc(x, y, r, -Math.PI / 2, TAU - Math.PI / 2, seed, 0.045), w: 1, group: 'moon', moon: i });
      const d = k * r;
      const rho = 0.93 * r;
      strokes.push({
        pts: arc(x + d, y, rho, Math.PI * 0.56, Math.PI * 1.44, seed + 2, 0.03),
        w: 0.85,
        group: 'moon',
        moon: i,
      });
    }
  });

  // linha horizontal com respiros nos pontos
  const xOutL = C - R_OUT, xOutR = C + R_OUT, xInL = C - R_IN, xInR = C + R_IN;
  const line = (a, b) => [[a, C], [b, C]];
  strokes.push({ pts: line(xInL + 3, C - 4), w: 0.7, group: 'line' });
  strokes.push({ pts: line(C + 4, xInR - 3), w: 0.7, group: 'line' });
  strokes.push({ pts: line(xInR + 3, xOutR - 3), w: 0.7, group: 'line' });

  const dots = [
    { x: C, y: C, r: 2.6 },
    { x: xInL, y: C, r: 1.5 },
    { x: xInR, y: C, r: 1.5 },
    { x: xOutL, y: C, r: 1.5 },
    { x: xOutR, y: C, r: 1.5 },
  ];
  const spikes = [
    { pts: [[0, C], [xOutL - 3, C - 0.55], [xOutL - 3, C + 0.55]] },
    { pts: [[200, C], [xOutR + 3, C - 0.55], [xOutR + 3, C + 0.55]] },
  ];

  cache = { strokes, dots, spikes, moons, R_OUT, R_IN };
  return cache;
}

const toD = (pts) => 'M' + pts.map((p) => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L');

let uid = 0;

/**
 * Gera o markup SVG do anel.
 * opts.gradient: usa o degradê oficial (#287097 → branco)
 * opts.moonFills: inclui discos preenchíveis por lua (indicador de scroll)
 * opts.center: inclui disco central para fases (path [data-center-phase])
 * opts.strokeScale: multiplicador de espessura
 */
export function ringSVG(opts = {}) {
  const { gradient = false, moonFills = false, center = false, strokeScale = 1, className = '', spikes = true } = opts;
  const g = ringGeometry();
  const id = 'rg' + uid++;
  const stroke = gradient ? `url(#${id})` : 'currentColor';
  let defs = '';
  if (gradient) {
    defs = `<defs><linearGradient id="${id}" x1="1" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#287097"/><stop offset=".55" stop-color="#7E99B7"/><stop offset="1" stop-color="#ECEEF2"/>
    </linearGradient></defs>`;
  }
  let body = '';
  if (center) {
    body += `<circle class="ring-center-bg" cx="100" cy="100" r="${g.R_IN - 4}" />`;
    body += `<path class="ring-center-phase" data-center-phase d="" />`;
  }
  if (moonFills) {
    body += g.moons
      .map((m) => `<circle class="ring-moon-fill" data-moon="${m.i}" cx="${m.x.toFixed(2)}" cy="${m.y.toFixed(2)}" r="${(m.r * 0.86).toFixed(2)}"/>`)
      .join('');
  }
  body += g.strokes
    .map(
      (s, i) =>
        `<path class="ring-stroke ring-${s.group}" data-i="${i}" ${s.moon != null ? `data-moon-stroke="${s.moon}"` : ''} d="${toD(s.pts)}" pathLength="1" fill="none" stroke="${stroke}" stroke-width="${(s.w * strokeScale).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`
    )
    .join('');
  if (spikes) body += g.spikes.map((s) => `<path class="ring-spike" d="${toD(s.pts)}Z" fill="${stroke}"/>`).join('');
  body += g.dots.map((d) => `<circle class="ring-dot" cx="${d.x}" cy="${d.y}" r="${d.r}" fill="${stroke}"/>`).join('');
  return `<svg class="moon-ring ${className}" viewBox="0 0 200 200" fill="none" aria-hidden="true">${defs}${body}</svg>`;
}

/** Path SVG de uma fase da lua. phase: 0 nova · 0.25 crescente · 0.5 cheia · 0.75 minguante */
export function phasePath(cx, cy, r, phase) {
  const p = ((phase % 1) + 1) % 1;
  if (p < 0.004 || p > 0.996) return '';
  const waxing = p <= 0.5;
  const k = Math.cos(TAU * p);
  const rx = Math.max(0.001, Math.abs(k) * r);
  const top = `${cx} ${cy - r}`;
  const bot = `${cx} ${cy + r}`;
  const sweepLimb = waxing ? 1 : 0;
  const sweepTerm = waxing ? (k > 0 ? 0 : 1) : k > 0 ? 1 : 0;
  return `M${top}A${r} ${r} 0 0 ${sweepLimb} ${bot}A${rx.toFixed(3)} ${r} 0 0 ${sweepTerm} ${top}Z`;
}

/** Amostra N pontos distribuídos por comprimento ao longo de todo o anel (para a fumaça). */
export function sampleRing(n) {
  const g = ringGeometry();
  const polys = g.strokes.map((s) => s.pts);
  // pontos também nos discos (ficam como pequenos aglomerados)
  const segs = [];
  let total = 0;
  for (const pts of polys) {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      segs.push([a, b, total, len]);
      total += len;
    }
  }
  const out = new Float32Array(n * 2);
  const dotShare = Math.floor(n * 0.03);
  const lineN = n - dotShare;
  let si = 0;
  for (let i = 0; i < lineN; i++) {
    const d = (i / lineN) * total;
    while (si < segs.length - 1 && segs[si][2] + segs[si][3] < d) si++;
    const [a, b, s0, len] = segs[si];
    const t = len > 0 ? (d - s0) / len : 0;
    out[i * 2] = a[0] + (b[0] - a[0]) * t;
    out[i * 2 + 1] = a[1] + (b[1] - a[1]) * t;
  }
  for (let i = lineN; i < n; i++) {
    const dot = g.dots[i % g.dots.length];
    const a = Math.random() * TAU, rr = Math.sqrt(Math.random()) * dot.r;
    out[i * 2] = dot.x + Math.cos(a) * rr;
    out[i * 2 + 1] = dot.y + Math.sin(a) * rr;
  }
  // embaralha para que o desenho surja espalhado, não em sequência
  for (let i = n - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    const ax = out[i * 2], ay = out[i * 2 + 1];
    out[i * 2] = out[j * 2]; out[i * 2 + 1] = out[j * 2 + 1];
    out[j * 2] = ax; out[j * 2 + 1] = ay;
  }
  return out;
}

/** Desenha o anel num canvas 2D (usado no verso das cartas e texturas). */
export function drawRingCanvas(ctx, x, y, size, color = '#BAC6D6', lw = 1) {
  const g = ringGeometry();
  const s = size / 200;
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const st of g.strokes) {
    ctx.lineWidth = (st.w * lw) / s / 2;
    ctx.beginPath();
    st.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.stroke();
  }
  for (const sp of g.spikes) {
    ctx.beginPath();
    sp.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.fill();
  }
  for (const d of g.dots) {
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}
