import type { Quality } from './quality';

const BOWL_PARTIALS = [1, 2.71, 5.15, 8.43];

export interface WorkerBuffersMessage {
  type: 'buffers';
  session: number;
  playback: number;
  tier: Quality;
  sampleRate: number;
  irChannels: ArrayBuffer[];
  noise: ArrayBuffer;
}

export interface Graph {
  readonly playback: number;
  readonly tier: Quality;
  readonly gain: GainNode;
  readonly voiceBus: GainNode;
  readonly sources: AudioScheduledSourceNode[];
  readonly nodes: AudioNode[];
  readonly chimes: Set<OscillatorNode>;
  readonly timers: Set<ReturnType<typeof setTimeout>>;
  worker: Worker | null;
  disposed: boolean;
}

export function createGraph(ctx: AudioContext, playback: number, tier: Quality, initialGain: number): Graph {
  const gain = ctx.createGain();
  gain.gain.value = initialGain;
  gain.connect(ctx.destination);
  const voiceBus = ctx.createGain();
  voiceBus.gain.value = 0.16;
  voiceBus.connect(gain);
  const graph: Graph = {
    playback,
    tier,
    gain,
    voiceBus,
    sources: [],
    nodes: [gain, voiceBus],
    chimes: new Set(),
    timers: new Set(),
    worker: null,
    disposed: false,
  };
  startDrone(ctx, graph);
  return graph;
}

function addSource(graph: Graph, source: AudioScheduledSourceNode, destination: AudioNode): void {
  source.connect(destination);
  graph.sources.push(source);
  graph.nodes.push(source);
  source.start();
}

function startDrone(ctx: AudioContext, graph: Graph): void {
  let frequencies: number[];
  if (graph.tier === 'baixo') {
    frequencies = [55, 82.4];
  } else if (graph.tier === 'medio') {
    frequencies = [55, 82.4, 110.2];
  } else {
    frequencies = [55, 55.35, 82.4, 110.2, 164.8];
  }

  let filter: BiquadFilterNode | null = null;
  if (graph.tier !== 'baixo') {
    filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    filter.Q.value = 0.6;
    filter.connect(graph.voiceBus);
    graph.nodes.push(filter);
  }

  frequencies.forEach((frequency, index) => {
    const oscillator = ctx.createOscillator();
    oscillator.type = 'sine';
    if (graph.tier === 'alto' && index < 2) {
      oscillator.type = 'sawtooth';
    }
    oscillator.frequency.value = frequency;
    const voiceGain = ctx.createGain();
    voiceGain.gain.value = 0.12;
    if (graph.tier === 'alto' && index < 2) {
      voiceGain.gain.value = 0.18;
    }
    oscillator.connect(voiceGain);
    if (filter) {
      voiceGain.connect(filter);
    } else {
      voiceGain.connect(graph.voiceBus);
    }
    graph.nodes.push(voiceGain);
    addSource(graph, oscillator, voiceGain);
  });

  if (filter) {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.05;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 220;
    lfo.connect(lfoGain).connect(filter.frequency);
    graph.nodes.push(lfoGain);
    addSource(graph, lfo, lfoGain);
  }
}

export function rampGain(ctx: AudioContext, gain: GainNode, target: number, seconds: number): void {
  const now = ctx.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(target, now + seconds);
}

export function schedule(graph: Graph, callback: () => void, delay: number): void {
  const timer = setTimeout(() => {
    graph.timers.delete(timer);
    callback();
  }, delay);
  graph.timers.add(timer);
}

function removeNode(graph: Graph, node: AudioNode): void {
  const index = graph.nodes.indexOf(node);
  if (index !== -1) {
    graph.nodes.splice(index, 1);
  }
}

