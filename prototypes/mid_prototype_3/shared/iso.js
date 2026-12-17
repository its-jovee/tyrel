// The isometric view: the beach drawn block by block on a 2D canvas, in the
// four tones, at Jovi's angle: the sea in front at the lower right, the beach
// rising away to the upper left. The camera is fixed. Reads the world, never
// writes it.
//
// Each voxel is a 2:1 isometric block drawn into a small art buffer, one
// canvas pixel per art pixel, which CSS scales up without smoothing. A block
// is 8 art pixels wide and an art pixel is 2 CSS pixels, so a block is 16 CSS
// pixels: big enough to aim at with a finger. Faces are depth-tested by their
// distance along the view, so blocks can be drawn in any order. The beach
// past the patch is a still backdrop, drawn once and a tone down.
//
// After the blocks, one pass draws a dark outline wherever a face stands in
// front of something well behind it, puts foam where water meets sand, and
// moves the lines on the water. Then the ghost of what a press will do, the
// grains flying into the bucket, and the bucket itself.

import { DRY, WET, LOOSE, PACKED, ROCK, hash3 } from './sand.js';
import { readPalette, paletteWords } from './palette.js';
import { drawPail } from './pail.js';

const TOP = 0, LEFT = 1, RIGHT = 2;
// What each art pixel shows, for the pass after the blocks.
const K_NONE = 0, K_SAND = 1, K_PACKED = 2, K_WATER = 3;
const K_SCENERY = 8;
const K_BUILT = 16; // above the untouched beach

