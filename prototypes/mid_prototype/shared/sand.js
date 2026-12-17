// The beach as a falling-sand grid, seen from the side. No DOM.
//
// Every cell is one material and moves by local rules each step. The rules
// are integer rules on a grid with a seeded random number generator, so the
// same inputs always give the same beach, in the browser and in the bots.
//
//   dry     pours and settles at 45 degrees
//   wet     falls straight down and holds a steep wall; an edge grain slips now and then
//   loose   wet sand that water has got into: slides like dry, sinks, drifts with the current
//   packed  patted or squeezed: falls straight down, never slides, resists water
//   water   falls, spreads, soaks dry sand, loosens wet sand
//   rock    the bottom of the beach
//   theirs  the neighbour's castle: never moves, cannot be scooped
//
// Each cell also carries who moved it there (the beach or the player) and a
// tint, the small colour difference that travels with a grain.

export const EMPTY = 0, DRY = 1, WET = 2, LOOSE = 3, PACKED = 4, WATER = 5, ROCK = 6, THEIRS = 7;
export const BEACH = 0, PLAYER = 1;
const OWNER = 0b11; // meta bits 0-1
const TINT_SHIFT = 2; // meta bits 2-4

export const isSand = (t) => t >= DRY && t <= PACKED;
const canEnter = (t) => t === EMPTY || t === WATER;

// xorshift32. Small, fast, and the same on every machine.
export function createRng(seed) {
  let s = seed >>> 0 || 0x9e3779b9;
  const u32 = () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s;
  };
  return {
    u32,
    float: () => u32() / 4294967296,
    chance: (p) => u32() < p * 4294967296,
    int: (n) => u32() % n,
  };
}

// Disc offsets around a point, nearest first. Cached by radius.
const discCache = new Map();
export function disc(r) {
  const key = Math.round(r * 4);
  if (discCache.has(key)) return discCache.get(key);
  const out = [];
  const R = Math.ceil(r);
  for (let dy = -R; dy <= R; dy++)
    for (let dx = -R; dx <= R; dx++) {
      const d2 = dx * dx + dy * dy;
      if (d2 <= r * r) out.push([dx, dy, d2]);
    }
  // Nearest first; at equal distance, higher cells first so a hand takes
  // from the top of a pile before the bottom.
  out.sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);
  discCache.set(key, out);
  return out;
}

