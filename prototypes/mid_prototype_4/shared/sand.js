// The beach as voxels. No DOM.
//
// About 48 voxels across (x) and 64 up the beach (z), 32 layers high (y, up).
// Any size works. The sea lies along the edge z = 0. Every voxel is one
// material and moves by local rules each step: the mid prototype's rules,
// moved from a side-on grid to a 3D one, unchanged since mid prototype 2. The
// rules are integer rules with a seeded random number generator, so the same
// inputs give the same beach, grain for grain, in the browser and in the bots.
//
//   dry     slides where the drop beside it is 1 block: settles at 45 degrees
//   wet     slides only where the drop is 2: holds a steep wall
//   loose   wet sand that water has got into: slides like dry, drifts with the current
//   packed  a wet handful pressed into a lump: falls if undermined, never slides, resists water
//   rock    the floor
//   theirs  the neighbour's castle (a later step): never moves, cannot be dug
//
// Water is not voxels. It is a depth per column that flows to lower
// neighbours, with the sea held at its level along the far edge. It soaks dry
// sand, and dissolves built sand (sand above the untouched beach) it touches.
//
// Each voxel also carries who put it there (the beach or the player) and a
// tint, a small variation that travels with the grain.
//
// Pinned columns (where the teddies sit) never change: nothing is taken from
// them, nothing lands on them, nothing slides into or out of them. Their
// neighbours are ordinary beach.

export const EMPTY = 0, DRY = 1, WET = 2, LOOSE = 3, PACKED = 4, ROCK = 5, THEIRS = 6;
export const BEACH = 0, PLAYER = 1;
const OWNER = 0b11;
const TINT_SHIFT = 2;

export const isSand = (t) => t >= DRY && t <= PACKED;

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

// A fixed hash of a position, for things that must look random but never
// change: which spots are rough, where the speckles go.
export function hash3(x, y, z) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2246822519)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

// Offsets in a ball around a point, nearest first. Cached by radius.
const ballCache = new Map();
export function ball(r) {
  const key = Math.round(r * 8);
  if (ballCache.has(key)) return ballCache.get(key);
  const out = [];
  const R = Math.ceil(r);
  for (let dy = -R; dy <= R; dy++)
    for (let dz = -R; dz <= R; dz++)
      for (let dx = -R; dx <= R; dx++) {
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 <= r * r) out.push([dx, dy, dz, d2]);
      }
  // Nearest first; at equal distance the higher voxel first, so a spade
  // takes from the top of a heap before it digs under it.
  out.sort((a, b) => a[3] - b[3] || b[1] - a[1] || a[2] - b[2] || a[0] - b[0]);
  ballCache.set(key, out);
  return out;
}

// Offsets in a disc on the ground, nearest first.
const discCache = new Map();
export function disc(r) {
  const key = Math.round(r * 8);
  if (discCache.has(key)) return discCache.get(key);
  const out = [];
  const R = Math.ceil(r);
  for (let dz = -R; dz <= R; dz++)
    for (let dx = -R; dx <= R; dx++) {
      const d2 = dx * dx + dz * dz;
      if (d2 <= r * r) out.push([dx, dz, d2]);
    }
  out.sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);
  discCache.set(key, out);
  return out;
}

// Neighbours on the ground: the four sides, then the four corners.
const DX = [1, 0, -1, 0, 1, -1, -1, 1];
const DZ = [0, 1, 0, -1, 1, 1, -1, -1];

