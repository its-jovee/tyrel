// The isometric view: the beach drawn block by block on a 2D canvas, in the
// four tones. Reads the world, never writes it.
//
// Each voxel is a 2:1 isometric block drawn into a small art buffer, one
// canvas pixel per art pixel, which CSS scales up without smoothing. Faces
// are depth-tested by their distance along the view, so blocks can be drawn
// in any order. The beach past the edges of the sand grid is scenery: the
// same untouched beach and sea, drawn once per turn and cached, with a light
// stipple so you can see where your patch ends.
//
// After the blocks, one pass draws a dark outline wherever a face stands in
// front of something well behind it (silhouettes and the rims of steps),
// outlines packed sand, puts foam where water meets sand, and moves the
// lines on the water.

import { DRY, WET, LOOSE, PACKED, ROCK, hash3 } from './sand.js';
import { readPalette, paletteWords } from './palette.js';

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
  const TW = opts.tile || 4; // a block's width in art pixels
  const hw = TW / 2, qh = TW / 4, lh = TW / 2; // half width, quarter height, a layer's height
  const SUB = Math.max(2, TW / 2); // pattern cells across a face
  // A face is outlined where it stands in front of something at least this
  // much further back (in half-blocks along the view). Built sand is outlined
  // at every step, so a heap reads as a heap; the untouched beach only at a
  // drop of 2 blocks or more, or its gentle slope would be striped with
  // contour lines.
  const OUTLINE = opts.outline ?? 12;
  const OUTLINE_BUILT = opts.outlineBuilt ?? 6;
  const TILE_CSS = opts.tileCss ?? 9; // a block's width on screen, in CSS pixels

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

  let rot = 0; // quarter turns
  let AW = 0, AH = 0, P = 1, ox = 0, oy = 0;
  let ctx = null, img = null, out32 = null;
  let tone, near, kind, final;
  const caches = new Map();
  const preview = { cells: [], kind: null, ok: true };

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
    // Blocks big enough to aim at. The patch is a diamond wider than a phone,
    // so on a tall screen its far left and right corners fall off the sides;
    // the sea and the beach past the patch fill the rest.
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
    caches.clear();
    place();
  }

  function place() {
    const [UW, UD] = dims();
    const cu = UW / 2, cv = UD / 2;
    ox = Math.round(AW / 2 - (cu - cv) * hw);
    oy = Math.round(AH * (opts.centreY ?? 0.47) - (cu + cv) * qh + 8 * lh);
  }

  // ---- materials ---------------------------------------------------------------
  // Tone by material and face, plus a pattern from a fixed hash of where the
  // pixel lies on the block, so the speckles belong to the sand, not the screen.

  function shade(mat, face, x, y, z, sa, sb, sx, sy) {
    const h = hash3(x * 8 + sa, y * 8 + face * 3 + sb, z) & 255;
    switch (mat) {
      case DRY:
        if (face === TOP) return h < 18 ? 1 : 0;
        if (face === LEFT) return h < 34 ? 2 : 1;
        return h < 34 ? 3 : 2;
      case WET:
        if (face === TOP) return h < 80 ? 2 : h > 246 ? 0 : 1;
        if (face === LEFT) return h < 70 ? 3 : 2;
        return h < 40 ? 2 : 3;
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
  function block(u, v, y, mat, faces, x, z, k, away) {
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
        let t = shade(mat, f, x, y, z, p[2], p[3], sx, sy);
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
      // A thin film lets the sand show through: one pixel in four where it
      // is barely there, every other pixel where it is shallow.
      if (film ? (sx & 1) || (sy & 1) : shallow && (sx + sy) & 1) continue;
      const idx = sy * AW + sx;
      if (n2 < near[idx]) continue;
      near[idx] = n2;
      tone[idx] = t;
      kind[idx] = K_WATER | k;
    }
  }

  // ---- the scenery past the patch, cached ---------------------------------------

  const shore = sand.sea.shore, wetShore = 6;
  const sceneMat = (x, y, z) => (y < 5 || z < shore + wetShore ? WET : DRY);
  const sceneTop = (x, z) => (x >= 0 && z >= 0 && x < W && z < D ? sand.baseline[z * W + x] : sand.surfaceAt(x, z));

  function scenery(levelStep) {
    const key = `${rot}:${levelStep}`;
    if (caches.has(key)) return caches.get(key);
    tone.fill(3); near.fill(-32768); kind.fill(K_NONE);
    const level = levelStep / lh;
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
          if (faces) block(u, v, y, sceneMat(x, y, z), faces, x, z, K_SCENERY);
        }
        if (level > h + 0.02) waterTop(u, v, level, level - h, K_SCENERY);
      }
    }
    const c = { tone: tone.slice(), near: near.slice(), kind: kind.slice() };
    caches.set(key, c);
    if (caches.size > 24) caches.delete(caches.keys().next().value);
    return c;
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
        // The neighbours toward the viewer: if they stand higher, this top
        // lies on the far side of a slope, facing away from the light.
        const hb = hl, hc = hr;
        for (let y = y0; y < h; y++) {
          const t = type[b + y];
          if (!t) continue;
          const faces = (y === h - 1 ? 1 : 0) | (hl <= y ? 2 : 0) | (hr <= y ? 4 : 0);
          if (faces) block(u, v, y, t, faces, x, z, y >= base ? K_BUILT : 0, y === h - 1 && (hb > h || hc > h));
        }
        const w = water[c];
        if (w > wetMin) waterTop(u, v, h + w, w, 0);
      }
    }
  }

  // ---- on top: falling grains and the ghost of what a press will do -------------

  function put(sx, sy, t) {
    if (sx < 0 || sy < 0 || sx >= AW || sy >= AH) return;
    final[sy * AW + sx] = t;
  }

  function grains() {
    for (const p of sand.particles) {
      const [u, v] = toUVc(p.x, p.z);
      const sx = Math.round(ox + (u - v) * hw), sy = Math.round(oy + (u + v) * qh - p.y * lh);
      put(sx, sy - 1, 0);
      put(sx, sy, 3);
    }
  }

  // A rope along the edges of the patch, on the sand: dashes, with a post
  // every 8 blocks. Not across the water.
  function rope() {
    const { top, water } = sand;
    const edge = (x, z, ex, ez) => {
      const c = z * W + x;
      if (water[c] > 0.3) return;
      const y = top[c];
      for (let k = 0; k < 4; k++) {
        const fx = x + (ex > 0 ? 1 : ex < 0 ? 0 : (k + 0.5) / 4), fz = z + (ez > 0 ? 1 : ez < 0 ? 0 : (k + 0.5) / 4);
        const [u, v] = toUVc(fx, fz);
        const sx = Math.round(ox + (u - v) * hw), sy = Math.round(oy + (u + v) * qh - y * lh);
        if (sx < 0 || sy < 0 || sx >= AW || sy >= AH) continue;
        const idx = sy * AW + sx;
        // Hidden behind something nearer: leave it.
        const [uu, vv] = toUV(x, z);
        if (near[idx] > 2 * (uu + vv + y) + 2) continue;
        if ((k & 1) === 0) final[idx] = Math.max(final[idx], 2);
      }
      if (((ex ? z : x) & 7) === 0) {
        const [u, v] = toUVc(x + (ex > 0 ? 1 : 0), z + (ez > 0 ? 1 : 0));
        const sx = Math.round(ox + (u - v) * hw), sy = Math.round(oy + (u + v) * qh - y * lh);
        for (let d = 0; d < 3 * lh / 2; d++) put(sx, sy - d, 3);
      }
    };
    for (let x = 0; x < W; x++) { edge(x, 0, 0, -1); edge(x, D - 1, 0, 1); }
    for (let z = 0; z < D; z++) { edge(0, z, -1, 0); edge(W - 1, z, 1, 0); }
  }

  // A dithered ghost: half the pixels of each block, in the darkest tone for
  // sand to be taken or packed, and dark-and-light for sand to come.
  function ghosts(now) {
    const cells = preview.cells;
    if (!cells.length) return;
    const add = preview.kind === 'add';
    const faint = !preview.ok;
    const blink = ((now / 260) | 0) & 1;
    for (const [x, y, z] of cells) {
      const [u, v] = toUV(x, z);
      const ax = ox + (u - v) * hw, ay = oy + (u + v) * qh - (y + 1) * lh;
      for (let f = 0; f < 3; f++)
        for (const p of MASKS[f]) {
          const sx = ax + p[0], sy = ay + p[1];
          const odd = (sx + sy + blink) & 1;
          if (faint) { if ((sx & 1) || (sy & 1)) continue; put(sx, sy, 3); continue; }
          if (add) put(sx, sy, odd ? 3 : 0);
          else if (odd) put(sx, sy, 3);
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
        // Past the patch: a still backdrop, flat and a tone down, so your patch
        // is the lit stage. Waves, the tide and your tools happen on the patch.
        if (k & K_SCENERY) {
          if (kk === K_WATER) t = (sy + ((sx >> 4) & 1) * 3) % 9 === 0 && (sx + sy * 5) % 13 < 3 ? 2 : 3;
          else t = t === 0 ? 1 : t === 1 ? 2 : 3;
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
          const sandNear = (j, nj) => (kind[j] & 7) !== K_WATER && (kind[j] & 7) !== K_NONE && nj >= n - 1;
          if ((sy > 0 && sandNear(idx - AW, nU)) || (sx > 0 && sandNear(idx - 1, nL)) || (sx < AW - 1 && sandNear(idx + 1, nR)) || (sy < AH - 1 && sandNear(idx + AW, nD))) t = 0;
        } else {
          // Silhouettes and rims: something well behind this pixel is next to it.
          const far = n - (k & K_BUILT ? OUTLINE_BUILT : OUTLINE);
          if (nU < far || nL < far || nR < far || nD < far) t = 3;
          else if (kk === K_PACKED) {
            // Packed sand is outlined where it meets sand that is not packed.
            const loose = (j, nj) => (kind[j] & 7) !== K_PACKED && nj > n - OUTLINE;
            if ((sy > 0 && loose(idx - AW, nU)) || (sx > 0 && loose(idx - 1, nL)) || (sx < AW - 1 && loose(idx + 1, nR)) || (sy < AH - 1 && loose(idx + AW, nD))) t = 3;
          }
        }
        final[idx] = t;
      }
    }
  }

  // ---- a frame ------------------------------------------------------------------------

  function draw(now) {
    if (!img) return;
    const sc = scenery(Math.round(sand.sea.base * lh));
    tone.set(sc.tone); near.set(sc.near); kind.set(sc.kind);
    drawPatch();
    finish(now);
    rope();
    grains();
    ghosts(now);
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
    setPreview: (p) => { preview.cells = p ? p.cells : []; preview.kind = p ? p.kind : null; preview.ok = p ? p.ok : true; },
    turn: (dir) => { rot = (rot + dir + 4) % 4; place(); },
    get turns() { return rot; },
    get artScale() { return P; },
  };
}
