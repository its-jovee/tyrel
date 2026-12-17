// The pixelated 3D view: the beach as real 3D blocks with three.js, rendered
// small, scaled up without smoothing, and drawn only in the active palette.
// Reads the world, never writes it. The camera lives here, never in the
// simulation or its random numbers.
//
// Two passes. The first draws everything into a small target, and every
// pixel comes out as a material, a step in that material's ramp, and what
// kind of thing it is (sand, packed sand, water, a teddy...), with its
// depth. The light picks the step, dithered between steps by a pattern that
// belongs to the sand, not the screen. The second pass draws outlines where
// depth jumps (silhouettes, and the rims of what someone built), puts foam
// where water meets sand, and looks each pixel's colour up in the ramp
// table. So every pixel on the canvas is a colour of the palette.
//
// The beach is meshed in 8 x 8 x 8 chunks, each rebuilt only when its
// columns change. Past the beach, the backdrop is built once and never
// changes: more beach, dunes behind, rocks at the ends, the open sea.

import * as THREE from 'three';
import { DRY, WET, LOOSE, PACKED, ROCK, EMPTY } from './sand.js';
import { readPalette, rampTable, MAT, STEPS, RAMPS } from './palette.js';
import { TEDDY_PARTS, TEDDY_SCALE, TEDDY_HEIGHT, partVoxels, posture } from './teddy.js';

const KIND = { sky: 0, sand: 1, packed: 2, water: 3, teddy: 4, clump: 5, back: 6 };
const NR = RAMPS.length;

// The sun: high, from the sea's side and from +x. Fixed to the beach, so
// turning the camera shows the shade side.
const SUN = new THREE.Vector3(0.45, 0.8, -0.55).normalize();

const DEFINES = Object.fromEntries([
  ...Object.entries(MAT).map(([k, v]) => [`M_${k.replace(/[A-Z]/g, (c) => `_${c}`).toUpperCase()}`, `${v}.0`]),
  ...Object.entries(KIND).map(([k, v]) => [`K_${k.toUpperCase()}`, `${v}.0`]),
  ['NR', NR], ['STEPS', `${STEPS}.0`],
  ['SUN', `vec3(${SUN.x.toFixed(4)}, ${SUN.y.toFixed(4)}, ${SUN.z.toFixed(4)})`],
]);

const COMMON = /* glsl */ `
  float hash3(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.x + p.y) * p.z);
  }
  float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
  float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
  uniform float uLen[NR];
  float rampLen(float m) { return uLen[int(m + 0.5)]; }
  uniform vec2 uGrain; // how many grains on dry and wet sand are a step darker
  // The shadow on the beach: per column, where a handful will land (1), or
  // what a press would lift (0.5). Drawn in the sand's own ramp, darker.
  uniform sampler2D uShadow;
  uniform vec2 uBeach;
  float shadowAt(vec2 xz) {
    vec2 c = floor(xz);
    if (c.x < 0.0 || c.y < 0.0 || c.x >= uBeach.x || c.y >= uBeach.y) return 0.0;
    return texture2D(uShadow, (c + 0.5) / uBeach).r;
  }
  // A step in a ramp of n colours from a light value (0 lit .. 1 dark),
  // dithered between two steps by a pattern d (0..1). The band where the
  // dither shows is narrow: ramps need less of it than four tones did.
  float rampStep(float l, float n, float d) {
    float s = clamp(l, 0.0, 1.0) * (n - 1.0);
    float f = clamp((fract(s) - 0.5) * 2.5 + 0.5, 0.0, 1.0);
    return min(floor(s) + (f > d ? 1.0 : 0.0), n - 1.0);
  }
  // Out: material, step, kind and outline class, as exact bytes.
  vec4 encode(float m, float s, float kind, float cls) { return vec4(m, s, kind * 4.0 + cls, 255.0) / 255.0; }
`;

// ---- the beach's blocks -------------------------------------------------------------

const VOXEL_VS = /* glsl */ `
  attribute vec4 info; // material, face (+8 for an untouched step), corner shade, flags
  varying vec3 vPos;
  varying vec4 vInfo;
  void main() {
    vPos = position;
    vInfo = info;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Faces: 0 top, 1 +x, 2 -x, 3 +z, 4 -z. Flags: 1 built, 2 backdrop, then the grain's tint.
const VOXEL_FS = /* glsl */ `
  ${COMMON}
  varying vec3 vPos;
  varying vec4 vInfo;
  vec3 faceNormal(float f) {
    if (f < 0.5) return vec3(0.0, 1.0, 0.0);
    if (f < 1.5) return vec3(1.0, 0.0, 0.0);
    if (f < 2.5) return vec3(-1.0, 0.0, 0.0);
    if (f < 3.5) return vec3(0.0, 0.0, 1.0);
    return vec3(0.0, 0.0, -1.0);
  }
  void main() {
    float m = floor(vInfo.x + 0.5);
    float fc = floor(vInfo.y + 0.5);
    bool untouched = fc > 7.5;
    float face = mod(fc, 8.0);
    float flags = floor(vInfo.w + 0.5);
    bool back = mod(floor(flags / 2.0), 2.0) > 0.5;
    float tint = floor(flags / 4.0);
    vec3 n = faceNormal(face);
    // Where on the face, in quarters of a block: the pattern is the sand's.
    vec3 q = floor((vPos - n * 0.01) * 4.0);
    vec2 uv = face < 0.5 ? q.xz : face < 2.5 ? q.zy : q.xy;
    float d = bayer4(uv);
    // The light, in whole steps of the ramp: tops lit, the faces toward the
    // sun a step down, the others two. A face a block tall is too small to
    // dither. The untouched beach's own steps take the colour of its top.
    float len = rampLen(m);
    float s = face < 0.5 || untouched ? 0.0 : face > 3.5 || face < 1.5 ? 1.0 : 2.0;
    // Dry sand's first two steps are close in lightness: its sides skip one,
    // so a dry heap or a dug wall shows against the beach. The skipped step
    // is its grain.
    if (m == M_DRY && s > 0.5) s += 1.0;
    // Corners where blocks meet, a little in shade, dithered.
    if (vInfo.z * 0.3 > d + 0.15) s += 1.0;
    // A grain here and there a step darker; the pattern travels with the grain.
    float h = hash3(q + face * 17.0 + tint * 31.0);
    if (m == M_DRY) { if (h < uGrain.x) s += 1.0; }
    else if (m == M_WET) { if (h < uGrain.y) s += 1.0; }
    else if (m == M_LOOSE) { if (h < 0.45) s += 1.0; }
    else if (back && face < 0.5 && m != M_ROCK) { if (h < 0.05) s += 1.0; }
    if (!back && face < 0.5) {
      float sh = shadowAt(vPos.xz);
      if (sh > 0.75) s += 1.0 + mod(q.x + q.z, 2.0);
      else if (sh > 0.25 && mod(q.x, 2.0) + mod(q.z, 2.0) < 0.5) s += 1.0;
    }
    s = min(s, len - 1.0);
    float kind = back ? K_BACK : m == M_PACKED ? K_PACKED : K_SAND;
    float cls = back ? 3.0 : m == M_PACKED ? 2.0 : 1.0;
    gl_FragColor = encode(m, s, kind, cls);
  }
