// The beach with the hand and the teddies on it. No DOM and no rules of the
// game: the sandbox drives this directly; the game will wrap it and decide
// what to log.
//
// One hand. A touch on sand always grabs, and letting go always drops. No
// timing and no distance decides what a touch does; holding still decides
// only how much:
//
//   touch      a handful lifts out at once from a ring around the finger,
//              leaving a dip
//   hold still it grows, a little each tick, up to a full hand
//   drag       the finger leaves the spot: the handful is carried, and stops
//              growing for good
//   let go     it falls where the shadow is. Mostly wet sand lands as a
//              packed lump that holds; mostly dry sand pours into a cone
//
// A tap is a grab and a drop on the same spot: sand from the ring lands in
// the middle, a small mound with a dip around it.
//
// Touching a teddy grabs nothing; the teddy looks up. Deep water: nothing, a
// splash. Off the beach: nothing.
//
// Input is queued and applied at the start of the next tick, so a person
// and a bot go through the same code at the same moments:
//
//   input({ kind: 'down' | 'move' | 'up', id, hit })
//   input({ kind: 'cancel', id })   the touch became a camera gesture
//   input({ kind: 'adopt', id, hit }) a finger left after a gesture takes the hand
//   input({ kind: 'release' })      every finger is up after a gesture
//
// `hit` is what the pointer is on, in voxels: { x, y, z, water, depth }, or
// null when it is off the beach. The view turns a screen position into a hit
// (sand.raycast, and the teddies' boxes); a bot makes hits directly.
//
// A second finger turns a touch into a camera gesture, and the page sends
// 'cancel' for the first finger. If the handful is still growing on the spot
// where it was grabbed, it goes back exactly where it came from. If it is
// already being carried, it stays in the hand: a finger left down after the
// gesture carries it on ('adopt'), and when every finger is up it drops
// where its shadow is ('release').
//
// What happened is reported through on(fn): grab (the first handful, with
// where it came from), grow (each tick's grains), lift (the handful leaves
// the spot), drop (let go), land (the sand reaches the beach), ungrab (a
// grab put back), teddy (a teddy touched), wet (a teddy reached by water),
// splash (deep water touched), dead (a touch that did nothing, and why), and
// began (a gesture's first effect, with the time its touch started).

import { createSand, PLAYER, DRY, WET, PACKED } from './sand.js';