export function playBowl(ctx: AudioContext, graph: Graph, base: number, short = false): void {
  if (graph.disposed) { return; }
  if (short) {
    playShortChime(ctx, graph, base);
    return;
  }
  BOWL_PARTIALS.forEach((multiple, index) => {
    let detunes: number[];
    if (graph.tier === 'alto') {
      detunes = [0, 0.6 + index * 0.3];
    } else {
      detunes = [0];
    }
    detunes.forEach((detune, pairIndex) => {
      const oscillator = ctx.createOscillator();
      const envelope = ctx.createGain();
      const now = ctx.currentTime;
      const duration = 9 - index * 1.6;
      let scale = 1;
      if (pairIndex > 0) {
        scale = 0.6;
      }
      oscillator.type = 'sine';
      oscillator.frequency.value = base * multiple + detune;
      envelope.gain.setValueAtTime(0.0001, now);
      envelope.gain.exponentialRampToValueAtTime((0.11 / (index + 1)) * scale, now + 0.02);
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      oscillator.connect(envelope).connect(graph.gain);
      graph.nodes.push(envelope);
      graph.chimes.add(oscillator);
      oscillator.onended = () => {
        graph.chimes.delete(oscillator);
        removeNode(graph, envelope);
        try {
          oscillator.disconnect();
          envelope.disconnect();
        } catch {
          // The graph may already be disconnected.
        }
      };
      oscillator.start(now);
      oscillator.stop(now + duration + 0.05);
    });
  });
}

function playShortChime(ctx: AudioContext, graph: Graph, base: number): void {
  const oscillator = ctx.createOscillator();
  const envelope = ctx.createGain();
  const now = ctx.currentTime;
  oscillator.type = 'sine';
  oscillator.frequency.value = base;
  envelope.gain.setValueAtTime(0.0001, now);
  envelope.gain.exponentialRampToValueAtTime(0.07, now + 0.02);
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
  oscillator.connect(envelope).connect(graph.gain);
  graph.nodes.push(envelope);
  graph.chimes.add(oscillator);
  oscillator.onended = () => {
    graph.chimes.delete(oscillator);
    removeNode(graph, envelope);
    try {
      oscillator.disconnect();
      envelope.disconnect();
    } catch {
      // The graph may already be disconnected.
    }
  };
  oscillator.start(now);
  oscillator.stop(now + 0.7);
}

export function attachWorkerEffects(ctx: AudioContext, graph: Graph, message: WorkerBuffersMessage): void {
  try {
    const channels = message.irChannels.length;
    const firstChannel = message.irChannels[0];
    if (!firstChannel) { return; }
    const length = firstChannel.byteLength / Float32Array.BYTES_PER_ELEMENT;
    if (!length || channels === 0) { return; }
    const impulse = ctx.createBuffer(channels, length, message.sampleRate);
    message.irChannels.forEach((buffer, index) => impulse.copyToChannel(new Float32Array(buffer), index));
    const convolver = ctx.createConvolver();
    convolver.buffer = impulse;
    const wet = ctx.createGain();
    if (graph.tier === 'alto') {
      wet.gain.value = 0.55;
    } else {
      wet.gain.value = 0.22;
    }
    graph.voiceBus.connect(convolver);
    convolver.connect(wet).connect(graph.gain);
    graph.nodes.push(convolver, wet);

    const noiseLength = message.noise.byteLength / Float32Array.BYTES_PER_ELEMENT;
    const noiseBuffer = ctx.createBuffer(1, noiseLength, message.sampleRate);
    noiseBuffer.copyToChannel(new Float32Array(message.noise), 0);
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 700;
    filter.Q.value = 0.4;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.012;
    noise.connect(filter).connect(noiseGain).connect(graph.gain);
    graph.nodes.push(filter, noiseGain);
    addSource(graph, noise, filter);
  } catch {
    // Effects are optional. Leave the already playing dry voices connected.
  }
}

export function cancelGraphWork(graph: Graph): void {
  if (graph.worker) { graph.worker.terminate(); }
  graph.worker = null;
  for (const timer of graph.timers) { clearTimeout(timer); }
  graph.timers.clear();
}

export function cleanupGraph(graph: Graph): void {
  if (graph.disposed) { return; }
  graph.disposed = true;
  cancelGraphWork(graph);
  for (const source of graph.sources) {
    try { source.stop(); } catch { /* The source may already have stopped. */ }
  }
  for (const source of graph.chimes) {
    try { source.stop(); } catch { /* The source may already have stopped. */ }
  }
  graph.chimes.clear();
  for (const node of graph.nodes) {
    try { node.disconnect(); } catch { /* The node may already be disconnected. */ }
  }
}