`;

// ---- water --------------------------------------------------------------------------

const WATER_VS = /* glsl */ `
  attribute float depth;
  attribute float wkind; // 0 the beach's water, 1 the backdrop's sea, 2 a side at the beach's edge
  varying vec3 vPos;
  varying float vDepth;
  varying float vKind;
  void main() {
    vPos = position;
    vDepth = depth;
    vKind = wkind;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const WATER_FS = /* glsl */ `
  ${COMMON}
  uniform float uTime;
  varying vec3 vPos;
  varying float vDepth;
  varying float vKind;
  void main() {
    bool back = vKind > 0.5 && vKind < 1.5;
    bool side = vKind > 1.5;
    vec2 q = floor(vPos.xz * 2.0);
    // A film lets the sand show through, in a pattern fixed to the beach.
    if (!side && vDepth < 0.22 && mod(q.x + q.y, 2.0) > 0.5) discard;
    float m = back ? M_BACK_SEA : M_WATER;
    float len = rampLen(m);
    // The beach's water darkens with depth; the open sea stays a step
    // down from its shallows, never the darkest.
    float l = back ? 0.15 + min(vDepth, 6.0) / 24.0 : vDepth < 0.3 ? 0.0 : min(0.55, 0.2 + vDepth / 5.0);
    float s = rampStep(l, len, bayer4(floor(vPos.xz * 4.0)));
    // Short dashes along the water, a step lighter. The backdrop's never move.
    float lane = floor(vPos.z * 1.2);
    float t = back ? 0.0 : uTime;
    float run = floor((vPos.x + t * 0.0012 * (mod(lane, 2.0) * 2.0 - 1.0)) * 1.1 + hash3(vec3(lane, 1.0, 2.0)) * 9.0);
    if (!side && hash3(vec3(run, lane, 3.0)) < 0.1 && fract(vPos.z * 1.2) < 0.3) s -= 1.0;
    if (!back && !side && shadowAt(vPos.xz) > 0.75) s += 1.0 + mod(q.x + q.y, 2.0);
    gl_FragColor = encode(m, clamp(s, 0.0, len - 1.0), K_WATER, 0.0);
  }
`;

// ---- small solids: the teddies, the handful, falling grains, splashes ----------------

const SOLID_VS = /* glsl */ `
  uniform float uFront;
  attribute float mat;
  #ifdef USE_INSTANCING
  attribute float imat;
  #endif
  varying float vMat;
  varying vec3 vN;
  varying vec3 vObj;
  varying vec3 vWorld;
  void main() {
    #ifdef USE_INSTANCING
    vMat = imat;
    mat4 m = modelMatrix * instanceMatrix;
    #else
    vMat = mat * 8.0;
    mat4 m = modelMatrix;
    #endif
    vN = normalize(mat3(m) * normal);
    vObj = position;
    vWorld = (m * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.0);
    // In front of everything, keeping its own order: the handful at the fingertip.
    if (uFront > 0.5) gl_Position.z = (-1.0 + 0.02 * (gl_Position.z / gl_Position.w + 1.0)) * gl_Position.w;
  }
`;

const SOLID_FS = /* glsl */ `
  ${COMMON}
  uniform float uShift; // a wet teddy is a step darker
  uniform float uKind;
  uniform float uCls;
  varying float vMat;
  varying vec3 vN;
  varying vec3 vObj;
  varying vec3 vWorld;
  void main() {
    // Material times 8, plus how far down the handful a grain sits (0-3).
    float mm = floor(vMat + 0.5);
    float m = floor(mm / 8.0), shade = mod(mm, 8.0);
    float lit = dot(normalize(vN), SUN);
    float l = (lit > 0.5 ? 0.0 : lit > 0.05 ? 0.5 : 1.0) + shade * 0.3;
    float len = rampLen(m);
    vec3 q = floor(vObj * 2.0 + 0.01);
    float s = rampStep(l, len, bayer4(q.xy + q.zz));
    if (m != M_EYE) s += uShift;
    if (uKind == K_CLUMP && m == M_DRY && s > 0.5) s += 1.0; // as on the beach: dry sides skip a step
    // Sand in the hand has the beach's grain.
    if (uKind == K_CLUMP && (m == M_DRY || m == M_WET) && hash3(floor(vWorld * 4.0)) < (m == M_DRY ? uGrain.x : uGrain.y)) s += 1.0;
    gl_FragColor = encode(m, min(s, len - 1.0), uKind, uCls);
  }
`;

// ---- the second pass -------------------------------------------------------------------

const POST_VS = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const POST_FS = /* glsl */ `
  ${COMMON}
  uniform sampler2D tColor;
  uniform sampler2D tDepth;
  uniform sampler2D tRamp;
  uniform vec2 uRes;
  uniform float uNear;
  uniform float uFar;
  uniform float uHorizon;
  uniform float uYaw;
  varying vec2 vUv;
  float dist(vec2 uv) {
    float z = texture2D(tDepth, uv).x;
    if (z >= 1.0) return 1e6;
    return (uNear * uFar) / (uFar - z * (uFar - uNear));
  }
  vec4 bytes(vec2 uv) { return floor(texture2D(tColor, uv) * 255.0 + 0.5); }
  vec4 ramp(float m, float s) { return vec4(texture2D(tRamp, vec2((s + 0.5) / STEPS, (m + 0.5) / float(NR))).rgb, 1.0); }
  void main() {
    vec4 c = bytes(vUv);
    float m = c.r, s = c.g;
    float kind = floor(c.b / 4.0), cls = mod(c.b, 4.0);
    vec2 sp = floor(vUv * uRes);
    if (c.a < 0.5) {
      // The sky: from the top of the screen down to the horizon, in bands,
      // with a few streaks of cloud that turn with the camera.
      float above = vUv.y - uHorizon;
      float len = rampLen(M_SKY);
      float l = 1.0 - clamp(above / 0.42, 0.0, 1.0);
      float st = rampStep(l * l, len, bayer4(sp));
      float cx = floor((sp.x + uYaw * uRes.x * 0.9) / 11.0);
      if (above > 0.1 && hash3(vec3(cx, floor(sp.y / 2.0), 5.0)) < 0.035 && mod(sp.y, 2.0) < 1.0) st = len - 1.0;
      gl_FragColor = ramp(M_SKY, st);
      return;
    }
    float d = dist(vUv);
    vec2 px = 1.0 / uRes;
    vec2 o[4];
    o[0] = vec2(px.x, 0.0); o[1] = vec2(-px.x, 0.0); o[2] = vec2(0.0, px.y); o[3] = vec2(0.0, -px.y);
    bool line = false, foam = false;
    // How far back a neighbour must be for an outline: every step on packed
    // sand and the teddies, only real drops on loose sand and the beach.
    float jump = cls > 2.5 ? 0.09 : cls > 1.5 ? 0.008 : 0.05;
    float slack = cls > 1.5 && cls < 2.5 ? 0.12 : 0.3;
    for (int i = 0; i < 4; i++) {
      vec2 uv = vUv + o[i];
      vec4 cn = bytes(uv);
      float kn = cn.a < 0.5 ? K_SKY : floor(cn.b / 4.0);
      float dn = dist(uv);
      if (kind == K_WATER) {
        if ((kn == K_SAND || kn == K_PACKED) && dn < d * 1.004) foam = true;
      } else if (cls > 0.5) {
        if (dn > d * (1.0 + jump) + slack) line = true;
        if (cls > 1.5 && cls < 2.5 && kn != kind && kn != K_WATER && dn < d * (1.0 + jump)) line = true;
      }
    }
    vec4 col = ramp(m, s);
    if (foam) col = ramp(M_FOAM, 0.0);
    if (line) col = ramp(M_OUTLINE, 0.0);
    gl_FragColor = col;
  }
`;

// The four side faces and the top, corners counter-clockwise from outside.
const FACES = [
  { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] }, // top
  { n: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] }, // +x
  { n: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] }, // -x
  { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] }, // +z
  { n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] }, // -z
];
const SIDE = [null, [1, 0], [-1, 0], [0, 1], [0, -1]];
const AO_CORNERS = [[-1, 1], [1, 1], [1, -1], [-1, -1]];