export function createIsoView(canvas, world, opts = {}) {
  const sand = world.sand;
  const { W, D, H } = sand;
  const pal = readPalette();
  const WORD = paletteWords(pal);
  const TW = opts.tile || 8; // a block's width in art pixels
  const hw = TW / 2, qh = TW / 4, lh = TW / 2; // half width, quarter height, a layer's height
  const SUB = Math.max(2, TW / 2); // pattern cells across a face
  // A face is outlined where it stands in front of something at least this
  // much further back (in half-blocks along the view). A 1-block step is 4.
  // Packed towers are outlined at every step, so they read as built. Loose
  // heaps and the untouched beach only at real drops, so a dry heap is not a
  // cluster of rings and the gentle beach is not striped with contour lines.
  const OUTLINE = opts.outline ?? 12;
  const OUTLINE_LOOSE = opts.outlineLoose ?? 8;
  const OUTLINE_PACKED = opts.outlinePacked ?? 4;
  const TILE_CSS = opts.tileCss ?? 16; // a block's width on screen, in CSS pixels

  // The pixels of each face of a block, relative to the top corner of its
  // top face, with where on the face each one lies (for the patterns).
  const MASKS = [[], [], []];
  for (let py = -1; py <= 2 * qh + lh + 1; py++)
    for (let px = -hw - 1; px <= hw + 1; px++) {
      const X = px + 0.5, Y = py + 0.5;
      const du = (X / hw + Y / qh) / 2, dv = (Y / qh - X / hw) / 2;
      if (du >= 0 && du < 1 && dv >= 0 && dv < 1) MASKS[TOP].push([px, py, (du * SUB) | 0, (dv * SUB) | 0]);
      let a = X / hw + 1, b = (Y - (a + 1) * qh) / lh;
      if (a >= 0 && a < 1 && b >= 0 && b < 1) MASKS[LEFT].push([px, py, (a * SUB) | 0, (b * SUB) | 0]);
      a = 1 - X / hw; b = (Y - (1 + a) * qh) / lh;
      if (a >= 0 && a < 1 && b >= 0 && b < 1) MASKS[RIGHT].push([px, py, (a * SUB) | 0, (b * SUB) | 0]);
    }

  // Jovi's angle: one quarter turn from the sandbox's first view. Fixed.
  const rot = opts.turns ?? 1;
  let AW = 0, AH = 0, P = 1, ox = 0, oy = 0;
  let ctx = null, img = null, out32 = null;
  let tone, near, kind, final;
  let backdrop = null;
  const preview = { cells: [], kind: null, ok: true, tower: false };
  const pail = { x: W >> 1, z: D >> 1 }; // where the bucket is when nothing says otherwise
  const flying = []; // grains on their way from the hole into the bucket

  // ---- turning ---------------------------------------------------------------
  // (x, z) on the beach to (u, v) on screen: the viewer sits at large u + v.

  const dims = () => (rot & 1 ? [D, W] : [W, D]);
  function toUV(x, z) {
    switch (rot) {
      case 1: return [D - 1 - z, x];
      case 2: return [W - 1 - x, D - 1 - z];
      case 3: return [z, W - 1 - x];
      default: return [x, z];
    }
  }
  function fromUV(u, v) {
    switch (rot) {
      case 1: return [v, D - 1 - u];
      case 2: return [W - 1 - u, D - 1 - v];
      case 3: return [W - 1 - v, u];
      default: return [u, v];
    }
  }
  // The same for points, not blocks.
  function toUVc(x, z) {
    switch (rot) {
      case 1: return [D - z, x];
      case 2: return [W - x, D - z];
      case 3: return [z, W - x];
      default: return [x, z];
    }
  }
  function fromUVc(u, v) {
    switch (rot) {
      case 1: return [v, D - u, -1, 1];
      case 2: return [W - u, D - v, 1, 1];
      case 3: return [W - v, u, 1, -1];
      default: return [u, v, -1, -1];
    }
  }

  // ---- size and place ----------------------------------------------------------

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    P = TILE_CSS / TW;
    AW = Math.ceil(r.width / P);
    AH = Math.ceil(r.height / P);
    canvas.width = AW; canvas.height = AH;
    ctx = canvas.getContext('2d');
    img = ctx.createImageData(AW, AH);
    out32 = new Uint32Array(img.data.buffer);
    tone = new Uint8Array(AW * AH);
    final = new Uint8Array(AW * AH);
    near = new Int16Array(AW * AH);
    kind = new Uint8Array(AW * AH);
    backdrop = null;
    place();
  }

  // The patch in the middle of the screen, a little below centre so there is
  // room above it for the top bar and the bucket.
  function place() {
    const [UW, UD] = dims();
    const cu = UW / 2, cv = UD / 2;
    let sum = 0;
    for (let c = 0; c < W * D; c++) sum += sand.baseline[c];
    const avg = sum / (W * D);
    ox = Math.round(AW / 2 - (cu - cv) * hw);
    oy = Math.round(AH * (opts.centreY ?? 0.54) - (cu + cv) * qh + avg * lh);
    backdrop = null;
  }

  // ---- materials ---------------------------------------------------------------
  // Tone by material and face, plus a pattern from a fixed hash of where the
  // pixel lies on the block, so the speckles belong to the sand, not the screen.
  // The untouched beach's own steps are drawn in the tone of its top: at this
  // angle they face you, and shaded they drew lines across the whole screen.
  // A step you dug or built is shaded as usual.

  function shade(mat, face, x, y, z, sa, sb, sx, sy, natural) {
    const h = hash3(x * 8 + sa, y * 8 + (natural ? 0 : face * 3) + sb, z) & 255;
    if (natural) face = TOP;
    switch (mat) {
      case DRY:
        if (face === TOP) return h < 12 ? 1 : 0;
        if (face === LEFT) return h < 34 ? 2 : 1;
        return h < 34 ? 3 : 2;
      case WET:
        if (face === TOP) return h < 30 ? 2 : 1;
        if (face === LEFT) return h < 50 ? 3 : 2;
        return h < 30 ? 2 : 3;
      case LOOSE:
        if (face === TOP) return (sx + sy) & 1 ? 1 : 2;
        return (sx + sy) & 1 ? 2 : 3;
      case PACKED:
        return face === TOP ? 0 : face === LEFT ? 1 : 2;
      case ROCK:
        return 3;
      default:
        return face === TOP ? 0 : face === LEFT ? 1 : 2;
    }
  }

  // One block. `faces`: 1 top, 2 left, 4 right.
  function block(u, v, y, mat, faces, x, z, k, away, natural) {
    const ax = ox + (u - v) * hw, ay = oy + (u + v) * qh - (y + 1) * lh;
    const n2 = 2 * (u + v + y);
    const kk = (mat === PACKED ? K_PACKED : K_SAND) | k;
    for (let f = 0; f < 3; f++) {
      if (!(faces & (1 << f))) continue;
      const m = MASKS[f];
      for (let q = 0; q < m.length; q++) {
        const p = m[q];
        const sx = ax + p[0], sy = ay + p[1];
        if (sx < 0 || sy < 0 || sx >= AW || sy >= AH) continue;
        const idx = sy * AW + sx;
        if (n2 < near[idx]) continue;
        near[idx] = n2;
        // The backdrop is flat and a tone down: dry sand one tone, wet another.
        let t = k & K_SCENERY ? (mat === DRY ? 1 : 2) : shade(mat, f, x, y, z, p[2], p[3], sx, sy, natural & (1 << f));
        if (away && f === TOP && t < 3 && (sx + sy) & 1) t++;
        tone[idx] = t;
        kind[idx] = kk;
      }
    }
  }

  // The water's surface over a column, at a height that need not be whole.
  function waterTop(u, v, level, depth, k) {
    const ax = ox + (u - v) * hw, ay = oy + (u + v) * qh - Math.round(level * lh);
    const n2 = 2 * (u + v) + Math.round(2 * (level - 1));
    const shallow = depth < 0.45, film = depth < 0.25;
    const t = depth < 1.6 ? 2 : 3;
    const m = MASKS[TOP];
    for (let q = 0; q < m.length; q++) {
      const sx = ax + m[q][0], sy = ay + m[q][1];
      if (sx < 0 || sy < 0 || sx >= AW || sy >= AH) continue;
      // A thin film lets the sand show through: short dashes where it is
      // barely there, every other row where it is shallow.
      if (film ? (sy & 3) || ((sx >> 2) + (sy >> 2)) & 1 : shallow && (sy & 1)) continue;
      const idx = sy * AW + sx;
      if (n2 < near[idx]) continue;
      near[idx] = n2;
      tone[idx] = t;
      kind[idx] = K_WATER | k;
    }
  }

  // The water's side, where the patch's water stands above the still backdrop
  // at the patch's front edges: from the ground beside it up to its surface.
  // Without it the risen sea's edge shows the sand under it, like a tank.
  function waterSide(u, v, f, from, level, k) {
    const ax0 = ox + (u - v) * hw, top = Math.floor(level), frac = level - top;
    const t = 3;
    for (let y = Math.max(0, from); y <= top; y++) {
      const ay = oy + (u + v) * qh - (y + 1) * lh;
      const n2 = 2 * (u + v + y);
      // The top layer only up to the surface, rounded up so no row of sand
      // shows between the side and the surface when the swell lifts it.
      const cut = y === top ? Math.floor((1 - frac) * SUB) : 0;
      if (y === top && frac < 0.05) break;
      for (const p of MASKS[f]) {
        if (p[3] < cut) continue;
        const sx = ax0 + p[0], sy = ay + p[1];
        if (sx < 0 || sy < 0 || sx >= AW || sy >= AH) continue;
        const idx = sy * AW + sx;
        if (n2 < near[idx]) continue;
        near[idx] = n2;
        tone[idx] = t;
        kind[idx] = K_WATER | k;
      }
    }
  }

  // ---- the backdrop past the patch, drawn once ----------------------------------
  // Still: it never takes the sea's level, or it would flood all at once
  // when the tide comes in. It sits at the sea's resting level, a tone down.

  const shore = sand.sea.shore, wetShore = sand.terrain.wetShore;
  const sceneMat = (x, y, z) => (y < 5 || z < shore + wetShore ? WET : DRY);
  const sceneTop = (x, z) => (x >= 0 && z >= 0 && x < W && z < D ? sand.baseline[z * W + x] : sand.surfaceAt(x, z));

  function drawBackdrop() {
    tone.fill(3); near.fill(-32768); kind.fill(K_NONE);
    const level = sand.sea.base;
    const [UW, UD] = dims();
    const aMin = Math.floor((-ox - 2 * hw) / hw) - 2, aMax = Math.ceil((AW - ox + 2 * hw) / hw) + 2;
    const sMin = Math.floor((-oy - 2 * qh) / qh) - 2, sMax = Math.ceil((AH - oy + lh * 16) / qh) + 2;
    for (let s = sMin; s <= sMax; s++) {
      const u0 = Math.ceil((s + aMin) / 2), u1 = Math.floor((s + aMax) / 2);
      for (let u = u0; u <= u1; u++) {
        const v = s - u;
        if (u >= 0 && v >= 0 && u < UW && v < UD) continue; // the patch itself is drawn live
        const [x, z] = fromUV(u, v);
        const h = sceneTop(x, z);
        const [lx, lz] = fromUV(u, v + 1), [rx, rz] = fromUV(u + 1, v);
        const hl = sceneTop(lx, lz), hr = sceneTop(rx, rz);
        const y0 = Math.max(0, Math.min(hl, hr, h - 1));
        for (let y = y0; y < h; y++) {
          const faces = (y === h - 1 ? 1 : 0) | (hl <= y ? 2 : 0) | (hr <= y ? 4 : 0);
          if (faces) block(u, v, y, sceneMat(x, y, z), faces, x, z, K_SCENERY, false, 0);
        }
        if (level > h + 0.02) waterTop(u, v, level, level - h, K_SCENERY);
      }
    }
    backdrop = { tone: tone.slice(), near: near.slice(), kind: kind.slice() };
  }

  // ---- the patch ----------------------------------------------------------------

  function drawPatch() {
    const { top, type, water } = sand;
    const [UW, UD] = dims();
    const wetMin = sand.rules.wetMin;
    for (let s = 0; s <= UW + UD - 2; s++) {
      const u0 = Math.max(0, s - UD + 1), u1 = Math.min(UW - 1, s);
      for (let u = u0; u <= u1; u++) {
        const v = s - u;
        const [x, z] = fromUV(u, v);
        const c = z * W + x;
        const h = top[c];
        const [lx, lz] = fromUV(u, v + 1), [rx, rz] = fromUV(u + 1, v);
        const hl = v + 1 < UD ? top[lz * W + lx] : sceneTop(lx, lz);
        const hr = u + 1 < UW ? top[rz * W + rx] : sceneTop(rx, rz);
        const y0 = Math.max(0, Math.min(hl, hr, h - 1));
        const b = c * H;
        const base = sand.baseline[c];
        // Untouched here and in front: the beach's own step, drawn flat.
        const still = h === base;
        const natL = still && v + 1 < UD ? hl === sand.baseline[lz * W + lx] : still;
        const natR = still && u + 1 < UW ? hr === sand.baseline[rz * W + rx] : still;
        const natural = still ? 1 | (natL ? 2 : 0) | (natR ? 4 : 0) : 0;
        // If the neighbours toward the viewer stand higher, this top lies on
        // the far side of a slope, facing away from the light.
        const away = !still && (hl > h || hr > h);
        for (let y = y0; y < h; y++) {
          const t = type[b + y];
          if (!t) continue;
          const faces = (y === h - 1 ? 1 : 0) | (hl <= y ? 2 : 0) | (hr <= y ? 4 : 0);
          if (faces) block(u, v, y, t, faces, x, z, y >= base ? K_BUILT : 0, y === h - 1 && away, natural);
        }
        const w = water[c];
        if (w > wetMin) {
          waterTop(u, v, h + w, w, 0);
          if (v === UD - 1 && hl < h + w) waterSide(u, v, LEFT, Math.max(hl, 0), h + w, 0);
          if (u === UW - 1 && hr < h + w) waterSide(u, v, RIGHT, Math.max(hr, 0), h + w, 0);
        }
      }
    }
  }

  // ---- after the blocks -----------------------------------------------------------

  function finish(now) {
    const shift = (now / 140) | 0;
    for (let sy = 0; sy < AH; sy++) {
      const row = sy * AW;
      for (let sx = 0; sx < AW; sx++) {
        const idx = row + sx;
        const k = kind[idx], kk = k & 7;
        let t = tone[idx];
        if (kk === K_NONE) { final[idx] = 3; continue; }
        // Past the patch: a still backdrop, flat and a tone down (set as it was
        // drawn), so your patch is the lit stage.
        if (k & K_SCENERY) {
          if (kk === K_WATER) t = (sy + ((sx >> 4) & 1) * 3) % 9 === 0 && (sx + sy * 5) % 13 < 3 ? 2 : 3;
          final[idx] = t;
          continue;
        }
        const n = near[idx];
        const nU = sy > 0 ? near[idx - AW] : n, nD = sy < AH - 1 ? near[idx + AW] : n;
        const nL = sx > 0 ? near[idx - 1] : n, nR = sx < AW - 1 ? near[idx + 1] : n;
        if (kk === K_WATER) {
          // Short dashes drifting along the water, a tone lighter.
          const lane = (sy + ((sx >> 4) & 1) * 3) % 7 === 0;
          if (lane && (sx + shift + sy * 5) % 11 < 3) t = t - 1;
          // Foam where the water meets sand standing at or above it.
          const sandNear = (j, nj) => (kind[j] & 7) !== K_WATER && (kind[j] & 7) !== K_NONE && !(kind[j] & K_SCENERY) && nj >= n - 1;
          if ((sy > 0 && sandNear(idx - AW, nU)) || (sx > 0 && sandNear(idx - 1, nL)) || (sx < AW - 1 && sandNear(idx + 1, nR)) || (sy < AH - 1 && sandNear(idx + AW, nD))) t = 0;
        } else {
          // Silhouettes and rims: something well behind this pixel is next to it.
          const far = n - (!(k & K_BUILT) ? OUTLINE : kk === K_PACKED ? OUTLINE_PACKED : OUTLINE_LOOSE);
          if (nU < far || nL < far || nR < far || nD < far) t = 3;
          else if (kk === K_PACKED) {
            // A tower is outlined where it meets sand that is not packed.
            const loose = (j, nj) => (kind[j] & 7) !== K_PACKED && nj > n - OUTLINE;
            if ((sy > 0 && loose(idx - AW, nU)) || (sx > 0 && loose(idx - 1, nL)) || (sx < AW - 1 && loose(idx + 1, nR)) || (sy < AH - 1 && loose(idx + AW, nD))) t = 3;
          }
        }
        final[idx] = t;
      }
    }
  }

  // ---- on top: falling grains, the ghost, the bucket ------------------------------

  function put(sx, sy, t) {
    if (sx < 0 || sy < 0 || sx >= AW || sy >= AH) return;
    final[sy * AW + sx] = t;
  }
  const screenOf = (x, y, z) => {
    const [u, v] = toUVc(x, z);
    return [Math.round(ox + (u - v) * hw), Math.round(oy + (u + v) * qh - y * lh)];
  };

  function grains() {
    for (const p of sand.particles) {
      const [sx, sy] = screenOf(p.x, p.y, p.z);
      put(sx, sy - 1, 0);
      put(sx, sy, 3);
    }
  }

  // The ghost of what a press will do. A hole: half the pixels of the sand a
  // hold would take, in the darkest tone, marching. A tower or a heap: the
  // blocks it will be, see-through (every other pixel shaded as a block), with
  // a dark rim around it.
  const gNear = new Map();
  function ghosts(now) {
    const cells = preview.cells;
    if (!cells.length) return;
    const blink = ((now / 260) | 0) & 1;
    if (preview.kind !== 'add') {
      const faint = !preview.ok;
      for (const [x, y, z] of cells) {
        const [u, v] = toUV(x, z);
        const ax = ox + (u - v) * hw, ay = oy + (u + v) * qh - (y + 1) * lh;
        for (let f = 0; f < 3; f++)
          for (const p of MASKS[f]) {
            const sx = ax + p[0], sy = ay + p[1];
            if (faint) { if (!(sx & 1) && !(sy & 1)) put(sx, sy, 3); continue; }
            if ((sx + sy + blink) & 1) put(sx, sy, 3);
          }
      }
      return;
    }
    // Depth-test the ghost's own blocks so it reads as a solid.
    gNear.clear();
    for (const [x, y, z] of cells) {
      const [u, v] = toUV(x, z);
      const ax = ox + (u - v) * hw, ay = oy + (u + v) * qh - (y + 1) * lh;
      const n2 = 2 * (u + v + y);
      for (let f = 0; f < 3; f++)
        for (const p of MASKS[f]) {
          const sx = ax + p[0], sy = ay + p[1];
          if (sx < 0 || sy < 0 || sx >= AW || sy >= AH) continue;
          const idx = sy * AW + sx;
          const g = gNear.get(idx);
          if (g && g[0] > n2) continue;
          gNear.set(idx, [n2, f]);
        }
    }
    for (const [idx, [, f]] of gNear) {
      const sx = idx % AW, sy = (idx / AW) | 0;
      const edge = !gNear.has(idx - 1) || !gNear.has(idx + 1) || !gNear.has(idx - AW) || !gNear.has(idx + AW);
      if (edge) { if ((sx + sy + blink) & 1 || preview.tower) final[idx] = 3; continue; }
      if ((sx + sy) & 1) final[idx] = f === TOP ? 0 : f === LEFT ? 1 : 2;
    }
  }

  // Grains on their way from the hole up into the bucket.
  world.on((k, d) => {
    if (k !== 'dig') return;
    const now = performance.now();
    for (let g = 0; g < d.from.length && g < 3; g++) flying.push({ from: d.from[g], t0: now + g * 30, wet: d.wet > 0 });
  });

  // Where the bucket is, and how it stands: following the pointer, digging,
  // going over, or coming back up off a tower.
  function drawBucket(now) {
    const ms = world.ms;
    let x = pail.x, z = pail.z, height = 1, lift = 3; // lift in layers above the ground
    let ground = null; // the ground's height under it, when not the column's top
    let fill = world.held() / world.T.capacity;
    const wet = world.bucket.wet >= world.bucket.dry;
    const turning = world.turning, landed = world.landed;
    if (turning) {
      x = turning.x; z = turning.z;
      const total = world.T.turnTicks;
      const p = 1 - turning.left / total; // 0 to 1
      const up = towerLayers(turning.n) + 1.5;
      if (p < 0.4) { height = Math.cos((Math.PI * p) / 0.4); lift = up; }
      else { height = -1; const q = Math.min(1, (p - 0.4) / 0.4); lift = up * (1 - q * q); }
    } else if (landed && ms - landed.ms < 340) {
      // Lifted off what it left behind, then turned back up.
      x = landed.x; z = landed.z; ground = landed.y0;
      const q = (ms - landed.ms) / 340, up = towerLayers(landed.n) + 1.5;
      fill = 0;
      if (q < 0.55) { height = -1; lift = up * (q / 0.55); }
      else { height = -Math.cos((Math.PI * (q - 0.55)) / 0.45); lift = up; }
    } else if (world.scoop) {
      x = world.scoop.x; z = world.scoop.z; lift = 2.5;
    }
    const c = z * W + x;
    // Full and waiting: hanging just above where the sand will stand.
    if (!turning && !world.scoop && !(landed && ms - landed.ms < 340) && world.held() > 0) {
      let hi = sand.top[c] + towerLayers(world.held());
      for (const [, y] of preview.kind === 'add' ? preview.cells : []) hi = Math.max(hi, y + 1);
      lift = hi - sand.top[c] + 2;
    }
    const [gx, gy] = screenOf(x + 0.5, ground ?? sand.top[c], z + 0.5);
    const by = Math.round(gy - lift * lh);
    // A dithered shadow on the sand under it while it is in the air.
    if (lift > 0.5) {
      const a = 1.4 * Math.SQRT2 * hw, b = a / 2;
      for (let yy = -Math.ceil(b); yy <= Math.ceil(b); yy++)
        for (let xx = -Math.ceil(a); xx <= Math.ceil(a); xx++) {
          const u = (xx + 0.5) / a, w = (yy + 0.5) / b;
          if (u * u + w * w <= 1 && !((gx + xx + gy + yy) & 1) && !(preview.kind === 'add' && height > 0)) put(gx + xx, gy + yy, 3);
        }
    }
    drawPail(put, gx, by, { hw, fill, wet, height, seed: 0 });
    // The grains flying in.
    for (let k = flying.length - 1; k >= 0; k--) {
      const f = flying[k];
      const q = (now - f.t0) / 260;
      if (q > 1) { flying.splice(k, 1); continue; }
      if (q < 0) continue;
      const [sx, sy] = screenOf(f.from[0] + 0.5, f.from[1] + 1, f.from[2] + 0.5);
      const ex = gx, ey = by - Math.round(4.6 * lh) + 1;
      const fx = Math.round(sx + (ex - sx) * q), fy = Math.round(sy + (ey - sy) * q - Math.sin(Math.PI * q) * 6 * lh);
      put(fx, fy, f.wet ? 1 : 0);
      put(fx, fy + 1, 3);
    }
  }
  const towerLayers = (n) => Math.ceil(n / 9);

  // ---- a frame ------------------------------------------------------------------------

  function draw(now) {
    if (!img) return;
    if (!backdrop) drawBackdrop();
    tone.set(backdrop.tone); near.set(backdrop.near); kind.set(backdrop.kind);
    drawPatch();
    finish(now);
    grains();
    ghosts(now);
    drawBucket(now);
    for (let i = 0; i < final.length; i++) out32[i] = WORD[final[i]];
    ctx.putImageData(img, 0, 0);
  }

  // A screen position to what is under it: the iso ray through that pixel,
  // walked through the grid. null when it is off the patch.
  function pick(clientX, clientY) {
    if (!img) return null;
    const r = canvas.getBoundingClientRect();
    const px = ((clientX - r.left) / r.width) * AW, py = ((clientY - r.top) / r.height) * AH;
    const y0 = H + 2;
    const a = (px - ox) / hw; // u - v
    const s = (py - oy + y0 * lh) / qh; // u + v, up at height y0
    const [x, z, dx, dz] = fromUVc((s + a) / 2, (s - a) / 2);
    return sand.raycast(x, y0, z, dx, -1, dz);
  }

  // Where a point on the beach is on screen, in CSS pixels from the canvas's corner.
  function project(x, y, z) {
    const [u, v] = toUVc(x, z);
    return { x: (ox + (u - v) * hw) * P, y: (oy + (u + v) * qh - y * lh) * P };
  }

  return {
    name: 'iso',
    resize,
    draw,
    pick,
    project,
    setPreview: (p) => {
      preview.cells = p ? p.cells : []; preview.kind = p ? p.kind : null; preview.ok = p ? p.ok : true; preview.tower = !!(p && p.tower);
    },
    // Where the bucket hangs when it is not busy: over the column the pointer is on.
    setPail: (x, z) => { pail.x = x; pail.z = z; },
    get artScale() { return P; },
  };
}
