// The palettes, read from palette.css so they live in one place. The view
// turns the ramps into a small table: one row per material, one column per
// step, light to dark. Every colour the canvas draws comes from this table.

export const PALETTES = ['29', 'kenney'];

// The ramps, in the order of their rows in the table. The shaders use these
// numbers, so the order is fixed here.
export const RAMPS = [
  'sky', 'dry', 'wet', 'packed', 'loose', 'floor', 'water', 'foam', 'outline',
  'back-dry', 'back-wet', 'back-sea', 'grass', 'rock',
  'brown', 'brown-muzzle', 'pink', 'pink-muzzle', 'honey', 'honey-muzzle', 'eye',
];
export const MAT = Object.fromEntries(RAMPS.map((n, i) => [n.replace(/-(\w)/g, (_, c) => c.toUpperCase()), i]));
export const STEPS = 8; // the table's width: no ramp is longer

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const colours = (s) => (s.match(/#[0-9a-f]{6}/gi) || []).map(hex);

export const activePalette = () => document.documentElement.dataset.palette || '29';

export function setPalette(name) {
  document.documentElement.dataset.palette = PALETTES.includes(name) ? name : '29';
  const u = new URL(location.href);
  u.searchParams.set('palette', document.documentElement.dataset.palette);
  history.replaceState(null, '', u);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue('--ui-bg').trim();
}

export function readPalette() {
  const cs = getComputedStyle(document.documentElement);
  const ramps = RAMPS.map((n) => {
    const r = colours(cs.getPropertyValue(`--r-${n}`));
    if (!r.length) throw new Error(`palette.css has no --r-${n}`);
    return r;
  });
  return {
    name: activePalette(),
    all: colours(cs.getPropertyValue('--all')),
    ramps,
    css: (v) => cs.getPropertyValue(v).trim(),
  };
}

// The table as RGBA bytes, STEPS wide and one row per ramp. A ramp shorter
// than STEPS repeats its last colour, so a step past the end is its darkest.
export function rampTable(pal) {
  const out = new Uint8Array(STEPS * pal.ramps.length * 4);
  pal.ramps.forEach((r, row) => {
    for (let s = 0; s < STEPS; s++) {
      const [R, G, B] = r[Math.min(s, r.length - 1)];
      out.set([R, G, B, 255], (row * STEPS + s) * 4);
    }
  });
  return out;
}
