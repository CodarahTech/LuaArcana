const TAU = Math.PI * 2;
const RING_C = 100;
const R_OUT = 88;
const R_IN = 53.6;
const R_MOONS = 71;

const MOONS = [
  [-44, 0.061, 'crescent', 0.62],
  [-62, 0.074, 'crescent', 0.55],
  [-80, 0.088, 'crescent', 0.48],
  [-101, 0.119, 'full', 0],
  [-125, 0.142, 'full', 0],
  [-151, 0.162, 'full', 0],
  [180, 0.176, 'gibbous', 0.18],
  [152, 0.162, 'gibbous', 0.2],
  [124, 0.135, 'gibbous', 0.22],
  [100, 0.119, 'full', 0],
  [77, 0.088, 'full', 0],
  [60, 0.07, 'full', 0],
  [41, 0.061, 'full', 0],
];

function createRng(seed) {
  let state = (seed * 2654435761) >>> 0;
  if (state === 0) {
    state = 1;
  }
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function createWobble(seed, amp) {
  const rand = createRng(seed + 7);
  const k = [rand() * TAU, rand() * TAU, rand() * TAU, rand() * TAU];
  return (a) =>
    1 +
    amp *
      (0.5 * Math.sin(2 * a + k[0]) +
        0.3 * Math.sin(3 * a + k[1]) +
        0.14 * Math.sin(5 * a + k[2]) +
        0.06 * Math.sin(9 * a + k[3]));
}

function buildArc(cx, cy, r, a0, a1, seed, amp) {
  const wobble = createWobble(seed, amp);
  const steps = Math.max(14, Math.ceil(Math.abs(a1 - a0) * r * 0.55));
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = a0 + ((a1 - a0) * i) / steps;
    const rr = r * wobble(a);
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return pts;
}

function circleIntersectX(r, d, rho) {
  const x = (r * r - rho * rho + d * d) / (2 * d);
  const y = Math.sqrt(Math.max(0, r * r - x * x));
  return [x, y];
}

function pointsToPath(pts) {
  return 'M' + pts.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join('L');
}

function buildMoonRingGroup() {
  const paths = [];
  const gOut = 3.6 / R_OUT;
  const gIn = 4.2 / R_IN;

  paths.push({
    pts: buildArc(RING_C, RING_C, R_OUT, Math.PI + gOut, TAU - gOut, 1, 0.012),
    w: 2.1,
  });
  paths.push({ pts: buildArc(RING_C, RING_C, R_OUT, gOut, Math.PI - gOut, 2, 0.012), w: 2.1 });
  paths.push({ pts: buildArc(RING_C, RING_C, R_IN, Math.PI + gIn, TAU - gIn, 3, 0.014), w: 1.5 });
  paths.push({ pts: buildArc(RING_C, RING_C, R_IN, gIn, Math.PI - gIn, 4, 0.014), w: 1.5 });

  for (let i = 0; i < MOONS.length; i += 1) {
    const [deg, rr, kind, k] = MOONS[i];
    const angle = (deg * Math.PI) / 180;
    const r = rr * R_OUT;
    const x = RING_C + Math.cos(angle) * R_MOONS;
    const y = RING_C + Math.sin(angle) * R_MOONS;
    const seed = 20 + i * 3;
    if (kind === 'full') {
      paths.push({ pts: buildArc(x, y, r, -Math.PI / 2, TAU - Math.PI / 2, seed, 0.05), w: 1.3 });
    } else if (kind === 'crescent') {
      const d = k * r;
      const rho = 0.95 * r;
      const [ix, iy] = circleIntersectX(r, d, rho);
      const alpha = Math.atan2(iy, ix);
      const outer = buildArc(x, y, r, alpha, TAU - alpha, seed, 0.045);
      const b0 = Math.atan2(-iy, ix - d) + TAU;
      const b1 = Math.atan2(iy, ix - d);
      const inner = buildArc(x + d, y, rho, b0, b1, seed + 1, 0.03);
      paths.push({ pts: outer.concat(inner), w: 1.3 });
    } else {
      paths.push({ pts: buildArc(x, y, r, -Math.PI / 2, TAU - Math.PI / 2, seed, 0.045), w: 1.3 });
      const d = k * r;
      const rho = 0.93 * r;
      paths.push({
        pts: buildArc(x + d, y, rho, Math.PI * 0.56, Math.PI * 1.44, seed + 2, 0.03),
        w: 1.1,
      });
    }
  }

  const xOutL = RING_C - R_OUT;
  const xOutR = RING_C + R_OUT;
  const xInL = RING_C - R_IN;
  const xInR = RING_C + R_IN;
  paths.push({
    pts: [
      [xInL + 3, RING_C],
      [RING_C - 4, RING_C],
    ],
    w: 1.0,
  });
  paths.push({
    pts: [
      [RING_C + 4, RING_C],
      [xInR - 3, RING_C],
    ],
    w: 1.0,
  });
  paths.push({
    pts: [
      [xInR + 3, RING_C],
      [xOutR - 3, RING_C],
    ],
    w: 1.0,
  });

  const dots = [
    [RING_C, RING_C, 3.0],
    [xInL, RING_C, 1.8],
    [xInR, RING_C, 1.8],
    [xOutL, RING_C, 1.8],
    [xOutR, RING_C, 1.8],
  ];
  const spikes = [
    [
      [0, RING_C],
      [xOutL - 3, RING_C - 0.7],
      [xOutL - 3, RING_C + 0.7],
    ],
    [
      [200, RING_C],
      [xOutR + 3, RING_C - 0.7],
      [xOutR + 3, RING_C + 0.7],
    ],
  ];

  const strokeMarkup = paths
    .map(
      (s) =>
        `<path d="${pointsToPath(s.pts)}" fill="none" stroke="url(#luaGrad)" stroke-width="${s.w}" stroke-linecap="round" stroke-linejoin="round"/>`,
    )
    .join('');
  const spikeMarkup = spikes
    .map((pts) => `<path d="${pointsToPath(pts)}Z" fill="url(#luaGrad)"/>`)
    .join('');
  const dotMarkup = dots
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#luaGrad)"/>`)
    .join('');

  return `${strokeMarkup}${spikeMarkup}${dotMarkup}`;
}

function starPath(cx, cy, r) {
  const ir = r * 0.24;
  return `M${cx} ${cy - r}L${cx + ir} ${cy - ir}L${cx + r} ${cy}L${cx + ir} ${cy + ir}L${cx} ${cy + r}L${cx - ir} ${cy + ir}L${cx - r} ${cy}L${cx - ir} ${cy - ir}Z`;
}

export function buildCardBackSvg() {
  const corners = [
    [24, 24],
    [256, 24],
    [24, 460],
    [256, 460],
  ];
  const cornerStars = corners
    .map(([x, y]) => `<path d="${starPath(x, y, 6)}" fill="#BAC6D6" opacity="0.8"/>`)
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 484" width="280" height="484">
  <defs>
    <radialGradient id="nightGlow" cx="50%" cy="50%" r="65%">
      <stop offset="0%" stop-color="#287097" stop-opacity="0.34"/>
      <stop offset="48%" stop-color="#121831" stop-opacity="0.96"/>
      <stop offset="100%" stop-color="#0A0C14" stop-opacity="1"/>
    </radialGradient>
    <linearGradient id="luaGrad" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#287097"/>
      <stop offset="45%" stop-color="#7E99B7"/>
      <stop offset="85%" stop-color="#BAC6D6"/>
      <stop offset="100%" stop-color="#ECEEF2"/>
    </linearGradient>
    <linearGradient id="frameGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#287097" stop-opacity="0.85"/>
      <stop offset="50%" stop-color="#BAC6D6" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="#ECEEF2" stop-opacity="0.85"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="280" height="484" fill="#0A0C14"/>
  <rect x="0" y="0" width="280" height="484" fill="url(#nightGlow)"/>
  <rect x="12" y="12" width="256" height="460" rx="10" fill="none" stroke="url(#frameGrad)" stroke-width="1.4"/>
  <rect x="18" y="18" width="244" height="448" rx="7" fill="none" stroke="#7E99B7" stroke-opacity="0.38" stroke-width="0.9"/>
  <circle cx="140" cy="242" r="108" fill="none" stroke="#287097" stroke-opacity="0.32" stroke-width="0.9" stroke-dasharray="2 5"/>
  <line x1="140" y1="36" x2="140" y2="128" stroke="#7E99B7" stroke-opacity="0.45" stroke-width="0.9"/>
  <line x1="140" y1="356" x2="140" y2="448" stroke="#7E99B7" stroke-opacity="0.45" stroke-width="0.9"/>
  <path d="${starPath(140, 72, 10)}" fill="none" stroke="#ECEEF2" stroke-width="1.1" opacity="0.85"/>
  <circle cx="140" cy="72" r="2.2" fill="#E8A25C"/>
  <path d="${starPath(140, 412, 10)}" fill="none" stroke="#ECEEF2" stroke-width="1.1" opacity="0.85"/>
  <circle cx="140" cy="412" r="2.2" fill="#E8A25C"/>
  <circle cx="140" cy="108" r="7" fill="none" stroke="#BAC6D6" stroke-width="1.1"/>
  <circle cx="140" cy="376" r="7" fill="none" stroke="#BAC6D6" stroke-width="1.1"/>
  ${cornerStars}
  <g transform="translate(46 148) scale(0.94)">
    ${buildMoonRingGroup()}
  </g>
</svg>
`;
}
