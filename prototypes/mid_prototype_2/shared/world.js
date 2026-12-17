// The beach with tools on it: the sand, the bucket, and what a press does
// with each tool. No DOM and no rules of the game. The sandboxes drive this
// directly; the game will wrap it and decide what to log.
//
// One pointer and three tools. What a press does is decided by the tool in
// hand, never by how long or how still the press is:
//
//   spade    a press takes a bite of sand into the bucket; a drag cuts a trench
//   bucket   sand pours for as long as the press lasts and follows the pointer;
//            even the shortest click pours a dollop
//   hand     a press pats the sand under it firm; a drag pats along the way
//
// Input is queued and applied at the start of the next tick, so a person
// and a bot go through the same code at the same moments:
//
//   input({ kind: 'tool', tool })
//   input({ kind: 'down' | 'move' | 'up' | 'cancel', id, hit })
//
// `hit` is what the pointer is on, in voxels: { x, y, z, water, depth }, or
// null when it is off the beach. The views turn a screen position into a hit
// (sand.raycast); a bot makes hits directly.
//
// What happened is reported through on(fn): tool, dig, pour, pat, dead (a
// press that did nothing, with the reason), and began (a gesture's first
// effect, with the time its press started).

import { createSand, PLAYER } from './sand.js';

export const TOOL_NAMES = ['spade', 'bucket', 'hand'];