export function createWorld(cfg) {
  const sand = createSand(cfg.sand);
  const T = { ...cfg.hand }; // live-tunable from the sandbox
  const listeners = [];
  const queue = [];
  const pointers = new Map();
  let ms = 0;
  let locked = false;

  // The teddies: where they sit, and how they are. Their columns are pinned.
  const teddies = (cfg.teddies || []).map((t) => {
    const cols = [];
    for (let z = t.z0; z < t.z1; z++) for (let x = t.x0; x < t.x1; x++) cols.push(z * sand.W + x);
    return { ...t, cols, cx: (t.x0 + t.x1) / 2, cz: (t.z0 + t.z1) / 2, y: sand.top[cols[0]], wet: false, wetAt: null, lookAt: -1e9 };
  });
  const teddyCol = new Int8Array(sand.W * sand.D).fill(-1);
  teddies.forEach((t, k) => { for (const c of t.cols) teddyCol[c] = k; });
  const pinAll = () => { for (const t of teddies) sand.pin(t.cols); };
  pinAll();
  const teddyAt = (x, z) => (x >= 0 && z >= 0 && x < sand.W && z < sand.D && teddyCol[z * sand.W + x] >= 0 ? teddies[teddyCol[z * sand.W + x]] : null);

  // Columns no plan may take from or build on, besides the pinned ones.
  let skip = null;

  // The hand: empty, growing (still on the spot it grabbed), carrying, or
  // orphan (carried, with no finger on it during a camera gesture).
  const hand = { state: 'empty', id: null, gx: 0, gz: 0, x: 0, z: 0, lim: 0, dry: 0, wet: 0, acc: 0, log: null, snap: null, t0: 0 };
  const falling = []; // handfuls on their way down: { x, z, dry, wet, left }

  const emit = (kind, data) => { for (const fn of listeners) fn(kind, data); };
  const held = () => hand.dry + hand.wet;
  const room = () => Math.max(0, T.full - held());
  const inAir = () => falling.reduce((n, f) => n + f.dry + f.wet, 0);
  const xyz = (i) => { const c = (i / sand.H) | 0; return [c % sand.W, i - c * sand.H, (c / sand.W) | 0]; };
  const isWet = (dry, wet) => wet > 0 && wet >= dry;

  // ---- grabbing --------------------------------------------------------------------

  function grab(n) {
    const cells = sand.planScoop(hand.gx, hand.gz, Math.min(n, room()), hand.lim, T.ringOut, T.falloff, skip, T.ringIn);
    if (!cells.length) return 0;
    const from = cells.map(xyz);
    const got = sand.take(cells, hand.log);
    hand.dry += got.dry; hand.wet += got.wet;
    return { n: cells.length, wet: got.wet, from };
  }

  function stepHand() {
    if (hand.state !== 'growing') return;
    if (room() === 0) return;
    hand.acc += (T.growPerSec * cfg.tickMs) / 1000;
    const n = Math.floor(hand.acc);
    if (n <= 0) return;
    hand.acc -= n;
    const g = grab(n);
    if (g) emit('grow', { x: hand.gx, z: hand.gz, cells: g.n, wet: g.wet, held: held(), full: room() === 0 });
  }

  // ---- dropping -------------------------------------------------------------------

  function drop() {
    const f = { x: hand.x, z: hand.z, dry: hand.dry, wet: hand.wet, left: T.dropTicks };
    falling.push(f);
    emit('drop', { x: f.x, z: f.z, cells: f.dry + f.wet, wet: f.wet, lump: isWet(f.dry, f.wet), ms: Math.round(ms - hand.t0) });
    clearHand();
  }

  function clearHand() {
    Object.assign(hand, { state: 'empty', id: null, dry: 0, wet: 0, acc: 0, log: null, snap: null });
  }

  // Where a handful dropped at (x, z) lands: the plan the shadow shows, and
  // what each grain becomes.
  function landing(x, z, dry, wet) {
    const n = dry + wet;
    if (isWet(dry, wet)) return { lump: true, cells: sand.planLump(x, z, n, skip, T.lumpTall), typeOf: () => PACKED };
    // Dry: poured into a cone, the few wet grains mixed through it.
    return { lump: false, cells: sand.predictPour(x, z, n, false, skip), typeOf: (g) => (Math.floor(((g + 1) * wet) / n) > Math.floor((g * wet) / n) ? WET : DRY) };
  }

  function stepFalling() {
    for (let k = falling.length - 1; k >= 0; k--) {
      const f = falling[k];
      if (--f.left > 0) continue;
      falling.splice(k, 1);
      const n = f.dry + f.wet;
      const L = landing(f.x, f.z, f.dry, f.wet);
      sand.place(L.cells, L.typeOf, PLAYER);
      // Anything with nowhere to stand (a full column) falls from above.
      for (let g = L.cells.length; g < n; g++) sand.pourGrain(f.x + 0.5, f.z + 0.5, g < f.wet, PLAYER, 2);
      emit('land', { x: f.x, z: f.z, cells: n, wet: f.wet, lump: L.lump });
    }
  }

  // ---- the teddies ------------------------------------------------------------------

  // A teddy is wet once water stands on its pad or comes up beside it.
  function stepTeddies() {
    const { W, top, water } = sand;
    const wetMin = sand.rules.wetMin;
    for (const t of teddies) {
      if (t.wet) continue;
      let hitBy = false;
      for (let z = t.z0 - 1; z <= t.z1 && !hitBy; z++)
        for (let x = t.x0 - 1; x <= t.x1 && !hitBy; x++) {
          if (x < 0 || z < 0 || x >= W || z >= sand.D) continue;
          const c = z * W + x;
          if (water[c] > wetMin && top[c] + water[c] > t.y + 0.15) hitBy = true;
        }
      if (hitBy) { t.wet = true; t.wetAt = ms; emit('wet', { teddy: t.id }); }
    }
  }

  // ---- touches -------------------------------------------------------------------

  function dead(reason, hit, id) {
    emit('dead', { reason, x: hit ? hit.x : null, z: hit ? hit.z : null, id });
  }

  function down(id, hit) {
    if (locked) return;
    const p = { id, t0: ms };
    pointers.set(id, p);
    // One hand: a second finger while it is busy does nothing here (the page
    // makes it a camera gesture).
    if (hand.state !== 'empty') { p.ignored = true; return; }
    if (!hit) { dead('outside', hit, id); return; }
    const ted = teddyAt(hit.x, hit.z);
    if (ted) { ted.lookAt = ms; emit('teddy', { teddy: ted.id }); dead('teddy', hit, id); return; }
    if (hit.water && hit.depth > T.deepWater) { emit('splash', { x: hit.x, z: hit.z }); dead('deep', hit, id); return; }
    const c = hit.z * sand.W + hit.x;
    Object.assign(hand, {
      state: 'growing', id, gx: hit.x, gz: hit.z, x: hit.x, z: hit.z,
      lim: Math.max(hit.y + 1, sand.top[c]) + T.slack, dry: 0, wet: 0, acc: 0, log: [], t0: ms,
      snap: sand.snapshot(hit.x, hit.z, Math.max(T.ringOut, 1) + 3),
    });
    const g = grab(T.first);
    if (!g) { clearHand(); dead('nothing', hit, id); return; }
    emit('began', { gesture: 'grab', t0: p.t0 });
    emit('grab', { x: hit.x, z: hit.z, cells: g.n, wet: g.wet, from: g.from });
  }

  function move(id, hit) {
    if (hand.id !== id || !hit) return;
    if (hand.state === 'growing') {
      const far = Math.max(Math.abs(hit.x - hand.gx), Math.abs(hit.z - hand.gz));
      if (far <= T.stillCols) return; // still holding still: it drops where it was grabbed
      hand.state = 'carrying';
      hand.log = null; hand.snap = null; // carried away: it can no longer be put back
      emit('lift', { x: hand.gx, z: hand.gz, held: held(), wet: hand.wet });
    }
    if (hand.state === 'carrying') { hand.x = hit.x; hand.z = hit.z; }
  }

  function up(id, hit) {
    pointers.delete(id);
    if (hand.id !== id) return;
    if (hit) move(id, hit);
    drop();
  }

  function cancel(id) {
    pointers.delete(id);
    if (hand.id !== id) return;
    if (hand.state === 'growing') {
      // The touch was the start of a camera gesture: put the grab back, and
      // whatever slid into its dip. If sand came or went there meanwhile (the
      // sea), put back each grain the hand holds instead.
      if (!sand.rewind(hand.snap, held())) sand.restore(hand.log);
      emit('ungrab', { x: hand.gx, z: hand.gz, cells: held() });
      clearHand();
    } else if (hand.state === 'carrying') {
      hand.state = 'orphan';
      hand.id = null;
    }
  }

  function adopt(id, hit) {
    if (hand.state !== 'orphan') return;
    pointers.set(id, { id, t0: ms });
    hand.state = 'carrying';
    hand.id = id;
    if (hit) { hand.x = hit.x; hand.z = hit.z; }
  }

  function release() {
    if (hand.state === 'orphan') drop();
  }

  // ---- the tick -----------------------------------------------------------------

  function tick() {
    ms += cfg.tickMs;
    for (const e of queue) {
      if (e.kind === 'down') down(e.id, e.hit);
      else if (e.kind === 'move') move(e.id, e.hit);
      else if (e.kind === 'up') up(e.id, e.hit);
      else if (e.kind === 'cancel') cancel(e.id);
      else if (e.kind === 'adopt') adopt(e.id, e.hit);
      else if (e.kind === 'release') release();
    }
    queue.length = 0;
    stepHand();
    stepFalling();
    for (let s = 0; s < cfg.sand.substeps; s++) sand.step();
    stepTeddies();
  }

  // What a touch would do here, or what the handful will do when it lands:
  // the cells a grab would take, or where a drop will stand (its shadow).
  // Reads only: a preview never changes the beach or its random numbers.
  function preview(hit) {
    if (hand.state !== 'empty') {
      const L = landing(hand.x, hand.z, hand.dry, hand.wet);
      return { ok: true, kind: 'drop', x: hand.x, z: hand.z, lump: L.lump, cells: L.cells };
    }
    if (!hit) return { ok: false, reason: 'outside', cells: [] };
    if (teddyAt(hit.x, hit.z)) return { ok: false, reason: 'teddy', cells: [] };
    if (hit.water && hit.depth > T.deepWater) return { ok: false, reason: 'deep', cells: [] };
    const c = hit.z * sand.W + hit.x;
    const lim = Math.max(hit.y + 1, sand.top[c]) + T.slack;
    const cells = sand.planScoop(hit.x, hit.z, T.first, lim, T.ringOut, T.falloff, skip, T.ringIn);
    return { ok: cells.length > 0, reason: cells.length ? null : 'nothing', kind: 'grab', cells: cells.map(xyz) };
  }

  // Locking (during a setback, later) lets go of everything: a handful in
  // the hand drops where it is.
  function setLocked(v) {
    if (v === locked) return;
    locked = v;
    if (!v) return;
    queue.length = 0;
    pointers.clear();
    if (hand.state !== 'empty') drop();
  }

  return {
    sand, hand, teddies, falling, pointers, T,
    get ms() { return ms; },
    get locked() { return locked; },
    held, room, inAir, teddyAt,
    // Every grain: on the beach, in the air, in the hand, or taken by the sea.
    grains: () => sand.grains() + held() + inAir(),
    input: (e) => { if (!locked || e.kind !== 'down') queue.push(e); },
    tick,
    preview,
    setLocked,
    setSkip: (fn) => { skip = fn; },
    on: (fn) => listeners.push(fn),
    reset: () => {
      sand.reset(); pinAll(); pointers.clear(); queue.length = 0;
      clearHand(); falling.length = 0;
      for (const t of teddies) { t.wet = false; t.wetAt = null; t.lookAt = -1e9; t.y = sand.top[t.cols[0]]; }
    },
  };
}
