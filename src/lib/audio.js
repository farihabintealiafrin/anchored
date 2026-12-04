// Calm soundscapes, made live with Web Audio. No audio files, no network: works offline.
// Four layers she can mix (rain, singing bowl, brown noise, wind), each with its own volume.
// Sounds stop on their own: after 15 seconds by default, or after the sleep timer she picks.

export const SOUNDS = [
  { key: 'rain', label: 'Rain', icon: 'CloudRain' },
  { key: 'bowl', label: 'Singing bowl', icon: 'BellRing' },
  { key: 'brown', label: 'Brown noise', icon: 'Waves' },
  { key: 'wind', label: 'Wind', icon: 'Wind' },
];

/** How long sounds play before fading out. `seconds: null` means until she stops them. */
export const SLEEP_OPTIONS = [
  { key: '15s', label: '15 seconds', seconds: 15 },
  { key: '5m', label: '5 minutes', seconds: 5 * 60 },
  { key: '15m', label: '15 minutes', seconds: 15 * 60 },
  { key: '30m', label: '30 minutes', seconds: 30 * 60 },
  { key: '60m', label: '60 minutes', seconds: 60 * 60 },
  { key: 'forever', label: 'Until I stop', seconds: null },
];
export const DEFAULT_SLEEP = '15s';

export const sleepSeconds = (key) => (SLEEP_OPTIONS.find((o) => o.key === key) || SLEEP_OPTIONS[0]).seconds;

/** The gentle fade at the end: 3 seconds for a short play, up to 30 for a long one. */
export const fadeSecondsFor = (seconds) => Math.min(30, Math.max(3, Math.round(seconds * 0.05)));

export function audioSupported() {
  return typeof window !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext);
}

function noiseBuffer(ctx, type, seconds = 4) {
  const len = ctx.sampleRate * seconds;
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (type === 'brown') {
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.5;
      } else data[i] = white;
    }
  }
  return buf;
}

function loopSource(ctx, buffer) {
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  return src;
}

function lfo(ctx, rate, depth, target) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.frequency.value = rate;
  g.gain.value = depth;
  osc.connect(g).connect(target);
  osc.start();
  return osc;
}

// Each builder returns { output, stop }.
const BUILDERS = {
  rain(ctx, buffers) {
    const src = loopSource(ctx, buffers.white);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 900;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 6000;
    const out = ctx.createGain();
    out.gain.value = 0.5;
    const swell = lfo(ctx, 0.08, 0.12, out.gain);
    src.connect(hp).connect(lp).connect(out);
    src.start();
    return { output: out, stop: () => [src, swell].forEach((n) => n.stop()) };
  },
  brown(ctx, buffers) {
    const src = loopSource(ctx, buffers.brown);
    const out = ctx.createGain();
    out.gain.value = 0.8;
    src.connect(out);
    src.start();
    return { output: out, stop: () => src.stop() };
  },
  wind(ctx, buffers) {
    const src = loopSource(ctx, buffers.white);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 500;
    bp.Q.value = 0.8;
    const sweep = lfo(ctx, 0.05, 300, bp.frequency);
    const out = ctx.createGain();
    out.gain.value = 0.6;
    const gust = lfo(ctx, 0.11, 0.3, out.gain);
    src.connect(bp).connect(out);
    src.start();
    return { output: out, stop: () => [src, sweep, gust].forEach((n) => n.stop()) };
  },
  bowl(ctx) {
    // A soft drone: a low fundamental with gentle partials and a slow shimmer.
    const out = ctx.createGain();
    out.gain.value = 0.12;
    const oscs = [
      [216, 1],
      [432, 0.5],
      [648.7, 0.18],
      [1089, 0.07],
    ].map(([f, level]) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = level;
      o.connect(g).connect(out);
      o.start();
      return o;
    });
    const shimmer = lfo(ctx, 0.25, 0.04, out.gain);
    return { output: out, stop: () => [...oscs, shimmer].forEach((n) => n.stop()) };
  },
};

/** Create one mixer. Nothing makes a sound until she presses play (browsers require a tap). */
export function createMixer() {
  let ctx = null;
  let master = null;
  let buffers = null;
  const layers = {}; // key -> { gain, node }
  let fadeGen = 0;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 1;
    master.connect(ctx.destination);
    buffers = { white: noiseBuffer(ctx, 'white'), brown: noiseBuffer(ctx, 'brown') };
    return ctx;
  }

  function ramp(param, value, seconds = 0.4) {
    const t = ctx.currentTime;
    param.cancelScheduledValues(t);
    param.setValueAtTime(param.value, t);
    param.linearRampToValueAtTime(value, t + seconds);
  }

  return {
    /** volume is 0..1; 0 stops that layer. */
    setVolume(key, volume) {
      if (!audioSupported()) return false;
      ensure();
      if (ctx.state === 'suspended') ctx.resume();
      if (volume > 0) {
        fadeGen++; // cancel a fade that was ending things
        ramp(master.gain, 1);
      }
      let layer = layers[key];
      if (volume > 0 && !layer) {
        const node = BUILDERS[key](ctx, buffers);
        const gain = ctx.createGain();
        gain.gain.value = 0;
        node.output.connect(gain).connect(master);
        layer = layers[key] = { gain, node };
      }
      if (!layer) return true;
      ramp(layer.gain.gain, volume);
      if (volume === 0) {
        setTimeout(() => {
          if (layers[key] === layer && layer.gain.gain.value === 0) {
            layer.node.stop();
            layer.gain.disconnect();
            delete layers[key];
          }
        }, 600);
      }
      return true;
    },
    playing() {
      return Object.keys(layers);
    },
    /** Fade everything out over `seconds`, then stop (unless a new sound starts meanwhile). */
    fadeOut(seconds = 3) {
      if (!ctx) return;
      const gen = ++fadeGen;
      ramp(master.gain, 0, seconds);
      setTimeout(() => gen === fadeGen && this.stopAll(), seconds * 1000 + 100);
    },
    stopAll() {
      for (const key of Object.keys(layers)) {
        try {
          layers[key].node.stop();
          layers[key].gain.disconnect();
        } catch {
          /* already stopped */
        }
        delete layers[key];
      }
    },
    close() {
      this.stopAll();
      ctx?.close?.();
      ctx = null;
    },
  };
}
