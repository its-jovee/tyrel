// The beach with the bucket on it: the sand, and what a press does. No DOM
// and no rules of the game. The sandbox drives this directly; the game will
// wrap it and decide what to log.
//
// One tool, the bucket. It holds sand or it doesn't, and that alone decides
// what a press does, never how long or how still the press is:
//
//   empty      a press digs into the bucket, a little each tick, for as long
//              as you hold, until it is full. Moving while you hold digs along
//              the way: that is how a moat is dug. A tap takes at least a little.
//   not empty  a press turns the bucket over where you press. Mostly wet sand
//              stands as a packed tower in the bucket's shape; mostly dry sand
//              is laid in the same shape and slumps into a heap.
//
// Input is queued and applied at the start of the next tick, so a person
// and a bot go through the same code at the same moments:
//
//   input({ kind: 'down' | 'move' | 'up' | 'cancel', id, hit })
//
// `hit` is what the pointer is on, in voxels: { x, y, z, water, depth }, or
// null when it is off the beach. The view turns a screen position into a hit
// (sand.raycast); a bot makes hits directly.
//
// What happened is reported through on(fn): dig (each tick's grains, with
// where they came from), scoop (a hold, when it ends), turn (the bucket starts
// to go over), empty (the sand lands), dead (a press that did nothing, and
// why), and began (a gesture's first effect, with the time its press started).

import { createSand, PLAYER, DRY, WET, PACKED } from './sand.js';

