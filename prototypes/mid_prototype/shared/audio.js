// Small synthesised sounds. No audio files. Starts on the first touch, as
// phones require, and stays quiet enough for a bus.
//
// The sand sounds follow the hand: a crunch that runs while the hand fills,
// a hiss as long as the pour, a soft thud for a pat.

export function createAudio() {
  let ctx = null;
  let noise = null;
  let on = true;
  let crunch = null; // the running scoop sound

  function ensure() {
    if (ctx || !on) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    // Grainy noise: random clicks over a soft bed, like sand, not static.
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.08 ? 1 : 0.25);
    return ctx;
  }
  const ready = () => on && ensure() && (ctx.state === 'suspended' ? (ctx.resume(), true) : true);

  function hiss({ freq, q = 1, dur, gain, attack = 0.005, delay = 0 }) {
    if (!ready()) return;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    const t = ctx.currentTime + delay;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.setValueAtTime(gain, t + Math.max(attack, dur - 0.08));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(t, Math.random() * 1.5, dur + 0.05);
  }

  function tone(freq, dur, gain, delay = 0, type = 'sine') {
    if (!ready()) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const t = ctx.currentTime + delay;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.05);
  }

  // The scoop: a crunch that runs while the hand is filling.
  function scoop(filling, wet) {
    if (!filling) {
      if (crunch) { crunch.g.gain.setTargetAtTime(0, ctx.currentTime, 0.04); crunch.src.stop(ctx.currentTime + 0.3); crunch = null; }
      return;
    }
    if (crunch || !ready()) return;
    const src = ctx.createBufferSource();
    src.buffer = noise; src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = wet ? 700 : 1400; f.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.14, ctx.currentTime + 0.05);
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(0, Math.random() * 1.5);
    crunch = { src, g };
  }

  return {
    unlock: ensure,
    scoop,
    // As long as the pour lasts; wet sand pours lower and heavier.
    pour: (ms, wet) => hiss({ freq: wet ? 650 : 1700, q: 0.7, dur: Math.max(0.15, ms / 1000 + 0.15), gain: wet ? 0.12 : 0.1, attack: 0.03 }),
    pat: () => { tone(140, 0.12, 0.12, 0, 'triangle'); hiss({ freq: 500, q: 1.2, dur: 0.07, gain: 0.08 }); },
    squeeze: () => { hiss({ freq: 380, q: 2, dur: 0.25, gain: 0.1, attack: 0.08 }); tone(110, 0.2, 0.06); },
    push: () => hiss({ freq: 900, q: 0.6, dur: 0.18, gain: 0.06 }),
    pick: () => tone(520, 0.12, 0.05),
    place: () => tone(392, 0.14, 0.05),
    flag: () => { tone(523, 0.18, 0.06); tone(784, 0.3, 0.06, 0.09); },
    flagFall: () => { tone(330, 0.2, 0.05); tone(247, 0.3, 0.05, 0.12); },
    dead: () => hiss({ freq: 500, q: 2, dur: 0.05, gain: 0.05 }),
    wave: (big) => hiss({ freq: big ? 450 : 650, q: 0.4, dur: big ? 4.5 : 2.2, gain: big ? 0.22 : 0.08, attack: big ? 1.3 : 0.8 }),
    thump: () => { tone(110, 0.25, 0.12); hiss({ freq: 900, q: 0.6, dur: 0.3, gain: 0.1 }); },
    sunset: () => [392, 494, 587].forEach((f, i) => tone(f, 1.2, 0.04, i * 0.18)),
    toggle: () => { on = !on; if (!on) scoop(false); return on; },
    isOn: () => on,
  };
}
