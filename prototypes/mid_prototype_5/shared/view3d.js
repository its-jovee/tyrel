// The beach in 3D: the grid as voxel cells, seen from the sea, rendered
// small and scaled up without smoothing. No lighting: every face takes a
// step of its material's ramp by which way it faces the sun, so every pixel
// is a colour of the 29 (palette.css).
//
// Reads the game, never writes it. Each frame it compares the game's state
// with what it has drawn (blocks, footprints, decorations) and animates the
// difference. The wave is drawn from the result the game fixed when it was
// sent: cells fill in the order of their step, the edge in foam.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TEDDY_PARTS, partVoxels, posture } from './teddy.js';
import { SEA, SAND, SPOT, TEDDY, DUNE, ROCK, HIGH } from './water.js';
import { WAVE, INTRO_MS, TIDE_MS } from './game.js';

// ---- colours ------------------------------------------------------------------------

const RAMP = {
  dry: ['#F2F0E5', '#E5CEB4', '#D3A068'],
  wet: ['#E5CEB4', '#D3A068', '#A77B5B'],
  backDry: ['#E5CEB4', '#D3A068', '#A77B5B'],
  dune: ['#E5CEB4', '#D3A068', '#A77B5B'],
  packed: ['#D3A068', '#A77B5B', '#80493A'],
  castle: ['#D3A068', '#A77B5B', '#80493A'],
  rock: ['#B8B5B9', '#868188', '#646365'],
  rockDark: ['#868188', '#646365', '#45444F'],
  grass: ['#8AB060', '#567B79', '#4E584A'],
  sea: ['#4B80CA', '#43436A', '#3A3858'],
  shallow: ['#68C2D3', '#4B80CA', '#43436A'],
  film: ['#A2DCC7', '#68C2D3', '#4B80CA'],
  foam: ['#F2F0E5', '#A2DCC7', '#68C2D3'],
  wood: ['#A77B5B', '#80493A', '#4B4158'],
  glass: ['#F2F0E5', '#B8B5B9', '#868188'],
  hourSand: ['#EDE19E', '#D3A068', '#A77B5B'],
  ink: ['#352B42', '#352B42', '#212123'],
  line: ['#A77B5B', '#A77B5B', '#80493A'],
  guide: ['#80493A', '#80493A', '#4B4158'],
  mark: ['#EDE19E', '#D3A068', '#A77B5B'],
  white: ['#F2F0E5', '#E5CEB4', '#B8B5B9'],
  red: ['#B45252', '#80493A', '#6A536E'],
  lime: ['#C2D368', '#8AB060', '#567B79'],
  pink: ['#EDC8C4', '#CF8ACB', '#6A536E'],
  coral: ['#D3A068', '#B45252', '#80493A'],
  blue: ['#68C2D3', '#4B80CA', '#43436A'],
  pole: ['#646365', '#45444F', '#212123'],
  eye: ['#212123', '#212123', '#212123'],
};
// One teddy per beach, so the five postcards are five friends.
const TEDDIES = [
  { body: ['#D3A068', '#A77B5B', '#80493A'], muzzle: ['#F2F0E5', '#E5CEB4', '#D3A068'] }, // honey
  { body: ['#A77B5B', '#80493A', '#4B4158'], muzzle: ['#E5CEB4', '#D3A068', '#A77B5B'] }, // brown
  { body: ['#EDC8C4', '#CF8ACB', '#6A536E'], muzzle: ['#F2F0E5', '#EDC8C4', '#CF8ACB'] }, // pink
  { body: ['#A2DCC7', '#68C2D3', '#4B80CA'], muzzle: ['#F2F0E5', '#A2DCC7', '#68C2D3'] }, // mint
  { body: ['#EDE19E', '#D3A068', '#A77B5B'], muzzle: ['#F2F0E5', '#EDE19E', '#D3A068'] }, // lemon
];

const COL = new Map();
const col = (h) => { if (!COL.has(h)) COL.set(h, new THREE.Color(h)); return COL.get(h); };

// The sun: from the sea's side and from the left, so the fronts are lit and
// the right-hand sides are in shade.
const SUN = new THREE.Vector3(-0.4, 0.8, 0.45).normalize();

