const TAU = Math.PI * 2;
const CENTER = 100;
const R_OUT = 88;
const R_IN = 53.6;
const R_MOONS = 71;

export interface RingStroke {
  readonly pts: readonly [number, number][];
  readonly w: number;
  readonly group: 'outer' | 'inner' | 'moon' | 'line';
  readonly moon?: number;
}

export interface RingDot {
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

export interface RingSpike {
  readonly pts: readonly [number, number][];
}

export interface RingGeometry {
  readonly strokes: readonly RingStroke[];
  readonly dots: readonly RingDot[];
  readonly spikes: readonly RingSpike[];
}

type MoonSpec =
  readonly [number, number, 'full'] | readonly [number, number, 'crescent' | 'gibbous', number];

const MOONS: readonly MoonSpec[] = [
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

function rng(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0;
  if (s === 0) {
    s = 1;
  }
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function wobble(seed: number, amp: number): (angle: number) => number {
  const rand = rng(seed + 7);
  const k0 = rand() * TAU;
  const k1 = rand() * TAU;
  const k2 = rand() * TAU;
  const k3 = rand() * TAU;
  return (a: number) =>
    1 +
    amp *
      (0.5 * Math.sin(2 * a + k0) +
        0.3 * Math.sin(3 * a + k1) +
        0.14 * Math.sin(5 * a + k2) +
        0.06 * Math.sin(9 * a + k3));
}

function arc(
  cx: number,
  cy: number,
  r: number,
  a0: number,
  a1: number,
  seed: number,
  amp = 0.02,
): [number, number][] {
  const w = wobble(seed, amp);
  const steps = Math.max(14, Math.ceil(Math.abs(a1 - a0) * r * 0.55));
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = a0 + ((a1 - a0) * i) / steps;
    const rr = r * w(a);
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return pts;
}

function circleIntersectX(r: number, d: number, rho: number): [number, number] {
  const x = (r * r - rho * rho + d * d) / (2 * d);
  const y = Math.sqrt(Math.max(0, r * r - x * x));
  return [x, y];
}

function buildMoonStrokes(spec: MoonSpec, index: number): RingStroke[] {
  const [deg, relR, kind] = spec;
  const angle = (deg * Math.PI) / 180;
  const r = relR * R_OUT;
  const x = CENTER + Math.cos(angle) * R_MOONS;
  const y = CENTER + Math.sin(angle) * R_MOONS;
  const seed = 20 + index * 3;

  if (kind === 'full') {
    return [
      {
        pts: arc(x, y, r, -Math.PI / 2, TAU - Math.PI / 2, seed, 0.05),
        w: 1,
        group: 'moon',
        moon: index,
      },
    ];
  }

  const offsetRatio = spec[3];
  if (kind === 'crescent') {
    const d = offsetRatio * r;
    const rho = 0.95 * r;
    const [ix, iy] = circleIntersectX(r, d, rho);
    const alpha = Math.atan2(iy, ix);
    const outer = arc(x, y, r, alpha, TAU - alpha, seed, 0.045);
    const b0 = Math.atan2(-iy, ix - d) + TAU;
    const b1 = Math.atan2(iy, ix - d);
    const inner = arc(x + d, y, rho, b0, b1, seed + 1, 0.03);
    return [{ pts: outer.concat(inner), w: 1, group: 'moon', moon: index }];
  }

  const d = offsetRatio * r;
  const rho = 0.93 * r;
  return [
    {
      pts: arc(x, y, r, -Math.PI / 2, TAU - Math.PI / 2, seed, 0.045),
      w: 1,
      group: 'moon',
      moon: index,
    },
    {
      pts: arc(x + d, y, rho, Math.PI * 0.56, Math.PI * 1.44, seed + 2, 0.03),
      w: 0.85,
      group: 'moon',
      moon: index,
    },
  ];
}

let cachedGeometry: RingGeometry | null = null;

function buildHorizontalElements() {
  const xOutL = CENTER - R_OUT;
  const xOutR = CENTER + R_OUT;
  const xInL = CENTER - R_IN;
  const xInR = CENTER + R_IN;

  const lineStrokes: RingStroke[] = [
    {
      pts: [
        [xInL + 3, CENTER],
        [CENTER - 4, CENTER],
      ],
      w: 0.7,
      group: 'line',
    },
    {
      pts: [
        [CENTER + 4, CENTER],
        [xInR - 3, CENTER],
      ],
      w: 0.7,
      group: 'line',
    },
    {
      pts: [
        [xInR + 3, CENTER],
        [xOutR - 3, CENTER],
      ],
      w: 0.7,
      group: 'line',
    },
  ];

  const dots: RingDot[] = [
    { x: CENTER, y: CENTER, r: 2.6 },
    { x: xInL, y: CENTER, r: 1.5 },
    { x: xInR, y: CENTER, r: 1.5 },
    { x: xOutL, y: CENTER, r: 1.5 },
    { x: xOutR, y: CENTER, r: 1.5 },
  ];

  const spikes: RingSpike[] = [
    {
      pts: [
        [0, CENTER],
        [xOutL - 3, CENTER - 0.55],
        [xOutL - 3, CENTER + 0.55],
      ],
    },
    {
      pts: [
        [200, CENTER],
        [xOutR + 3, CENTER - 0.55],
        [xOutR + 3, CENTER + 0.55],
      ],
    },
  ];

  return { lineStrokes, dots, spikes };
}

export function getRingGeometry(): RingGeometry {
  if (cachedGeometry) {
    return cachedGeometry;
  }

  const strokes: RingStroke[] = [];
  const gOut = 3.6 / R_OUT;
  const gIn = 4.2 / R_IN;

  strokes.push({
    pts: arc(CENTER, CENTER, R_OUT, Math.PI + gOut, TAU - gOut, 1, 0.012),
    w: 1.6,
    group: 'outer',
  });
  strokes.push({
    pts: arc(CENTER, CENTER, R_OUT, gOut, Math.PI - gOut, 2, 0.012),
    w: 1.6,
    group: 'outer',
  });
  strokes.push({
    pts: arc(CENTER, CENTER, R_IN, Math.PI + gIn, TAU - gIn, 3, 0.014),
    w: 1.15,
    group: 'inner',
  });
  strokes.push({
    pts: arc(CENTER, CENTER, R_IN, gIn, Math.PI - gIn, 4, 0.014),
    w: 1.15,
    group: 'inner',
  });

  MOONS.forEach((spec, index) => {
    strokes.push(...buildMoonStrokes(spec, index));
  });

  const { lineStrokes, dots, spikes } = buildHorizontalElements();
  strokes.push(...lineStrokes);

  cachedGeometry = { strokes, dots, spikes };
  return cachedGeometry;
}

export function pointsToPath(pts: readonly [number, number][]): string {
  return 'M' + pts.map((pt) => `${pt[0].toFixed(2)} ${pt[1].toFixed(2)}`).join('L');
}
