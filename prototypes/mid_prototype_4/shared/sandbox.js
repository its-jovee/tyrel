// The sandbox page: the beach in 3D, the hand and the teddies. No time, no
// rounds, no setbacks, no scoring. Step 2 of the build order in
// mid_prototype_3_critique.md.
//
// One finger is the hand, never the camera: touch the sand to grab, drag to
// carry, let go to drop. Two fingers are the camera: twist turns, pinch
// zooms, and the beach under them follows them. The mouse: left is the
// hand, right-drag turns, the wheel zooms, middle-drag (or shift and
// right-drag) moves across the beach. The turn buttons at the bottom corners
// turn it an eighth at a time. Carrying a handful to the screen's edge moves
// the camera along. None of it is needed: the first view shows everything.
//
// A second finger turns a touch into the camera. If the first finger is
// still on the spot it grabbed, the grab goes back exactly ('cancel'). If it
// was already carrying, the handful stays in the hand: the finger left down
// after the gesture carries it on ('adopt'), or, if none is, it drops where
// its shadow is ('release').
//
// ?palette=29 or ?palette=kenney picks the palette; the palette button
// switches it live, on the same beach. ?w= and ?d= set the beach's size,
// ?pixel= the size of a rendered pixel in CSS pixels.

import { makeConfig } from './config.js';
import { createWorld } from './world.js';
import { createView } from './view3d.js';
import { surgeAt, swell } from './sea.js';
import { setPalette, activePalette, readPalette } from './palette.js';
import { createAudio } from './audio.js';

const WORDS = {
  outside: 'Off the beach',
  deep: 'Too deep',
  teddy: 'Teddies stay put',
  nothing: 'No sand here',
  full: 'Full hand',
};