const TEDDY_MATS = {
  brown: { body: MAT.brown, muzzle: MAT.brownMuzzle, eye: MAT.eye },
  pink: { body: MAT.pink, muzzle: MAT.pinkMuzzle, eye: MAT.eye },
  honey: { body: MAT.honey, muzzle: MAT.honeyMuzzle, eye: MAT.eye },
};

export function createView(canvas, world, opts = {}) {
  const sand = world.sand;
  const { W, D, H } = sand;
  const PX = opts.pixel ?? 2; // one rendered pixel, in CSS pixels
  const CH = 8;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(1);
  renderer.autoClear = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(opts.fov ?? 40, 0.5, 2, 3000);

  let AW = 2, AH = 2, cssW = 1, cssH = 1;
  let rt = null;

  // ---- the palette ---------------------------------------------------------------------

  const lens = new Float32Array(NR);
  const grain = new THREE.Vector2(0.2, 0.12);
  const shadowData = new Uint8Array(W * D);
  const shadowTex = new THREE.DataTexture(shadowData, W, D, THREE.RedFormat, THREE.UnsignedByteType);
  shadowTex.magFilter = shadowTex.minFilter = THREE.NearestFilter;
  shadowTex.needsUpdate = true;
  const rampTex = new THREE.DataTexture(new Uint8Array(STEPS * NR * 4), STEPS, NR, THREE.RGBAFormat, THREE.UnsignedByteType);
  rampTex.magFilter = rampTex.minFilter = THREE.NearestFilter;
  let pal = null;
  function setPalette() {
    pal = readPalette();
    rampTex.image.data.set(rampTable(pal));
    rampTex.needsUpdate = true;
    pal.ramps.forEach((r, k) => { lens[k] = r.length; });
    const g = pal.css('--grain').split(/\s+/).map(Number);
    if (g.length === 2 && g.every((v) => v >= 0)) grain.set(g[0], g[1]);
  }
  setPalette();
  const shared = { uLen: { value: lens }, uGrain: { value: grain }, uShadow: { value: shadowTex }, uBeach: { value: new THREE.Vector2(W, D) } };
  const mk = (vs, fs, extra = {}, more = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, defines: DEFINES, uniforms: { ...shared, ...extra }, ...more });

  const voxelMat = mk(VOXEL_VS, VOXEL_FS);
  const waterMat = mk(WATER_VS, WATER_FS, { uTime: { value: 0 } }, { side: THREE.DoubleSide });
  // Teddies are outlined at every step; a handful only around its outside.
  const solidMat = (kind, { cls = 2, front = false } = {}) => mk(SOLID_VS, SOLID_FS, { uShift: { value: 0 }, uKind: { value: kind }, uCls: { value: cls }, uFront: { value: front ? 1 : 0 } });

  // ---- the backdrop's ground -------------------------------------------------------------
  // The beach goes on past its edges; dunes rise behind it, rocks close it
  // off at both ends. Built once. Still, and a step down from the beach.

  const M = 48, BACK = 40, FRONT = 12;
  const shore = sand.sea.shore;
  const wetBelow = sand.terrain.wetBelow;
  const noise = (x, z) => ((Math.imul(x, 73856093) ^ Math.imul(z, 19349663)) >>> 0) / 4294967296;
  const headland = (x) => Math.max(-12 - x, x - (W + 11));
  function backHeight(x, z) {
    const s = sand.surfaceAt(x, z);
    let h = s;
    const u = z - (D + 1);
    if (u > 0) h += Math.min(8, u * 0.7) * (0.8 + 0.2 * Math.sin(x * 0.17 + 0.7)) + 1.2 * Math.sin(x * 0.29 + z * 0.21);
    const e = headland(x);
    if (e > 0) h = Math.max(h, s + Math.min(14, e * 0.9) + 2.5 * noise(x >> 1, z >> 1) + (z > D ? 2 : 0));
    return Math.max(1, Math.round(h));
  }
  function backMat(x, y, z, h) {
    if (headland(x) > 0 && y >= sand.surfaceAt(x, z)) return MAT.rock;
    if (z >= D + 4 && y === h - 1 && noise(x, z) > 0.12 + 0.3 * Math.max(0, 1 - (z - D - 4) / 4)) return MAT.grass;
    if (y < wetBelow || z < shore + 5) return MAT.backWet;
    return MAT.backDry;
  }

  const inBeach = (x, z) => x >= 0 && z >= 0 && x < W && z < D;
  const solidAt = (x, y, z) => {
    if (y < 0) return true;
    if (inBeach(x, z)) return y < H && sand.type[(z * W + x) * H + y] !== EMPTY;
    return y < backHeight(x, z);
  };

  // A quad for a face of the block at (x, y, z).
  // `f` is the face, plus 8 for an untouched step.
  function pushFace(g, x, y, z, f, mat, ao, flags) {
    const F = FACES[f & 7];
    const base = g.pos.length / 3;
    for (let k = 0; k < 4; k++) {
      const c = F.c[k];
      g.pos.push(x + c[0], y + c[1], z + c[2]);
      g.info.push(mat, f, ao ? ao[k] : 0, flags);
    }
    // Turn the quad's diagonal toward the darker corners, so shade is even.
    if (ao && ao[0] + ao[2] > ao[1] + ao[3]) g.idx.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
    else g.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  function cornerAo(x, y, z) {
    const out = [0, 0, 0, 0];
    for (let k = 0; k < 4; k++) {
      const [dx, dz] = AO_CORNERS[k];
      const s1 = solidAt(x + dx, y + 1, z) ? 1 : 0, s2 = solidAt(x, y + 1, z + dz) ? 1 : 0, cc = solidAt(x + dx, y + 1, z + dz) ? 1 : 0;
      out[k] = s1 && s2 ? 3 : s1 + s2 + cc;
    }
    return out;
  }
  function toGeometry(g) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
    geo.setAttribute('info', new THREE.Uint8BufferAttribute(g.info, 4));
    geo.setIndex(g.idx);
    return geo;
  }

  {
    const g = { pos: [], info: [], idx: [] };
    for (let z = -FRONT; z < D + BACK; z++)
      for (let x = -M; x < W + M; x++) {
        if (inBeach(x, z)) continue;
        const h = backHeight(x, z);
        // Faces toward the beach go all the way down, so a hole dug at the
        // beach's edge never opens onto nothing.
        let lo = h - 1;
        for (let f = 1; f <= 4; f++) {
          const nx = x + SIDE[f][0], nz = z + SIDE[f][1];
          lo = Math.min(lo, inBeach(nx, nz) ? 0 : backHeight(nx, nz));
        }
        for (let y = Math.max(0, lo); y < h; y++) {
          const mat = backMat(x, y, z, h);
          const flags = 2 | ((noise(x * 3 + y, z) * 8) << 2);
          if (y === h - 1) pushFace(g, x, y, z, 0, mat, cornerAo(x, y, z), flags);
          for (let f = 1; f <= 4; f++) {
            const nx = x + SIDE[f][0], nz = z + SIDE[f][1];
            const open = inBeach(nx, nz) ? true : !solidAt(nx, y, nz);
            // Its own steps in the colour of its top, like the untouched beach; rock keeps its faces.
            if (open) pushFace(g, x, y, z, f + (mat === MAT.rock ? 0 : 8), mat, null, flags);
          }
        }
      }
    const mesh = new THREE.Mesh(toGeometry(g), voxelMat);
    mesh.frustumCulled = false;
    scene.add(mesh);

    // The open sea, to the horizon, and the backdrop's shallows at rest.
    const L = sand.sea.base;
    const pos = [], depth = [], kind = [];
    const quad = (x0, z0, x1, z1, d) => { pos.push(x0, L, z0, x0, L, z1, x1, L, z1, x0, L, z0, x1, L, z1, x1, L, z0); for (let k = 0; k < 6; k++) { depth.push(d); kind.push(1); } };
    const FAR = 2400;
    quad(-FAR, -FAR, FAR, -FRONT, 9);
    quad(-FAR, -FRONT, -M, D + BACK, 9);
    quad(W + M, -FRONT, FAR, D + BACK, 9);
    for (let z = -FRONT; z < D + BACK; z++)
      for (let x = -M; x < W + M; x++) {
        if (inBeach(x, z)) continue;
        const h = backHeight(x, z);
        if (L <= h + 0.02) continue;
        quad(x, z, x + 1, z + 1, L - h);
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('depth', new THREE.Float32BufferAttribute(depth, 1));
    geo.setAttribute('wkind', new THREE.Float32BufferAttribute(kind, 1));
    const sea = new THREE.Mesh(geo, waterMat);
    sea.frustumCulled = false;
    scene.add(sea);
  }

  // ---- the beach, in chunks of 8 x 8 x 8 ------------------------------------------------------

  const NCX = Math.ceil(W / CH), NCY = Math.ceil(H / CH), NCZ = Math.ceil(D / CH);
  const chunks = [];
  for (let cz = 0; cz < NCZ; cz++)
    for (let cx = 0; cx < NCX; cx++)
      for (let cy = 0; cy < NCY; cy++) {
        const mesh = new THREE.Mesh(new THREE.BufferGeometry(), voxelMat);
        mesh.visible = false;
        scene.add(mesh);
        chunks.push({ cx, cy, cz, mesh, dirty: true });
      }
  const chunkAt = (cx, cy, cz) => chunks[(cz * NCX + cx) * NCY + cy];
  const matOf = (t) => (t === DRY ? MAT.dry : t === WET ? MAT.wet : t === LOOSE ? MAT.loose : t === PACKED ? MAT.packed : t === ROCK ? MAT.floor : MAT.rock);

  const touchedNear = (x, z) => {
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, nz = z + dz;
        if (inBeach(nx, nz) && sand.top[nz * W + nx] !== sand.baseline[nz * W + nx]) return true;
      }
    return false;
  };
  function meshChunk(ch) {
    const g = { pos: [], info: [], idx: [] };
    const x0 = ch.cx * CH, y0 = ch.cy * CH, z0 = ch.cz * CH;
    const x1 = Math.min(W, x0 + CH), y1 = Math.min(H, y0 + CH), z1 = Math.min(D, z0 + CH);
    const { type, meta, top, baseline } = sand;
    for (let z = z0; z < z1; z++)
      for (let x = x0; x < x1; x++) {
        const c = z * W + x;
        const yEnd = Math.min(y1, top[c]);
        for (let y = y0; y < yEnd; y++) {
          const i = c * H + y;
          const t = type[i];
          if (t === EMPTY) continue;
          const mat = matOf(t);
          const built = y >= baseline[c];
          const flags = (built ? 1 : 0) | (((meta[i] >> 2) & 7) << 2);
          // Corner shade only where someone dug or built: on the untouched
          // beach it would draw a line along every step.
          if (!solidAt(x, y + 1, z)) pushFace(g, x, y, z, 0, mat, built || touchedNear(x, z) ? cornerAo(x, y, z) : null, flags);
          for (let f = 1; f <= 4; f++) {
            const nx = x + SIDE[f][0], nz = z + SIDE[f][1];
            if (solidAt(nx, y, nz)) continue;
            // The untouched beach's own step: neither side dug or built.
            const nc = nz * W + nx;
            const untouched = !built && (!inBeach(nx, nz) || top[nc] >= baseline[nc]);
            pushFace(g, x, y, z, f + (untouched ? 8 : 0), mat, null, flags);
          }
        }
      }
    ch.mesh.geometry.dispose();
    if (!g.idx.length) { ch.mesh.visible = false; ch.mesh.geometry = new THREE.BufferGeometry(); return; }
    const geo = toGeometry(g);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(x0 + CH / 2, y0 + CH / 2, z0 + CH / 2), CH);
    ch.mesh.geometry = geo;
    ch.mesh.visible = true;
  }

  // Which chunks a change touches: compare each changed column with what
  // was meshed, and mark the chunks around the layers that differ.
  const seenRev = new Uint32Array(W * D).fill(0xffffffff);
  const meshed = new Uint8Array(W * D * H);
  function markDirty() {
    const { rev, type, top, baseline } = sand;
    for (let c = 0; c < W * D; c++) {
      if (rev[c] === seenRev[c]) continue;
      seenRev[c] = rev[c];
      const b = c * H;
      let lo = H, hi = -1;
      for (let y = 0; y < H; y++) if (type[b + y] !== meshed[b + y]) { if (y < lo) lo = y; hi = y; meshed[b + y] = type[b + y]; }
      if (hi < 0) continue;
      lo = Math.max(0, Math.min(lo, top[c]) - 2);
      hi = Math.min(H - 1, Math.max(hi, baseline[c]) + 2);
      const x = c % W, z = (c / W) | 0;
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, nz = z + dz;
          if (!inBeach(nx, nz)) continue;
          for (let cy = lo >> 3; cy <= hi >> 3; cy++) chunkAt(nx >> 3, cy, nz >> 3).dirty = true;
        }
    }
  }
  function remesh(budget = 24) {
    markDirty();
    let n = 0;
    for (const ch of chunks) {
      if (!ch.dirty) continue;
      if (n++ >= budget) break;
      ch.dirty = false;
      meshChunk(ch);
    }
  }

  // ---- the beach's water, rebuilt every frame ----------------------------------------------

  const MAXQ = W * D + 2 * (W + D);
  const wPos = new Float32Array(MAXQ * 18), wDepth = new Float32Array(MAXQ * 6), wKind = new Float32Array(MAXQ * 6);
  const waterGeo = new THREE.BufferGeometry();
  waterGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3).setUsage(THREE.DynamicDrawUsage));
  waterGeo.setAttribute('depth', new THREE.BufferAttribute(wDepth, 1).setUsage(THREE.DynamicDrawUsage));
  waterGeo.setAttribute('wkind', new THREE.BufferAttribute(wKind, 1).setUsage(THREE.DynamicDrawUsage));
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.frustumCulled = false;
  scene.add(waterMesh);
  // The surface is one connected sheet: each corner stands at the average
  // level of the wet columns around it, so where neighbouring columns' water
  // differs a little there is no step to see the sand through.
  const corner = new Float32Array((W + 1) * (D + 1));
  function rewater() {
    const { top, water } = sand;
    const wetMin = sand.rules.wetMin, rest = sand.sea.base;
    for (let z = 0; z <= D; z++)
      for (let x = 0; x <= W; x++) {
        let sum = 0, n = 0;
        for (let dz = -1; dz <= 0; dz++)
          for (let dx = -1; dx <= 0; dx++) {
            const cx = x + dx, cz = z + dz;
            if (cx < 0 || cz < 0 || cx >= W || cz >= D) continue;
            const c = cz * W + cx;
            if (water[c] > wetMin) { sum += top[c] + water[c]; n++; }
          }
        corner[z * (W + 1) + x] = n ? sum / n : 0;
      }
    let q = 0;
    const put = (a, k, d) => { wPos.set(a, q * 18); wDepth.fill(d, q * 6, q * 6 + 6); wKind.fill(k, q * 6, q * 6 + 6); q++; };
    const at = (x, z) => corner[z * (W + 1) + x];
    for (let z = 0; z < D; z++)
      for (let x = 0; x < W; x++) {
        const c = z * W + x, w = water[c];
        if (w <= wetMin) continue;
        const L = top[c] + w;
        const a = at(x, z), b = at(x, z + 1), e = at(x + 1, z + 1), f = at(x + 1, z);
        put([x, a, z, x, b, z + 1, x + 1, e, z + 1, x, a, z, x + 1, e, z + 1, x + 1, f, z], 0, w);
        // At the beach's edge, where its water stands above the still
        // backdrop, draw the water's side so it doesn't look like a tank.
        const sides = [];
        if (x === 0) sides.push([0, z, 0, z + 1, -1, z]);
        if (x === W - 1) sides.push([W, z + 1, W, z, W, z]);
        if (z === 0) sides.push([x + 1, 0, x, 0, x, -1]);
        for (const [ax, az, bx, bz, ox, oz] of sides) {
          // From the still ground outside up to whichever water is higher,
          // the beach's or the open sea's, so there is never a gap between
          // them. Shaded as a side only where the beach's stands well above.
          const ground = backHeight(ox, oz);
          const lo = Math.max(ground, Math.min(L, rest)), hi = Math.max(L, rest > ground ? rest : L);
          if (hi <= lo + 0.02) continue;
          put([ax, lo, az, bx, lo, bz, bx, hi, bz, ax, lo, az, bx, hi, bz, ax, hi, az], L > Math.max(ground, rest) + 0.3 ? 2 : 0, w);
        }
      }
    waterGeo.setDrawRange(0, q * 6);
    for (const a of ['position', 'depth', 'wkind']) waterGeo.attributes[a].needsUpdate = true;
  }

  // ---- the teddies ---------------------------------------------------------------------------

  function partGeometry(part, mats) {
    const vox = partVoxels(part);
    const pos = [], nrm = [], mat = [], idx = [];
    const [px, py, pz] = part.pivot;
    for (const [key, m] of vox) {
      const [x, y, z] = key.split(',').map(Number);
      for (let f = 0; f < 5; f++) {
        const F = FACES[f];
        if (vox.has(`${x + F.n[0]},${y + F.n[1]},${z + F.n[2]}`)) continue;
        const base = pos.length / 3;
        for (const c of F.c) { pos.push(x + c[0] - px, y + c[1] - py, z + c[2] - pz); nrm.push(...F.n); mat.push(mats[m]); }
        idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
      // Bottoms too: the teddy is seen from below when its head tips up.
      if (!vox.has(`${x},${y - 1},${z}`)) {
        const base = pos.length / 3;
        for (const c of [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]) { pos.push(x + c[0] - px, y + c[1] - py, z + c[2] - pz); nrm.push(0, -1, 0); mat.push(mats[m]); }
        idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    geo.setAttribute('mat', new THREE.Float32BufferAttribute(mat, 1));
    geo.setIndex(idx);
    return geo;
  }

  const teddyViews = world.teddies.map((t) => {
    const root = new THREE.Group();
    root.scale.setScalar(TEDDY_SCALE);
    const material = solidMat(KIND.teddy);
    const parts = {};
    for (const part of TEDDY_PARTS) {
      const g = new THREE.Group();
      const mesh = new THREE.Mesh(partGeometry(part, TEDDY_MATS[t.colour]), material);
      mesh.frustumCulled = false;
      g.add(mesh);
      parts[part.name] = { group: g, part };
    }
    for (const { group, part } of Object.values(parts)) {
      const parent = part.parent ? parts[part.parent] : null;
      const [px, py, pz] = part.pivot;
      if (parent) { const [qx, qy, qz] = parent.part.pivot; group.position.set(px - qx, py - qy, pz - qz); parent.group.add(group); }
      else { group.position.set(px, py, pz); root.add(group); }
    }
    scene.add(root);
    return { t, root, parts, material };
  });
  function poseTeddies() {
    for (const v of teddyViews) {
      const { t, root, parts, material } = v;
      const p = posture(t, world.ms);
      root.position.set(t.cx, t.y + p.sink * TEDDY_SCALE, t.cz);
      for (const [name, { group }] of Object.entries(parts)) {
        const a = p[name];
        group.rotation.set(a.pitch, 0, a.roll);
      }
      material.uniforms.uShift.value = t.wet ? 1 : 0;
    }
  }

  // ---- the handful, falling grains, flying grains, splashes, the shadow --------------------------

  const cube = (s) => new THREE.BoxGeometry(s, s, s);
  function instanced(size, n, kind, opt) {
    const geo = cube(size);
    const im = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    geo.setAttribute('imat', im);
    const mesh = new THREE.InstancedMesh(geo, solidMat(kind, opt), n);
    mesh.count = 0;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { mesh, im };
  }
  const m4 = new THREE.Matrix4();

  // The handful at the fingertip: a ball of little cubes, wet and dry mixed
  // as it holds them. Drawn over everything, so nothing hides it.
  const CLUMP_STEP = 0.62;
  const ballPts = [];
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) for (let k = -4; k <= 4; k++) ballPts.push([i, j, k, i * i + (j * 1.25) ** 2 + k * k + (j < 0 ? 0.3 : 0)]);
  ballPts.sort((a, b) => a[3] - b[3] || a[1] - b[1] || a[0] - b[0] || a[2] - b[2]);
  const clump = instanced(CLUMP_STEP, 160, KIND.clump, { cls: 1, front: true });
  const clumpAt = new THREE.Vector3();
  let clumpShown = false;

  const grains = instanced(0.45, 1500, KIND.clump, { cls: 1 });
  const flyers = []; // grains flying from the ring into the handful: { from, t0, mat }
  const flying = instanced(0.4, 200, KIND.clump, { cls: 1, front: true });
  const splashes = []; // { x, y, z, vx, vy, vz, t0 }
  const splash = instanced(0.35, 80, KIND.clump, { cls: 1 });

  // The shadow: the columns a handful will land on, or a press would lift from.
  const shadowSet = [];

  // What the page tells the view about the hand each frame: where the
  // pointer is, and whether it is a finger (then the handful is drawn above
  // it, where the finger doesn't hide it).
  const pointer = { x: 0, y: 0, on: false, touch: false };
  let lastFall = null; // the handful falling: { from, to, t0, ms }

  function placeClump(now) {
    const h = world.hand;
    let n = world.held(), wet = h.wet;
    clumpShown = false;
    if (h.state !== 'empty' && n > 0) {
      const spot = new THREE.Vector3(h.x + 0.5, sand.topAt(h.x, h.z) + 0.5, h.z + 0.5);
      if (h.state !== 'orphan' && pointer.on) {
        // Along the ray through a point just above the finger, as far away as
        // the spot, or nearer when the camera is far out, so a full hand is
        // always about 40 CSS pixels across. It is drawn in front of
        // everything, so how near only decides how big.
        const lift = pointer.touch ? 78 : 30;
        rayThrough(pointer.x, pointer.y - lift, tmpRay);
        const big = (2.4 * cssH) / (40 * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
        clumpAt.copy(tmpRay.origin).addScaledVector(tmpRay.direction, Math.min(camera.position.distanceTo(spot), big));
      } else clumpAt.copy(spot).add(new THREE.Vector3(0, 3.5, 0));
      clumpShown = true;
    } else if (lastFall && now - lastFall.t0 < lastFall.ms) {
      const u = (now - lastFall.t0) / lastFall.ms;
      clumpAt.lerpVectors(lastFall.from, lastFall.to, u * u);
      n = lastFall.n; wet = lastFall.wet;
      clumpShown = true;
    }
    if (!clumpShown) { clump.mesh.count = 0; return; }
    const k = Math.min(n, 160);
    for (let g = 0; g < k; g++) {
      const [i, j, l] = ballPts[g];
      m4.makeTranslation(clumpAt.x + i * CLUMP_STEP, clumpAt.y + j * CLUMP_STEP, clumpAt.z + l * CLUMP_STEP);
      clump.mesh.setMatrixAt(g, m4);
      // Wet grains spread through it in proportion.
      const mat = Math.floor(((g + 1) * wet) / n) > Math.floor((g * wet) / n) ? MAT.wet : MAT.dry;
      clump.im.array[g] = mat * 8 + Math.max(0, Math.min(2, -j));
    }
    clump.mesh.count = k;
    clump.mesh.instanceMatrix.needsUpdate = true;
    clump.im.needsUpdate = true;
  }

  function onEvent(kind, d) {
    const now = performance.now();
    if (kind === 'grab' || kind === 'grow') {
      for (const [x, y, z] of d.from || []) if (flyers.length < 200) flyers.push({ from: new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5), t0: now + Math.random() * 60, mat: sand.type[(z * W + x) * H + y] === DRY ? MAT.dry : MAT.wet });
    } else if (kind === 'drop') {
      lastFall = { from: clumpAt.clone(), to: new THREE.Vector3(d.x + 0.5, sand.topAt(d.x, d.z) + 1, d.z + 0.5), t0: now, ms: 90, n: d.cells, wet: d.wet };
    } else if (kind === 'splash') {
      const y = sand.top[d.z * W + d.x] + sand.water[d.z * W + d.x];
      for (let k = 0; k < 12; k++) {
        const a = Math.random() * Math.PI * 2, s = 0.02 + Math.random() * 0.03;
        splashes.push({ x: d.x + 0.5, y, z: d.z + 0.5, vx: Math.cos(a) * s, vy: 0.05 + Math.random() * 0.05, vz: Math.sin(a) * s, t0: now });
      }
    }
  }
  // The grains a grab takes were already gone from the grid when the event
  // came; their material is read from the grab's wetness instead.
  function placeFlyers(now) {
    let k = 0;
    for (let i = flyers.length - 1; i >= 0; i--) {
      const f = flyers[i];
      const u = (now - f.t0) / 170;
      if (u >= 1 || !clumpShown) { flyers.splice(i, 1); continue; }
      if (u < 0) continue;
      const p = new THREE.Vector3().lerpVectors(f.from, clumpAt, u);
      p.y += Math.sin(u * Math.PI) * 1.2;
      m4.makeTranslation(p.x, p.y, p.z);
      flying.mesh.setMatrixAt(k, m4);
      flying.im.array[k] = (world.hand.wet > world.hand.dry ? MAT.wet : MAT.dry) * 8;
      k++;
    }
    flying.mesh.count = k;
    flying.mesh.instanceMatrix.needsUpdate = true;
    flying.im.needsUpdate = true;
  }
  function placeSplashes(now) {
    let k = 0;
    for (let i = splashes.length - 1; i >= 0; i--) {
      const s = splashes[i];
      const t = (now - s.t0) / 16;
      if (t > 34) { splashes.splice(i, 1); continue; }
      m4.makeTranslation(s.x + s.vx * t, s.y + s.vy * t - 0.004 * t * t, s.z + s.vz * t);
      splash.mesh.setMatrixAt(k, m4);
      splash.im.array[k] = MAT.foam * 8;
      k++;
    }
    splash.mesh.count = k;
    splash.mesh.instanceMatrix.needsUpdate = true;
    splash.im.needsUpdate = true;
  }
  function placeGrains() {
    const ps = sand.particles;
    const n = Math.min(ps.length, 1500);
    for (let k = 0; k < n; k++) {
      m4.makeTranslation(ps[k].x, ps[k].y + 0.2, ps[k].z);
      grains.mesh.setMatrixAt(k, m4);
      grains.im.array[k] = (ps[k].t === DRY ? MAT.dry : MAT.wet) * 8;
    }
    grains.mesh.count = n;
    grains.mesh.instanceMatrix.needsUpdate = true;
    grains.im.needsUpdate = true;
  }
  function setPreview(p) {
    for (const c of shadowSet) shadowData[c] = 0;
    shadowSet.length = 0;
    if (p && p.ok) {
      const v = p.kind === 'drop' ? 255 : 128;
      for (const [x, , z] of p.cells) { const c = z * W + x; if (!shadowData[c]) { shadowData[c] = v; shadowSet.push(c); } }
    }
    shadowTex.needsUpdate = true;
  }

  // ---- the second pass ---------------------------------------------------------------------------

  const post = mk(POST_VS, POST_FS, {
    tColor: { value: null }, tDepth: { value: null }, tRamp: { value: rampTex },
    uRes: { value: new THREE.Vector2(1, 1) }, uNear: { value: camera.near }, uFar: { value: camera.far },
    uHorizon: { value: 0.8 }, uYaw: { value: 0 },
  }, { depthTest: false, depthWrite: false });
  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));

  // ---- the camera ----------------------------------------------------------------------------------
  // Free, and never needed: the first view shows all three teddies, the
  // shore and room to build. It turns about a point on the beach, never goes
  // under the sand or straight overhead, and that point stays over the beach.

  const LIM = { pitchMin: THREE.MathUtils.degToRad(24), pitchMax: THREE.MathUtils.degToRad(66), distMin: 14, distMax: 120 };
  const cam = { yaw: 0, pitch: THREE.MathUtils.degToRad(opts.elevation ?? 38), dist: 80, tx: W / 2, tz: D / 2, ty: 8 };
  const want = { ...cam };
  const tmpRay = new THREE.Ray();
  const tmpV = new THREE.Vector3();

  function clampCam(c) {
    c.pitch = Math.max(LIM.pitchMin, Math.min(LIM.pitchMax, c.pitch));
    c.dist = Math.max(LIM.distMin, Math.min(LIM.distMax, c.dist));
    c.tx = Math.max(0, Math.min(W, c.tx));
    c.tz = Math.max(0, Math.min(D, c.tz));
    c.ty = sand.surfaceAt(Math.round(c.tx), Math.round(c.tz));
    // Never under the ground: tip up until the camera clears what is below it.
    for (let k = 0; k < 40; k++) {
      const cp = Math.cos(c.pitch), x = c.tx - Math.sin(c.yaw) * cp * c.dist, z = c.tz - Math.cos(c.yaw) * cp * c.dist;
      const y = c.ty + Math.sin(c.pitch) * c.dist;
      const ground = inBeach(Math.floor(x), Math.floor(z)) ? sand.top[Math.floor(z) * W + Math.floor(x)] : backHeight(Math.floor(x), Math.floor(z));
      if (y >= ground + 3 || c.pitch >= LIM.pitchMax) break;
      c.pitch = Math.min(LIM.pitchMax, c.pitch + 0.02);
    }
  }
  function placeCamera() {
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    camera.position.set(cam.tx - Math.sin(cam.yaw) * cp * cam.dist, cam.ty + sp * cam.dist, cam.tz - Math.cos(cam.yaw) * cp * cam.dist);
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    camera.updateMatrixWorld();
    // Where the horizon falls on screen, for the sky.
    const far = tmpV.set(camera.position.x + Math.sin(cam.yaw) * 2000, sand.sea.base, camera.position.z + Math.cos(cam.yaw) * 2000).project(camera);
    post.uniforms.uHorizon.value = (far.y + 1) / 2;
    post.uniforms.uYaw.value = cam.yaw;
  }
  // Ease toward what was asked for (the turn buttons, the first view).
  function easeCamera() {
    let moved = false;
    for (const k of ['yaw', 'pitch', 'dist', 'tx', 'tz']) {
      const d = want[k] - cam[k];
      if (Math.abs(d) > 1e-4) { cam[k] += d * 0.2; moved = true; } else cam[k] = want[k];
    }
    clampCam(cam);
    placeCamera();
    return moved;
  }
  // A change that follows the fingers: at once, no easing.
  function setNow(fn) {
    fn(cam);
    clampCam(cam);
    Object.assign(want, cam);
    placeCamera();
  }

  function rayThrough(clientX, clientY, out) {
    const r = canvas.getBoundingClientRect();
    tmpV.set(((clientX - r.left) / r.width) * 2 - 1, -(((clientY - r.top) / r.height) * 2 - 1), 0.5).unproject(camera);
    out.origin.copy(camera.position);
    out.direction.copy(tmpV).sub(camera.position).normalize();
    return out;
  }
  // Where a screen point meets the level of the camera's point on the beach.
  function groundAt(clientX, clientY, y = cam.ty) {
    rayThrough(clientX, clientY, tmpRay);
    const t = (y - tmpRay.origin.y) / tmpRay.direction.y;
    if (!(t > 0)) return null;
    return tmpRay.origin.clone().addScaledVector(tmpRay.direction, t);
  }

  const control = {
    get yaw() { return cam.yaw; },
    get pitch() { return cam.pitch; },
    get dist() { return cam.dist; },
    get target() { return { x: cam.tx, y: cam.ty, z: cam.tz }; },
    // Two fingers: twist turns, pinch zooms, and the beach under them follows them.
    gesture(a0, a1, b0, b1) {
      const ang = (p, q) => Math.atan2(q.y - p.y, q.x - p.x);
      const span = (p, q) => Math.hypot(q.x - p.x, q.y - p.y);
      const mid = (p, q) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
      let dA = ang(b0, b1) - ang(a0, a1);
      if (dA > Math.PI) dA -= 2 * Math.PI; else if (dA < -Math.PI) dA += 2 * Math.PI;
      const s = span(a0, a1) / Math.max(1, span(b0, b1));
      const ma = mid(a0, a1), mb = mid(b0, b1);
      const g0 = groundAt(ma.x, ma.y);
      setNow((c) => { c.yaw += dA; c.dist *= s; });
      const g1 = groundAt(mb.x, mb.y);
      if (g0 && g1) setNow((c) => { c.tx += g0.x - g1.x; c.tz += g0.z - g1.z; });
    },
    // Mouse: right-drag turns and tips, the wheel zooms.
    orbit(dx, dy) { setNow((c) => { c.yaw += dx * 0.008; c.pitch += dy * 0.006; }); },
    zoom(f) { setNow((c) => { c.dist *= f; }); },
    // Drag the beach: the ground under one screen point moves to another.
    drag(x0, y0, x1, y1) {
      const g0 = groundAt(x0, y0), g1 = groundAt(x1, y1);
      if (g0 && g1) setNow((c) => { c.tx += g0.x - g1.x; c.tz += g0.z - g1.z; });
    },
    // The turn buttons: an eighth of a turn, eased.
    turn(dir) { want.yaw += (dir * Math.PI) / 4; },
    frame: () => frame(),
  };

  // The first view: the three teddies, the shore below the nearest, and
  // room around them, as large as the screen allows below the top bar.
  function frame(snap = true) {
    const pts = [];
    for (const t of world.teddies) {
      for (const [x, z] of [[t.x0 - 3, t.z0 - 2], [t.x1 + 3, t.z0 - 2], [t.x0 - 3, t.z1 + 2], [t.x1 + 3, t.z1 + 2]]) {
        pts.push(new THREE.Vector3(x, t.y, z), new THREE.Vector3(x, t.y + TEDDY_HEIGHT, z));
      }
    }
    const near = world.teddies.reduce((a, t) => (t.z0 < a.z0 ? t : a), world.teddies[0] || { x0: W / 2, x1: W / 2, z0: 6 });
    for (const x of [near.x0 - 6, near.x1 + 6]) pts.push(new THREE.Vector3(x, sand.sea.base, Math.max(0, shore - 3)));
    const top = (opts.safeTop ?? 64) / Math.max(1, cssH), bottom = (opts.safeBottom ?? 64) / Math.max(1, cssH), side = 0.04;
    const fits = () => {
      let x0 = 1, x1 = -1, y0 = 1, y1 = -1;
      for (const p of pts) { const q = p.clone().project(camera); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
      return { x0, x1, y0, y1 };
    };
    const c = { ...cam, yaw: opts.yaw ?? -0.25 };
    // Aim at the middle of the points, then back off until they fit, and
    // shift so they sit in the middle of the room below the top bar.
    let cx = 0, cz = 0;
    for (const p of pts) { cx += p.x; cz += p.z; }
    c.tx = cx / pts.length; c.tz = cz / pts.length;
    for (let pass = 0; pass < 4; pass++) {
      let lo = LIM.distMin, hi = LIM.distMax;
      for (let k = 0; k < 30; k++) {
        c.dist = (lo + hi) / 2;
        Object.assign(cam, c); clampCam(cam); placeCamera();
        const b = fits();
        const ok = b.x0 > -1 + side * 2 && b.x1 < 1 - side * 2 && b.y1 < 1 - top * 2 && b.y0 > -1 + bottom * 2;
        if (ok) hi = c.dist; else lo = c.dist;
      }
      c.dist = hi;
      Object.assign(cam, c); clampCam(cam); placeCamera();
      const b = fits();
      // Screen offsets of the box's middle from the middle of the safe room.
      const wantY = ((1 - top * 2) + (-1 + bottom * 2)) / 2, gotY = (b.y0 + b.y1) / 2;
      const gotX = (b.x0 + b.x1) / 2;
      const r = canvas.getBoundingClientRect();
      const sx = r.left + ((gotX + 1) / 2) * cssW, sy = r.top + ((1 - gotY) / 2) * cssH;
      const tx = r.left + cssW / 2, ty = r.top + ((1 - wantY) / 2) * cssH;
      const g0 = groundAt(sx, sy), g1 = groundAt(tx, ty);
      if (g0 && g1) { c.tx += g0.x - g1.x; c.tz += g0.z - g1.z; }
    }
    Object.assign(cam, c); clampCam(cam); placeCamera();
    if (snap) Object.assign(want, cam);
  }

  // ---- sizing and drawing -------------------------------------------------------------------------

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    cssW = r.width; cssH = r.height;
    AW = Math.max(2, Math.round(cssW / PX));
    AH = Math.max(2, Math.round(cssH / PX));
    renderer.setSize(AW, AH, false);
    camera.aspect = AW / AH;
    camera.updateProjectionMatrix();
    if (rt) { rt.depthTexture.dispose(); rt.dispose(); }
    rt = new THREE.WebGLRenderTarget(AW, AH, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
    rt.depthTexture = new THREE.DepthTexture(AW, AH);
    rt.depthTexture.type = THREE.UnsignedIntType;
    post.uniforms.tColor.value = rt.texture;
    post.uniforms.tDepth.value = rt.depthTexture;
    post.uniforms.uRes.value.set(AW, AH);
    placeCamera();
  }

  function draw(now) {
    easeCamera();
    remesh();
    rewater();
    poseTeddies();
    placeGrains();
    placeClump(now);
    placeFlyers(now);
    placeSplashes(now);
    waterMat.uniforms.uTime.value = now;
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
  }

  // What is under a screen point: a teddy, or the first block or water the
  // ray from the camera meets, as a hit on the grid. While a handful is
  // carried the teddies are looked through: they can't take sand, and the
  // shadow shows where it will land behind them.
  function pick(clientX, clientY, teddies = true) {
    rayThrough(clientX, clientY, tmpRay);
    const o = tmpRay.origin, v = tmpRay.direction;
    let best = null, bt = Infinity;
    for (const t of teddies ? world.teddies : []) {
      const box = new THREE.Box3(new THREE.Vector3(t.x0 + 0.2, t.y, t.z0 + 0.2), new THREE.Vector3(t.x1 - 0.2, t.y + TEDDY_HEIGHT - 0.3, t.z1 - 0.2));
      const p = tmpRay.intersectBox(box, tmpV);
      if (p) {
        const d = p.distanceTo(o);
        if (d < bt) { bt = d; best = { x: t.x0 + 1, z: t.z0 + 1, y: t.y - 1, c: (t.z0 + 1) * W + t.x0 + 1, water: false, depth: 0, teddy: t.id }; }
      }
    }
    const hit = sand.raycast(o.x, o.y, o.z, v.x, v.y, v.z);
    if (hit) {
      const box = new THREE.Box3(new THREE.Vector3(hit.x, hit.water ? sand.top[hit.c] : hit.y, hit.z), new THREE.Vector3(hit.x + 1, hit.water ? sand.top[hit.c] + hit.depth : hit.y + 1, hit.z + 1));
      const p = tmpRay.intersectBox(box, tmpV);
      const d = p ? p.distanceTo(o) : Infinity;
      if (d < bt) best = hit;
    }
    return best;
  }

  function project(x, y, z) {
    const p = tmpV.set(x, y, z).project(camera);
    return { x: ((p.x + 1) / 2) * cssW, y: ((1 - p.y) / 2) * cssH, behind: p.z > 1 };
  }

  // For the browser check: draw a frame, copy the canvas into a 2D one in
  // the same task, and count its colours against the active palette.
  function capture() {
    draw(performance.now());
    const c2 = document.createElement('canvas');
    c2.width = AW; c2.height = AH;
    const g = c2.getContext('2d');
    g.drawImage(canvas, 0, 0);
    const data = g.getImageData(0, 0, AW, AH).data;
    const allowed = new Set(pal.all.map(([r, gg, b]) => (r << 16) | (gg << 8) | b));
    const seen = new Map();
    let outside = 0;
    for (let i = 0; i < data.length; i += 4) {
      const k = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
      seen.set(k, (seen.get(k) || 0) + 1);
      if (!allowed.has(k)) outside++;
    }
    const hex = (k) => `#${k.toString(16).padStart(6, '0').toUpperCase()}`;
    return { w: AW, h: AH, palette: pal.name, outside, colours: [...seen].sort((a, b) => b[1] - a[1]).map(([k, n]) => [hex(k), n]) };
  }

  return {
    resize, draw, pick, project, capture, onEvent, frame,
    camera: control,
    setPreview,
    setPointer: (p) => Object.assign(pointer, p),
    setPalette,
    get size() { return { w: AW, h: AH, px: PX }; },
    get chunksVisible() { return chunks.filter((c) => c.mesh.visible).length; },
  };
}
