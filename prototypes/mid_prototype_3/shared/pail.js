// The bucket, drawn as a small solid in the same isometric projection as the
// beach: a cone wider at the rim, lit from the left, with a lip, a rib and a
// handle. Seen from above, you look into it and see the sand rise as it fills.
// Turned over, you see its bottom. Four tones only, and a dark outline.
//
// drawPail(put, cx, by, o) draws into a pixel sink, put(x, y, tone), with
// (cx, by) the art pixel at the middle of the bucket's lowest end:
//   o.hw      a block's half width in art pixels (the view's scale)
//   o.fill    how full, 0 to 1
//   o.wet     whether the sand in it is mostly wet
//   o.height  -1 to 1: 1 upright, -1 upside down, between is the flip
//   o.seed    keeps the sand's speckle still while the bucket moves

const RIM = 1.6; // radius at the rim, in blocks: a 3 x 3 tower's width
const BASE = 1.15; // radius at the bottom
const TALL = 4.6; // height, in layers

export function pailSize(hw) {
  const a = RIM * Math.SQRT2 * hw;
  return { a, b: a / 2, h: TALL * hw };
}

export function drawPail(put, cx, by, o) {
  const s = o.hw / 4;
  const flip = o.height < 0;
  const k = Math.max(0.08, Math.abs(o.height));
  const Hb = TALL * 4 * s * k; // a layer is hw art pixels tall
  const at = RIM * Math.SQRT2 * 4 * s, ab = BASE * Math.SQRT2 * 4 * s;
  // Radius at height h (0 at the lowest edge on screen).
  const rad = (h) => (flip ? at + (ab - at) * (h / Hb) : ab + (at - ab) * (h / Hb));
  const W = Math.ceil(at) + 2, Htop = Math.ceil(Hb + at / 2 + 10 * s) + 2, Hbot = Math.ceil(at / 2) + 2;
  const w = 2 * W + 1, hgt = Htop + Hbot + 1;
  // A small canvas of its own: tone per pixel, -1 for nothing.
  const px = new Int8Array(w * hgt).fill(-1);
  const set = (x, y, t) => { const X = x + W, Y = y + Htop; if (X >= 0 && Y >= 0 && X < w && Y < hgt) px[Y * w + X] = t; };
  const get = (x, y) => { const X = x + W, Y = y + Htop; return X >= 0 && Y >= 0 && X < w && Y < hgt ? px[Y * w + X] : -1; };

  // The body: for each column, the front of the cone from bottom to top.
  for (let dx = -W; dx <= W; dx++) {
    const X = dx + 0.5;
    for (let h = 0; h <= Hb; h += 0.25) {
      const a = rad(h);
      if (Math.abs(X) > a) continue;
      const nx = X / a;
      const y = Math.round(-h + (a / 2) * Math.sqrt(1 - nx * nx));
      // Lit from the left: lightest on the left, darkest on the right.
      let t = nx < -0.45 ? 0 : nx < 0.3 ? 1 : nx < 0.8 ? 2 : 3;
      const fromRim = flip ? h : Hb - h;
      if (fromRim < 2.2 * s) t = Math.max(0, t - 1); // the lip
      else if (Math.abs(fromRim - Hb * 0.42) < 0.9 * s) t = Math.min(3, t + 1); // a rib
      set(dx, y, t);
    }
  }

  const topY = -Hb; // the ellipse at the top of the body, on screen
  const aT = rad(Hb), bT = aT / 2;
  const inEllipse = (x, y, cy, a, b) => { const u = (x + 0.5) / a, v = (y + 0.5 - cy) / b; return u * u + v * v <= 1; };
  if (!flip) {
    // Looking in: the back wall inside, dark, and the sand at its level.
    const ai = aT - 1.2 * s, bi = ai / 2;
    const fill = Math.max(0, Math.min(1, o.fill || 0));
    const hs = 1.5 * s + fill * (Hb - 2.5 * s); // the sand's height in the bucket
    const as = rad(hs) - 1.2 * s, bs = as / 2;
    for (let y = Math.floor(topY - bT) - 1; y <= Math.ceil(topY + bT) + 1; y++)
      for (let x = -W; x <= W; x++) {
        if (!inEllipse(x, y, topY, ai, bi)) continue;
        let t = y < topY ? 2 : 3; // lit back wall above the middle, shadow below
        if (fill > 0 && inEllipse(x, y, -hs, as, bs)) {
          const sp = ((x * 7 + y * 13 + (o.seed || 0)) & 15) === 0 || ((x * 5 + y * 3 + (o.seed || 0)) & 31) === 3;
          t = o.wet ? (sp ? 2 : 1) : (sp ? 1 : 0);
        }
        set(x, y, t);
      }
    // The rim: a light lip at the front, a dark edge at the back.
    for (let x = -W; x <= W; x++)
      for (let y = Math.floor(topY - bT) - 1; y <= Math.ceil(topY + bT) + 1; y++) {
        if (!inEllipse(x, y, topY, aT, bT) || inEllipse(x, y, topY, ai, bi)) continue;
        set(x, y, y > topY ? 0 : 1);
      }
    // A full bucket is heaped a little above the rim.
    if (fill >= 0.999) {
      const am = ai * 0.75, rise = 2.5 * s;
      for (let x = Math.floor(-am); x <= Math.ceil(am); x++) {
        const u = (x + 0.5) / am;
        if (Math.abs(u) > 1) continue;
        const top = Math.round(topY - rise * Math.sqrt(1 - u * u));
        for (let y = top; y <= topY; y++) {
          const sp = ((x * 7 + y * 13 + (o.seed || 0)) & 15) === 0;
          set(x, y, o.wet ? (sp ? 2 : 1) : (sp ? 1 : 0));
        }
      }
    }
  } else {
    // Upside down: its bottom, a flat disc.
    for (let y = Math.floor(topY - bT) - 1; y <= Math.ceil(topY + bT) + 1; y++)
      for (let x = -W; x <= W; x++) if (inEllipse(x, y, topY, aT, bT)) set(x, y, inEllipse(x, y, topY, aT - 1.5 * s, bT - 0.75 * s) ? 1 : 2);
  }

  // A dark outline around everything drawn so far.
  const out = [];
  for (let y = -Htop; y <= Hbot; y++)
    for (let x = -W; x <= W; x++) {
      if (get(x, y) >= 0) continue;
      if (get(x - 1, y) >= 0 || get(x + 1, y) >= 0 || get(x, y - 1) >= 0 || get(x, y + 1) >= 0) out.push(x, y);
    }
  for (let q = 0; q < out.length; q += 2) set(out[q], out[q + 1], 3);

  // The handle: a wire arching over the top, from one side of the rim to the other.
  if (!flip && k > 0.6) {
    const ah = aT - 0.5, rise = 9 * s;
    let py = null;
    for (let x = Math.floor(-ah); x <= Math.ceil(ah); x++) {
      const u = (x + 0.5) / ah;
      if (Math.abs(u) > 1) continue;
      const y = Math.round(topY - rise * Math.sqrt(1 - u * u));
      const from = py == null ? y : py;
      for (let yy = Math.min(from, y); yy <= Math.max(from, y); yy++) set(x, yy, 3);
      py = y;
    }
  }

  for (let y = -Htop; y <= Hbot; y++)
    for (let x = -W; x <= W; x++) {
      const t = get(x, y);
      if (t >= 0) put(cx + x, by + y, t);
    }
}
