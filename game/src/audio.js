// Voice and blips from the Web Audio API, code-drawn: no sound files, no network. The context is
// created only after the first key press or click, as browsers require, and every cue is a short
// oscillator or noise burst so nothing has to load.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function unlock() {
    if (ctx === null) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  function tone(freq, endFreq, duration, type, volume, delay = 0) {
    if (ctx === null || muted) return;
    const at = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), at + duration);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(gain).connect(master);
    osc.start(at);
    osc.stop(at + duration + 0.02);
  }

  function noise(duration, volume, cutoff) {
    if (ctx === null || muted) return;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(master);
    source.start();
  }

  return {
    unlock,
    setMuted(value) {
      muted = value;
    },
    get muted() {
      return muted;
    },
    graze(chain) {
      const freq = 520 + Math.min(chain, 8) * 95;
      tone(freq, freq * 1.55, 0.075, 'triangle', 0.32);
      if (chain > 0 && chain % 5 === 0) tone(freq * 1.5, freq * 2.2, 0.18, 'sine', 0.28, 0.05);
    },
    pickup() {
      tone(760, 1120, 0.11, 'sine', 0.3);
      tone(1140, 1500, 0.09, 'triangle', 0.18, 0.05);
    },
    bank(mult) {
      const base = 380 + mult * 45;
      tone(base, base * 1.3, 0.12, 'triangle', 0.35);
      tone(base * 1.5, base * 2, 0.16, 'sine', 0.22, 0.07);
    },
    hit() {
      noise(0.34, 0.55, 520);
      tone(180, 42, 0.42, 'sawtooth', 0.4);
    },
    wave(storm) {
      tone(storm ? 120 : 210, storm ? 70 : 320, 0.4, 'square', 0.2);
      noise(0.18, 0.16, 900);
    },
    overdrive() {
      [523, 659, 784, 1046].forEach((freq, i) => tone(freq, freq * 1.02, 0.26, 'sine', 0.24, i * 0.045));
    },
    quota() {
      [660, 880].forEach((freq, i) => tone(freq, freq, 0.12, 'triangle', 0.22, i * 0.07));
    },
    start() {
      [330, 494, 660].forEach((freq, i) => tone(freq, freq * 1.5, 0.16, 'triangle', 0.25, i * 0.07));
    },
    over() {
      [440, 330, 247, 165].forEach((freq, i) => tone(freq, freq * 0.8, 0.34, 'sawtooth', 0.18, i * 0.12));
    },
    victory() {
      [523, 659, 784, 1046, 1318].forEach((freq, i) => tone(freq, freq, 0.3, 'triangle', 0.26, i * 0.1));
    },
  };
}
