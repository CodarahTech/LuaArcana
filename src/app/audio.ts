/**
 * Ambiente sonoro: drone suave + sino tibetano.
 *
 * PENDENTE (licença): enquanto a gravação licenciada não estiver disponível,
 * o som é sintetizado com Web Audio API atrás do opt-in explícito ("Entrar com som").
 * Quando o arquivo aprovado existir, defina AUDIO_SRC (ex.: '/audio/ambiente.mp3').
 */
const AUDIO_SRC: string | null = null;

const BOWL_NOTES = [174, 196, 220, 164.8];
const BOWL_PARTIALS = [1, 2.71, 5.15, 8.43];
const DRONE_FREQS = [55, 55.35, 82.4, 110.2, 164.8];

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
  master: GainNode | null;
  playing: boolean;
  bowlTimer: ReturnType<typeof setTimeout> | null;
  initialBowlTimer: ReturnType<typeof setTimeout> | null;
  pauseTimer: ReturnType<typeof setTimeout> | null;
  fileEl: HTMLAudioElement | null;
}

type AudioContextCtor = typeof AudioContext;

function resolveAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') {
    return null;
  }
  if ('AudioContext' in window && typeof window.AudioContext === 'function') {
    return window.AudioContext;
  }
  const win = window as Window & { webkitAudioContext?: AudioContextCtor };
  if (typeof win.webkitAudioContext === 'function') {
    return win.webkitAudioContext;
  }
  return null;
}

function buildReverbImpulse(ctx: AudioContext): ConvolverNode {
  const conv = ctx.createConvolver();
  const len = Math.floor(ctx.sampleRate * 4.5);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c += 1) {
    const channel = ir.getChannelData(c);
    for (let i = 0; i < len; i += 1) {
      channel[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
  }
  conv.buffer = ir;
  return conv;
}

function startSynthesizedDrone(ctx: AudioContext, master: GainNode) {
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 520;
  lp.Q.value = 0.6;
  const droneGain = ctx.createGain();
  droneGain.gain.value = 0.16;
  lp.connect(droneGain).connect(master);

  DRONE_FREQS.forEach((freq, index) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    if (index < 2) {
      osc.type = 'sawtooth';
    }
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.value = 0.12;
    if (index < 2) {
      gain.gain.value = 0.18;
    }
    osc.connect(gain).connect(lp);
    osc.start();
  });

  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.05;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 220;
  lfo.connect(lfoGain).connect(lp.frequency);
  lfo.start();

  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  const noiseSource = ctx.createBufferSource();
  noiseSource.buffer = noise;
  noiseSource.loop = true;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 700;
  bp.Q.value = 0.4;
  const noiseGain = ctx.createGain();
  noiseGain.gain.value = 0.012;
  noiseSource.connect(bp).connect(noiseGain).connect(master);
  noiseSource.start();
}

function playTibetanBowl(ctx: AudioContext, master: GainNode, base: number) {
  const now = ctx.currentTime;
  BOWL_PARTIALS.forEach((mult, index) => {
    const detunes = [0, 0.6 + index * 0.3];
    detunes.forEach((detune, pairIndex) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = base * mult + detune;
      const gain = ctx.createGain();
      let scale = 1;
      if (pairIndex > 0) {
        scale = 0.6;
      }
      const peak = (0.11 / (index + 1)) * scale;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 9 - index * 1.6);
      osc.connect(gain).connect(master);
      osc.start(now);
      osc.stop(now + 10);
    });
  });
}

function buildAudioGraph(state: AmbientState): boolean {
  const Ctor = resolveAudioContextCtor();
  if (!Ctor) {
    return false;
  }
  const ctx = new Ctor();
  const master = ctx.createGain();
  master.gain.value = 0;
  const conv = buildReverbImpulse(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 0.55;
  master.connect(ctx.destination);
  conv.connect(wet).connect(ctx.destination);
  master.connect(conv);

  state.ctx = ctx;
  state.master = master;

  if (AUDIO_SRC) {
    const fileEl = new Audio(AUDIO_SRC);
    fileEl.loop = true;
    ctx.createMediaElementSource(fileEl).connect(master);
    state.fileEl = fileEl;
    return true;
  }
  startSynthesizedDrone(ctx, master);
  return true;
}

function clearTimers(state: AmbientState) {
  const timers = [state.bowlTimer, state.initialBowlTimer, state.pauseTimer];
  for (const timer of timers) {
    if (timer !== null) {
      clearTimeout(timer);
    }
  }
  state.bowlTimer = null;
  state.initialBowlTimer = null;
  state.pauseTimer = null;
}

function scheduleNextBowl(state: AmbientState) {
  if (state.bowlTimer !== null) {
    clearTimeout(state.bowlTimer);
  }
  const next = 9000 + Math.random() * 9000;
  state.bowlTimer = setTimeout(() => {
    const note = BOWL_NOTES[Math.floor(Math.random() * BOWL_NOTES.length)] ?? 196;
    if (state.ctx && state.master && state.playing && !AUDIO_SRC) {
      playTibetanBowl(state.ctx, state.master, note);
    }
    scheduleNextBowl(state);
  }, next);
}

export function createAmbient(): AmbientAudio {
  const state: AmbientState = {
    ctx: null,
    master: null,
    playing: false,
    bowlTimer: null,
    initialBowlTimer: null,
    pauseTimer: null,
    fileEl: null,
  };

  return {
    get playing() {
      return state.playing;
    },
    get hasLicensedSource() {
      return Boolean(AUDIO_SRC);
    },
    async play() {
      if ((!state.ctx && !buildAudioGraph(state)) || !state.ctx || !state.master) {
        return;
      }
      if (state.ctx.state === 'suspended') {
        await state.ctx.resume();
      }
      state.playing = true;
      if (state.fileEl) {
        await state.fileEl.play().catch(() => {});
      }
      state.master.gain.cancelScheduledValues(state.ctx.currentTime);
      state.master.gain.setTargetAtTime(0.9, state.ctx.currentTime, 1.2);
      if (state.initialBowlTimer !== null) {
        clearTimeout(state.initialBowlTimer);
      }
      state.initialBowlTimer = setTimeout(() => {
        if (state.ctx && state.master && state.playing && !AUDIO_SRC) {
          playTibetanBowl(state.ctx, state.master, 196);
        }
      }, 900);
      scheduleNextBowl(state);
    },
    pause() {
      if (!state.ctx || !state.master) {
        return;
      }
      state.playing = false;
      clearTimers(state);
      state.master.gain.setTargetAtTime(0, state.ctx.currentTime, 0.4);
      state.pauseTimer = setTimeout(() => {
        if (!state.playing && state.fileEl) {
          state.fileEl.pause();
        }
      }, 1500);
    },
    chime(baseFreq = 196) {
      if (state.ctx && state.master && state.playing && !AUDIO_SRC) {
        playTibetanBowl(state.ctx, state.master, baseFreq);
      }
    },
    dispose() {
      state.playing = false;
      clearTimers(state);
      if (state.fileEl) {
        state.fileEl.pause();
        state.fileEl.src = '';
        state.fileEl = null;
      }
      if (state.ctx) {
        void state.ctx.close().catch(() => {});
        state.ctx = null;
      }
      state.master = null;
    },
  };
}

let sharedAmbient: AmbientAudio | null = null;

export function getAmbient(): AmbientAudio {
  if (!sharedAmbient) {
    sharedAmbient = createAmbient();
  }
  return sharedAmbient;
}