// Paint a geometry flat: each face takes a step of the ramp by its angle to
// the sun. Returns a non-indexed geometry with position, normal and colour.
function paint(geo, ramp, stepOf) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g.attributes.uv) g.deleteAttribute('uv');
  g.computeVertexNormals();
  const n = g.attributes.normal;
  const c = new Float32Array(n.count * 3);
  const v = new THREE.Vector3();
  for (let f = 0; f < n.count; f += 3) {
    v.set(n.getX(f), n.getY(f), n.getZ(f));
    const d = v.dot(SUN);
    const step = stepOf ? stepOf(f / 3, v, d) : d > 0.72 ? 0 : d > 0.2 ? 1 : 2;
    const k = col(ramp[Math.min(step, ramp.length - 1)]);
    for (let j = 0; j < 3; j++) c.set([k.r, k.g, k.b], (f + j) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
const box = (w, h, d, x, y, z, ramp) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), ramp);
const MAT = new THREE.MeshBasicMaterial({ vertexColors: true });
const mesh = (geos) => new THREE.Mesh(Array.isArray(geos) ? mergeGeometries(geos) : geos, MAT);

const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const easeOut = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 - (1 - u) ** 3);
const pop = (u) => (u >= 1 ? 1 : u <= 0 ? 0.01 : 1 + Math.sin(u * Math.PI) * 0.25 * (1 - u) + (easeOut(u) - 1));
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

const TOP = { [SAND]: 0, [SPOT]: 0, [TEDDY]: 0, [SEA]: -0.24, [DUNE]: 0.42, [ROCK]: 0.8, [HIGH]: 0.95 };

// ---- the view ------------------------------------------------------------------------

