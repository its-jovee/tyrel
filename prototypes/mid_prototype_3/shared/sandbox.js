// The sandbox page: the fitted beach and the bucket, no game yet. Step 1 of
// the build order in mid_prototype_2_critique.md.
//
// One pointer, one bucket. Mouse first: hovering shows what a press will do
// (the ghost under the pointer, the bucket hanging over it, and the badge
// beside it). Touch does the same while the finger is down. No keys, no tool
// bar, no turning. The URL picks the patch's size (?size=24) and how the
// bucket empties (?empty=pour), so sizes can be compared side by side.

import { makeConfig } from './config.js';
import { createWorld } from './world.js';
import { createIsoView } from './iso.js';
import { surgeAt, swell } from './sea.js';
import { readPalette } from './palette.js';
import { createAudio } from './audio.js';

const WORDS = {
  outside: 'Off your patch',
  fill: 'Hold to fill',
  full: 'Full',
  nothing: 'No sand here',
};

export function startSandbox() {
  const q = new URLSearchParams(location.search);
  const size = Math.max(16, Math.min(40, Number(q.get('size')) || 24));
  const cfg = makeConfig({ size, bucket: q.get('empty') === 'pour' ? { empty: 'pour' } : {} });
  const world = createWorld(cfg);
  const sand = world.sand;
  const T = world.T;
  const $ = (s) => document.querySelector(s);
  const canvas = $('#beach');
  const pal = readPalette();
  const view = createIsoView(canvas, world);
  const audio = createAudio();

  // The size links: the one you are on is marked.
  for (const a of document.querySelectorAll('.sizes a')) {
    const n = Number(a.dataset.size);
    const u = new URLSearchParams(location.search);
    u.set('size', n);
    a.href = `?${u}`;
    if (n === size) a.setAttribute('aria-current', 'page');
  }

  // ---- the sea -------------------------------------------------------------------

  const sea = { tide: 2.5 };
  const surges = [];
  let t = 0;
  const seaLevel = () => {
    let rise = swell(t) * 0.15;
    for (const s of surges) rise += surgeAt(t, s);
    return sand.sea.base + rise;
  };
  const wave = () => { surges.push({ at: t, rise: 1.2, ms: 2800 }); audio.wave(false); };
  const tide = () => { surges.push({ at: t, rise: sea.tide, riseMs: 1500, holdMs: 2300, ms: 6000 }); audio.wave(true); };
  const reset = () => { world.reset(); surges.length = 0; hint.reset(); };
  $('#wave').onclick = wave;
  $('#tide').onclick = tide;
  $('#reset').onclick = reset;

  // ---- the pointer ------------------------------------------------------------------
  // Mouse, touch and pen all arrive as pointers and go through the same calls.

  const hover = { x: 0, y: 0, on: false, type: 'mouse' };
  const pressed = new Set();
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    audio.unlock();
    try { canvas.setPointerCapture(e.pointerId); } catch { /* already released */ }
    pressed.add(e.pointerId);
    Object.assign(hover, { x: e.clientX, y: e.clientY, on: true, type: e.pointerType });
    world.input({ kind: 'down', id: e.pointerId, hit: view.pick(e.clientX, e.clientY) });
  });
  canvas.addEventListener('pointermove', (e) => {
    Object.assign(hover, { x: e.clientX, y: e.clientY, on: true, type: e.pointerType });
    if (pressed.has(e.pointerId)) world.input({ kind: 'move', id: e.pointerId, hit: view.pick(e.clientX, e.clientY) });
  });
  const end = (kind) => (e) => {
    if (!pressed.has(e.pointerId)) return;
    pressed.delete(e.pointerId);
    world.input({ kind, id: e.pointerId, hit: view.pick(e.clientX, e.clientY) });
    if (e.pointerType !== 'mouse') hover.on = false;
  };
  canvas.addEventListener('pointerup', end('up'));
  canvas.addEventListener('pointercancel', end('cancel'));
  canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !pressed.size) hover.on = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });

  // A pixel crosshair in the four tones, as the mouse cursor over the beach.
  {
    const c = document.createElement('canvas');
    c.width = c.height = 15;
    const g = c.getContext('2d');
    const px = (x, y, k) => { g.fillStyle = `rgb(${pal[k].join(',')})`; g.fillRect(x, y, 1, 1); };
    for (let k = 0; k < 15; k++) {
      if (k >= 5 && k <= 9) continue;
      for (const o of [-1, 1]) { px(k, 7 + o, 0); px(7 + o, k, 0); }
      px(k, 7, 3); px(7, k, 3);
    }
    px(7, 7, 3);
    canvas.style.cursor = `url(${c.toDataURL()}) 7 7, crosshair`;
  }

  // ---- the badge beside the pointer ---------------------------------------------------
  // Words only when there is something to say: off the patch, an empty bucket
  // (hold to fill it), a full one while you are still holding. A press that did
  // nothing says why for a moment, but never past a change in the bucket: the
  // note belongs to the state that caused it.

  const badge = $('#badge');
  const badgeText = badge.querySelector('span');
  let deadFlash = { until: 0, reason: null, empty: null };

  function paintBadge(hit, now) {
    if (!hover.on) { badge.hidden = true; return; }
    const r = canvas.getBoundingClientRect(), pr = $('#phone').getBoundingClientRect();
    const touch = hover.type !== 'mouse';
    // Beside the pointer for a mouse; below the finger for touch, where the
    // finger would hide it and the bucket hangs above.
    let bx = hover.x - pr.left + 14, by = hover.y - pr.top + 12;
    if (touch) { bx = hover.x - pr.left - 30; by = hover.y - pr.top + 40; }
    const empty = world.held() === 0;
    if (deadFlash.empty !== null && deadFlash.empty !== empty) deadFlash.until = 0;
    let reason = now < deadFlash.until ? deadFlash.reason : null;
    if (!reason && !hit) reason = 'outside';
    if (!reason && world.scoop && world.room() === 0) reason = 'full';
    if (!reason && empty && !world.scoop && !world.turning) reason = 'fill';
    badge.hidden = !reason;
    if (!reason) return;
    badgeText.textContent = WORDS[reason];
    badge.classList.toggle('nudge', now < deadFlash.until);
    const w = badge.offsetWidth;
    if (bx + w > r.width - 4) bx = Math.max(4, hover.x - pr.left - 14 - w);
    badge.style.transform = `translate(${Math.round(bx)}px, ${Math.round(Math.max(4, by))}px)`;
  }

  // ---- the first-time hint ---------------------------------------------------------------

  const hint = (() => {
    const el = $('#hint');
    let done = 0;
    const touch = matchMedia('(pointer: coarse)').matches;
    const first = () => {
      el.textContent = touch ? 'Tap the sand to turn your bucket over. Hold to fill it again.' : 'Click the sand to turn your bucket over. Hold to fill it again.';
      el.hidden = false;
    };
    first();
    return {
      act() { done++; if (done >= 3) el.hidden = true; },
      reset() { done = 0; first(); },
    };
  })();

  // ---- what the bucket did: sound --------------------------------------------------

  world.on((kind, d) => {
    if (kind === 'scoop') hint.act();
    else if (kind === 'turn') audio.turn();
    else if (kind === 'empty') { audio.thump(d.tower); hint.act(); }
    else if (kind === 'dead') {
      audio.dead();
      if (d.reason !== 'outside') deadFlash = { until: performance.now() + 1400, reason: d.reason, empty: d.held === 0 };
    }
  });

  // ---- the feel sheet --------------------------------------------------------------------------

  const SLIDERS = [
    { label: 'A bucketful', unit: 'grains', obj: T, key: 'capacity', min: 9, max: 120, step: 1 },
    { label: 'Holding digs', unit: 'grains a second', obj: T, key: 'digPerSec', min: 10, max: 150, step: 5 },
    { label: 'A tap digs at least', unit: 'grains', obj: T, key: 'digMin', min: 1, max: 30, step: 1 },
    { label: 'Tide rises', unit: 'blocks', obj: sea, key: 'tide', min: 1, max: 6, step: 0.5 },
    { label: 'Tide dissolves', unit: '', obj: sand.rules, key: 'dissolve', min: 0, max: 0.2, step: 0.005 },
  ];
  const box = $('#sliders');
  {
    const row = document.createElement('label');
    row.className = 'row check';
    const input = Object.assign(document.createElement('input'), { type: 'checkbox', checked: T.empty === 'pour' });
    input.onchange = () => { T.empty = input.checked ? 'pour' : 'turn'; };
    row.append(input, Object.assign(document.createElement('span'), { textContent: 'Pour it out instead: always a heap' }));
    box.append(row);
  }
  for (const sl of SLIDERS) {
    const row = document.createElement('label');
    row.className = 'row';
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

  // ---- the loop ----------------------------------------------------------------------------------

  let last = performance.now();
  let acc = 0;
  let wasDigging = false;
  const stats = { frames: 0, frameMs: 0, tickMs: 0 };
  function frame(now) {
    acc += Math.min(now - last, 100);
    last = now;
    const t0 = performance.now();
    while (acc >= cfg.tickMs) {
      t += cfg.tickMs;
      sand.sea.level = seaLevel();
      world.tick();
      acc -= cfg.tickMs;
    }
    const t1 = performance.now();
    const digging = !!world.scoop && world.room() > 0;
    if (digging !== wasDigging) { audio.stream(digging, true); wasDigging = digging; }
    // The ghost: what a press here would do, or is doing. The bucket hangs
    // over the column under the pointer (or where a tower would be kept
    // inside the patch).
    const hit = hover.on ? view.pick(hover.x, hover.y) : null;
    const pv = hover.on || world.scoop ? world.preview(hit || (world.scoop ? { x: world.scoop.x, z: world.scoop.z, y: 0 } : null)) : null;
    if (hit) view.setPail(pv && pv.kind === 'add' ? pv.x : hit.x, pv && pv.kind === 'add' ? pv.z : hit.z);
    view.setPreview(pv && pv.ok ? pv : null);
    view.draw(now);
    paintBadge(hit, now);
    stats.frames++; stats.tickMs += t1 - t0; stats.frameMs += performance.now() - t0;
    requestAnimationFrame(frame);
  }

  view.resize();
  window.addEventListener('resize', () => view.resize());
  requestAnimationFrame(frame);
  window.__sandbox = { world, view, cfg, stats, wave, tide, reset };
  return window.__sandbox;
}
