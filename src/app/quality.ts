import { useSyncExternalStore } from 'react';

export type Quality = 'alto' | 'medio' | 'baixo';
type QualityMode = 'auto' | 'manual';

const STORAGE_KEY = 'lua:qualidade:v1';
const MANUAL_KEY = 'lua:qualidade:manual:v1';
const INITIAL_GRACE_MS = 1500;
const RESUME_GRACE_MS = 1000;
const COOLDOWN_MS = 4000;
const WINDOW_MS = 3000;
const EVAL_INTERVAL_MS = 1000;
const MIN_INTERVALS = 24;
const MIN_SPARSE_INTERVALS = 4;
const HEAVY_FRAME_MS = 250;
const MAX_HEAVY_FRAME_MS = 1000;
const HERO_SAFETY_TIMEOUT_MS = 8000;
const RANK: Readonly<Record<Quality, number>> = { baixo: 0, medio: 1, alto: 2 };

interface ConnectionLike {
  readonly saveData?: boolean;
  addEventListener?: (type: 'change', listener: () => void) => void;
  removeEventListener?: (type: 'change', listener: () => void) => void;
}

const s = {
  init: false, q: 'alto' as Quality, over: false, loaderOut: false, heroDone: false,
  manual: null as Quality | null, automatic: null as Quality | null,
  heroFail: false, initialPending: true, heroTimer: null as number | null, raf: 0,
  lastTs: null as number | null, winStart: null as number | null, lastEval: null as number | null,
  pauseLast: null as number | null, pauseLeft: 0, hits: 0,
  samples: [] as Array<{ t: number; dt: number }>, lts: [] as number[],
  obs: null as PerformanceObserver | null, motionMql: null as MediaQueryList | null,
  conn: null as ConnectionLike | null,
};
const listeners = new Set<(quality: Quality) => void>();
const modeListeners = new Set<() => void>();

const isQ = (v: string | null): v is Quality => v === 'alto' || v === 'medio' || v === 'baixo';
const isVis = () => typeof document === 'undefined' || document.visibilityState === 'visible';
const getConn = () => (navigator as Navigator & { connection?: ConnectionLike }).connection;
const isAutomatic = () => s.init && !s.over && s.manual === null;
const isReady = () => isAutomatic() && s.q !== 'baixo' && s.loaderOut && s.heroDone;
const canRun = () => isReady() && isVis();

function readStored(storage: 'localStorage' | 'sessionStorage', key: string): Quality | null {
  try {
    const raw = window[storage].getItem(key);
    if (isQ(raw)) { return raw; }
  } catch { return null; }
  return null;
}

function writeStored(storage: 'localStorage' | 'sessionStorage', key: string, q: Quality | null) {
  try {
    if (q === null) { window[storage].removeItem(key); }
    else { window[storage].setItem(key, q); }
  } catch { /* keep memory state */ }
}

function lowQualityReason(): string | null {
  if (s.heroFail) { return 'hero-indisponivel'; }
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { return 'reduced-motion'; }
  if (getConn()?.saveData === true) { return 'save-data'; }
  if (typeof window.WebGL2RenderingContext !== 'function') { return 'sem-webgl2'; }
  return null;
}

function logDebug(anterior: Quality, atual: Quality, motivo: string, p90?: number, lt?: number) {
  if (!import.meta.env.DEV) { return; }
  const info: Record<string, unknown> = { anterior, atual, motivo };
  if (p90 !== undefined) { info.p90Ms = Math.round(p90 * 10) / 10; }
  if (lt !== undefined) { info.longTasks = lt; }
  console.debug('[qualidade]', info);
}

function resetWin(pauseMs = 0): void {
  s.samples = []; s.lts = []; s.winStart = null; s.lastEval = null; s.hits = 0;
  if (pauseMs > 0) { s.lastTs = null; s.pauseLast = null; s.pauseLeft = pauseMs; }
}

function bindMeterEvents(method: 'addEventListener' | 'removeEventListener'): void {
  document[method]('visibilitychange', onVisibilityChange);
  document[method]('freeze', resetForResume);
  window[method]('pagehide', resetForResume);
  s.motionMql?.[method]('change', onSignalChange);
  s.conn?.[method]?.('change', onSignalChange);
}