export function createSand(cfg) {
  const { W, D, H } = cfg;
  const NC = W * D; // columns
  const N = NC * H; // voxels. Column-major: i = (z * W + x) * H + y
  const type = new Uint8Array(N);
  const meta = new Uint8Array(N);
  const stamp = new Uint16Array(N);
  const top = new Uint8Array(NC); // one above the highest voxel in each column
  const baseline = new Uint8Array(NC); // the untouched beach's height
  const water = new Float64Array(NC); // depth of water standing on each column
  const flowX = new Float64Array(NC); // water flowing from a column to the next in x
  const flowZ = new Float64Array(NC); // ...and to the next in z
  const scale = new Float64Array(NC);
  const rev = new Uint32Array(NC); // bumps whenever a column changes, for the views
  const pinned = new Uint8Array(NC); // columns nothing may touch (the teddies)
  const rng = createRng(cfg.seed);
  const r = { ...cfg.rules }; // live-tunable from the sandbox
  // took: grains the sea has carried off, so sand can be accounted for.
  const sea = { zone: cfg.sea.zone, level: cfg.sea.level, base: cfg.sea.level, took: 0, shore: 0 };
  const particles = [];
  let overflow = 0; // grains that found no room at all (a full column): counted, not lost
  let tick = 1;

  const colX = (c) => c % W;
  const colZ = (c) => (c / W) | 0;
  const inside = (x, z) => x >= 0 && z >= 0 && x < W && z < D;

  // ---- sleeping chunks ------------------------------------------------------
  // Settled sand costs nothing: only 8x8x8 chunks where something changed, or
  // could still change, are stepped. This is what keeps the headless bots fast.
  // Any patch size: the last chunk in a row may be part empty.
  const NCX = (W + 7) >> 3, NCY = (H + 7) >> 3, NCZ = (D + 7) >> 3;
  let active = new Uint8Array(NCX * NCY * NCZ).fill(1);
  let next = new Uint8Array(NCX * NCY * NCZ).fill(1);
  function wake(x, y, z) {
    const cx = x >> 3, cy = y >> 3, cz = z >> 3;
    const lx = x & 7, ly = y & 7, lz = z & 7;
    const x0 = lx === 0 && cx > 0 ? cx - 1 : cx, x1 = lx === 7 && cx < NCX - 1 ? cx + 1 : cx;
    const y0 = ly === 0 && cy > 0 ? cy - 1 : cy, y1 = ly === 7 && cy < NCY - 1 ? cy + 1 : cy;
    const z0 = lz === 0 && cz > 0 ? cz - 1 : cz, z1 = lz === 7 && cz < NCZ - 1 ? cz + 1 : cz;
    for (let a = z0; a <= z1; a++)
      for (let b = x0; b <= x1; b++)
        for (let c = y0; c <= y1; c++) {
          const k = (a * NCX + b) * NCY + c;
          next[k] = 1; active[k] = 1;
        }
  }

  const tint = () => (rng.u32() & 7) << TINT_SHIFT;

  // ---- the untouched beach --------------------------------------------------

  // Height of the untouched beach anywhere, inside the grid or out (the view
  // draws the beach on past its edges).
  const T0 = cfg.terrain;
  const pts = [...T0.front, [Math.max(D - 1, T0.front[T0.front.length - 1][0] + 1), T0.back]];
  const shoreZ = T0.front[1][0] + 1; // about where the untouched beach meets the sea
  // Pads: flat ground where something sits (a teddy), at the height the
  // beach has at the pad's middle.
  const pads = (T0.pads || []).map((p) => ({ ...p, h: rawSurface(p.x0 + (p.x1 - p.x0) / 2, p.z0 + (p.z1 - p.z0) / 2) }));
  function surfaceAt(x, z) {
    for (const p of pads) if (x >= p.x0 && x < p.x1 && z >= p.z0 && z < p.z1) return p.h;
    return rawSurface(x, z);
  }
  function rawSurface(x, z) {
    const zc = Math.max(pts[0][0], Math.min(pts[pts.length - 1][0], z));
    let h = pts[pts.length - 1][1];
    for (let k = 1; k < pts.length; k++) {
      const [z0, h0] = pts[k - 1], [z1, h1] = pts[k];
      if (zc <= z1) { h = h0 + ((h1 - h0) * (zc - z0)) / (z1 - z0); break; }
    }
    if (z < 0) h += z * 0.3; // the seabed keeps falling away past the edge
    // The wobble shapes the shoreline and fades out up the beach, so the sea's
    // edge is not a ruler line. The ripple does the same for the few steps up
    // the dry beach, which at this angle face you.
    h += T0.wobble * Math.sin(x * 0.45 + 0.6) * Math.max(0, 1 - Math.abs(z - shoreZ) / 5);
    if (z > shoreZ + 2) h += T0.ripple * Math.sin(x * 0.55 + z * 0.3 + 1.1);
    return Math.max(1, Math.min(H - 2, Math.round(h)));
  }

  function reset() {
    type.fill(EMPTY); meta.fill(0); stamp.fill(0);
    water.fill(0); flowX.fill(0); flowZ.fill(0);
    particles.length = 0;
    sea.level = sea.base = cfg.sea.level;
    sea.took = 0;
    overflow = 0;
    const T = T0;
    // The untouched shoreline: the first row, across the whole beach, where
    // every column stands above the sea. The neighbour and the tide will be
    // aimed from this, not from wherever the water happens to be.
    let shore = 0;
    for (let z = 0; z < D; z++) {
      let dry = true;
      for (let x = 0; x < W; x++) if (surfaceAt(x, z) < sea.level) dry = false;
      if (dry) { shore = z; break; }
    }
    sea.shore = shore;
    for (let z = 0; z < D; z++)
      for (let x = 0; x < W; x++) {
        const c = z * W + x;
        const h = surfaceAt(x, z);
        baseline[c] = h; top[c] = h;
        const b = c * H;
        type[b] = ROCK;
        for (let y = 1; y < h; y++) {
          type[b + y] = y < T.wetBelow || z < shore + T.wetShore ? WET : DRY;
          meta[b + y] = tint();
        }
        water[c] = Math.max(0, sea.level - h);
        rev[c]++;
      }
    active.fill(1); next.fill(1);
  }

  // ---- moving voxels ---------------------------------------------------------

  // A voxel appeared at (c, y): keep the column's top right.
  function placed(c, y) { if (y >= top[c]) top[c] = y + 1; rev[c]++; }
  // A voxel left (c, y).
  function removed(c, y) {
    if (y === top[c] - 1) {
      const b = c * H;
      let t = y;
      while (t > 0 && type[b + t - 1] === EMPTY) t--;
      top[c] = t;
    }
    rev[c]++;
  }

  function move(i, j, x0, y0, z0, x1, y1, z1) {
    type[j] = type[i]; meta[j] = meta[i];
    type[i] = EMPTY; meta[i] = 0;
    stamp[j] = tick;
    const c0 = z0 * W + x0, c1 = z1 * W + x1;
    removed(c0, y0); placed(c1, y1);
    wake(x0, y0, z0); wake(x1, y1, z1);
  }

  function setType(c, i, t) { type[i] = t; rev[c]++; }

  // Rough spots make a heap's corners a little steeper than its sides, so
  // heaps come out round-ish instead of square or diamond-shaped.
  const rough = (x, z) => (hash3(x, 7, z) >>> 9) & 1;

  // Slide down a drop of at least `drop` blocks to a lower neighbour: the
  // four sides first, then the corners.
  function slide(x, y, z, i, drop) {
    const u = rng.u32();
    const s0 = u & 3, step = u & 4 ? 1 : 3;
    for (let k = 0; k < 4; k++) {
      const d = (s0 + k * step) & 3;
      const nx = x + DX[d], nz = z + DZ[d];
      if (!inside(nx, nz) || pinned[nz * W + nx]) continue;
      const ni = (nz * W + nx) * H + y;
      if (type[ni] !== EMPTY || type[ni - 1] !== EMPTY) continue;
      if (drop >= 2 && (y < 2 || type[ni - 2] !== EMPTY)) continue;
      move(i, ni - 1, x, y, z, nx, y - 1, nz);
      return true;
    }
    const s1 = (u >>> 3) & 3;
    for (let k = 0; k < 4; k++) {
      const d = 4 + ((s1 + k * step) & 3);
      const nx = x + DX[d], nz = z + DZ[d];
      if (!inside(nx, nz) || pinned[nz * W + nx]) continue;
      // Not through a crack: one of the two sides between must be open.
      if (type[(z * W + nx) * H + y] !== EMPTY && type[(nz * W + x) * H + y] !== EMPTY) continue;
      const need = drop + rough(nx, nz);
      if (y - need < 0) continue;
      const ni = (nz * W + nx) * H + y;
      let open = true;
      for (let m = 0; m <= need && open; m++) if (type[ni - m] !== EMPTY) open = false;
      if (!open) continue;
      move(i, ni - 1, x, y, z, nx, y - 1, nz);
      return true;
    }
    return false;
  }

  // Is water touching this voxel: standing on it, or beside it?
  function touchesWater(x, y, z, c) {
    if (y === top[c] - 1 && water[c] > r.wetMin) return true;
    const lvl = y + 0.2;
    if (x > 0 && top[c - 1] <= y && top[c - 1] + water[c - 1] > lvl) return true;
    if (x < W - 1 && top[c + 1] <= y && top[c + 1] + water[c + 1] > lvl) return true;
    if (z > 0 && top[c - W] <= y && top[c - W] + water[c - W] > lvl) return true;
    if (z < D - 1 && top[c + W] <= y && top[c + W] + water[c + W] > lvl) return true;
    return false;
  }

  // Dry sand that soaks up water takes some of it: from the wettest of its
  // own column and its four neighbours.
  function drink(x, z, c) {
    let best = c, bw = water[c];
    if (x > 0 && water[c - 1] > bw) { best = c - 1; bw = water[best]; }
    if (x < W - 1 && water[c + 1] > bw) { best = c + 1; bw = water[best]; }
    if (z > 0 && water[c - W] > bw) { best = c - W; bw = water[best]; }
    if (z < D - 1 && water[c + W] > bw) { best = c + W; bw = water[best]; }
    if (colZ(best) >= sea.zone) water[best] = Math.max(0, bw - r.drink);
  }

  // The current at a column: which way its water is moving, and how fast.
  function currentAt(x, z, c) {
    const fx = (flowX[c] + (x > 0 ? flowX[c - 1] : 0)) * 0.5;
    const fz = (flowZ[c] + (z > 0 ? flowZ[c - W] : 0)) * 0.5;
    return Math.abs(fx) >= Math.abs(fz) ? [fx > 0 ? 1 : -1, 0, Math.abs(fx)] : [0, fz > 0 ? 1 : -1, Math.abs(fz)];
  }

  function sandCell(x, y, z, c, i, t) {
    if (type[i - 1] === EMPTY) { move(i, i - 1, x, y, z, x, y - 1, z); return; }

    // Only what water can still change is checked for it, so the wet ground
    // under the sea sleeps.
    if ((t === DRY || t === LOOSE || y >= baseline[c]) && touchesWater(x, y, z, c)) {
      wake(x, y, z); // something may still happen here: keep the chunk awake
      if (t === DRY) {
        if (rng.chance(r.soak)) { setType(c, i, WET); drink(x, z, c); }
        return;
      }
      if (t === LOOSE) {
        // The current carries loose sand along, sideways and downhill.
        const [ux, uz, speed] = currentAt(x, z, c);
        if (speed > 0.01 && rng.chance(Math.min(1, speed * r.drift))) {
          const nx = x + ux, nz = z + uz;
          if (inside(nx, nz) && !pinned[nz * W + nx]) {
            const ni = (nz * W + nx) * H + y;
            if (type[ni] === EMPTY) { meta[i] &= ~OWNER; move(i, ni, x, y, z, nx, y, nz); return; }
          }
        }
        if (!pinned[c]) slide(x, y, z, i, 1);
        return;
      }
      // Built sand, above the untouched beach, dissolves from the outside in.
      if (y >= baseline[c]) {
        if (t === PACKED && rng.chance(r.packedLoosen)) { setType(c, i, WET); return; }
        if (rng.chance(t === PACKED ? r.dissolve * r.packedResist : r.dissolve)) {
          setType(c, i, LOOSE); meta[i] &= ~OWNER;
          return;
        }
      }
    } else if (t === LOOSE) {
      wake(x, y, z);
      if (rng.chance(r.settle)) { setType(c, i, WET); return; }
    }

    if (t === PACKED || pinned[c]) return;
    // Walled in on all four sides at its own level: nothing to slide into,
    // so skip the dice (most of an awake chunk is buried sand).
    const HW = H * W;
    if (x > 0 && x < W - 1 && z > 0 && z < D - 1 && type[i - H] && type[i + H] && type[i - HW] && type[i + HW]) return;
    slide(x, y, z, i, t === WET ? 2 : 1);
  }

  // ---- water ------------------------------------------------------------------
  // Virtual pipes: water keeps flowing the way it was going and speeds up
  // down a slope, so a wave runs up the beach and back instead of seeping.

  function holdSea() {
    const zone = sea.zone;
    for (let z = 0; z < zone; z++)
      for (let x = 0; x < W; x++) {
        const c = z * W + x;
        // Sand washed out here is carried off by the sea.
        while (top[c] > baseline[c]) {
          const y = top[c] - 1, i = c * H + y;
          if (isSand(type[i])) sea.took++;
          type[i] = EMPTY; meta[i] = 0;
          removed(c, y);
          wake(x, y, z);
        }
        water[c] = Math.max(0, sea.level - top[c]);
      }
  }

  // Rows with water or flow in them, or beside them: the rest of the beach
  // is dry and has nothing to step.
  const rowHas = new Uint8Array(D), rowOn = new Uint8Array(D);
  function wetRows() {
    for (let z = 0; z < D; z++) {
      let any = 0;
      for (let c = z * W, e = c + W; c < e && !any; c++) if (water[c] > 0 || flowX[c] !== 0 || flowZ[c] !== 0) any = 1;
      rowHas[z] = any;
    }
    for (let z = 0; z < D; z++) rowOn[z] = rowHas[z] | (z > 0 ? rowHas[z - 1] : 0) | (z < D - 1 ? rowHas[z + 1] : 0);
  }

  function stepWater() {
    const K = r.flow, damp = r.damp;
    wetRows();
    for (let z = 0; z < D; z++) {
      if (!rowOn[z]) continue;
      for (let x = 0; x < W; x++) {
        const c = z * W + x;
        const wc = water[c];
        const sc = top[c] + wc;
        if (x < W - 1) {
          const n = c + 1, wn = water[n];
          if (wc > 0 || wn > 0 || flowX[c] !== 0) {
            let f = flowX[c] * damp + K * (sc - top[n] - wn);
            if ((f > 0 && wc <= 0) || (f < 0 && wn <= 0)) f = 0;
            flowX[c] = f;
          }
        }
        if (z < D - 1) {
          const n = c + W, wn = water[n];
          if (wc > 0 || wn > 0 || flowZ[c] !== 0) {
            let f = flowZ[c] * damp + K * (sc - top[n] - wn);
            if ((f > 0 && wc <= 0) || (f < 0 && wn <= 0)) f = 0;
            flowZ[c] = f;
          }
        }
      }
    }
    // No column gives more water than it holds.
    for (let c = 0; c < NC; c++) {
      if (!rowOn[(c / W) | 0]) { c += W - 1; continue; }
      const x = c % W;
      let out = 0;
      if (flowX[c] > 0) out += flowX[c];
      if (x > 0 && flowX[c - 1] < 0) out -= flowX[c - 1];
      if (flowZ[c] > 0) out += flowZ[c];
      if (c >= W && flowZ[c - W] < 0) out -= flowZ[c - W];
      scale[c] = out > water[c] && out > 0 ? water[c] / out : 1;
    }
    for (let c = 0; c < NC; c++) {
      if (!rowOn[(c / W) | 0]) { c += W - 1; continue; }
      const x = c % W;
      if (x < W - 1) { const f = flowX[c]; if (f !== 0) flowX[c] = f * (f > 0 ? scale[c] : scale[c + 1]); }
      if (c < NC - W) { const f = flowZ[c]; if (f !== 0) flowZ[c] = f * (f > 0 ? scale[c] : scale[c + W]); }
    }
    for (let c = 0; c < NC; c++) {
      if (!rowOn[(c / W) | 0]) { c += W - 1; continue; }
      const x = c % W;
      let w = water[c] - flowX[c] - flowZ[c];
      if (x > 0) w += flowX[c - 1];
      if (c >= W) w += flowZ[c - W];
      // Water standing on the beach above the sea sinks into the sand.
      if (w > 0 && top[c] > sea.base) w -= r.drain;
      if (w < 0.002) w = 0;
      const dw = w - water[c];
      water[c] = w;
      // Water arriving at or leaving sand wakes it.
      if (dw > 0.01 || dw < -0.01) {
        const z = (c / W) | 0, y = top[c] - 1;
        if (y >= 0) wake(x, y, z);
        const s = Math.min(H - 1, Math.floor(top[c] + w));
        if (s !== y) wake(x, s, z);
      }
    }
  }

  // ---- particles: sand in the air -------------------------------------------
  // Poured and kicked grains fall as particles and become voxels where they
  // land. Floats, but the same floats every run.

  function spawn(x, y, z, t, m, vx = 0, vy = 0, vz = 0) {
    particles.push({ x, y, z, vx, vy, vz, t, m });
  }

  const clampX = (x) => (x < 0 ? 0 : x >= W ? W - 1 : x | 0);
  const clampZ = (z) => (z < 0 ? 0 : z >= D ? D - 1 : z | 0);

  // A grain that lands keeps rolling down the heap, as poured sand does,
  // instead of stacking into a needle where the stream hits. Dry grains roll
  // down a 1-block drop, wet ones only down a 2-block drop.
  function land(p) {
    let x = clampX(p.x), z = clampZ(p.z);
    let c = z * W + x;
    if (pinned[c]) { c = nearestFree(x, z); x = colX(c); z = colZ(c); }
    let y = top[c];
    const drop = p.t === WET ? 2 : p.t === PACKED ? 99 : 1;
    for (let s = 0; s < r.roll || y >= H; s++) {
      let best = -1, bestTop = 255, ties = 0;
      for (let d = 0; d < 8; d++) {
        const nx = x + DX[d], nz = z + DZ[d];
        if (!inside(nx, nz)) continue;
        const nc = nz * W + nx;
        if (pinned[nc]) continue;
        const need = d < 4 ? drop : drop + rough(nx, nz);
        if (top[nc] > y - need && y < H) continue;
        if (top[nc] < bestTop) { best = nc; bestTop = top[nc]; ties = 1; }
        else if (top[nc] === bestTop && rng.int(++ties) === 0) best = nc;
      }
      if (best < 0 || bestTop >= H) break;
      c = best; x = colX(c); z = colZ(c); y = top[c];
      if (s > 40) break;
    }
    if (y >= H) { overflow++; return; }
    const i = c * H + y;
    type[i] = p.t; meta[i] = p.m; stamp[i] = tick;
    placed(c, y);
    wake(x, y, z);
  }

  // The nearest column that is not pinned, lowest first among equals.
  function nearestFree(x, z) {
    let best = -1, bd = 1e9, bt = 1e9;
    for (const [dx, dz, d2] of disc(6)) {
      if (d2 > bd) break;
      const tx = x + dx, tz = z + dz;
      if (!inside(tx, tz)) continue;
      const c = tz * W + tx;
      if (pinned[c]) continue;
      if (d2 < bd || top[c] < bt) { best = c; bd = d2; bt = top[c]; }
    }
    return best < 0 ? z * W + x : best;
  }

  function stepParticles() {
    for (let k = particles.length - 1; k >= 0; k--) {
      const p = particles[k];
      if (p.vx !== 0 || p.vz !== 0) {
        const nx = p.x + p.vx, nz = p.z + p.vz;
        const cx = clampX(nx), cz = clampZ(nz);
        if (nx < 0 || nx >= W || nz < 0 || nz >= D || top[cz * W + cx] > p.y) { p.vx = 0; p.vz = 0; }
        else { p.x = nx; p.z = nz; p.vx *= 0.97; p.vz *= 0.97; }
      }
      const c = clampZ(p.z) * W + clampX(p.x);
      p.vy -= r.gravity;
      if (p.vy < -r.maxFall) p.vy = -r.maxFall;
      if (p.y < top[c] + water[c] && p.vy < -0.25) p.vy = -0.25; // slower through water
      p.y += p.vy;
      if (p.y <= top[c]) {
        land(p);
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
    stepWater();
    // Bottom-up, so a column falls as one piece. The scan direction changes
    // every step so nothing drifts one way.
    const order = rng.u32() & 3;
    const fz = order & 1, fx = order & 2;
    for (let y = 1; y < H; y++) {
      const cy = y >> 3;
      for (let a = 0; a < NCZ; a++) {
        const cz = fz ? NCZ - 1 - a : a;
        for (let b = 0; b < NCX; b++) {
          const cx = fx ? NCX - 1 - b : b;
          if (!active[(cz * NCX + cx) * NCY + cy]) continue;
          for (let lz = 0; lz < 8; lz++) {
            const z = (cz << 3) + (fz ? 7 - lz : lz);
            if (z >= D) continue;
            for (let lx = 0; lx < 8; lx++) {
              const x = (cx << 3) + (fx ? 7 - lx : lx);
              if (x >= W) continue;
              const c = z * W + x;
              const i = c * H + y;
              const ty = type[i];
              if (ty === EMPTY || ty >= ROCK || stamp[i] === tick) continue;
              sandCell(x, y, z, c, i, ty);
            }
          }
        }
      }
    }
    stepParticles();
  }

  // ---- what the hand can do ------------------------------------------------------

  // Take voxels out (into the hand). Packed and loose sand come out wet.
  // `log`, if given, gets each grain as it was, so a grab can be put back.
  function take(cells, log) {
    const got = { dry: 0, wet: 0 };
    for (const i of cells) {
      const t = type[i];
      if (!isSand(t)) continue;
      if (t === DRY) got.dry++; else got.wet++;
      if (log) log.push([i, t, meta[i]]);
      type[i] = EMPTY; meta[i] = 0;
      const c = (i / H) | 0, y = i - c * H;
      removed(c, y);
      wake(colX(c), y, colZ(c));
    }
    return got;
  }

  // Put grains back exactly where they were taken from, last taken first.
  // A grain whose cell has filled since goes on top of its column instead.
  function restore(log) {
    for (let k = log.length - 1; k >= 0; k--) {
      const [i, t, m] = log[k];
      let c = (i / H) | 0, y = i - c * H;
      if (type[i] !== EMPTY) { y = top[c]; if (y >= H) { overflow++; continue; } }
      const j = c * H + y;
      type[j] = t; meta[j] = m; stamp[j] = tick;
      placed(c, y);
      wake(colX(c), y, colZ(c));
    }
  }

  // A grab is immediate, but a touch can turn out to be the start of a
  // camera gesture. Its neighbourhood is kept as it was when the finger
  // landed, so the beach can be put back exactly: the grab and whatever slid
  // into its dip since. Only when the same amount of sand is there (in the
  // hand or on the ground), so nothing is ever made or lost by it.
  function snapshot(x, z, radius) {
    const cols = [];
    for (const [dx, dz] of disc(radius)) {
      const tx = x + dx, tz = z + dz;
      if (inside(tx, tz)) cols.push(tz * W + tx);
    }
    const t = new Uint8Array(cols.length * H), m = new Uint8Array(cols.length * H);
    let count = 0;
    cols.forEach((c, k) => {
      t.set(type.subarray(c * H, c * H + H), k * H);
      m.set(meta.subarray(c * H, c * H + H), k * H);
      for (let y = 0; y < H; y++) if (isSand(type[c * H + y])) count++;
    });
    return { cols, type: t, meta: m, count };
  }
  function rewind(snap, held) {
    let now = held;
    for (const c of snap.cols) for (let y = 0; y < H; y++) if (isSand(type[c * H + y])) now++;
    if (now !== snap.count) return false;
    snap.cols.forEach((c, k) => {
      type.set(snap.type.subarray(k * H, k * H + H), c * H);
      meta.set(snap.meta.subarray(k * H, k * H + H), c * H);
      let t = H;
      while (t > 0 && type[c * H + t - 1] === EMPTY) t--;
      top[c] = t;
      rev[c]++;
      for (let y = 0; y < H; y += 7) wake(colX(c), y, colZ(c));
    });
    return true;
  }

  // The sand a grab at (x, z) would take: up to n voxels, one at a time,
  // each from the column in the ring that stands highest above the untouched
  // beach, less a little for its distance from the middle, so the ring goes
  // down evenly, on a slope too. The ring is
  // the columns further than `inner` and no further than `radius` from the
  // middle; inner < 0 makes it a bowl. Never from a column standing above
  // `lim`, so a grab beside something tall leaves it. `skip(c)` rules a
  // column out; pinned columns always are. Reads only: the same beach gives
  // the same plan, and a preview changes nothing.
  function planScoop(x, z, n, lim, radius, falloff, skip, inner = -1) {
    const out = [];
    if (n <= 0) return out;
    const cols = [];
    const in2 = inner < 0 ? -1 : inner * inner;
    for (const [dx, dz, d2] of disc(radius)) {
      if (d2 <= in2) continue;
      const tx = x + dx, tz = z + dz;
      if (!inside(tx, tz)) continue;
      const c = tz * W + tx;
      if (pinned[c] || (skip && skip(c))) continue;
      cols.push([c, falloff * d2, top[c]]);
    }
    for (let g = 0; g < n; g++) {
      let best = -1, bs = -1e9;
      for (let k = 0; k < cols.length; k++) {
        const col = cols[k], t = col[2];
        if (t > lim || t < 2) continue;
        if (!isSand(type[col[0] * H + t - 1])) { col[2] = 0; continue; }
        const sc = t - baseline[col[0]] - col[1];
        if (sc > bs) { bs = sc; best = k; }
      }
      if (best < 0) break;
      const col = cols[best];
      col[2]--;
      out.push(col[0] * H + col[2]);
    }
    return out;
  }

  // Where n grains of wet sand pressed into a lump at (x, z) would stand: a
  // dome, filled from the inside out, each column stacking on whatever is
  // there. The dome is taller than it is wide (`tall` layers per block out),
  // so it reads as a lump, not a heap. Pinned and skipped columns are left
  // out and the lump forms around them. Reads only.
  const lumpOrder = new Map();
  function lumpCells(tall) {
    const key = Math.round(tall * 16);
    if (lumpOrder.has(key)) return lumpOrder.get(key);
    const out = [];
    for (const [dx, dz, d2] of disc(5))
      for (let k = 0; k < 16; k++) out.push([dx, dz, k, (k / tall) ** 2 + d2]);
    out.sort((a, b) => a[3] - b[3] || a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);
    lumpOrder.set(key, out);
    return out;
  }
  function planLump(x, z, n, skip, tall = 1.6) {
    const out = [];
    if (n <= 0) return out;
    const used = new Map(); // column -> layers placed so far
    for (const [dx, dz, k] of lumpCells(tall)) {
      if (out.length >= n) break;
      const tx = x + dx, tz = z + dz;
      if (!inside(tx, tz)) continue;
      const c = tz * W + tx;
      if (pinned[c] || (skip && skip(c))) continue;
      const have = used.get(c) || 0;
      if (k !== have) continue; // a layer only on the one below it
      const y = top[c] + have;
      if (y >= H) continue;
      out.push([tx, y, tz]);
      used.set(c, have + 1);
    }
    return out;
  }

  // Put voxels where a plan says, at once (a handful landing).
  function place(cells, typeOf, owner) {
    for (let g = 0; g < cells.length; g++) {
      const [x, y, z] = cells[g];
      const c = z * W + x, i = c * H + y;
      if (type[i] !== EMPTY || pinned[c]) { overflow++; continue; }
      type[i] = typeOf(g); meta[i] = owner | tint(); stamp[i] = tick;
      placed(c, y);
      wake(x, y, z);
    }
  }

  // Drop one grain from above (x, z): it falls, lands and rolls.
  function pourGrain(x, z, wet, owner, dropHeight) {
    const c = clampZ(z) * W + clampX(x);
    spawn(x, top[c] + dropHeight + rng.float() * 1.5, z, wet ? WET : DRY, owner | tint(), 0, -0.1, 0);
  }

  // Where n grains poured at (x, z) would end up: the same rolling rule on a
  // copy of the column heights, with a fixed hash instead of the random
  // numbers, so a preview never changes the beach or its dice.
  // Pinned and skipped columns are walls the grains roll around; a pour
  // aimed at one starts at the nearest column that isn't.
  function predictPour(x, z, n, wet, skip) {
    const R = 7;
    const S = 2 * R + 1;
    const h = new Int16Array(S * S);
    for (let dz = -R; dz <= R; dz++)
      for (let dx = -R; dx <= R; dx++) {
        const tx = x + dx, tz = z + dz;
        const c = tz * W + tx;
        h[(dz + R) * S + dx + R] = inside(tx, tz) && !pinned[c] && !(skip && skip(c)) ? top[c] : 255;
      }
    let sx = R, sz = R;
    if (h[sz * S + sx] === 255) {
      let bd = 1e9;
      for (const [dx, dz, d2] of disc(R)) {
        if (d2 > bd) break;
        const k = (dz + R) * S + dx + R;
        if (h[k] < 255 && (d2 < bd || h[k] < h[sz * S + sx])) { sx = dx + R; sz = dz + R; bd = d2; }
      }
    }
    const drop = wet ? 2 : 1;
    const out = [];
    for (let g = 0; g < n; g++) {
      let lx = sx, lz = sz;
      let y = h[lz * S + lx];
      if (y >= H) break;
      for (let s = 0; s < r.roll; s++) {
        let best = -1, bestTop = 255;
        for (let d = 0; d < 8; d++) {
          const nx = lx + DX[d], nz = lz + DZ[d];
          if (nx < 0 || nz < 0 || nx >= S || nz >= S) continue;
          const need = d < 4 ? drop : drop + rough(x + nx - R, z + nz - R);
          const nt = h[nz * S + nx];
          if (nt > y - need) continue;
          const tie = nt === bestTop && ((hash3(g, s, d) >>> 5) & 1);
          if (nt < bestTop || tie) { best = nz * S + nx; bestTop = nt; }
        }
        if (best < 0) break;
        lx = best % S; lz = (best / S) | 0; y = h[best];
      }
      if (y >= H) continue;
      h[lz * S + lx] = y + 1;
      out.push([x + lx - R, y, z + lz - R]);
    }
    return out;
  }

  // A ray against the grid, for the pointer: the first voxel it meets, or the
  // water's surface. Amanatides and Woo's grid walk. Returns null on a miss.
  function raycast(ox, oy, oz, dx, dy, dz) {
    let t0 = 0, t1 = 1e9;
    const o = [ox, oy, oz], d = [dx, dy, dz], hi = [W, H, D];
    for (let a = 0; a < 3; a++) {
      if (Math.abs(d[a]) < 1e-12) { if (o[a] < 0 || o[a] > hi[a]) return null; continue; }
      let ta = (0 - o[a]) / d[a], tb = (hi[a] - o[a]) / d[a];
      if (ta > tb) { const s = ta; ta = tb; tb = s; }
      if (ta > t0) t0 = ta;
      if (tb < t1) t1 = tb;
    }
    if (t0 > t1) return null;
    const px = ox + dx * (t0 + 1e-6), py = oy + dy * (t0 + 1e-6), pz = oz + dz * (t0 + 1e-6);
    let x = Math.min(W - 1, Math.max(0, Math.floor(px)));
    let y = Math.min(H - 1, Math.max(0, Math.floor(py)));
    let z = Math.min(D - 1, Math.max(0, Math.floor(pz)));
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const edge = (p, v, s, dd) => (Math.abs(dd) < 1e-12 ? 1e30 : ((s > 0 ? v + 1 : v) - p) / dd);
    let tx = edge(px, x, sx, dx), ty = edge(py, y, sy, dy), tz = edge(pz, z, sz, dz);
    const ddx = Math.abs(dx) < 1e-12 ? 1e30 : Math.abs(1 / dx);
    const ddy = Math.abs(dy) < 1e-12 ? 1e30 : Math.abs(1 / dy);
    const ddz = Math.abs(dz) < 1e-12 ? 1e30 : Math.abs(1 / dz);
    let face = 1; // which way the face we entered by points: 0 x, 1 y, 2 z
    let fs = 1;
    for (let n = 0; n < W + H + D + 4; n++) {
      const c = z * W + x;
      const i = c * H + y;
      if (type[i] !== EMPTY) {
        const nrm = [0, 0, 0];
        nrm[face] = fs;
        return { x, y, z, c, nx: nrm[0], ny: nrm[1], nz: nrm[2], water: false, depth: water[c] };
      }
      if (water[c] > r.wetMin && y < top[c] + water[c]) {
        return { x, y: top[c] - 1, z, c, nx: 0, ny: 1, nz: 0, water: true, depth: water[c] };
      }
      if (tx <= ty && tx <= tz) { x += sx; tx += ddx; face = 0; fs = -sx; }
      else if (ty <= tz) { y += sy; ty += ddy; face = 1; fs = -sy; }
      else { z += sz; tz += ddz; face = 2; fs = -sz; }
      if (x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= D) return null;
    }
    return null;
  }

  // Pin columns: nothing changes there from now on (the teddies).
  function pin(cols) { for (const c of cols) pinned[c] = 1; }

  // Set a voxel outright (the neighbour's castle later, tests).
  function set(x, y, z, t, owner = BEACH) {
    if (!inside(x, z) || y < 0 || y >= H) return;
    const c = z * W + x, i = c * H + y;
    const was = type[i];
    type[i] = t; meta[i] = t === EMPTY ? 0 : owner | tint();
    if (t === EMPTY && was !== EMPTY) removed(c, y); else if (t !== EMPTY) placed(c, y);
    wake(x, y, z);
  }

  // ---- reading the beach ---------------------------------------------------------

  const at = (x, y, z) => (inside(x, z) && y >= 0 && y < H ? type[(z * W + x) * H + y] : ROCK);
  const topAt = (x, z) => (inside(x, z) ? top[z * W + x] : surfaceAt(x, z));
  const heightAt = (x, z) => (inside(x, z) ? top[z * W + x] - baseline[z * W + x] : 0);

  // Every grain of sand on the beach, in the air, or carried off by the sea.
  function grains() {
    let n = particles.length + sea.took + overflow;
    for (let i = 0; i < N; i++) if (isSand(type[i])) n++;
    return n;
  }

  // Where the player's own sand is: a mask of voxels.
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

  // The player's castle: their sand above the untouched beach. Where it is on
  // the beach's floor plan, how tall, how much of it is packed.
  function structure() {
    let cells = 0, packed = 0, sumX = 0, sumZ = 0, tallest = 0, tallestC = -1;
    for (let c = 0; c < NC; c++) {
      const b = c * H;
      for (let y = baseline[c]; y < top[c]; y++) {
        const i = b + y;
        if (!isSand(type[i]) || (meta[i] & OWNER) !== PLAYER) continue;
        cells++;
        if (type[i] === PACKED) packed++;
        sumX += colX(c); sumZ += colZ(c);
      }
      const h = top[c] - baseline[c];
      if (h > tallest) { tallest = h; tallestC = c; }
    }
    return {
      cells,
      packed,
      packShare: cells ? packed / cells : 0,
      centroidX: cells ? sumX / cells : null,
      centroidZ: cells ? sumZ / cells : null,
      tallest,
      tallestX: tallestC >= 0 ? colX(tallestC) : null,
      tallestZ: tallestC >= 0 ? colZ(tallestC) : null,
    };
  }

  reset();

  return {
    W, D, H, type, meta, top, baseline, water, flowX, flowZ, rev, particles, pinned, rules: r, sea, rng, shoreZ, terrain: T0,
    get tick() { return tick; },
    get overflow() { return overflow; },
    reset, step, wake, pin,
    take, restore, snapshot, rewind, planScoop, planLump, place, pourGrain, predictPour, raycast, set, spawn,
    at, topAt, heightAt, surfaceAt, grains, ownedMask, countMask, displacedFrom, structure,
    owner: (i) => meta[i] & OWNER,
    tintOf: (i) => (meta[i] >> TINT_SHIFT) & 7,
    activeChunks: () => active.reduce((a, v) => a + v, 0),
  };
}