export function createSand(cfg) {
  const { cols, rows } = cfg;
  const N = cols * rows;
  const type = new Uint8Array(N);
  const meta = new Uint8Array(N);
  const stamp = new Uint16Array(N);
  const baseline = new Int16Array(cols); // the untouched surface row of each column
  const rng = createRng(cfg.seed);
  const r = { ...cfg.rules }; // live-tunable from the sandbox
  // took: grains the sea has carried off, so sand can be accounted for.
  const sea = { zone: cfg.sea.zone, level: cfg.sea.level, base: cfg.sea.level, current: 0, last: cfg.sea.level, took: 0 };
  const particles = [];
  let tick = 1;

  // ---- sleeping chunks ------------------------------------------------------
  // Settled sand costs nothing: only 16x16 chunks where something changed (or
  // could change) are stepped. This is what keeps the headless bots fast.
  const CB = 4, CS = 1 << CB, CM = CS - 1;
  const ncx = Math.ceil(cols / CS), ncy = Math.ceil(rows / CS);
  let active = new Uint8Array(ncx * ncy).fill(1);
  let next = new Uint8Array(ncx * ncy).fill(1);
  const mark = (cx, cy) => {
    if (cx < 0 || cy < 0 || cx >= ncx || cy >= ncy) return;
    const k = cy * ncx + cx;
    next[k] = 1;
    active[k] = 1;
  };
  function wake(x, y) {
    const cx = x >> CB, cy = y >> CB, xs = x & CM, ys = y & CM;
    mark(cx, cy);
    const ex = xs === 0 ? -1 : xs === CM ? 1 : 0;
    const ey = ys === 0 ? -1 : ys === CM ? 1 : 0;
    if (ex) mark(cx + ex, cy);
    if (ey) mark(cx, cy + ey);
    if (ex && ey) mark(cx + ex, cy + ey);
  }

  const tint = () => (rng.u32() & 7) << TINT_SHIFT;

  // ---- the untouched beach --------------------------------------------------

  function surfaceAt(x) {
    const pts = cfg.terrain.points;
    for (let k = 1; k < pts.length; k++) {
      const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
      if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
    return pts[pts.length - 1][1];
  }

  function reset() {
    type.fill(EMPTY); meta.fill(0); stamp.fill(0);
    particles.length = 0;
    sea.level = sea.base = sea.last = cfg.sea.level;
    sea.current = 0;
    sea.took = 0;
    const T = cfg.terrain;
    // The waterline: first column whose surface is above the sea.
    let shore = 0;
    while (shore < cols && Math.round(surfaceAt(shore)) >= sea.level) shore++;
    for (let x = 0; x < cols; x++) {
      const top = Math.round(surfaceAt(x));
      baseline[x] = top;
      for (let y = 0; y < rows; y++) {
        const i = y * cols + x;
        if (y >= rows - T.rock) type[i] = ROCK;
        else if (y >= top) type[i] = y >= T.wetBelow || x < shore + T.wetShore ? WET : DRY;
        else if (y >= Math.ceil(sea.level)) type[i] = WATER;
        else continue;
        meta[i] = tint();
      }
    }
    active.fill(1); next.fill(1);
    sea.shore = shore;
  }

  // ---- moving cells ---------------------------------------------------------

  function swap(i, j, x0, y0, x1, y1) {
    const t = type[i], m = meta[i];
    type[i] = type[j]; meta[i] = meta[j];
    type[j] = t; meta[j] = m;
    stamp[i] = tick; stamp[j] = tick;
    wake(x0, y0); wake(x1, y1);
  }

  const enter = (t) => t === EMPTY || (t === WATER && rng.chance(r.sink));

  function down(x, y, i) {
    if (y + 1 >= rows) return false;
    const j = i + cols;
    if (!enter(type[j])) return false;
    swap(i, j, x, y, x, y + 1);
    return true;
  }

  // Down-left or down-right. The side cell must be open too, so grains do
  // not slip through a diagonal crack. `bias` picks the side to try first.
  function diag(x, y, i, bias) {
    if (y + 1 >= rows) return false;
    const first = bias || (rng.u32() & 1 ? 1 : -1);
    for (let k = 0; k < 2; k++) {
      const d = k ? -first : first;
      const nx = x + d;
      if (nx < 0 || nx >= cols) continue;
      if (!canEnter(type[i + d])) continue;
      const j = i + cols + d;
      if (enter(type[j])) { swap(i, j, x, y, nx, y + 1); return true; }
    }
    return false;
  }

  // Wet sand holds a slope of two down for one across, about 63 degrees: it
  // only slides where the drop beside it is at least two cells.
  function wetSlide(x, y, i) {
    if (y + 2 >= rows) return false;
    const first = rng.u32() & 1 ? 1 : -1;
    for (let k = 0; k < 2; k++) {
      const d = k ? -first : first;
      const nx = x + d;
      if (nx < 0 || nx >= cols) continue;
      if (!canEnter(type[i + d])) continue;
      const j = i + cols + d;
      if (!canEnter(type[j]) || !canEnter(type[j + cols])) continue;
      if (enter(type[j])) { swap(i, j, x, y, nx, y + 1); return true; }
    }
    return false;
  }

  const looseAround = (x, y, i) =>
    (y > 0 && type[i - cols] === LOOSE) || (y + 1 < rows && type[i + cols] === LOOSE) ||
    (x > 0 && type[i - 1] === LOOSE) || (x < cols - 1 && type[i + 1] === LOOSE);

  // Built sand under the risen sea dissolves from whatever water has already
  // got into, so a castle in the tide turns to slurry from its base. Only
  // sand above the untouched beach: the ground itself does not liquefy.
  function dissolves(x, y, i, t, wet) {
    if (y < sea.level || y >= baseline[x]) return false;
    if (!wet && !looseAround(x, y, i)) return false;
    wake(x, y);
    if (!rng.chance(t === PACKED ? r.dissolve * r.packedResist : r.dissolve)) return false;
    type[i] = LOOSE; meta[i] &= ~OWNER;
    return true;
  }

  function diagOpen(x, y, i) {
    if (y + 1 >= rows) return false;
    return (x > 0 && canEnter(type[i - 1]) && canEnter(type[i + cols - 1])) ||
      (x < cols - 1 && canEnter(type[i + 1]) && canEnter(type[i + cols + 1]));
  }

  function waterAround(x, y, i) {
    return (y > 0 && type[i - cols] === WATER) || (y + 1 < rows && type[i + cols] === WATER) ||
      (x > 0 && type[i - 1] === WATER) || (x < cols - 1 && type[i + 1] === WATER);
  }

  // Dry sand that soaks up water may swallow one neighbouring water cell.
  function drink(x, y, i) {
    if (!rng.chance(r.drink)) return;
    const n = [[0, -1], [-1, 0], [1, 0], [0, 1]];
    for (const [dx, dy] of n) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const j = ny * cols + nx;
      if (type[j] === WATER && nx >= sea.zone) { type[j] = EMPTY; meta[j] = 0; wake(nx, ny); return; }
    }
  }

  function sandCell(x, y, i, t) {
    const wet = waterAround(x, y, i);
    if (wet) wake(x, y); // something may still happen here: keep the chunk awake

    if (t === DRY) {
      if (wet && rng.chance(r.soak)) { type[i] = WET; drink(x, y, i); return; }
      if (down(x, y, i) || diag(x, y, i, 0)) return;
      return;
    }
    if (t === WET) {
      if (wet && rng.chance(r.loosen)) { type[i] = LOOSE; meta[i] &= ~OWNER; return; }
      if (dissolves(x, y, i, t, wet)) return;
      if (down(x, y, i) || wetSlide(x, y, i)) return;
      if (r.wetSlip > 0 && diagOpen(x, y, i)) {
        wake(x, y);
        if (rng.chance(r.wetSlip)) diag(x, y, i, 0);
      }
      return;
    }
    if (t === LOOSE) {
      if (!wet && rng.chance(r.settle)) { type[i] = WET; return; }
      const bias = wet && sea.current ? (sea.current > 0 ? 1 : -1) : 0;
      if (down(x, y, i) || diag(x, y, i, bias)) return;
      // The current drags loose sand along the bottom.
      if (wet && bias && rng.chance(Math.min(1, Math.abs(sea.current) * r.drift))) {
        const nx = x + bias;
        if (nx >= 0 && nx < cols && type[i + bias] === WATER) swap(i, i + bias, x, y, nx, y);
      }
      return;
    }
    // PACKED
    if (wet && rng.chance(r.packedLoosen)) { type[i] = WET; return; }
    if (dissolves(x, y, i, t, wet)) return;
    down(x, y, i);
  }

  function waterCell(x, y, i) {
    if (y + 1 < rows) {
      const j = i + cols;
      if (type[j] === EMPTY) { swap(i, j, x, y, x, y + 1); return; }
      const first = rng.u32() & 1 ? 1 : -1;
      for (let k = 0; k < 2; k++) {
        const d = k ? -first : first;
        const nx = x + d;
        if (nx < 0 || nx >= cols) continue;
        if (type[j + d] === EMPTY && type[i + d] === EMPTY) { swap(i, j + d, x, y, nx, y + 1); return; }
      }
    }
    const first = rng.u32() & 1 ? 1 : -1;
    for (let k = 0; k < 2; k++) {
      const d = k ? -first : first;
      let nx = x, n = 0;
      while (n < r.spread) {
        const tx = nx + d;
        if (tx < 0 || tx >= cols || type[y * cols + tx] !== EMPTY) break;
        nx = tx; n++;
      }
      if (n) { swap(i, y * cols + nx, x, y, nx, y); return; }
    }
    // A film one cell deep on sand, open to the air: let it dry up.
    if (x >= sea.zone && y > 0 && y + 1 < rows && type[i - cols] === EMPTY && isSand(type[i + cols])) {
      wake(x, y);
      if (rng.chance(r.evaporate)) { type[i] = EMPTY; meta[i] = 0; }
    }
  }

  // The sea is held at its level in the leftmost columns. Everything else
  // about the water is the rules: it flows up the beach from there.
  function holdSea() {
    const top = Math.ceil(sea.level);
    for (let x = 0; x < sea.zone; x++)
      for (let y = 0; y < rows; y++) {
        const i = y * cols + x, t = type[i];
        // Sand washed or kicked out here is carried off by the sea.
        if (isSand(t) && y < baseline[x]) { type[i] = y >= top ? WATER : EMPTY; meta[i] = 0; sea.took++; wake(x, y); continue; }
        if (y >= top) { if (t === EMPTY) { type[i] = WATER; meta[i] = 0; wake(x, y); } }
        else if (t === WATER) { type[i] = EMPTY; wake(x, y); }
      }
    // Rising water pushes shoreward (+x), falling water drags seaward.
    sea.current = sea.current * 0.92 + (sea.last - sea.level) * 1.6;
    if (Math.abs(sea.current) < 0.02) sea.current = 0;
    sea.last = sea.level;
  }

  // ---- particles: sand in the air -------------------------------------------
  // Pours and kicked sand fly as particles with gravity, and become cells
  // where they land. Floats, but the same floats every run.

  function spawn(x, y, t, m, vx, vy) {
    particles.push({ x, y, vx, vy, t, m });
  }

  // A grain that lands keeps rolling down the slope a few cells, as poured
  // sand does, instead of stacking into a needle where the stream hits. Dry
  // grains roll down a one-cell drop; wet ones only down a two-cell drop.
  function land(p) {
    let x = Math.max(0, Math.min(cols - 1, Math.floor(p.x)));
    let y = Math.min(rows - 1, Math.floor(p.y));
    while (y >= 0 && !canEnter(type[y * cols + x])) y--;
    if (y < 0) return;
    const steep = p.t === WET || p.t === PACKED;
    for (let k = 0; k < 16; k++) {
      if (y + 1 < rows && canEnter(type[(y + 1) * cols + x])) { y++; continue; }
      const first = rng.u32() & 1 ? 1 : -1;
      let rolled = false;
      for (let n = 0; n < 2 && !rolled; n++) {
        const nx = x + (n ? -first : first);
        if (nx < 0 || nx >= cols || y + 1 >= rows) continue;
        if (!canEnter(type[y * cols + nx]) || !canEnter(type[(y + 1) * cols + nx])) continue;
        if (steep && (y + 2 >= rows || !canEnter(type[(y + 2) * cols + nx]))) continue;
        x = nx; y++; rolled = true;
      }
      if (!rolled) break;
    }
    const i = y * cols + x;
    type[i] = p.t; meta[i] = p.m; stamp[i] = tick;
    wake(x, y);
  }

  function stepParticles() {
    for (let k = particles.length - 1; k >= 0; k--) {
      const p = particles[k];
      const cx = Math.floor(p.x), cy = Math.floor(p.y);
      const inWater = cx >= 0 && cx < cols && cy >= 0 && cy < rows && type[cy * cols + cx] === WATER;
      if (inWater) { p.vx *= 0.7; p.vy = Math.min(p.vy, 0.5); }
      p.vy = Math.min(p.vy + r.gravity, r.maxFall);
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(p.vx), Math.abs(p.vy))));
      let landed = false;
      for (let s = 0; s < n; s++) {
        let nx = p.x + p.vx / n;
        const ny = p.y + p.vy / n;
        if (nx < 0 || nx >= cols) { p.vx = -p.vx * 0.3; nx = Math.max(0, Math.min(cols - 0.01, nx)); }
        const ix = Math.floor(nx), iy = Math.floor(ny);
        if (iy < 0) { p.x = nx; p.y = ny; continue; }
        if (iy >= rows || !canEnter(type[iy * cols + ix])) { land(p); landed = true; break; }
        p.x = nx; p.y = ny;
      }
      if (landed) {
        particles[k] = particles[particles.length - 1];
        particles.pop();
      }
    }
  }

  // ---- one step ---------------------------------------------------------------

  function step() {
    tick = tick === 65535 ? 1 : tick + 1;
    if (tick === 1) stamp.fill(0);
    const t = active; active = next; next = t; next.fill(0);
    holdSea();
    for (let y = rows - 1; y >= 0; y--) {
      const cy = y >> CB;
      const ltr = rng.u32() & 1;
      for (let c = 0; c < ncx; c++) {
        const cx = ltr ? c : ncx - 1 - c;
        if (!active[cy * ncx + cx]) continue;
        const x0 = cx << CB, x1 = Math.min(cols, x0 + CS);
        for (let k = x0; k < x1; k++) {
          const x = ltr ? k : x1 - 1 - (k - x0);
          const i = y * cols + x;
          const ty = type[i];
          if (ty === EMPTY || ty >= ROCK || stamp[i] === tick) continue;
          if (ty === WATER) waterCell(x, y, i);
          else sandCell(x, y, i, ty);
        }
      }
    }
    stepParticles();
  }

  // ---- what the hand can do -----------------------------------------------------
  // All take cell coordinates (floats are fine) and return what they did.

  const inside = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows;

  // Take up to `max` grains from around (x, y), nearest first.
  function scoop(x, y, radius, max) {
    const cx = Math.round(x), cy = Math.round(y);
    const got = { dry: 0, wet: 0 };
    if (max <= 0) return got;
    for (const [dx, dy] of disc(radius)) {
      const tx = cx + dx, ty = cy + dy;
      if (!inside(tx, ty)) continue;
      const i = ty * cols + tx, t = type[i];
      if (!isSand(t)) continue;
      if (t === DRY) got.dry++; else got.wet++;
      type[i] = EMPTY; meta[i] = 0;
      wake(tx, ty);
      if (got.dry + got.wet >= max) break;
    }
    return got;
  }

  // Drop one grain from the hand at (x, y). If (x, y) is inside sand, the
  // grain comes out at the surface above it instead.
  function pourGrain(x, y, wet) {
    let px = Math.max(0, Math.min(cols - 0.01, x));
    let py = Math.max(-20, Math.min(rows - 1, y));
    let ix = Math.floor(px), iy = Math.floor(py);
    while (iy >= 0 && !canEnter(type[iy * cols + ix])) { iy--; py = iy + 0.5; }
    const vx = (rng.float() - 0.5) * 0.35;
    spawn(px, py, wet ? WET : DRY, PLAYER | tint(), vx, 0.15 + rng.float() * 0.25);
  }

  // Pat: loose grains under the hand become packed sand.
  function pat(x, y, radius) {
    const cx = Math.round(x), cy = Math.round(y);
    let packed = 0, touched = 0;
    for (const [dx, dy] of disc(radius)) {
      const tx = cx + dx, ty = cy + dy;
      if (!inside(tx, ty)) continue;
      const i = ty * cols + tx, t = type[i];
      if (!isSand(t)) continue;
      touched++;
      if (t !== PACKED) { type[i] = PACKED; packed++; wake(tx, ty); }
    }
    return { packed, touched };
  }

  // Move one grain from i to the first open cell along (ux, uy) that is
  // outside the given discs; failing that, to the top of the column there.
  function shove(tx, ty, ux, uy, avoid, packIt) {
    const i = ty * cols + tx;
    for (let s = 1; s <= 14; s++) {
      const nx = Math.round(tx + ux * s), ny = Math.round(ty + uy * s);
      if (!inside(nx, ny)) return false;
      if (avoid.some(([ax, ay, ar]) => (nx - ax) ** 2 + (ny - ay) ** 2 <= ar * ar)) continue;
      const j = ny * cols + nx, tj = type[j];
      if (tj === ROCK || tj === THEIRS) return false;
      if (canEnter(tj)) { place(i, j, tx, ty, nx, ny, packIt); return true; }
      // Blocked by sand: climb it, so pushed sand piles up.
      let uy2 = ny - 1;
      while (uy2 >= 0 && isSand(type[uy2 * cols + nx]) && ny - uy2 < 12) uy2--;
      if (uy2 >= 0 && canEnter(type[uy2 * cols + nx])) { place(i, uy2 * cols + nx, tx, ty, nx, uy2, packIt); return true; }
    }
    return false;
  }

  function place(i, j, x0, y0, x1, y1, packIt) {
    type[j] = packIt ? PACKED : type[i];
    meta[j] = (meta[i] & ~OWNER) | PLAYER;
    type[i] = EMPTY; meta[i] = 0;
    stamp[j] = tick;
    wake(x0, y0); wake(x1, y1);
  }

  // One finger dragged through sand: what is under it is shoved ahead.
  function push(x, y, radius, dx, dy) {
    const len = Math.hypot(dx, dy);
    if (len < 0.3) return 0;
    const ux = dx / len, uy = dy / len;
    const cx = Math.round(x), cy = Math.round(y);
    const avoid = [[x, y, radius]];
    let moved = 0;
    // Front of the finger first, so grains ahead make room for those behind.
    const cells = disc(radius).slice().sort((a, b) => (b[0] * ux + b[1] * uy) - (a[0] * ux + a[1] * uy));
    for (const [ox, oy] of cells) {
      const tx = cx + ox, ty = cy + oy;
      if (!inside(tx, ty) || !isSand(type[ty * cols + tx])) continue;
      if (shove(tx, ty, ux, uy, avoid, false)) moved++;
    }
    return moved;
  }

  // Two fingers closing: sand under each is shoved toward the middle, never
  // past it. What does not fit is heaped on top of the middle, so squeezing a
  // pile makes it narrower and taller. It settles as it lands; compact()
  // packs it when the fingers let go.
  function squeeze(ax, ay, bx, by, radius) {
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    const r2 = radius * radius;
    const inFinger = (x, y) => (x - ax) ** 2 + (y - ay) ** 2 <= r2 || (x - bx) ** 2 + (y - by) ** 2 <= r2;
    let moved = 0;
    for (const [fx, fy] of [[ax, ay], [bx, by]]) {
      let ux = mx - fx, uy = my - fy;
      const len = Math.hypot(ux, uy);
      if (len < 1) continue;
      ux /= len; uy /= len;
      const cx = Math.round(fx), cy = Math.round(fy);
      for (const [ox, oy] of disc(radius)) {
        const tx = cx + ox, ty = cy + oy;
        if (!inside(tx, ty) || !isSand(type[ty * cols + tx])) continue;
        const i = ty * cols + tx;
        const reach = Math.hypot(mx - tx, my - ty);
        let done = false;
        for (let k = 1; k <= reach && !done; k++) {
          const nx = Math.round(tx + ux * k), ny = Math.round(ty + uy * k);
          if (!inside(nx, ny)) break;
          if (inFinger(nx, ny)) continue;
          const tj = type[ny * cols + nx];
          if (tj === ROCK || tj === THEIRS) break;
          if (canEnter(tj)) { place(i, ny * cols + nx, tx, ty, nx, ny, false); done = true; }
        }
        if (done) { moved++; continue; }
        // Heap it on the middle, above the fingers.
        const col = Math.max(0, Math.min(cols - 1, Math.round(mx) + (rng.u32() % 3) - 1));
        let y = Math.min(topAt(col), Math.floor(my - radius)) - 1;
        while (y >= 0 && !canEnter(type[y * cols + col])) y--;
        if (y >= 0) { place(i, y * cols + col, tx, ty, col, y, false); moved++; }
      }
    }
    return moved;
  }

  // After the fingers let go from a real squeeze, what stands between them,
  // from the top of the pile down to their height, is packed: the squeezed
  // mound holds. A grain with nothing beside it is left to fall.
  function compact(ax, ay, bx, by) {
    const x0 = Math.max(0, Math.round(Math.min(ax, bx))), x1 = Math.min(cols - 1, Math.round(Math.max(ax, bx)));
    const yBottom = Math.min(rows - 1, Math.round(Math.max(ay, by)) + 2);
    let packed = 0;
    for (let x = x0; x <= x1; x++) {
      const yEnd = Math.min(yBottom, baseline[x] - 1);
      for (let y = topAt(x); y <= yEnd; y++) {
        const i = y * cols + x, t = type[i];
        if (!isSand(t) || t === PACKED) continue;
        if (!isSand(at(x - 1, y)) && !isSand(at(x + 1, y))) continue;
        type[i] = PACKED; meta[i] = (meta[i] & ~OWNER) | PLAYER; packed++;
        wake(x, y);
      }
    }
    return packed;
  }

  // Kick everything in a box into the air (the kid). Kicked sand is no longer
  // anyone's castle.
  function kick(x0, y0, x1, y1, vx, vy) {
    let n = 0;
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(rows - 1, Math.floor(y1)); y++)
      for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(cols - 1, Math.floor(x1)); x++) {
        const i = y * cols + x, t = type[i];
        if (!isSand(t)) continue;
        const m = meta[i] & ~OWNER;
        type[i] = EMPTY; meta[i] = 0; wake(x, y);
        spawn(x + 0.5, y + 0.5, t === PACKED ? WET : t, m, vx * (0.6 + rng.float() * 0.8), vy * (0.5 + rng.float()));
        n++;
      }
    return n;
  }

  // Move one grain to an open cell (the neighbour shoving). It stops being
  // the player's castle: it is debris now.
  function relocate(x0, y0, x1, y1) {
    if (!inside(x0, y0) || !inside(x1, y1)) return false;
    const i = y0 * cols + x0, j = y1 * cols + x1;
    if (!isSand(type[i]) || !canEnter(type[j])) return false;
    type[j] = type[i] === PACKED ? WET : type[i];
    meta[j] = meta[i] & ~OWNER;
    type[i] = EMPTY; meta[i] = 0;
    wake(x0, y0); wake(x1, y1);
    return true;
  }

  // Throw one grain from (x, y) into the air from (px, py): the neighbour
  // shoving sand that has nowhere to go but up and over. It lands and rolls.
  function toss(x, y, px, py, vx, vy) {
    if (!inside(x, y)) return false;
    const i = y * cols + x, t = type[i];
    if (!isSand(t)) return false;
    spawn(px, py, t === PACKED ? WET : t, meta[i] & ~OWNER, vx, vy);
    type[i] = EMPTY; meta[i] = 0;
    wake(x, y);
    return true;
  }

  // Set a cell outright (the neighbour's castle, tests).
  function set(x, y, t, owner = BEACH) {
    if (!inside(x, y)) return;
    const i = y * cols + x;
    type[i] = t; meta[i] = owner | tint();
    wake(x, y);
  }

  // ---- reading the beach ---------------------------------------------------------

  const at = (x, y) => (inside(x, y) ? type[y * cols + x] : ROCK);

  // The first row from the top that is not air or water.
  function topAt(x) {
    const ix = Math.max(0, Math.min(cols - 1, Math.round(x)));
    for (let y = 0; y < rows; y++) if (!canEnter(type[y * cols + ix])) return y;
    return rows;
  }

  // How far the surface of a column stands above the untouched beach.
  const heightAt = (x) => {
    const ix = Math.max(0, Math.min(cols - 1, Math.round(x)));
    return baseline[ix] - topAt(ix);
  };

  // Where the player's own sand is: a mask of cells, for "what did the
  // setback move?"
  function ownedMask() {
    const mask = new Uint8Array(N);
    for (let i = 0; i < N; i++) if (isSand(type[i]) && (meta[i] & OWNER) === PLAYER) mask[i] = 1;
    return mask;
  }

  const countMask = (mask) => { let n = 0; for (let i = 0; i < N; i++) n += mask[i]; return n; };

  function displacedFrom(mask) {
    let n = 0;
    for (let i = 0; i < N; i++) if (mask[i] && !(isSand(type[i]) && (meta[i] & OWNER) === PLAYER)) n++;
    return n;
  }

  // The player's castle: their sand above the untouched beach.
  function structure() {
    let cells = 0, packed = 0, sumX = 0, tallest = 0, tallestX = -1, left = cols, right = -1;
    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < baseline[x]; y++) {
        const i = y * cols + x;
        if (!isSand(type[i]) || (meta[i] & OWNER) !== PLAYER) continue;
        cells++;
        if (type[i] === PACKED) packed++;
        sumX += x;
        const h = baseline[x] - y;
        if (h > tallest) { tallest = h; tallestX = x; }
        if (x < left) left = x;
        if (x > right) right = x;
      }
    }
    return {
      cells,
      packed,
      packShare: cells ? packed / cells : 0,
      centroidX: cells ? sumX / cells : null,
      tallest,
      tallestX,
      left: cells ? left : null,
      right: cells ? right : null,
    };
  }

  // Where the beach comes out of the sea: the first column whose ground
  // stands at or above the sea's resting level. Puddles left in holes and
  // grains still sinking through the water do not move it.
  function waterline() {
    const y = Math.ceil(sea.base);
    for (let x = sea.zone; x < cols; x++) {
      const t = type[y * cols + x];
      if (isSand(t) || t === ROCK || t === THEIRS) return x;
    }
    return cols;
  }

  reset();

  return {
    cols, rows, type, meta, baseline, particles, rules: r, sea, rng,
    reset, step, wake,
    scoop, pourGrain, pat, push, squeeze, compact, kick, relocate, toss, set,
    at, topAt, heightAt, surfaceAt, waterline,
    ownedMask, displacedFrom, countMask, structure,
    owner: (x, y) => (inside(x, y) ? meta[y * cols + x] & OWNER : BEACH),
    tintOf: (i) => (meta[i] >> TINT_SHIFT) & 7,
    ownerOf: (i) => meta[i] & OWNER,
  };
}