export function startSandbox() {
  const q = new URLSearchParams(location.search);
  setPalette(q.get('palette') || '29');
  const num = (k) => (q.has(k) ? +q.get(k) : undefined);
  const size = (k, lo, hi) => (q.has(k) ? Math.max(lo, Math.min(hi, Math.round(+q.get(k)))) : undefined);
  const cfg = makeConfig({ W: size('w', 16, 96), D: size('d', 16, 128) });
  const world = createWorld(cfg);
  const sand = world.sand;
  const T = world.T;
  const $ = (s) => document.querySelector(s);
  const canvas = $('#beach');
  const view = createView(canvas, world, { pixel: num('pixel'), fov: num('fov'), elevation: num('elev'), yaw: num('yaw') });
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

  // ---- the palette ---------------------------------------------------------------

  const palButton = $('#palette');
  const paintPalette = () => {
    palButton.textContent = activePalette() === 'kenney' ? 'Kenney' : '29';
    palButton.setAttribute('aria-label', `Palette: ${activePalette() === 'kenney' ? "Kenney's four tones" : 'the 29'}. Switch`);
    view.setPalette();
    paintIcons();
    paintCursor();
  };
  const switchPalette = (name) => { setPalette(name || (activePalette() === 'kenney' ? '29' : 'kenney')); paintPalette(); };
  palButton.onclick = () => switchPalette();

  // ---- the turn buttons ------------------------------------------------------------
  // Pixel arrows in the palette, drawn on small canvases.

  for (const b of document.querySelectorAll('.turn')) b.onclick = () => { audio.unlock(); view.camera.turn(+b.dataset.dir); hint.turned(); };
  function paintIcons() {
    const ink = readPalette().css('--btn-text');
    for (const b of document.querySelectorAll('.turn')) {
      const c = b.querySelector('canvas');
      c.width = c.height = 11;
      c.style.width = c.style.height = '22px';
      const g = c.getContext('2d');
      g.clearRect(0, 0, 11, 11);
      g.fillStyle = ink;
      // A curved arrow: an arc of blocks and a head, mirrored for the left.
      const pts = [[2, 6], [2, 5], [2, 4], [3, 3], [4, 2], [5, 2], [6, 2], [7, 3], [8, 4], [8, 5], [7, 5], [9, 5], [6, 6], [10, 6], [7, 7], [9, 7], [8, 8]];
      for (const [x, y] of pts) g.fillRect(+b.dataset.dir > 0 ? x : 10 - x, y, 1, 1);
    }
  }

  // A pixel crosshair in the palette, as the mouse cursor over the beach.
  function paintCursor() {
    const pal = readPalette();
    const c = document.createElement('canvas');
    c.width = c.height = 15;
    const g = c.getContext('2d');
    const px = (x, y, v) => { g.fillStyle = pal.css(v); g.fillRect(x, y, 1, 1); };
    for (let k = 0; k < 15; k++) {
      if (k >= 5 && k <= 9) continue;
      for (const o of [-1, 1]) { px(k, 7 + o, '--btn-bg'); px(7 + o, k, '--btn-bg'); }
      px(k, 7, '--btn-edge'); px(7, k, '--btn-edge');
    }
    px(7, 7, '--btn-edge');
    canvas.style.cursor = `url(${c.toDataURL()}) 7 7, crosshair`;
  }

  // ---- fingers and the mouse ------------------------------------------------------------

  const hover = { x: 0, y: 0, on: false, type: 'mouse' };
  const fingers = new Map(); // touch and pen pointers that are down: id -> { x, y }
  let handId = null; // the pointer driving the hand
  let gesture = null; // two fingers on the camera: { a, b }
  let mouseCam = null; // a right or middle drag: { x, y, pan }
  const pick = (x, y) => view.pick(x, y, world.hand.state === 'empty');

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    audio.unlock();
    try { canvas.setPointerCapture(e.pointerId); } catch { /* already released */ }
    Object.assign(hover, { x: e.clientX, y: e.clientY, on: true, type: e.pointerType });
    if (e.pointerType === 'mouse') {
      if (e.button === 1 || e.button === 2) { mouseCam = { x: e.clientX, y: e.clientY, pan: e.button === 1 || e.shiftKey }; return; }
      if (e.button !== 0 || handId !== null) return;
      handId = e.pointerId;
      world.input({ kind: 'down', id: e.pointerId, hit: pick(e.clientX, e.clientY) });
      return;
    }
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 1 && !gesture) {
      handId = e.pointerId;
      world.input({ kind: 'down', id: e.pointerId, hit: pick(e.clientX, e.clientY) });
    } else if (fingers.size === 2 && !gesture) {
      // A second finger: this is the camera now.
      if (handId !== null) { world.input({ kind: 'cancel', id: handId }); handId = null; }
      const [a, b] = [...fingers.keys()];
      gesture = { a, b };
      hint.turned();
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    Object.assign(hover, { x: e.clientX, y: e.clientY, on: true, type: e.pointerType });
    if (e.pointerType === 'mouse' && mouseCam) {
      const dx = e.clientX - mouseCam.x, dy = e.clientY - mouseCam.y;
      if (mouseCam.pan || e.shiftKey) view.camera.drag(mouseCam.x, mouseCam.y, e.clientX, e.clientY);
      else view.camera.orbit(dx, dy);
      if (dx || dy) hint.turned();
      mouseCam.x = e.clientX; mouseCam.y = e.clientY;
      return;
    }
    if (fingers.has(e.pointerId)) {
      const was = fingers.get(e.pointerId);
      const now = { x: e.clientX, y: e.clientY };
      if (gesture && (e.pointerId === gesture.a || e.pointerId === gesture.b)) {
        const other = fingers.get(e.pointerId === gesture.a ? gesture.b : gesture.a);
        view.camera.gesture(was, other, now, other);
      }
      fingers.set(e.pointerId, now);
    }
    if (e.pointerId === handId) world.input({ kind: 'move', id: e.pointerId, hit: pick(e.clientX, e.clientY) });
  });

  const end = (e) => {
    if (e.pointerType === 'mouse') {
      if (mouseCam && (e.button === 1 || e.button === 2)) { mouseCam = null; return; }
      if (e.pointerId === handId && (e.button === 0 || e.type === 'pointercancel')) {
        handId = null;
        world.input({ kind: 'up', id: e.pointerId, hit: pick(e.clientX, e.clientY) });
      }
      return;
    }
    if (!fingers.has(e.pointerId)) return;
    fingers.delete(e.pointerId);
    if (gesture && (e.pointerId === gesture.a || e.pointerId === gesture.b)) {
      gesture = null;
      const [left] = [...fingers.keys()];
      if (left !== undefined) {
        // The finger still down carries on with the handful, if one is held.
        handId = left;
        const f = fingers.get(left);
        world.input({ kind: 'adopt', id: left, hit: pick(f.x, f.y) });
      } else world.input({ kind: 'release' });
    } else if (e.pointerId === handId) {
      handId = null;
      world.input({ kind: 'up', id: e.pointerId, hit: pick(e.clientX, e.clientY) });
    }
    if (!fingers.size) hover.on = false;
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && handId === null) hover.on = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); view.camera.zoom(Math.exp(e.deltaY * 0.0012)); hint.turned(); }, { passive: false });
  // Safari's own pinch and rotate would zoom the page.
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });

  // Carrying a handful to the screen's edge moves the camera along.
  const EDGE = 40, EDGE_SPEED = 420; // CSS px, CSS px a second at the very edge
  function edgeScroll(dt) {
    if (handId === null || world.hand.state !== 'carrying' || !hover.on) return;
    const r = canvas.getBoundingClientRect();
    const push = (d) => (d < EDGE ? (1 - d / EDGE) : 0);
    const vx = push(r.right - hover.x) - push(hover.x - r.left);
    const vy = push(r.bottom - hover.y) - push(hover.y - (r.top + 52));
    if (!vx && !vy) return;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2, k = (EDGE_SPEED * dt) / 1000;
    view.camera.drag(cx + vx * k, cy + vy * k, cx, cy);
    world.input({ kind: 'move', id: handId, hit: pick(hover.x, hover.y) });
  }

  // ---- the badge beside the pointer ---------------------------------------------------
  // Words only when a touch does nothing, and why: off the beach, too deep, a
  // teddy, no sand. Also "Full hand" while holding still can't add more. A
  // note never outlives what caused it: it goes as soon as the hand grabs
  // something, or the mouse moves off what caused it.

  const badge = $('#badge');
  const badgeText = badge.querySelector('span');
  let flash = null; // { reason, until, mouse }

  function paintBadge(hit, now) {
    const h = world.hand;
    const mouse = hover.type === 'mouse';
    let reason = null, nudge = false;
    if (h.state !== 'empty') flash = null;
    if (flash && mouse && !hover.on) flash = null;
    if (flash && mouse && hover.on) {
      const pv = world.preview(hit);
      if (pv.ok || pv.reason !== flash.reason) flash = null;
    }
    if (flash && now < flash.until) { reason = flash.reason; nudge = true; }
    else if (h.state === 'growing' && world.room() === 0) reason = 'full';
    else if (h.state === 'carrying' && !hit) reason = 'outside';
    else if (mouse && hover.on && h.state === 'empty' && handId === null) { const pv = world.preview(hit); if (!pv.ok && pv.reason !== 'nothing') reason = pv.reason; }
    if (!reason || (!hover.on && !flash)) { badge.hidden = true; return; }
    badge.hidden = false;
    badgeText.textContent = WORDS[reason];
    badge.classList.toggle('nudge', nudge);
    const r = canvas.getBoundingClientRect(), pr = $('#phone').getBoundingClientRect();
    // Beside the pointer for a mouse; below the finger for touch, where the
    // finger doesn't hide it and the handful is drawn above.
    let bx = hover.x - pr.left + 14, by = hover.y - pr.top + 14;
    if (!mouse) { bx = hover.x - pr.left - 40; by = hover.y - pr.top + 38; }
    const w = badge.offsetWidth;
    bx = Math.max(4, Math.min(r.width - w - 4, bx));
    badge.style.transform = `translate(${Math.round(bx)}px, ${Math.round(Math.max(4, Math.min(r.height - 30, by)))}px)`;
  }

  // ---- the first-time hints --------------------------------------------------------------

  const hint = (() => {
    const el = $('#hint');
    let drops = 0, turned = false;
    const touch = matchMedia('(pointer: coarse)').matches;
    const show = () => {
      if (drops < 3) el.textContent = touch ? 'Touch the sand to grab a handful. Drag it, then let go.' : 'Press on the sand to grab a handful. Drag it, then let go.';
      else if (!turned) el.textContent = touch ? 'Two fingers turn and zoom the beach. So do the arrows.' : 'Right-drag turns the beach, the wheel zooms. So do the arrows.';
      el.hidden = drops >= 3 && turned;
    };
    show();
    return {
      dropped() { drops++; show(); },
      turned() { turned = true; show(); },
      reset() { drops = 0; show(); },
    };
  })();

  // ---- what the hand did: sound, the view's flourishes, the badge ----------------------------

  world.on((kind, d) => {
    view.onEvent(kind, d);
    if (kind === 'grab') { audio.grab(d.wet * 2 > d.cells); flash = null; }
    else if (kind === 'land') { audio.land(d.lump); hint.dropped(); }
    else if (kind === 'splash') audio.splash();
    else if (kind === 'teddy') audio.teddy();
    else if (kind === 'dead') {
      if (d.reason !== 'teddy' && d.reason !== 'deep') audio.dead();
      flash = { reason: d.reason, until: performance.now() + 1400 };
    }
  });

  // ---- the Feel sheet --------------------------------------------------------------------------

  const SLIDERS = [
    { label: 'A full hand', unit: 'grains', obj: T, key: 'full', min: 5, max: 90, step: 1 },
    { label: 'A touch lifts', unit: 'grains', obj: T, key: 'first', min: 1, max: 40, step: 1 },
    { label: 'Holding still adds', unit: 'grains a second', obj: T, key: 'growPerSec', min: 0, max: 150, step: 5 },
    { label: 'The ring reaches', unit: 'blocks out', obj: T, key: 'ringOut', min: 1.5, max: 6, step: 0.5, after: () => { if (T.ringIn >= 0) T.ringIn = T.ringOut - 1; } },
    { label: 'Tide rises', unit: 'blocks', obj: sea, key: 'tide', min: 1, max: 6, step: 0.5 },
  ];
  const box = $('#sliders');
  {
    const row = document.createElement('label');
    row.className = 'row check';
    const input = Object.assign(document.createElement('input'), { type: 'checkbox', checked: T.ringIn < 0 });
    input.onchange = () => { T.ringIn = input.checked ? -1 : T.ringOut - 1; };
    row.append(input, Object.assign(document.createElement('span'), { textContent: 'Grab from right under the finger instead: a tap digs' }));
    box.append(row);
  }
  for (const sl of SLIDERS) {
    const row = document.createElement('label');
    row.className = 'row';
    const out = document.createElement('output');
    const input = Object.assign(document.createElement('input'), { type: 'range', min: sl.min, max: sl.max, step: sl.step, value: sl.obj[sl.key] });
    const show = () => { out.textContent = `${sl.obj[sl.key]} ${sl.unit}`; };
    input.oninput = () => { sl.obj[sl.key] = +input.value; if (sl.after) sl.after(); show(); };
    show();
    row.append(Object.assign(document.createElement('span'), { textContent: sl.label }), out, input);
    box.append(row);
  }
  $('#settings').onclick = () => { $('#sheet').hidden = false; };
  $('#close').onclick = () => { $('#sheet').hidden = true; };

  // ---- the loop ----------------------------------------------------------------------------------

  let last = performance.now();
  let acc = 0;
  let wasGrowing = false;
  const stats = { frames: 0, frameMs: 0, tickMs: 0, drawMs: 0, since: performance.now() };
  function frame(now) {
    const dt = Math.min(now - last, 100);
    acc += dt;
    last = now;
    const t0 = performance.now();
    edgeScroll(dt);
    while (acc >= cfg.tickMs) {
      t += cfg.tickMs;
      sand.sea.level = seaLevel();
      world.tick();
      acc -= cfg.tickMs;
    }
    const t1 = performance.now();
    const growing = world.hand.state === 'growing' && world.room() > 0;
    if (growing !== wasGrowing) { audio.stream(growing, world.hand.wet > world.hand.dry); wasGrowing = growing; }
    const hit = hover.on ? pick(hover.x, hover.y) : null;
    // The shadow where a handful will land; for a mouse with an empty hand,
    // a faint mark on what a press would lift.
    const pv = world.hand.state !== 'empty' ? world.preview(hit) : hover.on && hover.type === 'mouse' && handId === null ? world.preview(hit) : null;
    view.setPreview(pv);
    view.setPointer({ x: hover.x, y: hover.y, on: hover.on && (handId !== null || hover.type === 'mouse'), touch: hover.type !== 'mouse' });
    const t2 = performance.now();
    view.draw(now);
    paintBadge(hit, now);
    stats.frames++; stats.tickMs += t1 - t0; stats.drawMs += performance.now() - t2; stats.frameMs += performance.now() - t0;
    requestAnimationFrame(frame);
  }

  view.resize();
  view.frame();
  paintPalette();
  window.addEventListener('resize', () => { view.resize(); });
  requestAnimationFrame(frame);
  window.__sandbox = { world, view, cfg, stats, wave, tide, reset, switchPalette };
  return window.__sandbox;
}
