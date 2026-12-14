import { afterEach, expect, test, vi } from 'vitest';
import { cleanupGraph, createGraph, playBowl } from './audioGraph';

const qualityState = vi.hoisted(() => ({
  quality: 'alto' as 'alto' | 'medio' | 'baixo',
  listener: null as ((quality: 'alto' | 'medio' | 'baixo') => void) | null,
}));

vi.mock('./quality', () => ({
  getQuality: () => qualityState.quality,
  subscribeQuality: (listener: (quality: 'alto' | 'medio' | 'baixo') => void) => {
    qualityState.listener = listener;
    return () => { qualityState.listener = null; };
  },
}));

class MockParam {
  value = 0;
  setValueAtTime(value: number) { this.value = value; }
  cancelScheduledValues() {}
  linearRampToValueAtTime(value: number) { this.value = value; }
  exponentialRampToValueAtTime(value: number) { this.value = value; }
  setTargetAtTime(value: number) { this.value = value; }
}

class MockNode {
  connections: MockNode[] = [];
  connect(node: MockNode) { this.connections.push(node); return node; }
  disconnect() { this.connections = []; }
}

class MockGain extends MockNode { gain = new MockParam(); }
class MockOscillator extends MockNode {
  frequency = new MockParam();
  type = 'sine';
  onended: (() => void) | null = null;
  starts = 0;
  start() { this.starts += 1; }
  stop() {}
}
class MockFilter extends MockNode {
  frequency = new MockParam();
  Q = new MockParam();
  type = 'lowpass';
}
class MockContext {
  static latest: MockContext;
  static resumeGate: Promise<void> | null = null;
  currentTime = 1;
  sampleRate = 44100;
  state: AudioContextState = 'suspended';
  destination = new MockNode();
  oscillators: MockOscillator[] = [];
  convolverCount = 0;
  bufferSourceCount = 0;
  resumeOrder: string[] = [];
  constructor() { MockContext.latest = this; }
  createGain() { return new MockGain(); }
  createOscillator() {
    const oscillator = new MockOscillator();
    this.oscillators.push(oscillator);
    return oscillator;
  }
  createBiquadFilter() { return new MockFilter(); }
  createConvolver() { this.convolverCount += 1; return new MockNode(); }
  createBufferSource() { this.bufferSourceCount += 1; return Object.assign(new MockNode(), { start() {}, stop() {}, buffer: null, loop: false }); }
  createBuffer() { return { copyToChannel() {} }; }
  async resume() {
    this.resumeOrder.push('resume');
    if (MockContext.resumeGate) { await MockContext.resumeGate; }
    if (this.state !== 'closed') { this.state = 'running'; }
  }
  async close() { this.state = 'closed'; }
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  qualityState.quality = 'alto';
  qualityState.listener = null;
  MockContext.resumeGate = null;
});

test('starts dry voice after resume and keeps it when the effects worker fails', async () => {
  Object.defineProperty(window, 'AudioContext', { configurable: true, value: MockContext });
  const workers: Array<{ onerror: (() => void) | null; terminate: ReturnType<typeof vi.fn> }> = [];
  vi.stubGlobal('Worker', class {
    onerror: (() => void) | null = null;
    onmessage: ((event: MessageEvent) => void) | null = null;
    terminate = vi.fn();
    postMessage() { workers.push(this); }
  });

  const { createAmbient } = await import('./audio');
  const ambient = createAmbient();
  await ambient.play();
  const ctx = MockContext.latest;
  expect(ctx.state).toBe('running');
  expect(ctx.oscillators.length).toBe(6);
  expect(ctx.oscillators.every((oscillator) => oscillator.starts === 1)).toBe(true);
  expect(workers).toHaveLength(1);
  workers[0]?.onerror?.();
  expect(ambient.playing).toBe(true);
  expect(ctx.convolverCount).toBe(0);
  ambient.dispose();
});