export function createWorld(cfg) {
  const sand = createSand(cfg.sand);
  const T = { ...cfg.tools }; // live-tunable from the sandbox
  const listeners = [];
  const queue = [];
  const pointers = new Map();
  const bucket = { dry: T.startWith, wet: 0 };
  const pours = []; // streams of sand still falling from the bucket
  let tool = T.start;
  let ms = 0;
  let locked = false;

  const emit = (kind, data) => { for (const fn of listeners) fn(kind, data); };
  const held = () => bucket.dry + bucket.wet;
  const room = () => Math.max(0, T.capacity - held());
  const r1 = (v) => Math.round(v * 10) / 10;

  // ---- what each tool does to the sand ------------------------------------------

  // A bite or a trench: up to `max` grains around the hit, into the bucket.
  function dig(hit, radius, max) {
    const n = T.endless ? max : Math.min(max, room());
    const cells = sand.biteCells(hit.x, hit.y, hit.z, radius, n);
    const got = sand.take(cells);
    // In endless mode the bucket stays full, but takes on what was dug.
    if (T.endless) {
      const k = got.dry + got.wet;
      if (k) { const keep = Math.max(0, held() - k); const share = bucket.wet / Math.max(1, held()); bucket.wet = Math.round(keep * share) + got.wet; bucket.dry = T.capacity - bucket.wet; }
    } else {
      bucket.dry += got.dry; bucket.wet += got.wet;
    }
    return got;
  }

  function patAt(hit) {
    const cells = sand.patCells(hit.x, hit.z, T.patRadius, T.patDepth);
    return { touched: cells.length, packed: sand.pack(cells) };
  }

  // One grain from the bucket into the stream: wet or dry by the bucket's mix.
  function pourOne(p) {
    if (!T.endless && held() === 0) return false;
    p.acc += bucket.wet / Math.max(1, held());
    let wet = p.acc >= 1;
    if (wet) p.acc -= 1;
    if (wet && !bucket.wet) wet = false;
    if (!wet && !bucket.dry) wet = true;
    if (!T.endless) { if (wet) bucket.wet--; else bucket.dry--; }
    const a = sand.rng.float() * Math.PI * 2, d = Math.sqrt(sand.rng.float()) * T.spread;
    sand.pourGrain(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, wet, PLAYER, T.dropHeight);
    p.cells++;
    if (wet) p.wet++;
    return true;
  }

  // ---- presses ---------------------------------------------------------------

  function dead(reason, hit, id) {
    emit('dead', { tool, reason, x: hit ? hit.x : null, z: hit ? hit.z : null, id });
  }

  function why(hit) {
    if (!hit) return 'outside';
    if (tool === 'spade' && !T.endless && room() === 0) return 'full';
    if (tool === 'bucket' && !T.endless && held() === 0) return 'empty';
    if (tool === 'hand' && hit.water && hit.depth > T.patWaterMax) return 'too_deep';
    return null;
  }

  function down(id, hit) {
    if (locked) return;
    const p = { id, tool, t0: ms, did: false, hit, lx: null, lz: null, cells: 0, wet: 0, path: 0, x0: hit?.x, z0: hit?.z };
    pointers.set(id, p);
    const no = why(hit);
    if (no) { p.dead = no; dead(no, hit, id); return; }
    if (tool === 'spade') {
      const got = dig(hit, T.biteRadius, T.bite);
      apply(p, 'dig', got.dry + got.wet, got.wet, hit);
    } else if (tool === 'hand') {
      const res = patAt(hit);
      apply(p, 'pat', res.packed, 0, hit, res.touched);
    } else {
      p.stream = { x: hit.x + 0.5, z: hit.z + 0.5, owed: T.dollop, acc: 0, cells: 0, wet: 0, live: true, t0: ms, id };
      pours.push(p.stream);
    }
    p.lx = hit.x; p.lz = hit.z;
  }

  // Report the effect of one dig or pat, and the gesture's start the first time.
  function apply(p, kind, cells, wet, hit, touched) {
    if (cells > 0 || (kind === 'pat' && touched > 0)) {
      if (!p.did) { p.did = true; emit('began', { gesture: kind, t0: p.t0 }); }
      p.cells += cells; p.wet += wet;
      emit(kind, { x: hit.x, y: hit.y, z: hit.z, cells, wet, touched, drag: p.lx != null });
    } else if (p.lx == null) {
      p.dead = 'nothing';
      dead('nothing', hit, p.id);
    }
  }

  // A drag: spade and hand act at every voxel the pointer passes over.
  function move(id, hit) {
    const p = pointers.get(id);
    if (!p) return;
    p.hit = hit;
    if (!hit || p.dead === 'outside') return;
    if (p.tool === 'bucket') {
      if (p.stream) { p.stream.x = hit.x + 0.5; p.stream.z = hit.z + 0.5; }
      return;
    }
    if (p.lx == null) { p.lx = hit.x; p.lz = hit.z; return; }
    const dx = hit.x - p.lx, dz = hit.z - p.lz;
    const len = Math.hypot(dx, dz);
    if (len < 1) return;
    const steps = Math.floor(len);
    for (let k = 1; k <= steps; k++) {
      const x = Math.round(p.lx + (dx * k) / len), z = Math.round(p.lz + (dz * k) / len);
      const at = { x, z, y: sand.top[z * sand.W + x] - 1, water: hit.water, depth: hit.depth };
      if (p.tool === 'spade') {
        if (!T.endless && room() === 0) { if (p.dead !== 'full') { p.dead = 'full'; dead('full', at, id); } break; }
        const got = dig(at, T.trenchRadius, T.trench);
        apply(p, 'dig', got.dry + got.wet, got.wet, at);
      } else {
        const res = patAt(at);
        if (res.touched) apply(p, 'pat', res.packed, 0, at, res.touched);
      }
      p.path++;
    }
    p.lx = Math.round(p.lx + (dx * steps) / len);
    p.lz = Math.round(p.lz + (dz * steps) / len);
  }

  function up(id, cancelled) {
    const p = pointers.get(id);
    if (!p) return;
    pointers.delete(id);
    if (p.stream) p.stream.live = false; // a dollop still owed keeps pouring
    if (p.tool !== 'bucket' && p.did) emit('done', { gesture: p.tool === 'spade' ? 'dig' : 'pat', cells: p.cells, wet: p.wet, path: p.path, forced: cancelled });
  }

  function stepPours() {
    for (let k = pours.length - 1; k >= 0; k--) {
      const s = pours[k];
      let n = T.pourPerTick;
      if (!s.live) n = Math.min(n, s.owed);
      let ranOut = false;
      while (n-- > 0) {
        if (!pourOne(s)) { ranOut = true; break; }
        s.owed--;
        const p = pointers.get(s.id);
        if (p && !p.did) { p.did = true; emit('began', { gesture: 'pour', t0: p.t0 }); }
      }
      if (ranOut || (!s.live && s.owed <= 0)) {
        pours.splice(k, 1);
        if (s.cells) emit('pour', { x: r1(s.x), z: r1(s.z), cells: s.cells, wet: s.wet, ms: Math.round(ms - s.t0), ranOut });
        if (ranOut) {
          const p = pointers.get(s.id);
          if (p) { p.stream = null; p.dead = 'empty'; }
          dead('empty', { x: Math.floor(s.x), z: Math.floor(s.z) }, s.id);
        }
      }
    }
  }

  function setTool(name) {
    if (!TOOL_NAMES.includes(name) || name === tool) return;
    for (const id of [...pointers.keys()]) up(id, true);
    const from = tool;
    tool = name;
    emit('tool', { tool, from });
  }

  // ---- the tick -----------------------------------------------------------------

  function tick() {
    ms += cfg.tickMs;
    for (const e of queue) {
      if (e.kind === 'tool') setTool(e.tool);
      else if (e.kind === 'down') down(e.id, e.hit);
      else if (e.kind === 'move') move(e.id, e.hit);
      else if (e.kind === 'up' || e.kind === 'cancel') { if (e.hit !== undefined) move(e.id, e.hit); up(e.id, e.kind === 'cancel'); }
    }
    queue.length = 0;
    stepPours();
    for (let s = 0; s < cfg.sand.substeps; s++) sand.step();
  }

  // What a press would do here, for the ghost under the pointer. Reads only:
  // a preview never changes the beach or its random numbers.
  function preview(hit, as = tool) {
    if (!hit) return { tool: as, ok: false, reason: 'outside', cells: [] };
    const reason = (() => {
      if (as === 'spade' && !T.endless && room() === 0) return 'full';
      if (as === 'bucket' && !T.endless && held() === 0) return 'empty';
      if (as === 'hand' && hit.water && hit.depth > T.patWaterMax) return 'too_deep';
      return null;
    })();
    const { W, H } = sand;
    const xyz = (i) => { const c = (i / H) | 0; return [c % W, i - c * H, (c / W) | 0]; };
    if (as === 'spade') {
      const n = reason ? T.bite : T.endless ? T.bite : Math.min(T.bite, room());
      return { tool: as, ok: !reason, reason, kind: 'take', cells: sand.biteCells(hit.x, hit.y, hit.z, T.biteRadius, n).map(xyz) };
    }
    if (as === 'hand') {
      return { tool: as, ok: !reason, reason, kind: 'pack', cells: reason ? [] : sand.patCells(hit.x, hit.z, T.patRadius, T.patDepth).map(xyz) };
    }
    const n = T.endless ? T.dollop : Math.min(T.dollop, held());
    const wet = bucket.wet > held() / 2;
    return { tool: as, ok: !reason, reason, kind: 'add', cells: reason ? [] : sand.predictPour(hit.x, hit.z, n, wet) };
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
    sand, bucket, pours, pointers, T,
    get tool() { return tool; },
    get ms() { return ms; },
    get locked() { return locked; },
    held, room,
    input: (e) => { if (!locked || (e.kind !== 'down')) queue.push(e); },
    tick,
    preview,
    setLocked,
    on: (fn) => listeners.push(fn),
    reset: () => {
      sand.reset(); pointers.clear(); pours.length = 0; queue.length = 0;
      bucket.dry = T.startWith; bucket.wet = 0;
    },
  };
}
