import { getQuality, subscribeQuality, type Quality } from './quality';
import {
  attachWorkerEffects,
  cancelGraphWork,
  cleanupGraph,
  createGraph,
  playBowl,
  rampGain,
  schedule,
  type Graph,
  type WorkerBuffersMessage,
} from './audioGraph';

const AUDIO_SRC: string | null = null;
const BOWL_NOTES = [174, 196, 220, 164.8];
const RANK: Readonly<Record<Quality, number>> = { baixo: 0, medio: 1, alto: 2 };
const CROSSFADE_SECONDS = 0.15;
const SHORT_FADE_SECONDS = 0.18;

export interface AmbientAudio {
  readonly playing: boolean;
  readonly hasLicensedSource: boolean;
  play: () => Promise<void>;
  pause: () => void;
  chime: (baseFreq?: number) => void;
  dispose: () => void;
}

interface AmbientState {
  ctx: AudioContext | null;
  graph: Graph | null;
  playing: boolean;
  disposed: boolean;
  playback: number;
  session: number;
  fileEl: HTMLAudioElement | null;
}

type AudioContextCtor = typeof AudioContext;

function resolveAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') { return null; }
  if ('AudioContext' in window && typeof window.AudioContext === 'function') { return window.AudioContext; }
  const win = window as Window & { webkitAudioContext?: AudioContextCtor };
  if (typeof win.webkitAudioContext === 'function') { return win.webkitAudioContext; }
  return null;
}

function requestEffects(state: AmbientState, graph: Graph): void {
  if (graph.tier === 'baixo' || typeof Worker === 'undefined') { return; }
  try {
    const worker = new Worker(new URL('./audioBuffers.worker.ts', import.meta.url), { type: 'module' });
    graph.worker = worker;
    worker.onmessage = (event: MessageEvent<WorkerBuffersMessage>) => {
      const ctx = state.ctx;
      const message = event.data;
      if (ctx && workerMessageMatches(state, graph, message)) {
        attachWorkerEffects(ctx, graph, message);
      }
      worker.terminate();
      if (graph.worker === worker) {
        graph.worker = null;
      }
    };
    worker.onerror = () => {
      worker.terminate();
      if (graph.worker === worker) {
        graph.worker = null;
      }
    };
    let sampleRate = 44100;
    if (state.ctx) { sampleRate = state.ctx.sampleRate; }
    worker.postMessage({
      type: 'generate',
      session: state.session,
      playback: graph.playback,
      tier: graph.tier,
      sampleRate,
    });
  } catch {
    graph.worker = null;
  }
}

function workerMessageMatches(state: AmbientState, graph: Graph, message: WorkerBuffersMessage): boolean {
  if (graph.disposed || !state.playing || state.graph !== graph) { return false; }
  if (message.session !== state.session || message.playback !== state.playback) { return false; }
  if (message.tier !== getQuality() || message.tier !== graph.tier) { return false; }
  return true;
}

function scheduleBowls(state: AmbientState, graph: Graph): void {
  if (graph.tier === 'baixo' || !state.ctx) { return; }
  const nextDelay = 9000 + Math.random() * 9000;
  schedule(graph, () => {
    if (state.playing && state.graph === graph && state.ctx) {
      const noteIndex = Math.floor(Math.random() * BOWL_NOTES.length);
      const note = BOWL_NOTES[noteIndex] ?? 196;
      playBowl(state.ctx, graph, note);
      scheduleBowls(state, graph);
    }
  }, nextDelay);
}

function transitionQuality(state: AmbientState, next: Quality): void {
  const current = state.graph;
  const ctx = state.ctx;
  if (!state.playing || !current || !ctx || RANK[next] >= RANK[current.tier]) { return; }
  state.playback += 1;
  const playback = state.playback;
  cancelGraphWork(current);
  rampGain(ctx, current.gain, 0, CROSSFADE_SECONDS);
  const replacement = createGraph(ctx, playback, next, 0);
  state.graph = replacement;
  rampGain(ctx, replacement.gain, 0.9, CROSSFADE_SECONDS);
  schedule(current, () => cleanupGraph(current), CROSSFADE_SECONDS * 1000 + 20);
  if (next !== 'baixo') {
    scheduleReplacementBowl(state, ctx, replacement);
    requestEffects(state, replacement);
  }
}

