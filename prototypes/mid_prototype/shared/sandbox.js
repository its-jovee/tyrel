// The sandbox: sand, water, a flag and the hand. No rounds, no setbacks, no
// scoring. Step 1 of the build order: if scooping and pouring is not
// satisfying here, nothing built on top will rescue the game.
//
// The ⚙ sheet changes the feel live, for the questions to settle by playing:
// how big a handful is, how fast the hand fills, how long a hold must be.

import { makeConfig } from './config.js';
import { createWorld } from './world.js';
import { createRenderer } from './render.js';
import { attachInput } from './input.js';
import { createAudio } from './audio.js';
import { surgeAt, swell } from './sea.js';

const cfg = makeConfig({ shells: [52, 108] });
const world = createWorld(cfg);
const sand = world.sand;
const $ = (q) => document.querySelector(q);
const canvas = $('#beach');
const renderer = createRenderer(canvas, world, { flagPulse: () => world.flag.state === 'lying' });
const audio = createAudio();

// ---- the sea -----------------------------------------------------------------

const surges = [];
let t = 0;
function seaLevel() {
  let rise = swell(t);
  for (const s of surges) rise += surgeAt(t, s);
  return sand.sea.base - rise;
}
$('#wave').onclick = () => { surges.push({ at: t, rise: 6, ms: 2800 }); audio.wave(false); };
$('#tide').onclick = () => { surges.push({ at: t, ...cfg.setbacks[0], type: undefined }); audio.wave(true); };
$('#reset').onclick = () => { world.reset(); surges.length = 0; };

// ---- feedback for each gesture --------------------------------------------------

let hinted = false;
world.on((kind, d) => {
  if (!hinted && ['pour', 'pat', 'pinch', 'push'].includes(kind)) { hinted = true; $('#hint').classList.add('gone'); }
  if (kind === 'pour') audio.pour((d.cells / world.H.pourPerTick) * cfg.tickMs, d.wet > d.cells / 2);
  else if (kind === 'pat') { audio.pat(); renderer.ripple(d.x, d.y, 'rgba(255,248,230,0.9)', 0.8); if (navigator.vibrate) navigator.vibrate(12); }
  else if (kind === 'pinch') { audio.squeeze(); renderer.ripple(d.x, d.y, 'rgba(255,248,230,0.9)', 1.3); if (navigator.vibrate) navigator.vibrate(25); }
  else if (kind === 'push') audio.push();
  else if (kind === 'grab') audio.pick();
  else if (kind === 'place') {
    if (d.item === 'flag' && d.stands) { audio.flag(); if (navigator.vibrate) navigator.vibrate(18); }
    else if (d.item === 'flag') { audio.flagFall(); toast(d.reason === 'too_low' ? 'Too low. A flag needs a mound to stand on.' : d.reason === 'water' ? 'Not in the water.' : 'It needs sand under it.'); }
    else audio.place();
  } else if (kind === 'flag_fell') audio.flagFall();
  else if (kind === 'dead') { audio.dead(); renderer.ripple(d.x, d.y, 'rgba(255,255,255,0.6)', 0.6); }
});

let toastTimer = null;
function toast(text) {
  const el = $('#stat');
  el.textContent = text;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 1800);
}

// ---- input ------------------------------------------------------------------------

attachInput(canvas, renderer, (kind, id, x, y) => {
  audio.unlock();
  world.input(kind, id, x, y);
});

// ---- the feel sheet ----------------------------------------------------------------

const SLIDERS = [
  { label: 'Handful', unit: 'grains', obj: world.H, key: 'handful', min: 40, max: 500, step: 10 },
  { label: 'Hand fills at', unit: 'grains/s', obj: world.H, key: 'fillPerSec', min: 60, max: 1000, step: 20 },
  { label: 'Hold before scooping', unit: 'ms', obj: world.H, key: 'holdMs', min: 40, max: 400, step: 10 },
  { label: 'Pour speed', unit: 'grains/tick', obj: world.H, key: 'pourPerTick', min: 2, max: 30, step: 1 },
  { label: 'Scoop size', unit: 'cells', obj: world.H, key: 'scoopRadius', min: 4, max: 14, step: 0.5 },
  { label: 'Flag needs a mound of', unit: 'cells', obj: world.H, key: 'flagMound', min: 0, max: 30, step: 1 },
  { label: 'Wet walls slump', unit: '', obj: sand.rules, key: 'wetSlip', min: 0, max: 0.02, step: 0.0005 },
  { label: 'Tide dissolves', unit: '', obj: sand.rules, key: 'dissolve', min: 0, max: 0.2, step: 0.005 },
];
const box = $('#sliders');
for (const sl of SLIDERS) {
  const row = document.createElement('label');
  row.className = 'sb-row';
  const out = document.createElement('output');
  const input = Object.assign(document.createElement('input'), { type: 'range', min: sl.min, max: sl.max, step: sl.step, value: sl.obj[sl.key] });
  const show = () => { out.textContent = `${sl.obj[sl.key]} ${sl.unit}`; };
  input.oninput = () => { sl.obj[sl.key] = +input.value; show(); };
  show();
  row.append(Object.assign(document.createElement('span'), { textContent: sl.label }), out, input);
  box.append(row);
}
$('#settings').onclick = () => { $('#sheet').hidden = false; };
$('#close').onclick = () => { $('#sheet').hidden = true; };

// ---- the loop ----------------------------------------------------------------------

let last = performance.now();
let acc = 0;
let wasFilling = false;
function frame(now) {
  acc += Math.min(now - last, 100);
  last = now;
  while (acc >= cfg.tickMs) {
    t += cfg.tickMs;
    sand.sea.level = seaLevel();
    world.tick();
    acc -= cfg.tickMs;
  }
  const filling = [...world.pointers.values()].some((p) => p.mode === 'scoop') && world.held() < world.H.handful;
  if (filling !== wasFilling) { audio.scoop(filling, world.hand.wet > world.hand.dry); wasFilling = filling; }
  renderer.draw(now);
  requestAnimationFrame(frame);
}

renderer.resize();
window.addEventListener('resize', () => renderer.resize());
requestAnimationFrame(frame);
window.__sandbox = { world, cfg };