function stopMeter(): void {
  resetWin(INITIAL_GRACE_MS);
  if (s.raf !== 0) { window.cancelAnimationFrame(s.raf); s.raf = 0; }
  s.obs?.disconnect();
  s.obs = null;
  bindMeterEvents('removeEventListener');
  s.motionMql = null;
  s.conn = null;
}

function applyQuality(next: Quality, reason: string, p90?: number, lt?: number): void {
  const previous = s.q;
  s.q = next;
  logDebug(previous, next, reason, p90, lt);
  if (previous !== next) { listeners.forEach(cb => cb(next)); }
}

function stepDown(next: Quality, reason: string, p90?: number, lt?: number): void {
  if (!isAutomatic() || RANK[next] >= RANK[s.q]) { return; }
  s.automatic = next;
  writeStored('sessionStorage', STORAGE_KEY, next);
  if (next === 'baixo') { stopMeter(); }
  else { resetWin(COOLDOWN_MS); }
  applyQuality(next, reason, p90, lt);
}

function ensureObserver(): void {
  if (s.obs || typeof PerformanceObserver !== 'function') { return; }
  try {
    const types = PerformanceObserver.supportedEntryTypes;
    if (Array.isArray(types) && !types.includes('longtask')) { return; }
    s.obs = new PerformanceObserver((list) => {
      if (s.pauseLeft > 0 || !canRun()) { return; }
      for (const e of list.getEntries()) { if (e.duration >= 50) { s.lts.push(e.startTime); } }
    });
    s.obs.observe({ type: 'longtask', buffered: false });
  } catch { s.obs = null; }
}

function evaluateWindow(ts: number): void {
  if (s.winStart === null || ts - s.winStart < WINDOW_MS) { return; }
  if (s.lastEval !== null && ts - s.lastEval < EVAL_INTERVAL_MS) { return; }
  s.lastEval = ts;
  const lt = s.lts.filter((t) => t >= ts - WINDOW_MS).length;
  // A slow frame can make the window sparse without being an additional long task.
  const hasHitch = s.samples.some(({ dt }) => dt > HEAVY_FRAME_MS);
  let minSamples = MIN_INTERVALS;
  if (lt > 0 || hasHitch) { minSamples = MIN_SPARSE_INTERVALS; }
  if (s.samples.length < minSamples) { return; }
  const sorted = s.samples.map(({ dt }) => Math.min(dt, HEAVY_FRAME_MS)).sort((a, b) => a - b);
  const p90 = sorted[Math.ceil(0.9 * sorted.length) - 1] ?? 0;
  let next: Quality | null = null;
  if (s.q === 'alto' && (p90 > 24 || lt >= 4)) { next = 'medio'; }
  else if (s.q === 'medio' && (p90 > 36 || lt >= 5)) { next = 'baixo'; }
  if (!next) { s.hits = 0; return; }
  s.hits += 1;
  if (s.hits >= 2) { stepDown(next, 'desempenho', p90, lt); }
}

function onFrame(ts: number): void {
  s.raf = 0;
  if (!canRun()) { return; }
  if (s.pauseLeft > 0) {
    const elapsed = ts - (s.pauseLast ?? ts);
    if (elapsed > MAX_HEAVY_FRAME_MS) { s.pauseLeft = Math.max(s.pauseLeft, RESUME_GRACE_MS); }
    else { s.pauseLeft = Math.max(0, s.pauseLeft - elapsed); }
    s.pauseLast = ts;
    if (s.pauseLeft === 0) { s.lastTs = ts; s.winStart = ts; }
    s.raf = window.requestAnimationFrame(onFrame);
    return;
  }
  if (s.lastTs === null) { s.lastTs = ts; s.winStart = ts; s.raf = window.requestAnimationFrame(onFrame); return; }
  const dt = ts - s.lastTs; s.lastTs = ts;
  if (dt > MAX_HEAVY_FRAME_MS) {
    resetWin(RESUME_GRACE_MS); s.raf = window.requestAnimationFrame(onFrame); return;
  }
  s.samples.push({ t: ts, dt });
  const cutoff = ts - WINDOW_MS;
  while (s.samples.length > 0 && (s.samples[0]?.t ?? ts) < cutoff) { s.samples.shift(); }
  while (s.lts.length > 0 && (s.lts[0] ?? ts) < cutoff) { s.lts.shift(); }
  evaluateWindow(ts);
  if (canRun()) { s.raf = window.requestAnimationFrame(onFrame); }
}

