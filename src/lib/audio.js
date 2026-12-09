/**
 * Ambiente sonoro: drone suave + sino tibetano.
 *
 * PLACEHOLDER: enquanto não houver uma trilha real, o som é sintetizado com Web Audio.
 * Para usar um arquivo próprio, coloque-o em /public/audio/ e preencha AUDIO_SRC
 * (ex.: '/audio/ambiente.mp3'). O arquivo toca em loop no lugar do drone sintetizado.
 */
const AUDIO_SRC = null;

export function createAmbient() {
  let ctx = null;
  let master = null;
  let playing = false;
  let bowlTimer = null;
  let fileEl = null;

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    // reverb simples (impulso gerado)
    const conv = ctx.createConvolver();
    const len = ctx.sampleRate * 4.5;
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    conv.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.55;
    master.connect(ctx.destination);
    conv.connect(wet).connect(ctx.destination);
    master.connect(conv);

    if (AUDIO_SRC) {
      fileEl = new Audio(AUDIO_SRC);
      fileEl.loop = true;
      ctx.createMediaElementSource(fileEl).connect(master);
      return;
    }

    // drone: quintas graves com batimento lento + ruído filtrado (vento)
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 520;
    lp.Q.value = 0.6;
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.16;
    lp.connect(droneGain).connect(master);
    [55, 55.35, 82.4, 110.2, 164.8].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = i < 2 ? 'sawtooth' : 'sine';
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = i < 2 ? 0.18 : 0.12;
      o.connect(g).connect(lp);
      o.start();
    });
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.05;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 220;
    lfo.connect(lfoG).connect(lp.frequency);
    lfo.start();

    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const ns = ctx.createBufferSource();
    ns.buffer = noise;
    ns.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 700;
    bp.Q.value = 0.4;
    const ng = ctx.createGain();
    ng.gain.value = 0.012;
    ns.connect(bp).connect(ng).connect(master);
    ns.start();
  }

  /** sino tibetano: parciais inarmônicas com decaimento longo e batimento */
  function bowl(base = 196) {
    if (!ctx || !playing || AUDIO_SRC) return;
    const now = ctx.currentTime;
    const partials = [1, 2.71, 5.15, 8.43];
    partials.forEach((m, i) => {
      [0, 0.6 + i * 0.3].forEach((detune, k) => {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = base * m + detune;
        const g = ctx.createGain();
        const peak = (0.11 / (i + 1)) * (k ? 0.6 : 1);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(peak, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 9 - i * 1.6);
        o.connect(g).connect(master);
        o.start(now);
        o.stop(now + 10);
      });
    });
  }

  function scheduleBowls() {
    clearTimeout(bowlTimer);
    const next = 9000 + Math.random() * 9000;
    bowlTimer = setTimeout(() => {
      bowl([174, 196, 220, 164.8][(Math.random() * 4) | 0]);
      scheduleBowls();
    }, next);
  }

  return {
    get playing() {
      return playing;
    },
    async play() {
      if (!ctx) build();
      if (ctx.state === 'suspended') await ctx.resume();
      playing = true;
      fileEl?.play();
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0.9, ctx.currentTime, 1.2);
      setTimeout(() => bowl(196), 900);
      scheduleBowls();
    },
    pause() {
      if (!ctx) return;
      playing = false;
      clearTimeout(bowlTimer);
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
      setTimeout(() => !playing && fileEl?.pause(), 1500);
    },
    chime(f) {
      bowl(f);
    },
  };
}