test('baixo uses two dry voices and keeps only a short interaction chime', async () => {
  qualityState.quality = 'baixo';
  Object.defineProperty(window, 'AudioContext', { configurable: true, value: MockContext });
  const worker = vi.fn();
  vi.stubGlobal('Worker', worker);

  const { createAmbient } = await import('./audio');
  const ambient = createAmbient();
  await ambient.play();
  const ctx = MockContext.latest;
  expect(ctx.oscillators).toHaveLength(2);
  expect(ctx.convolverCount).toBe(0);
  expect(ctx.bufferSourceCount).toBe(0);
  expect(worker).not.toHaveBeenCalled();
  ambient.chime();
  expect(ctx.oscillators).toHaveLength(3);
  ambient.dispose();
});

test('does not start a graph when dispose runs while resume is pending', async () => {
  let finishResume: () => void = () => {};
  MockContext.resumeGate = new Promise<void>((resolve) => { finishResume = resolve; });
  Object.defineProperty(window, 'AudioContext', { configurable: true, value: MockContext });
  const { createAmbient } = await import('./audio');
  const ambient = createAmbient();
  const pendingPlay = ambient.play();
  const ctx = MockContext.latest;
  ambient.dispose();
  finishResume();
  await pendingPlay;
  expect(ctx.state).toBe('closed');
  expect(ctx.oscillators).toHaveLength(0);
  expect(ambient.playing).toBe(false);
});

test('removes ended bowl envelopes from the graph node list', () => {
  const ctx = new MockContext();
  const graph = createGraph(ctx as unknown as AudioContext, 1, 'medio', 0);
  const initialNodeCount = graph.nodes.length;
  playBowl(ctx as unknown as AudioContext, graph, 196);
  expect(graph.nodes).toHaveLength(initialNodeCount + 4);
  for (const oscillator of graph.chimes) {
    oscillator.onended?.(new Event('ended'));
  }
  expect(graph.nodes).toHaveLength(initialNodeCount);
  cleanupGraph(graph);
});

test('does not schedule the replacement bowl timer when stepping down to baixo', async () => {
  vi.useFakeTimers();
  Object.defineProperty(window, 'AudioContext', { configurable: true, value: MockContext });
  const { createAmbient } = await import('./audio');
  const ambient = createAmbient();
  await ambient.play();
  qualityState.quality = 'baixo';
  qualityState.listener?.('baixo');
  expect(vi.getTimerCount()).toBe(1);
  ambient.dispose();
  vi.useRealTimers();
});

test('upgrades baixo to alto while playing and restores bowls and worker effects', async () => {
  vi.useFakeTimers();
  qualityState.quality = 'baixo';
  Object.defineProperty(window, 'AudioContext', { configurable: true, value: MockContext });
  const workers: Array<{
    onmessage: ((event: MessageEvent) => void) | null;
    terminate: ReturnType<typeof vi.fn>;
  }> = [];
  vi.stubGlobal('Worker', class {
    onerror: (() => void) | null = null;
    onmessage: ((event: MessageEvent) => void) | null = null;
    terminate = vi.fn();
    postMessage() { workers.push(this); }
  });

  const { createAmbient } = await import('./audio');
  const ambient = createAmbient();
  await ambient.play();
  const ctx = MockContext.latest;
  const lowOscillators = [...ctx.oscillators];
  expect(lowOscillators).toHaveLength(2);
  expect(workers).toHaveLength(0);

  qualityState.quality = 'alto';
  qualityState.listener?.('alto');
  expect(ctx.oscillators).toHaveLength(8);
  expect(workers).toHaveLength(1);

  const worker = workers[0];
  worker?.onmessage?.({
    data: {
      type: 'buffers',
      session: 1,
      playback: 2,
      tier: 'alto',
      sampleRate: 44100,
      irChannels: [new Float32Array(4).buffer, new Float32Array(4).buffer],
      noise: new Float32Array(4).buffer,
    },
  } as MessageEvent);
  expect(ctx.convolverCount).toBe(1);
  expect(ctx.bufferSourceCount).toBe(1);

  await vi.advanceTimersByTimeAsync(170);
  expect(lowOscillators.every((oscillator) => oscillator.connections.length === 0)).toBe(true);
  await vi.advanceTimersByTimeAsync(730);
  expect(ctx.oscillators).toHaveLength(16);

  ambient.dispose();
});