function startIfReady(): void {
  if (!isReady()) { return; }
  if (s.initialPending) { s.initialPending = false; resetWin(INITIAL_GRACE_MS); }
  if (!isVis()) { return; }
  ensureObserver();
  if (s.raf === 0) { s.raf = window.requestAnimationFrame(onFrame); }
}

function resetForResume(): void {
  if (isReady()) { resetWin(Math.max(s.pauseLeft, RESUME_GRACE_MS)); }
}

function onVisibilityChange(): void {
  if (!isVis()) {
    if (s.raf !== 0) { window.cancelAnimationFrame(s.raf); s.raf = 0; }
    resetForResume();
    return;
  }
  if (isReady() && !s.initialPending && s.pauseLeft === 0) { resetWin(RESUME_GRACE_MS); }
  startIfReady();
}

function onSignalChange(): void {
  const reason = lowQualityReason();
  if (reason) { stepDown('baixo', reason); }
}

function startAutomatic(): void {
  const stored = s.automatic ?? readStored('sessionStorage', STORAGE_KEY);
  const signal = lowQualityReason();
  s.automatic = stored ?? 'alto';
  if (signal) { s.automatic = 'baixo'; }
  writeStored('sessionStorage', STORAGE_KEY, s.automatic);
  applyQuality(s.automatic, signal ?? 'automatico');
  if (s.automatic === 'baixo') { return; }
  s.initialPending = true;
  s.motionMql = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null;
  s.conn = getConn() ?? null;
  bindMeterEvents('addEventListener');
  startIfReady();
}

export function initQuality(): void {
  if (s.init || typeof window === 'undefined') { return; }
  s.init = true;
  if (import.meta.env.DEV) {
    const override = new URLSearchParams(window.location.search).get('qualidade');
    if (isQ(override)) { s.over = true; applyQuality(override, 'override'); return; }
  }
  s.manual = readStored('localStorage', MANUAL_KEY);
  if (s.manual) { applyQuality(s.manual, 'manual'); return; }
  startAutomatic();
}

export function setManualQuality(q: Quality | null): void {
  initQuality();
  if (s.over || q === s.manual) { return; }
  const previousMode = getQualityMode();
  s.manual = q;
  writeStored('localStorage', MANUAL_KEY, q);
  if (q === null) {
    startAutomatic();
  } else {
    if (previousMode === 'auto' && s.q !== 'baixo') { stopMeter(); }
    applyQuality(q, 'manual');
  }
  if (getQualityMode() !== previousMode) { modeListeners.forEach(cb => cb()); }
}

export function getQualityMode(): QualityMode {
  if (s.manual === null) { return 'auto'; }
  return 'manual';
}

export function subscribeQualityMode(cb: () => void): () => void {
  modeListeners.add(cb);
  return () => { modeListeners.delete(cb); };
}

export function getQuality(): Quality { return s.q; }
export function subscribeQuality(cb: (quality: Quality) => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}
export function useQuality(): Quality { return useSyncExternalStore(subscribeQuality, getQuality, () => 'alto'); }
export function markLoaderExited(): void {
  if (s.loaderOut) { return; }
  s.loaderOut = true;
  if (!s.heroDone && s.heroTimer === null) {
    s.heroTimer = window.setTimeout(() => { s.heroTimer = null; markHeroRendered(); }, HERO_SAFETY_TIMEOUT_MS);
  }
  startIfReady();
}
export function markHeroRendered(): void {
  if (s.heroDone) { return; }
  s.heroDone = true;
  if (s.heroTimer !== null) { window.clearTimeout(s.heroTimer); s.heroTimer = null; }
  startIfReady();
}
export function markHeroUnavailable(): void {
  s.heroFail = true;
  stepDown('baixo', 'hero-indisponivel');
  markHeroRendered();
}