function scheduleReplacementBowl(state: AmbientState, ctx: AudioContext, graph: Graph): void {
  schedule(graph, () => {
    if (state.playing && state.graph === graph) {
      playBowl(ctx, graph, 196);
      scheduleBowls(state, graph);
    }
  }, 900);
}

function startLicensedSource(ctx: AudioContext, state: AmbientState, graph: Graph): Promise<void> {
  if (!AUDIO_SRC) { return Promise.resolve(); }
  const fileEl = new Audio(AUDIO_SRC);
  fileEl.loop = true;
  ctx.createMediaElementSource(fileEl).connect(graph.gain);
  state.fileEl = fileEl;
  return fileEl.play().catch(() => undefined);
}

function startInitialBowl(state: AmbientState, ctx: AudioContext, graph: Graph): void {
  if (graph.tier === 'baixo') { return; }
  schedule(graph, () => {
    if (state.playing && state.graph === graph) {
      playBowl(ctx, graph, 196);
    }
  }, 900);
  scheduleBowls(state, graph);
  requestEffects(state, graph);
}

async function playAmbient(state: AmbientState): Promise<void> {
  if (state.disposed) { return; }
  const Ctor = resolveAudioContextCtor();
  if (!state.ctx) {
    if (!Ctor) { return; }
    state.ctx = new Ctor();
  }
  const ctx = state.ctx;
  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      return;
    }
  }
  if (state.disposed || state.ctx !== ctx || ctx.state === 'closed') { return; }
  if (state.playing) { return; }
  state.playing = true;
  state.playback += 1;
  state.session += 1;
  const graph = createGraph(ctx, state.playback, getQuality(), 0);
  state.graph = graph;
  rampGain(ctx, graph.gain, 0.9, SHORT_FADE_SECONDS);
  await startLicensedSource(ctx, state, graph);
  startInitialBowl(state, ctx, graph);
}

function pauseAmbient(state: AmbientState): void {
  const graph = state.graph;
  const ctx = state.ctx;
  if (!graph || !ctx) {
    return;
  }
  state.playing = false;
  state.playback += 1;
  cancelGraphWork(graph);
  rampGain(ctx, graph.gain, 0, CROSSFADE_SECONDS);
  schedule(graph, () => {
    cleanupGraph(graph);
    if (state.graph === graph) {
      state.graph = null;
    }
    if (state.fileEl) {
      state.fileEl.pause();
    }
  }, CROSSFADE_SECONDS * 1000 + 20);
}

function disposeAmbient(state: AmbientState, unsubscribeQuality: () => void): void {
  unsubscribeQuality();
  state.disposed = true;
  state.playing = false;
  state.playback += 1;
  state.session += 1;
  if (state.graph) {
    cleanupGraph(state.graph);
  }
  state.graph = null;
  if (state.fileEl) {
    state.fileEl.pause();
    state.fileEl.src = '';
    state.fileEl = null;
  }
  if (state.ctx) {
    void state.ctx.close().catch(() => undefined);
    state.ctx = null;
  }
}

export function createAmbient(): AmbientAudio {
  const state: AmbientState = {
    ctx: null,
    graph: null,
    playing: false,
    disposed: false,
    playback: 0,
    session: 0,
    fileEl: null,
  };
  const unsubscribeQuality = subscribeQuality((quality) => transitionQuality(state, quality));
  return {
    get playing() {
      return state.playing;
    },
    get hasLicensedSource() {
      return Boolean(AUDIO_SRC);
    },
    play: () => playAmbient(state),
    pause: () => pauseAmbient(state),
    chime(baseFreq = 196) {
      const graph = state.graph;
      if (state.ctx && state.playing && graph) {
        if (graph.tier === 'baixo') {
          playBowl(state.ctx, graph, baseFreq, true);
        } else {
          playBowl(state.ctx, graph, baseFreq);
        }
      }
    },
    dispose: () => disposeAmbient(state, unsubscribeQuality),
  };
}

let sharedAmbient: AmbientAudio | null = null;

export function getAmbient(): AmbientAudio {
  if (!sharedAmbient) {
    sharedAmbient = createAmbient();
  }
  return sharedAmbient;
}
