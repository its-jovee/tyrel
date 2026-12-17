// Small synthesised sounds. No audio files. Starts on the first touch, as
// phones require, and stays quiet enough for a bus.

export function createAudio() {
  let ctx = null;
  let noise = null;
  let on = true;

  function ensure() {
    if (ctx || !on) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function hiss({ freq, q = 1, dur, gain, attack = 0.005 }) {
    if (!on || !ensure()) return;
    if (ctx.state === 'suspended') ctx.resume();
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(t, Math.random() * 0.5, dur + 0.05);
  }

  function tone(freq, dur, gain, delay = 0) {
    if (!on || !ensure()) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const t = ctx.currentTime + delay;
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.05);
  }

  return {
    unlock: ensure,
    // A handful of sand: a short soft scrunch, a little brighter as the pile grows.
    sand: (height) => hiss({ freq: 1300 + height * 260, q: 0.9, dur: 0.09, gain: 0.16 }),
    pick: () => tone(520, 0.12, 0.05),
    place: () => tone(392, 0.14, 0.05),
    flag: () => { tone(523, 0.18, 0.06); tone(784, 0.3, 0.06, 0.09); },
    dead: () => hiss({ freq: 500, q: 2, dur: 0.05, gain: 0.05 }),
    wave: (big) => hiss({ freq: big ? 500 : 700, q: 0.4, dur: big ? 3.2 : 1.6, gain: big ? 0.2 : 0.07, attack: big ? 1.2 : 0.6 }),
    thump: () => { tone(110, 0.25, 0.12); hiss({ freq: 900, q: 0.6, dur: 0.3, gain: 0.1 }); },
    sunset: () => [392, 494, 587].forEach((f, i) => tone(f, 1.2, 0.04, i * 0.18)),
    toggle: () => (on = !on),
    isOn: () => on,
  };
}
