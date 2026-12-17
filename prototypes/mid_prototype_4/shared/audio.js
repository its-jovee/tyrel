// Small synthesised sounds. No audio files. Starts on the first press, as
// phones require, and stays quiet enough for a bus.
//
// The sand sounds follow the hand: a crunch as a handful lifts, a hiss that
// runs while holding still adds to it, and a thud as a wet lump lands or a
// pour as dry sand does. A splash in deep water, a soft squeak from a teddy.
// Copied from mid prototype 3; the bucket's sounds are gone.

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
  // Only once a press has unlocked it: a phone allows nothing before.
  const ready = () => on && ctx && (ctx.state === 'suspended' ? (ctx.resume(), true) : true);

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

  // The grow: a hiss that runs while sand goes into the hand.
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
    grab: (wet) => hiss({ freq: wet ? 700 : 1500, q: 0.9, dur: 0.09, gain: 0.09 }),
    land: (lump) => {
      if (lump) { tone(120, 0.12, 0.13, 0, 'triangle'); hiss({ freq: 450, q: 1, dur: 0.09, gain: 0.1 }); }
      else hiss({ freq: 1300, q: 0.7, dur: 0.32, gain: 0.08, attack: 0.03 });
    },
    splash: () => { hiss({ freq: 900, q: 0.6, dur: 0.35, gain: 0.12, attack: 0.01 }); hiss({ freq: 2400, q: 1.2, dur: 0.2, gain: 0.05, delay: 0.05 }); },
    teddy: () => { tone(660, 0.09, 0.05, 0); tone(880, 0.12, 0.05, 0.08); },
    dead: () => { tone(220, 0.09, 0.05, 0, 'square'); },
    wave: (big) => hiss({ freq: big ? 450 : 650, q: 0.4, dur: big ? 4.5 : 2.2, gain: big ? 0.22 : 0.08, attack: big ? 1.3 : 0.8 }),
    toggle: () => { on = !on; if (!on) stream(false); return on; },
    isOn: () => on,
  };
}
