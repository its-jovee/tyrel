// Small synthesised sounds. No audio files. Starts on the first press, as
// phones require, and stays quiet enough for a bus. Nothing ticks: the
// hourglass is calm on purpose.

export function createAudio() {
  let ctx = null;
  let noise = null;
  let on = true;

  function ensure() {
    if (ctx || !on) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.08 ? 1 : 0.25);
    return ctx;
  }
  const ready = () => on && ctx && (ctx.state === 'suspended' ? (ctx.resume(), true) : true);

  function hiss({ freq, q = 1, dur, gain, attack = 0.005, delay = 0, sweep }) {
    if (!ready()) return;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const t = ctx.currentTime + delay;
    if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.setValueAtTime(gain, t + Math.max(attack, dur - 0.08));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(t, Math.random() * 1.2, dur + 0.05);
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

  return {
    unlock: ensure,
    place: () => { tone(140, 0.1, 0.12, 0, 'triangle'); hiss({ freq: 600, dur: 0.08, gain: 0.08 }); },
    remove: () => { tone(320, 0.07, 0.06, 0, 'triangle'); hiss({ freq: 1400, dur: 0.06, gain: 0.05 }); },
    nope: () => tone(200, 0.08, 0.04, 0, 'square'),
    send: () => hiss({ freq: 500, q: 0.5, dur: 0.5, gain: 0.08, attack: 0.15, sweep: 1200 }),
    wave: (secs) => hiss({ freq: 520, q: 0.35, dur: secs, gain: 0.16, attack: 0.5 }),
    held: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 0.07, i * 0.09)),
    failed: () => { tone(392, 0.16, 0.05, 0); tone(330, 0.22, 0.05, 0.12); },
    decor: () => { tone(880, 0.06, 0.05); tone(1320, 0.09, 0.04, 0.05); },
    flag: () => { hiss({ freq: 2200, q: 2, dur: 0.18, gain: 0.05 }); tone(990, 0.12, 0.05, 0.04); },
    check: () => { tone(988, 0.08, 0.06); tone(1480, 0.14, 0.06, 0.07); },
    unlockKit: () => [659, 784, 988, 1318].forEach((f, i) => tone(f, 0.16, 0.06, i * 0.07, 'triangle')),
    blip: () => tone(640 + Math.random() * 160, 0.03, 0.018, 0, 'square'),
    tide: () => hiss({ freq: 380, q: 0.4, dur: 1.6, gain: 0.12, attack: 0.6 }),
    skip: () => hiss({ freq: 1600, q: 0.8, dur: 0.2, gain: 0.05, sweep: 3200 }),
    teddy: () => { tone(660, 0.09, 0.05, 0); tone(880, 0.12, 0.05, 0.08); },
    toggle: () => { on = !on; return on; },
    isOn: () => on,
  };
}