export function createWorld(cfg) {
  const sand = createSand(cfg.sand);
  const T = { ...cfg.bucket }; // live-tunable from the sandbox
  const listeners = [];
  const queue = [];
  const pointers = new Map();
  const bucket = { dry: T.start.dry, wet: T.start.wet };
  let scoop = null; // { id, x, z, lim, acc, cells, wet, t0 }
  let turning = null; // { x, z, left, n, wet, t0 }
  let landed = null; // { x, z, ms, y0, n }: the last bucket that came down, for the view
  let ms = 0;
  let locked = false;
  let skip = null; // columns nothing may be dug from or built on (the teddies, later)

  const emit = (kind, data) => { for (const fn of listeners) fn(kind, data); };
  const held = () => bucket.dry + bucket.wet;
  const room = () => Math.max(0, T.capacity - held());
  const xyz = (i) => { const c = (i / sand.H) | 0; return [c % sand.W, i - c * sand.H, (c / sand.W) | 0]; };

  // Mostly wet sand holds the bucket's shape.
  const standsUp = () => T.empty === 'turn' && bucket.wet >= bucket.dry;

  // ---- digging -------------------------------------------------------------------

  function dig(s, n) {
    const cells = sand.planScoop(s.x, s.z, Math.min(n, room()), s.lim, T.scoopRadius, T.scoopFalloff, skip);
    if (!cells.length) return 0;
    const from = cells.map(xyz);
    const got = sand.take(cells);
    bucket.dry += got.dry; bucket.wet += got.wet;
    s.cells += cells.length; s.wet += got.wet;
    const p = pointers.get(s.id);
    if (p && !p.did) { p.did = true; emit('began', { gesture: 'scoop', t0: p.t0 }); }
    emit('dig', { x: s.x, z: s.z, cells: cells.length, wet: got.wet, from });
    return cells.length;
  }

  function stepScoop() {
    if (!scoop) return;
    scoop.acc += (T.digPerSec * cfg.tickMs) / 1000;
    const n = Math.floor(scoop.acc);
    if (n > 0) { scoop.acc -= n; dig(scoop, n); }
  }

  function endScoop(forced) {
    const s = scoop;
    scoop = null;
    // A tap, however short, takes a little.
    if (!forced && s.cells < T.digMin) dig(s, T.digMin - s.cells);
    if (s.cells) emit('scoop', { x: s.x, z: s.z, cells: s.cells, wet: s.wet, ms: Math.round(ms - s.t0), full: room() === 0, forced: !!forced });
    else dead('nothing', s, s.id);
  }

  // ---- turning over ----------------------------------------------------------------

  function startTurn(hit, id) {
    const x = Math.max(1, Math.min(sand.W - 2, hit.x)), z = Math.max(1, Math.min(sand.D - 2, hit.z));
    turning = { x, z, left: T.turnTicks, n: held(), wet: bucket.wet, tower: standsUp(), t0: ms, id };
    const p = pointers.get(id);
    if (p) { p.did = true; emit('began', { gesture: 'turn', t0: p.t0 }); }
    emit('turn', { x, z, n: turning.n, wet: turning.wet, tower: turning.tower });
  }

  function stepTurn() {
    if (!turning || --turning.left > 0) return;
    const t = turning;
    turning = null;
    const n = held(), wet = bucket.wet;
    const y0 = sand.top[t.z * sand.W + t.x]; // the ground the bucket came down on
    if (T.empty === 'pour') {
      // The alternative to compare: poured, always a heap.
      for (let g = 0; g < n; g++) {
        const a = sand.rng.float() * Math.PI * 2, d = Math.sqrt(sand.rng.float()) * 1.3;
        sand.pourGrain(t.x + 0.5 + Math.cos(a) * d, t.z + 0.5 + Math.sin(a) * d, g < wet, PLAYER, 2);
      }
    } else {
      const cells = sand.planTower(t.x, t.z, n, skip);
      // Wet: a packed tower. Dry: the same shape, wet and dry grains mixed
      // through it, which slumps as it settles.
      const typeOf = t.tower ? () => PACKED : (g) => (Math.floor(((g + 1) * wet) / n) > Math.floor((g * wet) / n) ? WET : DRY);
      sand.place(cells, typeOf, PLAYER);
      // Anything with nowhere to stand (a full column) falls from above.
      for (let g = cells.length; g < n; g++) sand.pourGrain(t.x + 0.5, t.z + 0.5, g < wet, PLAYER, 2);
    }
    bucket.dry = 0; bucket.wet = 0;
    landed = { x: t.x, z: t.z, ms, y0, n };
    emit('empty', { x: t.x, z: t.z, cells: n, wet, tower: t.tower, ms: Math.round(ms - t.t0) });
  }

  // ---- presses -------------------------------------------------------------------

  function dead(reason, hit, id) {
    emit('dead', { reason, x: hit ? hit.x : null, z: hit ? hit.z : null, id, held: held() });
  }

  function down(id, hit) {
    if (locked) return;
    const p = { id, t0: ms, did: false };
    // One bucket, one hand: a second finger while the bucket is busy does nothing.
    if (scoop || turning) { p.ignored = true; pointers.set(id, p); return; }
    pointers.set(id, p);
    if (!hit) { dead('outside', hit, id); return; }
    if (held() > 0) { startTurn(hit, id); return; }
    const c = hit.z * sand.W + hit.x;
    scoop = { id, x: hit.x, z: hit.z, lim: Math.max(hit.y + 1, sand.top[c]), acc: 0, cells: 0, wet: 0, t0: ms };
    // The first bit comes out at once, so a press is felt straight away.
    scoop.acc = 1;
  }

  function move(id, hit) {
    if (!scoop || scoop.id !== id || !hit) return;
    if (hit.x === scoop.x && hit.z === scoop.z) return;
    // Digging along: the new column sets the height you dig at.
    scoop.x = hit.x; scoop.z = hit.z;
    scoop.lim = Math.max(hit.y + 1, sand.top[hit.z * sand.W + hit.x]);
  }

  function up(id, cancelled) {
    const p = pointers.get(id);
    if (!p) return;
    pointers.delete(id);
    if (scoop && scoop.id === id) endScoop(cancelled);
  }

  // ---- the tick -----------------------------------------------------------------

  function tick() {
    ms += cfg.tickMs;
    for (const e of queue) {
      if (e.kind === 'down') down(e.id, e.hit);
      else if (e.kind === 'move') move(e.id, e.hit);
      else if (e.kind === 'up' || e.kind === 'cancel') { if (e.hit !== undefined) move(e.id, e.hit); up(e.id, e.kind === 'cancel'); }
    }
    queue.length = 0;
    stepScoop();
    stepTurn();
    for (let s = 0; s < cfg.sand.substeps; s++) sand.step();
  }

  // What a press would do here, for the ghost under the pointer: the hole a
  // hold would dig until the bucket is full, or where the sand will stand.
  // Reads only: a preview never changes the beach or its random numbers.
  function preview(hit) {
    if (!hit) return { ok: false, reason: 'outside', cells: [] };
    if (turning) return { ok: true, kind: null, cells: [] };
    if (scoop) {
      const cells = sand.planScoop(scoop.x, scoop.z, room(), scoop.lim, T.scoopRadius, T.scoopFalloff, skip);
      return { ok: true, kind: 'take', cells: cells.map(xyz) };
    }
    if (held() > 0) {
      const x = Math.max(1, Math.min(sand.W - 2, hit.x)), z = Math.max(1, Math.min(sand.D - 2, hit.z));
      const tower = standsUp();
      const cells = tower ? sand.planTower(x, z, held(), skip) : sand.predictPour(x, z, held(), bucket.wet > bucket.dry);
      return { ok: true, kind: 'add', tower, x, z, cells };
    }
    const c = hit.z * sand.W + hit.x;
    const lim = Math.max(hit.y + 1, sand.top[c]);
    const cells = sand.planScoop(hit.x, hit.z, room(), lim, T.scoopRadius, T.scoopFalloff, skip);
    return { ok: cells.length > 0, reason: cells.length ? null : 'nothing', kind: 'take', cells: cells.map(xyz) };
  }

  // Locking (during a setback, later) lets go of everything.
  function setLocked(v) {
    if (v === locked) return;
    locked = v;
    if (!v) return;
    queue.length = 0;
    for (const id of [...pointers.keys()]) up(id, true);
  }

  return {
    sand, bucket, pointers, T,
    get ms() { return ms; },
    get locked() { return locked; },
    get scoop() { return scoop; },
    get turning() { return turning; },
    get landed() { return landed; },
    held, room,
    input: (e) => { if (!locked || e.kind !== 'down') queue.push(e); },
    tick,
    preview,
    setLocked,
    setSkip: (fn) => { skip = fn; },
    on: (fn) => listeners.push(fn),
    reset: () => {
      sand.reset(); pointers.clear(); queue.length = 0;
      scoop = null; turning = null; landed = null;
      bucket.dry = T.start.dry; bucket.wet = T.start.wet;
    },
  };
}