export function createView(canvas, { pixel = 2 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setClearColor(col('#A2DCC7'));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const world = new THREE.Group(); // slides in and out between beaches
  scene.add(world);
  let W = 1, H = 1;
  let insets = { top: 120, bottom: 170, side: 12 };
  const ELEV = (56 * Math.PI) / 180, YAW = (12 * Math.PI) / 180;

  let L = null; // the drawn level
  const raycaster = new THREE.Raycaster();

  function resize() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    renderer.setPixelRatio(1 / pixel);
    renderer.setSize(W, H, false);
    fit();
  }

  // The closest camera that shows the whole grid between the top bar and the
  // bottom bar, looking up the beach from the sea.
  function fit() {
    const w = L ? L.w : 9, h = L ? L.h : 10;
    const dir = new THREE.Vector3(Math.sin(YAW) * Math.cos(ELEV), Math.sin(ELEV), Math.cos(YAW) * Math.cos(ELEV));
    camera.position.copy(dir.clone().multiplyScalar(60));
    camera.up.set(0, 1, 0);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const inv = camera.matrixWorldInverse;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const cx of [-w / 2, w / 2]) for (const cz of [-h / 2 - 0.4, h / 2 - 0.3]) for (const cy of [0, 1.1]) {
      const p = new THREE.Vector3(cx, cy, cz).applyMatrix4(inv);
      x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
    }
    const rw = W - insets.side * 2, rh = Math.max(120, H - insets.top - insets.bottom);
    const s = Math.max((x1 - x0) / rw, (y1 - y0) / rh);
    const rx = W / 2, ry = insets.top + rh / 2;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    camera.left = cx - rx * s; camera.right = camera.left + W * s;
    camera.top = cy + ry * s; camera.bottom = camera.top - H * s;
    camera.updateProjectionMatrix();
  }

  const pos = (i) => { const x = i % L.w, r = Math.floor(i / L.w); return new THREE.Vector3(x - (L.w - 1) / 2, 0, r - (L.h - 1) / 2); };

  // ---- building a beach --------------------------------------------------------

  function buildLevel(lv) {
    if (L) { world.remove(L.group); L.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
    const { beach } = lv;
    const group = new THREE.Group();
    L = {
      id: lv.def.id, w: beach.w, h: beach.h, beach, lv, group,
      blocks: new Map(), prints: new Map(), decor: new Map(), water: [], picks: [],
      waveDrawn: null, recede: null, breach: null, trail: null, wetAt: null, lookAt: -1e9, cheerAt: null,
      sparks: [], guide: [], zone: [], hover: null,
    };
    world.add(group);

    // Terrain, merged: the grid's cells and a border of backdrop round them.
    const geos = [];
    const band = lv.empty.dist;
    for (let r = -3; r < beach.h + 6; r++) for (let x = -3; x < beach.w + 3; x++) {
      const inside = x >= 0 && x < beach.w && r >= 0 && r < beach.h;
      const i = r * beach.w + x;
      let kind;
      if (inside) kind = beach.kind[i];
      else if (r >= beach.h - 1 || (r >= 0 && r < beach.h && (x < 0 ? beach.kind[r * beach.w] : beach.kind[r * beach.w + beach.w - 1]) === SEA)) kind = SEA;
      else if (r < 0) kind = HIGH;
      else kind = (x < 0 ? beach.kind[r * beach.w] : beach.kind[r * beach.w + beach.w - 1]) === ROCK ? ROCK : HIGH;
      const X = x - (beach.w - 1) / 2, Z = r - (beach.h - 1) / 2;
      const top = TOP[kind] + (kind === HIGH ? (r < 0 ? -r * 0.25 : 0) + hash(x, r) * 0.25 : 0);
      const back = !inside;
      if (kind === SEA) {
        geos.push(box(1, 0.3, 1, X, top - 0.15, Z, r > beach.h + 1 || back ? RAMP.sea : RAMP.shallow));
        if (r >= beach.h && hash(x, r) > 0.72) geos.push(box(0.5, 0.02, 0.08, X + (hash(r, x) - 0.5) * 0.4, top + 0.01, Z, RAMP.foam));
        continue;
      }
      if (kind === SAND || kind === SPOT || kind === TEDDY) {
        const wet = band[i] >= 0 && kind === SAND;
        const ramp = wet ? RAMP.wet : RAMP.dry;
        geos.push(box(1, 0.6, 1, X, -0.31, Z, [ramp[1], ramp[1], ramp[2]]));
        geos.push(box(0.93, 0.02, 0.93, X, 0, Z, [ramp[0], ramp[0], ramp[1]]));
        // A pick box per cell: what a touch lands on.
        const pick = new THREE.Mesh(new THREE.BoxGeometry(1, 0.6, 1).translate(X, -0.28, Z), MAT);
        pick.visible = false; pick.userData.cell = i; L.picks.push(pick); group.add(pick);
        continue;
      }
      if (kind === ROCK) {
        const rr = back ? RAMP.rockDark : RAMP.rock;
        geos.push(box(1, top + 0.6, 1, X, (top - 0.6) / 2, Z, rr));
        geos.push(box(0.62, 0.28, 0.58, X + (hash(x, r) - 0.5) * 0.25, top + 0.14, Z + 0.05, rr));
      } else {
        const rr = back ? RAMP.backDry : RAMP.dune;
        geos.push(box(1, top + 0.6, 1, X, (top - 0.6) / 2, Z, rr));
        if (hash(x + 3, r) > 0.55) geos.push(box(0.14, 0.22, 0.14, X - 0.2, top + 0.11, Z + 0.1, RAMP.grass), box(0.12, 0.3, 0.12, X + 0.05, top + 0.15, Z - 0.1, RAMP.grass));
      }
      if (inside) {
        const pick = new THREE.Mesh(new THREE.BoxGeometry(1, top + 0.6, 1).translate(X, (top - 0.6) / 2, Z), MAT);
        pick.visible = false; pick.userData.cell = i; L.picks.push(pick); group.add(pick);
      }
    }
    group.add(mesh(geos));

    // The sea's edge: a foam line that breathes.
    const foam = [];
    for (let r = 0; r < beach.h; r++) for (let x = 0; x < beach.w; x++) {
      const i = r * beach.w + x;
      if (beach.kind[i] !== SEA) continue;
      const up = r > 0 ? beach.kind[i - beach.w] : SEA;
      if (up !== SEA && up !== ROCK && up !== HIGH) {
        const p = pos(i);
        foam.push(box(1, 0.06, 0.22, p.x, -0.06, p.z - 0.4, RAMP.foam));
      }
    }
    if (foam.length) { L.foam = mesh(foam); group.add(L.foam); }

    // The dotted line on the lesson.
    for (const g of beach.guide) {
      const m = outline(0.74, RAMP.guide, true);
      m.position.copy(pos(g)).setY(0.02);
      group.add(m); L.guide.push({ cell: g, m });
    }

    // Where decorations go, shown while the tray is open.
    for (let i = 0; i < beach.w * beach.h; i++) {
      if ((beach.kind[i] === SPOT || beach.kind[i] === DUNE)) {
        const m = outline(0.8, RAMP.line, true, 0.05);
        m.position.copy(pos(i)).setY(TOP[beach.kind[i]] + 0.02);
        m.visible = false; group.add(m); L.zone.push(m);
      }
    }

    // The teddy.
    L.teddy = buildTeddy(TEDDIES[(lv.def.id - 1) % TEDDIES.length]);
    L.teddy.root.position.copy(pos(beach.teddy));
    L.teddy.root.userData.cell = beach.teddy;
    group.add(L.teddy.root);

    // The hourglass, on the dune to the teddy's right.
    if (lv.timed) {
      L.hour = buildHourglass();
      const hx = (beach.teddy % beach.w) + 2;
      L.hour.root.position.set(hx - (beach.w - 1) / 2, TOP[HIGH] + 0.1, -(beach.h - 1) / 2 + 0.15);
      L.hour.root.scale.setScalar(1.45);
      group.add(L.hour.root);
    }

    // The breach marker and the hover outline, reused.
    L.breachMark = new THREE.Group();
    L.breachMark.add(outline(1.04, RAMP.mark, false, 0.16), outline(0.7, RAMP.white, true, 0.08));
    L.breachMark.visible = false; group.add(L.breachMark);
    L.hoverMark = outline(0.96, RAMP.ink, false, 0.06);
    L.hoverMark.visible = false; group.add(L.hoverMark);

    // The tide: a sheet of water that rises over the beach as it ends.
    L.tide = mesh(box(beach.w + 6, 0.1, beach.h + 9, 0, 0, 1.5, RAMP.shallow));
    L.tide.visible = false; group.add(L.tide);
    fit();
  }

  // A square outline, solid or dashed, as thin bars on the sand.
  function outline(size, ramp, dashed, t = 0.07) {
    const geos = [];
    const h = size / 2;
    const seg = dashed ? [[-h, -h / 3], [h / 3, h]] : [[-h, h]];
    for (const [a, b] of seg) {
      const len = b - a, mid = (a + b) / 2;
      geos.push(box(len, 0.02, t, mid, 0, -h, ramp), box(len, 0.02, t, mid, 0, h, ramp));
      geos.push(box(t, 0.02, len, -h, 0, mid, ramp), box(t, 0.02, len, h, 0, mid, ramp));
    }
    return mesh(geos);
  }

  function buildTeddy(colours) {
    const S = 0.17; // a half-block voxel of teddy.js, in cells
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);
    root.rotation.y = Math.PI; // teddy.js faces -z; our sea is +z
    const parts = {};
    for (const part of TEDDY_PARTS) {
      const pivot = new THREE.Group();
      const [px, py, pz] = part.pivot;
      pivot.position.set(px * S, py * S, pz * S);
      const geos = [];
      for (const [k, m] of partVoxels(part)) {
        const [x, y, z] = k.split(',').map(Number);
        const ramp = m === 'eye' ? RAMP.eye : m === 'muzzle' ? colours.muzzle : colours.body;
        geos.push(box(S, S, S, (x + 0.5 - px) * S, (y + 0.5 - py) * S, (z + 0.5 - pz) * S, ramp));
      }
      pivot.add(mesh(geos));
      parts[part.name] = pivot;
    }
    for (const part of TEDDY_PARTS) (part.parent ? parts[part.parent] : body).add(parts[part.name]);
    root.position.y = 0.01;
    return { root, body, parts };
  }

  function buildHourglass() {
    const root = new THREE.Group();
    const inner = new THREE.Group();
    root.add(inner);
    inner.add(mesh([
      box(0.6, 0.08, 0.6, 0, 0.04, 0, RAMP.wood), box(0.6, 0.08, 0.6, 0, 0.96, 0, RAMP.wood),
      box(0.07, 0.86, 0.07, -0.24, 0.5, -0.24, RAMP.wood), box(0.07, 0.86, 0.07, 0.24, 0.5, 0.24, RAMP.wood),
      box(0.07, 0.86, 0.07, 0.24, 0.5, -0.24, RAMP.wood), box(0.07, 0.86, 0.07, -0.24, 0.5, 0.24, RAMP.wood),
      // The glass, as its rims: solid glass would hide the sand.
      box(0.38, 0.04, 0.38, 0, 0.1, 0, RAMP.glass), box(0.38, 0.04, 0.38, 0, 0.9, 0, RAMP.glass),
      box(0.12, 0.1, 0.12, 0, 0.5, 0, RAMP.glass),
    ]));
    const topSand = mesh(box(0.3, 1, 0.3, 0, 0.5, 0, RAMP.hourSand));
    const botSand = mesh(box(0.3, 1, 0.3, 0, 0.5, 0, RAMP.hourSand));
    const stream = mesh(box(0.04, 0.3, 0.04, 0, 0.35, 0, RAMP.hourSand));
    topSand.position.y = 0.6; botSand.position.y = 0.11;
    inner.add(topSand, botSand, stream);
    return { root, inner, topSand, botSand, stream };
  }

  // ---- decorations --------------------------------------------------------------

  function piece(item, level, cellKind) {
    const g = new THREE.Group();
    const s = Math.pow(0.88, level);
    let h = 0;
    if (item === 'tower') {
      g.add(mesh([
        box(0.6 * s, 0.4, 0.6 * s, 0, 0.2, 0, RAMP.castle),
        ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => box(0.15 * s, 0.14, 0.15 * s, a * 0.22 * s, 0.47, b * 0.22 * s, RAMP.castle)),
        box(0.12, 0.16, 0.02, 0, 0.18, 0.3 * s + 0.005, RAMP.ink),
      ]));
      h = 0.4;
    } else if (item === 'turret') {
      g.add(mesh(paint(new THREE.ConeGeometry(0.34 * s, 0.55, 4, 1).rotateY(Math.PI / 4).translate(0, 0.275, 0), RAMP.castle)));
      h = 0.55;
    } else if (item === 'flag') {
      g.add(mesh([box(0.04, 0.62, 0.04, 0, 0.31, 0, RAMP.pole)]));
      const f = new THREE.Group();
      f.position.set(0, 0.58, 0);
      f.add(mesh([box(0.3, 0.18, 0.03, 0.15, -0.06, 0, RAMP.lime), box(0.08, 0.06, 0.035, 0.12, -0.06, 0, RAMP.white)]));
      g.add(f);
      g.userData.flag = f;
      h = 0.6;
    } else if (item === 'shell') {
      const geos = [];
      for (let k = -2; k <= 2; k++) geos.push(paint(new THREE.BoxGeometry(0.07, 0.05, 0.3).translate(0, 0.03, 0.12).rotateY(k * 0.32), k % 2 ? RAMP.pink : RAMP.white));
      g.add(mesh(geos));
      g.rotation.y = 0.5;
    } else if (item === 'star') {
      const geos = [];
      for (let k = 0; k < 5; k++) geos.push(paint(new THREE.BoxGeometry(0.08, 0.05, 0.26).translate(0, 0.03, 0.12).rotateY((k * 2 * Math.PI) / 5), RAMP.coral));
      g.add(mesh(geos));
    } else if (item === 'umbrella') {
      g.add(mesh([box(0.04, 0.9, 0.04, 0, 0.45, 0, RAMP.white)]));
      g.add(mesh(paint(new THREE.ConeGeometry(0.5, 0.26, 8, 1, true).translate(0, 0.94, 0), RAMP.red, (f, n, d) => {
        const seg = Math.floor(Math.atan2(n.z, n.x) / (Math.PI / 4) + 8) % 2;
        return seg ? 0 : d > 0.4 ? 0 : 1;
      })));
      // Stripes need two ramps: repaint every other segment white.
      const cone = g.children[1].geometry;
      const n = cone.attributes.normal, c = cone.attributes.color;
      for (let f = 0; f < n.count; f += 3) {
        const seg = (Math.floor((Math.atan2(n.getZ(f), n.getX(f)) + Math.PI) / (Math.PI / 4)) % 2);
        if (seg) { const k = col(RAMP.white[n.getY(f) > 0.6 ? 0 : 1]); for (let j = 0; j < 3; j++) c.setXYZ(f + j, k.r, k.g, k.b); }
      }
      c.needsUpdate = true;
      g.rotation.z = 0.12;
      h = 1;
    } else if (item === 'towel') {
      g.add(mesh([box(0.7, 0.03, 0.86, 0, 0.015, 0, RAMP.blue), box(0.7, 0.035, 0.14, 0, 0.016, -0.2, RAMP.white), box(0.7, 0.035, 0.14, 0, 0.016, 0.2, RAMP.white)]));
    }
    g.userData.h = h;
    return g;
  }

  // ---- each frame --------------------------------------------------------------------

  function syncBlocks(lv, real, held) {
    const want = new Set(lv.blocks);
    for (const [cell, b] of L.blocks) {
      if (!want.has(cell) && !b.leaving) { b.leaving = real; b.washed = lv.footprints.includes(cell) && !lv.blocks.length; }
    }
    for (const cell of lv.blocks) {
      if (L.blocks.has(cell) && !L.blocks.get(cell).leaving) continue;
      if (L.blocks.has(cell)) { L.group.remove(L.blocks.get(cell).m); L.blocks.delete(cell); }
      const m = new THREE.Group();
      m.add(mesh([box(0.86, 0.6, 0.86, 0, 0.3, 0, RAMP.packed), box(0.6, 0.04, 0.6, 0, 0.6, 0, ['#E5CEB4', '#D3A068', '#A77B5B'])]));
      const crenels = mesh([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => box(0.2, 0.18, 0.2, a * 0.31, 0.69, b * 0.31, RAMP.packed)));
      crenels.visible = false; m.add(crenels);
      m.position.copy(pos(cell));
      m.userData.cell = cell;
      L.group.add(m);
      L.blocks.set(cell, { m, crenels, born: real, leaving: null });
    }
    for (const [cell, b] of L.blocks) {
      if (b.leaving != null) {
        const u = (real - b.leaving) / (b.washed ? 650 : 140);
        if (u >= 1) { L.group.remove(b.m); L.blocks.delete(cell); continue; }
        if (b.washed) { b.m.scale.set(1 + u * 0.15, 1 - ease(u) * 0.95, 1 + u * 0.15); }
        else b.m.scale.setScalar(1 - u);
        continue;
      }
      const u = (real - b.born) / 220;
      b.m.position.y = u < 1 ? (1 - easeOut(u)) * 0.7 : 0;
      const sq = u < 1 ? 1 + Math.sin(Math.min(1, u) * Math.PI) * 0.12 : 1;
      b.m.scale.set(sq, 2 - sq, sq);
      b.crenels.visible = held;
      if (held && L.cheerAt != null) {
        const k = (real - L.cheerAt - Math.abs(pos(cell).x) * 60) / 260;
        b.crenels.scale.setScalar(pop(k));
      }
    }
  }

  function syncPrints(lv) {
    const want = new Set(lv.blocks.length || ['build', 'fail'].includes(lv.phaseForView) ? lv.footprints : []);
    for (const [cell, m] of L.prints) if (!want.has(cell)) { L.group.remove(m); L.prints.delete(cell); }
    for (const cell of want) {
      if (L.prints.has(cell)) continue;
      const m = outline(0.7, RAMP.line, true, 0.06);
      m.position.copy(pos(cell)).setY(0.025);
      L.group.add(m); L.prints.set(cell, m);
    }
    for (const [cell, m] of L.prints) m.visible = !lv.blocks.includes(cell);
  }

  function syncDecor(lv, real) {
    const seen = new Set();
    for (const [cell, stack] of lv.decor) {
      let y = TOP[lv.beach.kind[cell]] || 0;
      stack.forEach((p, level) => {
        const key = `${cell}:${level}:${p.item}:${p.at}`;
        seen.add(key);
        let d = L.decor.get(key);
        if (!d) {
          const g = piece(p.item, level, lv.beach.kind[cell]);
          g.userData.cell = cell;
          L.group.add(g);
          d = { g, born: real };
          L.decor.set(key, d);
        }
        const base = pos(cell);
        d.g.position.set(base.x, y, base.z);
        const u = (real - d.born) / 260;
        d.g.scale.setScalar(Math.max(0.01, pop(u)) * 1.15);
        const soggy = lv.soggy.has(cell);
        d.g.rotation.x = soggy ? 0.18 : 0;
        if (soggy) d.g.scale.y *= 0.86;
        if (d.g.userData.flag) d.g.userData.flag.rotation.y = Math.sin(real / 260 + cell) * 0.35;
        y += d.g.userData.h * 1.15 * (soggy ? 0.86 : 1);
      });
    }
    for (const [key, d] of L.decor) if (!seen.has(key)) { L.group.remove(d.g); L.decor.delete(key); }
  }

  // The wave, from the result the game fixed when it was sent.
  function syncWater(lv, phase, now, real) {
    const wave = lv.wave;
    const showDist = (dist, upTo, edge, ramp = RAMP.shallow) => {
      let k = 0;
      for (let i = 0; i < dist.length; i++) {
        const d = dist[i];
        if (d <= 0 || d > upTo || lv.beach.kind[i] === SEA) continue;
        let m = L.water[k];
        if (!m) { m = { a: mesh(box(1, 0.1, 1, 0, 0, 0, RAMP.shallow)), b: mesh(box(1, 0.1, 1, 0, 0, 0, RAMP.foam)) }; L.group.add(m.a, m.b); L.water.push(m); }
        const p = pos(i);
        const isEdge = edge && d === upTo;
        m.a.visible = !isEdge; m.b.visible = isEdge;
        const t = isEdge ? m.b : m.a;
        t.position.set(p.x, 0.04 + (isEdge ? 0.03 : 0), p.z);
        t.scale.set(1, 1, 1);
        k++;
      }
      for (; k < L.water.length; k++) { L.water[k].a.visible = false; L.water[k].b.visible = false; }
    };
    if (phase === 'wave' && wave) {
      L.recede = null;
      const t = now - wave.startAt;
      const steps = wave.result.steps;
      const step = t < WAVE.crest ? 0 : Math.min(steps, Math.floor((t - WAVE.crest) / WAVE.step) + 1);
      showDist(wave.result.dist, step, step < steps);
      L.waveDrawn = wave;
      if (!wave.result.held && L.wetAt == null && step >= wave.result.dist[lv.beach.teddy]) L.wetAt = now;
      if (L.foam) L.foam.position.z = t < WAVE.crest ? -Math.sin((t / WAVE.crest) * Math.PI) * 0.4 : 0;
      return;
    }
    if (L.waveDrawn && !L.recede) L.recede = { at: real, dist: L.waveDrawn.result.dist, steps: L.waveDrawn.result.steps };
    if (L.recede) {
      const u = (real - L.recede.at) / 700;
      if (u >= 1) { showDist(L.recede.dist, 0, false); L.recede = null; L.waveDrawn = null; }
      else showDist(L.recede.dist, Math.ceil(L.recede.steps * (1 - ease(u))), false);
    } else showDist(new Int16Array(0), 0, false);
    if (L.foam) L.foam.position.z = Math.sin(real / 900) * 0.08;
  }

  function syncTeddy(lv, phase, now, real) {
    const fail = phase === 'fail' || (phase === 'tide' && lv.results.length && !lv.solved);
    if (!fail && phase !== 'wave') L.wetAt = null;
    const t = { wet: fail || L.wetAt != null, wetAt: L.wetAt ?? now, lookAt: L.lookAt };
    const p = posture(t, now);
    const T = L.teddy;
    T.body.position.y = p.sink * 0.16;
    T.body.rotation.x = p.body.pitch;
    for (const name of ['head', 'armL', 'armR', 'earL', 'earR', 'legL', 'legR']) {
      T.parts[name].rotation.x = p[name].pitch;
      T.parts[name].rotation.z = p[name].roll;
    }
    if (phase === 'held' || (phase === 'tide' && lv.solved)) {
      const k = (real - (L.cheerAt ?? real)) / 1000;
      T.parts.armR.rotation.x = -2.4 + Math.sin(real / 140) * 0.5; // a wave of the paw
      T.body.position.y = Math.max(0, Math.sin(k * Math.PI * 2.2)) * 0.12 * Math.max(0, 1 - k / 2);
    }
  }

  function syncHourglass(lv, phase, now, real) {
    if (!L.hour) return;
    const total = 45000;
    const left = lv.endAt == null ? total : Math.max(0, lv.endAt - now);
    const f = left / total;
    const H = L.hour;
    // Turned over as the beach arrives.
    const turn = phase === 'intro' ? ease((now - lv.openedAt) / INTRO_MS) : 1;
    H.inner.rotation.x = Math.PI * (1 - turn);
    H.inner.position.y = phase === 'intro' ? Math.sin(turn * Math.PI) * 0.4 : 0;
    H.topSand.scale.y = Math.max(0.001, 0.26 * f);
    H.botSand.scale.y = Math.max(0.001, 0.26 * (1 - f));
    H.stream.visible = phase !== 'intro' && f > 0 && f < 1 && phase !== 'tide';
  }

  function syncMarks(lv, phase, ui, real) {
    // Where the water got through: a ring that pulses until they try again.
    const last = lv.results.at(-1);
    const showBreach = phase === 'fail' && last && !last.held && last.breach >= 0;
    L.breachMark.visible = !!showBreach;
    if (showBreach) {
      L.breachMark.position.copy(pos(last.breach)).setY(0.09);
      L.breachMark.scale.setScalar(1 + Math.sin(real / 160) * 0.08);
    }
    // The way the water came, as a line of small puddles.
    const trailKey = showBreach ? `${lv.results.length}` : null;
    if (L.trailKey !== trailKey) {
      if (L.trail) { L.group.remove(L.trail); L.trail.geometry.dispose(); L.trail = null; }
      if (showBreach) {
        const geos = last.path.filter((i) => lv.beach.kind[i] !== SEA).map((i) => { const p = pos(i); return box(0.28, 0.03, 0.28, p.x, 0.03, p.z, RAMP.blue); });
        if (geos.length) { L.trail = mesh(geos); L.group.add(L.trail); }
      }
      L.trailKey = trailKey;
    }
    for (const g of L.guide) {
      g.m.visible = !lv.blocks.includes(g.cell) && ['build', 'intro'].includes(phase);
      g.m.scale.setScalar(1 + Math.sin(real / 220) * 0.06);
    }
    for (const z of L.zone) z.visible = !!ui.tray && ['build', 'fail', 'held'].includes(phase);
    const hv = ui.hover;
    L.hoverMark.visible = hv != null && hv >= 0 && !ui.touch;
    if (L.hoverMark.visible) L.hoverMark.position.copy(pos(hv)).setY((TOP[lv.beach.kind[hv]] ?? 0) + 0.05);
  }

  function syncSparks(real) {
    for (let k = L.sparks.length - 1; k >= 0; k--) {
      const s = L.sparks[k];
      const t = (real - s.born) / 1000;
      if (t > 1.3) { L.group.remove(s.m); L.sparks.splice(k, 1); continue; }
      s.m.position.set(s.x + s.vx * t, s.y + s.vy * t - 2.6 * t * t, s.z + s.vz * t);
      s.m.rotation.y = t * 6;
    }
  }

  function cheer(real) {
    L.cheerAt = real;
    const p = pos(L.beach.teddy);
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2;
      const m = mesh(box(0.12, 0.12, 0.12, 0, 0, 0, k % 3 ? RAMP.mark : RAMP.white));
      L.group.add(m);
      L.sparks.push({ m, born: real + (k % 3) * 40, x: p.x, y: 0.9, z: p.z, vx: Math.cos(a) * 1.1, vy: 2.2 + (k % 4) * 0.3, vz: Math.sin(a) * 0.8 });
    }
  }

  // ---- the frame ------------------------------------------------------------------------

  let lastPhase = null;
  let slide = null; // { at, dir }
  function frame(game, now, real, ui = {}) {
    const lv = game.level ?? (L && L.lv);
    if (!lv) { renderer.render(scene, camera); return; }
    if (!L || L.lv !== lv) {
      buildLevel(lv);
      slide = { at: real };
    }
    const phase = game.phase;
    lv.phaseForView = phase;
    if (phase === 'held' && lastPhase !== 'held') cheer(real);
    lastPhase = phase;

    // Slide in from the right as a beach arrives.
    if (slide) {
      const u = (real - slide.at) / INTRO_MS;
      world.position.x = (1 - easeOut(u)) * 14;
      if (u >= 1) { slide = null; world.position.x = 0; }
    }
    // The tide rises over a beach that's done.
    if (phase === 'tide' || phase === 'end') {
      const u = phase === 'end' ? 1 : (now - game.state.tideAt) / TIDE_MS;
      L.tide.visible = u > 0.15;
      L.tide.position.y = -0.25 + ease((u - 0.15) / 0.85) * 0.42;
    } else L.tide.visible = false;

    syncBlocks(lv, real, phase === 'held' || (phase === 'tide' && lv.solved) || (phase === 'end' && lv.solved));
    syncPrints(lv);
    syncDecor(lv, real);
    syncWater(lv, phase, now, real);
    syncTeddy(lv, phase, now, real);
    syncHourglass(lv, phase, now, real);
    syncMarks(lv, phase, ui, real);
    syncSparks(real);
    renderer.render(scene, camera);
  }

  // ---- input and anchors ----------------------------------------------------------------

  function pick(clientX, clientY) {
    if (!L) return -1;
    const r = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    // What stands on the beach first (blocks, a castle, the teddy), so a tap
    // on top of a tower lands on its cell, not the one behind it.
    const standing = [...[...L.blocks.values()].filter((b) => !b.leaving).map((b) => b.m), ...[...L.decor.values()].map((d) => d.g), L.teddy.root];
    const hits = raycaster.intersectObjects([...standing, ...L.picks], true);
    for (const h of hits) {
      for (let o = h.object; o; o = o.parent) if (o.userData.cell != null) return o.userData.cell;
    }
    return -1;
  }

  // Where a cell (or a point above it) is on the screen, in CSS pixels.
  function screenOf(i, lift = 0) {
    if (!L) return { x: 0, y: 0 };
    const p = pos(i).add(world.position);
    p.y = (TOP[L.beach.kind[i]] ?? 0) + lift;
    p.project(camera);
    const r = canvas.getBoundingClientRect();
    return { x: (p.x + 1) / 2 * r.width, y: (1 - p.y) / 2 * r.height };
  }

  // The postcard: this beach as it is now, cropped round the grid.
  function postcard() {
    // The beach, the wall, the castle and the teddy: not a wave still draining.
    for (const w of L.water) { w.a.visible = false; w.b.visible = false; }
    renderer.render(scene, camera);
    const a = screenOf(0, 0), b = screenOf(L.w * L.h - 1, 0);
    const src = renderer.domElement;
    const sx = src.width / W, sy = src.height / H;
    const top = Math.max(0, Math.min(a.y, b.y) - 70), bottom = Math.min(H, Math.max(a.y, b.y) + 30);
    const left = 0, width = W;
    const out = document.createElement('canvas');
    out.width = 240; out.height = Math.round(240 * (bottom - top) / width);
    const ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, left * sx, top * sy, width * sx, (bottom - top) * sy, 0, 0, out.width, out.height);
    return out.toDataURL('image/png');
  }

  return {
    resize, frame, pick, screenOf, postcard,
    setInsets: (v) => { insets = { ...insets, ...v }; fit(); },
    look: (now) => { if (L) L.lookAt = now; },
    teddyCell: () => (L ? L.beach.teddy : -1),
    get canvas() { return canvas; },
  };
}
