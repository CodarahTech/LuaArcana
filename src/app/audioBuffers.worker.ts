type Tier = 'alto' | 'medio' | 'baixo';

interface GenerateRequest {
  type: 'generate';
  session: number;
  playback: number;
  tier: Tier;
  sampleRate: number;
}

const workerScope = self as unknown as {
  onmessage: ((event: MessageEvent<GenerateRequest>) => void) | null;
  postMessage: (message: unknown, transfer: Transferable[]) => void;
};

workerScope.onmessage = (event: MessageEvent<GenerateRequest>) => {
  const request = event.data;
  if (request.type !== 'generate' || request.tier === 'baixo') {
    return;
  }

  let channels = 1;
  let durationSeconds = 0.8;
  let decay = 3.2;
  if (request.tier === 'alto') {
    channels = 2;
    durationSeconds = 4.5;
    decay = 2.6;
  }
  const length = Math.floor(request.sampleRate * durationSeconds);
  const impulse: Float32Array[] = [];
  const transfers: Transferable[] = [];

  for (let channel = 0; channel < channels; channel += 1) {
    const data = new Float32Array(length);
    for (let i = 0; i < length; i += 1) {
      const progress = i / length;
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - progress, decay);
    }
    impulse.push(data);
    transfers.push(data.buffer);
  }

  const noise = new Float32Array(request.sampleRate * 2);
  for (let i = 0; i < noise.length; i += 1) {
    noise[i] = Math.random() * 2 - 1;
  }
  transfers.push(noise.buffer);

  workerScope.postMessage({
    type: 'buffers',
    session: request.session,
    playback: request.playback,
    tier: request.tier,
    sampleRate: request.sampleRate,
    irChannels: impulse.map((data) => data.buffer),
    noise: noise.buffer,
  }, transfers);
};
