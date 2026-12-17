// Draws the beach from the world's state. Reads, never writes: nothing here
// can change what gets logged or scored. All art is drawn in code.
//
// The sand grid is painted one pixel per cell into a small canvas, then
// scaled up without smoothing, so every grain is a crisp square. The sky,
// the sun, the flag, the shells and the hand are drawn over it at screen
// resolution.

import { EMPTY, DRY, WET, LOOSE, PACKED, WATER, ROCK, THEIRS } from './sand.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const hex = (h) => (h[0] === '#' ? [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) : h.match(/\d+/g).map(Number));
export const mix = (a, b, t) => {
  const A = hex(a), B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * clamp01(t))).join(',')})`;
};

// Base colours per material, and how much the per-grain tint moves them.
const MATERIAL = {
  [DRY]: { rgb: [239, 217, 163], vary: 14, top: [250, 236, 196] },
  [WET]: { rgb: [196, 160, 106], vary: 12, top: [210, 176, 122] },
  [LOOSE]: { rgb: [168, 140, 98], vary: 10, top: [180, 152, 110] },
  [PACKED]: { rgb: [226, 192, 138], vary: 3, top: [240, 212, 162] }, // smoother, with faint layers
  [ROCK]: { rgb: [128, 104, 80], vary: 10, top: [140, 116, 90] },
  [THEIRS]: { rgb: [226, 223, 210], vary: 8, top: [244, 242, 233] },
};

export function createRenderer(canvas, world, opts = {}) {
  const ctx = canvas.getContext('2d');
  const sand = world.sand;
  const { cols, rows, type, meta } = sand;
  const pix = document.createElement('canvas');
  pix.width = cols; pix.height = rows;
  const pctx = pix.getContext('2d');
  const img = pctx.createImageData(cols, rows);
  const buf = new Uint32Array(img.data.buffer);

  let W = 0, H = 0, s = 1, gy = 0;
  const ripples = [];

  // Packed little-endian RGBA, for writing straight into the image buffer.
  const rgba = (r, g, b, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
  // [material][tint][shade]: shade 0 is the lit top grain, 1..8 deeper.
  const SHADES = 9;
  const table = new Uint32Array(8 * 8 * SHADES);
  for (const [t, m] of Object.entries(MATERIAL))
    for (let tint = 0; tint < 8; tint++)
      for (let sh = 0; sh < SHADES; sh++) {
        const v = (tint - 3.5) / 3.5 * m.vary;
        const base = sh === 0 ? m.top : m.rgb;
        const dark = sh === 0 ? 1 : 1 - 0.035 * (sh - 1);
        const [r, g, b] = base.map((c, k) => Math.max(0, Math.min(255, (c + v * (k === 2 ? 0.6 : 1)) * dark)));
        table[(+t * 8 + tint) * SHADES + sh] = rgba(r | 0, g | 0, b | 0);
      }
  const waterTop = rgba(214, 243, 244, 235);
  const waterAt = (depth) => {
    const d = Math.min(depth, 30) / 30;
    return rgba(Math.round(98 - 50 * d), Math.round(190 - 70 * d), Math.round(206 - 40 * d), Math.round(190 + 45 * d));
  };
  const WATER_SHADES = Array.from({ length: 31 }, (_, d) => waterAt(d));
  const GRAIN_COLOR = { [DRY]: table[(DRY * 8 + 4) * SHADES], [WET]: table[(WET * 8 + 4) * SHADES], [LOOSE]: table[(LOOSE * 8 + 4) * SHADES], [PACKED]: table[(PACKED * 8 + 4) * SHADES] };

  function resize() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    s = W / cols;
    // The untouched beach sits a little below the middle of the screen. The
    // deep ground runs off the bottom edge; the sky fills whatever is above.
    const surface = sand.baseline[Math.round(cols * 0.6)];
    gy = Math.max(H - rows * s, H * (opts.surfaceAt ?? 0.58) - surface * s);
  }

  const toScreen = (x, y) => ({ x: x * s, y: gy + y * s });
  function toCell(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return { x: (clientX - r.left) / s, y: (clientY - r.top - gy) / s };
  }

  // ---- the grid ----------------------------------------------------------------

  function paintGrid() {
    for (let x = 0; x < cols; x++) {
      let depth = -1; // sand cells below the surface in this column
      let wdepth = -1;
      for (let y = 0; y < rows; y++) {
        const i = y * cols + x;
        const t = type[i];
        if (t === EMPTY) { buf[i] = 0; depth = -1; wdepth = -1; continue; }
        if (t === WATER) {
          wdepth++;
          depth = -1;
          buf[i] = wdepth === 0 && (y === 0 || type[i - cols] === EMPTY) ? waterTop : WATER_SHADES[Math.min(wdepth, 30)];
          continue;
        }
        wdepth = -1;
        depth++;
        let shade = depth === 0 ? 0 : Math.min(SHADES - 1, 1 + (depth >> 2));
        if (t === PACKED && depth > 0 && y % 3 === 0) shade = Math.min(SHADES - 1, shade + 2); // patted layers
        buf[i] = table[(t * 8 + ((meta[i] >> 2) & 7)) * SHADES + shade];
      }
    }
    for (const p of sand.particles) {
      const ix = Math.floor(p.x), iy = Math.floor(p.y);
      if (ix >= 0 && ix < cols && iy >= 0 && iy < rows) buf[iy * cols + ix] = GRAIN_COLOR[p.t] || GRAIN_COLOR[DRY];
    }
    pctx.putImageData(img, 0, 0);
  }

  // ---- sky ---------------------------------------------------------------------

  function sky(day, dusk) {
    const horizon = gy + (sand.sea.base - 10) * s;
    const g = ctx.createLinearGradient(0, 0, 0, horizon);
    g.addColorStop(0, mix(mix('#7CC4E6', '#E99A6A', day * day), '#9A5A78', dusk));
    g.addColorStop(1, mix(mix('#E4F4F1', '#FFD39E', day), '#FFAA6A', dusk));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, horizon + 1);
    // The sun goes down over the sea, on the left.
    const sx = W * (0.78 - 0.58 * day);
    const sy = horizon * (0.16 + 0.66 * day + 0.3 * dusk);
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 110);
    glow.addColorStop(0, 'rgba(255,236,170,0.75)');
    glow.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 110, sy - 110, 220, 220);
    ctx.fillStyle = mix('#FFF6CF', '#FF9A55', day);
    ctx.beginPath(); ctx.arc(sx, sy, 18, 0, Math.PI * 2); ctx.fill();
    // The far sea, behind the beach.
    const g2 = ctx.createLinearGradient(0, horizon, 0, H);
    g2.addColorStop(0, mix(mix('#4AA3C2', '#6B78A6', day), '#5C5A8A', dusk));
    g2.addColorStop(1, mix('#8DD3D0', '#E6B49A', day * 0.8));
    ctx.fillStyle = g2;
    ctx.fillRect(0, horizon, W, H - horizon);
    ctx.fillStyle = `rgba(255,240,200,${0.18 + 0.3 * day})`;
    for (let k = 0; k < 6; k++) {
      const w = 14 + k * 10;
      ctx.fillRect(sx - w / 2, horizon + 3 + k * 5, w, 1.5);
    }
    // The beach behind the cut: a hole dug in the sand shows the far wall of
    // the hole, not the sea.
    ctx.fillStyle = mix('#9C7A52', '#7A5A4A', day * 0.6 + dusk * 0.3);
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x < cols; x++) ctx.lineTo(x * s, gy + (sand.baseline[x] + 1) * s);
    ctx.lineTo(W, gy + (sand.baseline[cols - 1] + 1) * s);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
  }

  // ---- things on the sand --------------------------------------------------------

  function flagStanding(x, y, now, color = '#E8553D', height = world.H.flagHeight) {
    const p = toScreen(x + 0.5, y + 1);
    const hgt = height * s;
    ctx.strokeStyle = '#7A5A3A'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - hgt); ctx.stroke();
    const wv = Math.sin(now / 260) * 2.5;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(p.x + 1, p.y - hgt);
    ctx.quadraticCurveTo(p.x + 11, p.y - hgt + 3 + wv, p.x + 22, p.y - hgt + 7 + wv);
    ctx.quadraticCurveTo(p.x + 10, p.y - hgt + 11 - wv, p.x + 1, p.y - hgt + 15);
    ctx.closePath(); ctx.fill();
  }

  function flagLying(x, y, now, pulse) {
    const p = toScreen(x + 0.5, y + 1);
    if (pulse) {
      const a = 0.5 + 0.5 * Math.sin(now / 420);
      ctx.strokeStyle = `rgba(232,85,61,${0.25 + 0.3 * a})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 4, 30 + a * 3, 11 + a * 2, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.save();
    ctx.translate(p.x - 22, p.y - 2);
    ctx.rotate(-0.06);
    ctx.strokeStyle = '#7A5A3A'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(44, 0); ctx.stroke();
    ctx.fillStyle = '#E8553D';
    ctx.beginPath(); ctx.moveTo(44, 0); ctx.lineTo(28, -3); ctx.lineTo(31, -16); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function shell(x, y) {
    const p = toScreen(x + 0.5, y + 1);
    ctx.fillStyle = '#F8D2C2'; ctx.strokeStyle = '#D99A86'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.arc(p.x, p.y, 8, Math.PI * 1.08, Math.PI * 1.92); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const a of [1.25, 1.5, 1.75]) {
      ctx.beginPath(); ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + Math.cos(Math.PI * a) * 7, p.y + Math.sin(Math.PI * a) * 7); ctx.stroke();
    }
  }

  function objects(now) {
    for (const o of world.objects) {
      if (o.kind === 'shell') shell(o.x, o.y);
      else if (o.state === 'standing' || o.state === 'held') flagStanding(o.x, o.y, now);
      else flagLying(o.x, o.y, now, opts.flagPulse ? opts.flagPulse() : false);
    }
  }

  // ---- the hand -----------------------------------------------------------------
  // A ring around the finger, wider than a fingertip so it shows round it.
  // Its arc fills as the hand fills.

  function ring(cx, cy, r, fill, color, width = 3) {
    ctx.lineWidth = width;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    if (fill > 0) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width + 2;
      ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fill); ctx.stroke();
    }
  }

  function hands(now) {
    const H = world.H;
    const R = Math.max(H.scoopRadius * s + 10, 40);
    for (const p of world.pointers.values()) {
      const q = toScreen(p.x, p.y);
      if (p.mode === 'scoop' || p.mode === 'carry') {
        const fill = world.held() / H.handful;
        const full = fill >= 0.999;
        ring(q.x, q.y, R + (full ? Math.sin(now / 90) * 1.5 : 0), fill, world.hand.wet > world.hand.dry ? '#9C7440' : '#E9C27A');
      } else if (p.mode === 'pending') {
        const k = clamp01((world.ms - p.t0) / H.holdMs);
        ctx.strokeStyle = `rgba(255,255,255,${0.5 * k})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(q.x, q.y, R * (0.7 + 0.3 * k), 0, Math.PI * 2); ctx.stroke();
      } else if (p.mode === 'push') {
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(H.pushRadius * s + 8, 30), 0, Math.PI * 2); ctx.stroke();
      } else if (p.mode === 'pinch') {
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(H.pinchRadius * s + 8, 30), 0, Math.PI * 2); ctx.stroke();
      }
    }
    const pn = world.pinch;
    if (pn) {
      const a = toScreen(pn.a.x, pn.a.y), b = toScreen(pn.b.x, pn.b.y);
      ctx.setLineDash([5, 6]);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function ripple(x, y, color = 'rgba(255,255,255,0.85)', size = 1) {
    const q = toScreen(x, y);
    ripples.push({ x: q.x, y: q.y, age: 0, color, size });
  }

  // ---- frame --------------------------------------------------------------------

  let lastNow = 0;
  function draw(now, scene = {}) {
    const dt = Math.min((now - lastNow) / 1000 || 0, 0.1);
    lastNow = now;
    const day = scene.day || 0, dusk = scene.dusk || 0;
    ctx.clearRect(0, 0, W, H);
    sky(day, dusk);
    paintGrid();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pix, 0, gy, cols * s, rows * s);
    if (opts.under) opts.under(ctx, api, now);
    objects(now);
    if (opts.over) opts.over(ctx, api, now);
    hands(now);
    for (let k = ripples.length - 1; k >= 0; k--) {
      const r = ripples[k];
      r.age += dt;
      if (r.age > 0.45) { ripples.splice(k, 1); continue; }
      ctx.globalAlpha = 1 - r.age / 0.45;
      ctx.strokeStyle = r.color; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(r.x, r.y, (10 + r.age * 70) * r.size, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Evening light over everything.
    if (day + dusk > 0) {
      ctx.fillStyle = `rgba(255,140,70,${0.1 * day + 0.1 * dusk})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (scene.sitting) {
      ctx.fillStyle = 'rgba(60,40,60,0.08)';
      ctx.fillRect(0, 0, W, H);
    }
  }

  const api = {
    resize, draw, toCell, toScreen, ripple, flagStanding,
    get scale() { return s; },
    get width() { return W; },
    get height() { return H; },
    get gridTop() { return gy; },
    snapshot: () => canvas.toDataURL('image/jpeg', 0.82),
  };
  return api;
}
