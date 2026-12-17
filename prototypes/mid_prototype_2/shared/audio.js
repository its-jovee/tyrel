// Small synthesised sounds. No audio files. Starts on the first press, as
// phones require, and stays quiet enough for a bus.
//
// The sand sounds follow the tools: a crunch for each bite of the spade, a
// hiss that runs as long as the bucket pours, a soft thud for a pat.
// Copied from the mid prototype; the pour is now a running sound.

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

  // The pour: a hiss that runs while sand leaves the bucket.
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
    dig: (wet) => { hiss({ freq: wet ? 700 : 1300, q: 0.9, dur: 0.14, gain: 0.13 }); tone(wet ? 150 : 190, 0.08, 0.05, 0, 'triangle'); },
    pat: () => { tone(140, 0.12, 0.12, 0, 'triangle'); hiss({ freq: 500, q: 1.2, dur: 0.07, gain: 0.08 }); },
    tool: () => tone(660, 0.06, 0.04, 0, 'square'),
    dead: () => { tone(220, 0.09, 0.05, 0, 'square'); },
    wave: (big) => hiss({ freq: big ? 450 : 650, q: 0.4, dur: big ? 4.5 : 2.2, gain: big ? 0.22 : 0.08, attack: big ? 1.3 : 0.8 }),
    toggle: () => { on = !on; if (!on) stream(false); return on; },
    isOn: () => on,
  };
}
