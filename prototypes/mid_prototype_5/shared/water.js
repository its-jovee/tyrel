// The wave is a puzzle you can check, not physics. Water fills the grid from
// the sea, one cell per step, for a fixed number of steps (the wave's reach).
// Sand blocks, rocks and dunes stop it. The teddy stays dry if the water
// can't reach it in time. So every beach is deterministic and readable, and
// the solver can prove things about it.
//
// No DOM and no three.js: the game, the solver, the bots and the tests all
// run this, headless.
//
// A beach is a list of rows, back of the beach first, the sea last:
//   ~ sea: where the water starts
//   . sand: you can build here
//   g sand on the lesson's guide line (beach 1 only)
//   s the teddy's spot: sand you can't build on, but can decorate
//   T the teddy
//   d dune: water can't climb it, and you can decorate it
//   # rock: water can't pass, nothing goes on it
//   ^ the high dunes behind the beach: scenery

export const SEA = 0, SAND = 1, SPOT = 2, TEDDY = 3, DUNE = 4, ROCK = 5, HIGH = 6;
const CHARS = { '~': SEA, '.': SAND, g: SAND, s: SPOT, T: TEDDY, d: DUNE, '#': ROCK, '^': HIGH };

export function parseBeach(rows) {
  const h = rows.length, w = rows[0].length;
  const kind = new Uint8Array(w * h);
  const guide = [];
  let teddy = -1;
  rows.forEach((row, r) => {
    if (row.length !== w) throw new Error(`row ${r} is ${row.length} wide, not ${w}`);
    [...row].forEach((ch, x) => {
      const k = CHARS[ch];
      if (k === undefined) throw new Error(`unknown cell '${ch}' at ${x},${r}`);
      const i = r * w + x;
      kind[i] = k;
      if (ch === 'g') guide.push(i);
      if (k === TEDDY) teddy = i;
    });
  });
  if (teddy < 0) throw new Error('a beach needs a teddy');
  return { w, h, kind, teddy, guide };
}

export const passable = (k) => k === SAND || k === SPOT || k === TEDDY;
export const buildable = (beach, i) => beach.kind[i] === SAND;
export const decorable = (beach, i) => beach.kind[i] === SPOT || beach.kind[i] === DUNE;
export const xy = (beach, i) => [i % beach.w, Math.floor(i / beach.w)];

// The four neighbours, in a fixed order so every run picks the same path.
export function neighbours(beach, i) {
  const { w, h } = beach;
  const x = i % w, r = (i - x) / w;
  const out = [];
  if (r > 0) out.push(i - w); // up the beach first
  if (x > 0) out.push(i - 1);
  if (x < w - 1) out.push(i + 1);
  if (r < h - 1) out.push(i + w);
  return out;
}

// Fill from the sea. dist[i] is the step the water reaches cell i on, or -1
// if it doesn't within the reach. blocks is a Set (or array) of cell indexes.
export function flood(beach, blocks, reach) {
  const n = beach.w * beach.h;
  const blocked = new Uint8Array(n);
  for (const b of blocks) blocked[b] = 1;
  const dist = new Int16Array(n).fill(-1);
  const from = new Int16Array(n).fill(-1);
  const queue = [];
  for (let i = 0; i < n; i++) if (beach.kind[i] === SEA) { dist[i] = 0; queue.push(i); }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q];
    if (dist[i] >= reach) continue;
    for (const j of neighbours(beach, i)) {
      if (dist[j] !== -1 || blocked[j] || !passable(beach.kind[j])) continue;
      dist[j] = dist[i] + 1;
      from[j] = i;
      queue.push(j);
    }
  }
  const held = dist[beach.teddy] === -1;
  let steps = 0;
  for (let i = 0; i < n; i++) if (dist[i] > steps) steps = dist[i];
  const path = [];
  if (!held) for (let i = beach.teddy; i !== -1; i = from[i]) path.unshift(i);
  return { dist, held, steps, path, breach: held ? -1 : breachCell(beach, path, blocked, dist) };
}

// Where the water got through, to show the player and to log: the last cell
// on its way to the teddy that touches one of their blocks (it slipped past
// the wall there). With no block on the way, the cell where it reached the
// teddy's spot.
function breachCell(beach, path, blocked, dist) {
  const { w } = beach;
  let best = -1;
  for (const i of path) {
    const x = i % w;
    for (const d of [-w, w, -1, 1, -w - 1, -w + 1, w - 1, w + 1]) {
      const j = i + d, jx = j % w;
      if (j < 0 || j >= blocked.length || Math.abs(jx - x) > 1) continue;
      if (blocked[j] && (best === -1 || dist[i] > dist[best])) best = i;
    }
  }
  if (best !== -1) return best;
  const enter = path.find((i) => beach.kind[i] === SPOT || beach.kind[i] === TEDDY);
  return enter ?? path[path.length - 1];
}

// The cells an empty beach's wave wets: the dark band of wet sand that shows
// the player how far the water comes.
export function reachBand(beach, reach) {
  return flood(beach, [], reach).dist;
}
