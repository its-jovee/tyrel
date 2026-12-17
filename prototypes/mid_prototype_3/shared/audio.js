// Small synthesised sounds. No audio files. Starts on the first press, as
// phones require, and stays quiet enough for a bus.
//
// The sand sounds follow the bucket: a hiss that runs as long as a hold digs,
// a swish as it goes over, and a thud when it comes down, deeper for a tower.
// Copied from mid prototype 2; the spade, the hand and the tool switch are gone.

export function createAudio() {
  let ctx = null;
  let noise = null;
  let on = true;
  let running = null; // the pour that is sounding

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

  // The dig: a hiss that runs while sand goes into the bucket.
  function stream(pouring, wet) {
    if (!pouring) {
      if (running) { running.g.gain.setTargetAtTime(0, ctx.currentTime, 0.04); running.src.stop(ctx.currentTime + 0.3); running = null; }
      return;
    }
    if (running || !ready()) return;
    const src = ctx.createBufferSource();
    src.buffer = noise; src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = wet ? 650 : 1700; f.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.1, ctx.currentTime + 0.04);
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(0, Math.random() * 1.5);
    running = { src, g };
  }

  return {
    unlock: ensure,
    stream,
    turn: () => hiss({ freq: 1100, q: 0.8, dur: 0.16, gain: 0.06, attack: 0.08 }),
    thump: (tower) => { tone(tower ? 110 : 150, 0.14, 0.14, 0, 'triangle'); hiss({ freq: tower ? 450 : 900, q: 1, dur: tower ? 0.1 : 0.3, gain: 0.1 }); },
    dead: () => { tone(220, 0.09, 0.05, 0, 'square'); },
    wave: (big) => hiss({ freq: big ? 450 : 650, q: 0.4, dur: big ? 4.5 : 2.2, gain: big ? 0.22 : 0.08, attack: big ? 1.3 : 0.8 }),
    toggle: () => { on = !on; if (!on) stream(false); return on; },
    isOn: () => on,
  };
}
