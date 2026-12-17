// A sandbox page: the sand and the tools, no game. Step 1 of the build order.
// Both views use this file, so the only difference between them is the view:
// the same engine, the same tools, the same input path, the same buttons.
//
// Mouse first: hovering shows what a press will do (the ghost under the
// pointer and the badge beside it). Touch does the same while the finger is
// down. Keys: 1 2 3 tools, Q E turn, W wave, T tide.

import { makeConfig } from './config.js';
import { createWorld, TOOL_NAMES } from './world.js';
import { surgeAt, swell } from './sea.js';
import { readPalette } from './palette.js';
import { drawIcon } from './icons.js';
import { createAudio } from './audio.js';

const WORDS = {
  empty: { mouse: 'Empty. Press 1 to dig', touch: 'Empty. Dig with the spade' },
  full: { mouse: 'Full. Press 2 to pour', touch: 'Full. Pour with the bucket' },
  too_deep: { mouse: 'Too deep to pat', touch: 'Too deep to pat' },
  outside: { mouse: 'Off your patch', touch: 'Off your patch' },
};

export async function startSandbox(makeView) {
  const cfg = makeConfig();
  const world = createWorld(cfg);
  const sand = world.sand;
  const T = world.T;
  const $ = (q) => document.querySelector(q);
  const canvas = $('#beach');
  const pal = readPalette();
  const view = await makeView(canvas, world);
  const audio = createAudio();

  // ---- the sea -------------------------------------------------------------------

  const sea = { tide: 3 };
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

  // ---- tools -----------------------------------------------------------------------

  const buttons = new Map();
  for (const b of document.querySelectorAll('.tools button')) {
    buttons.set(b.dataset.tool, b);
    b.onclick = () => { audio.unlock(); world.input({ kind: 'tool', tool: b.dataset.tool }); };
  }
  function paintTools() {
    const fill = world.held() / T.capacity;
    for (const [name, b] of buttons) {
      const on = world.tool === name;
      b.classList.toggle('on', on);
      drawIcon(b.querySelector('canvas'), name, pal, { fill, invert: on });
      const count = b.querySelector('.count');
      if (count) count.textContent = T.endless ? '∞' : String(world.held());
    }
    const empty = !T.endless && world.held() === 0, full = !T.endless && world.room() === 0;
    buttons.get('spade').classList.toggle('call', empty && world.tool === 'bucket');
    buttons.get('bucket').classList.toggle('call', full && world.tool === 'spade');
  }

  for (const b of document.querySelectorAll('.turn')) {
    drawIcon(b.querySelector('canvas'), b.dataset.dir === '-1' ? 'left' : 'right', pal);
    b.onclick = () => view.turn(+b.dataset.dir);
  }

  window.addEventListener('keydown', (e) => {
    if (e.target.closest('input')) return;
    const k = e.key.toLowerCase();
    if (k === '1' || k === '2' || k === '3') world.input({ kind: 'tool', tool: TOOL_NAMES[+k - 1] });
    else if (k === 'q') view.turn(-1);
    else if (k === 'e') view.turn(1);
    else if (k === 'w') wave();
    else if (k === 't') tide();
  });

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

  const badge = $('#badge');
  const badgeIcon = badge.querySelector('canvas');
  const badgeText = badge.querySelector('span');
  let deadFlash = { until: 0, reason: null, tool: null };

  function paintBadge(hit, pv, now) {
    if (!hover.on) { badge.hidden = true; return; }
    const r = canvas.getBoundingClientRect(), pr = $('#phone').getBoundingClientRect();
    const touch = hover.type !== 'mouse';
    // Beside the pointer for a mouse; above the finger for touch, where a
    // finger would hide it.
    let bx = hover.x - pr.left + 14, by = hover.y - pr.top + 12;
    if (touch) { bx = hover.x - pr.left - 14; by = hover.y - pr.top - 76; }
    badge.hidden = false;
    drawIcon(badgeIcon, world.tool, pal, { fill: world.held() / T.capacity });
    // A press that did nothing says why for a moment, as long as the same
    // tool is in hand; otherwise the badge says what a press would do here.
    const flash = now < deadFlash.until && deadFlash.tool === world.tool;
    const reason = flash ? deadFlash.reason : pv && !pv.ok ? pv.reason : null;
    badgeText.textContent = reason && WORDS[reason] ? WORDS[reason][touch ? 'touch' : 'mouse'] : '';
    badge.classList.toggle('nudge', flash);
    const w = badge.offsetWidth;
    if (bx + w > r.width - 4) bx = Math.max(4, hover.x - pr.left - 14 - w);
    badge.style.transform = `translate(${Math.round(bx)}px, ${Math.round(Math.max(4, by))}px)`;
  }

  // ---- the first-time hint ---------------------------------------------------------------

  const hint = (() => {
    const el = $('#hint');
    let done = 0, emptied = false;
    const touch = matchMedia('(pointer: coarse)').matches;
    const show = (html) => { el.innerHTML = html; el.hidden = false; };
    const first = () => show(touch
      ? 'Tap the sand to pour from your bucket. Pick a tool below.'
      : 'Click the sand to pour from your bucket. <b>1</b> spade · <b>2</b> bucket · <b>3</b> hand · <b>Q E</b> turn');
    first();
    return {
      act() { done++; if (done >= 3 && !emptied) el.hidden = true; },
      emptied() {
        if (emptied) return;
        emptied = true;
        show(touch ? 'The bucket is empty. Dig with the spade, then pour again.' : 'The bucket is empty. Dig with the spade (<b>1</b>), then pour again (<b>2</b>).');
      },
      refilled() { if (emptied && world.held() > 0) { el.hidden = true; } },
      reset() { done = 0; emptied = false; first(); },
    };
  })();

  // ---- what the tools did: sound and words --------------------------------------------------

  world.on((kind, d) => {
    if (kind === 'dig') { audio.dig(d.wet > d.cells / 2); hint.act(); hint.refilled(); }
    else if (kind === 'pat') { audio.pat(); hint.act(); }
    else if (kind === 'pour') hint.act();
    else if (kind === 'tool') { audio.tool(); deadFlash.until = 0; if (d.tool === 'bucket') hint.refilled(); }
    else if (kind === 'dead') {
      audio.dead();
      deadFlash = { until: performance.now() + 1400, reason: d.reason, tool: d.tool };
      if (d.reason === 'empty') hint.emptied();
    }
  });

  // ---- the feel sheet --------------------------------------------------------------------------

  const SLIDERS = [
    { label: 'Bucket holds', unit: 'grains', obj: T, key: 'capacity', min: 20, max: 400, step: 10 },
    { label: 'Spade bite', unit: 'grains', obj: T, key: 'bite', min: 4, max: 60, step: 1 },
    { label: 'Pour speed', unit: 'grains a tick', obj: T, key: 'pourPerTick', min: 0.5, max: 8, step: 0.5 },
    { label: 'A click pours at least', unit: 'grains', obj: T, key: 'dollop', min: 1, max: 80, step: 1 },
    { label: 'Tide rises', unit: 'blocks', obj: sea, key: 'tide', min: 1, max: 6, step: 0.5 },
    { label: 'Tide dissolves', unit: '', obj: sand.rules, key: 'dissolve', min: 0, max: 0.2, step: 0.005 },
  ];
  const box = $('#sliders');
  {
    const row = document.createElement('label');
    row.className = 'row check';
    const input = Object.assign(document.createElement('input'), { type: 'checkbox', checked: T.endless });
    input.onchange = () => { T.endless = input.checked; if (T.endless) { world.bucket.dry = Math.max(world.bucket.dry, T.capacity - world.bucket.wet); } };
    row.append(input, Object.assign(document.createElement('span'), { textContent: 'Endless sand: the bucket never empties' }));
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
  let wasPouring = false;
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
    const pouring = world.pours.length > 0;
    if (pouring !== wasPouring) { audio.stream(pouring, world.bucket.wet > world.bucket.dry); wasPouring = pouring; }
    // The ghost: what a press here would do, or is doing.
    const hit = hover.on ? view.pick(hover.x, hover.y) : null;
    const pv = hover.on ? world.preview(hit) : null;
    view.setPreview(pv && pv.ok && pressed.size && world.tool === 'bucket' ? null : pv);
    view.draw(now);
    paintTools();
    paintBadge(hit, pv, now);
    stats.frames++; stats.tickMs += t1 - t0; stats.frameMs += performance.now() - t0;
    requestAnimationFrame(frame);
  }

  view.resize();
  window.addEventListener('resize', () => view.resize());
  requestAnimationFrame(frame);
  window.__sandbox = { world, view, cfg, stats, wave, tide, reset };
  return window.__sandbox;
}
