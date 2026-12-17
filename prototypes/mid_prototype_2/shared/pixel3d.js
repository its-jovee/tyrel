// The pixelated 3D view: the beach as real 3D blocks with three.js, rendered
// small, scaled up without smoothing, and reduced to the four tones in a
// shader. Reads the world, never writes it.
//
// Two passes. The first draws the blocks, the water, the falling grains and
// the ghost into a small target, and every pixel comes out as a tone (0-3),
// a kind (sand, packed, water...) and its depth: light and shade are worked
// out per face and dithered between tones, and the speckle belongs to the
// sand, not the screen. The second pass draws a dark outline where depth
// jumps (silhouettes and the rims of steps), outlines packed sand, puts foam
// where water meets sand, and maps the tones to the palette.
//
// The camera sits at a fixed height and turns in 45 degree steps. Picking is
// a ray from the camera through the pixel, walked through the grid by the
// same sand.raycast the isometric view uses.

import * as THREE from 'three';
import { DRY, WET, LOOSE, PACKED, ROCK } from './sand.js';
import { readPalette } from './palette.js';

const KIND = { sky: 0, sand: 1, packed: 2, water: 3, ghost: 4, grain: 5 };

const COMMON = /* glsl */ `
  float hash3(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.x + p.y) * p.z);
  }
  float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
  float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
`;

const VOXEL_VS = /* glsl */ `
  attribute vec4 info; // material, face, corner shade, flags (1 built, 2 backdrop)
  varying vec3 vPos;
  varying vec4 vInfo;
  void main() {
    vPos = position;
    vInfo = info;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Faces: 0 top, 1 +x, 2 -x, 3 +z, 4 -z. The sun is up, to the left and
// toward the viewer, so -x and +z faces are lit, +x and -z in shade.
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
    float mat = floor(vInfo.x + 0.5), face = floor(vInfo.y + 0.5), flags = floor(vInfo.w + 0.5);
    bool top = face < 0.5;
    bool lit = face > 1.5 && face < 3.5;
    vec3 n = faceNormal(face);
    float h = hash3(floor((vPos - n * 0.01) * 4.0) + face * 17.0);
    vec2 px = gl_FragCoord.xy;
    float checker = mod(floor(px.x) + floor(px.y), 2.0);
    float t;
    if (mat == ${DRY}.0) t = top ? (h < 0.07 ? 1.0 : 0.0) : lit ? (h < 0.13 ? 2.0 : 1.0) : (h < 0.13 ? 3.0 : 2.0);
    else if (mat == ${WET}.0) t = top ? (h < 0.31 ? 2.0 : h > 0.965 ? 0.0 : 1.0) : lit ? (h < 0.27 ? 3.0 : 2.0) : (h < 0.16 ? 2.0 : 3.0);
    else if (mat == ${LOOSE}.0) t = (top ? 1.0 : 2.0) + checker;
    else if (mat == ${PACKED}.0) t = top ? 0.0 : lit ? 1.0 : 2.0;
    else if (mat == ${ROCK}.0) t = 3.0;
    else t = top ? 0.0 : lit ? 1.0 : 2.0;
    // Corners where blocks meet are a little in shade, dithered.
    if (top && vInfo.z / 3.0 > bayer4(px) + 0.15) t += 1.0;
    float kind = mat == ${PACKED}.0 ? ${KIND.packed}.0 : ${KIND.sand}.0;
    float built = mod(flags, 2.0);
    // Past the patch: a still backdrop, flat and a tone down.
    if (flags >= 2.0) { t = top ? 1.0 : lit ? 2.0 : 3.0; if (top && mat == ${WET}.0) t = 2.0; }
    gl_FragColor = vec4(min(t, 3.0) / 3.0, kind / 7.0, built, flags >= 2.0 ? 1.0 : 0.0);
  }
`;

const WATER_VS = /* glsl */ `
  attribute float depth;
  attribute float backdrop;
  varying vec3 vPos;
  varying float vDepth;
  varying float vBack;
  void main() {
    vPos = position;
    vDepth = depth;
    vBack = backdrop;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const WATER_FS = /* glsl */ `
  ${COMMON}
  uniform float uTime;
  varying vec3 vPos;
  varying float vDepth;
  varying float vBack;
  void main() {
    vec2 px = gl_FragCoord.xy;
    // A thin film lets the sand show through: one pixel in four where it is
    // barely there, every other pixel where it is shallow.
    vec2 q = floor(px);
    if (vDepth < 0.25 && (mod(q.x, 2.0) + mod(q.y, 2.0)) > 0.5) discard;
    if (vDepth < 0.45 && mod(q.x + q.y, 2.0) > 0.5) discard;
    float t = vDepth < 1.6 ? 2.0 : 3.0;
    // Short dashes drifting along the water, a tone lighter.
    float lane = floor(vPos.z * 1.2);
    float run = floor((vPos.x + uTime * 0.0012 * (mod(lane, 2.0) * 2.0 - 1.0)) * 1.1 + hash3(vec3(lane, 1.0, 2.0)) * 9.0);
    if (hash3(vec3(run, lane, 3.0)) < 0.1 && fract(vPos.z * 1.2) < 0.3) t -= 1.0;
    gl_FragColor = vec4(t / 3.0, ${KIND.water}.0 / 7.0, 0.0, vBack);
  }
`;

const GHOST_FS = /* glsl */ `
  uniform float uMode; // 0 add, 1 take or pack, 2 not possible
  uniform float uBlink;
  void main() {
    vec2 px = floor(gl_FragCoord.xy);
    float odd = mod(px.x + px.y + uBlink, 2.0);
    float t;
    if (uMode > 1.5) { if (mod(px.x, 2.0) + mod(px.y, 2.0) > 0.5) discard; t = 3.0; }
    else if (uMode > 0.5) { if (odd < 0.5) discard; t = 3.0; }
    else t = odd > 0.5 ? 3.0 : 0.0;
    gl_FragColor = vec4(t / 3.0, ${KIND.ghost}.0 / 7.0, 0.0, 0.0);
  }
`;

const GRAIN_FS = /* glsl */ `
  void main() { gl_FragColor = vec4(0.0, ${KIND.grain}.0 / 7.0, 1.0, 0.0); }
`;

const SIMPLE_VS = /* glsl */ `
  void main() { gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }
`;

const POST_VS = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const POST_FS = /* glsl */ `
  ${COMMON}
  uniform sampler2D tColor;
  uniform sampler2D tDepth;
  uniform vec2 uRes;
  uniform vec3 uPal[4];
  uniform float uNear;
  uniform float uFar;
  uniform float uHorizon;
  varying vec2 vUv;
  float dist(vec2 uv) {
    float z = texture2D(tDepth, uv).x;
    if (z >= 1.0) return 1e6;
    return (uNear * uFar) / ((uFar - uNear) * z - uFar) * -1.0;
  }
  float kindAt(vec2 uv) { return floor(texture2D(tColor, uv).g * 7.0 + 0.5); }
  void main() {
    vec2 px = 1.0 / uRes;
    vec4 c = texture2D(tColor, vUv);
    float k = floor(c.g * 7.0 + 0.5);
    float t = floor(c.r * 3.0 + 0.5);
    vec2 sp = floor(vUv * uRes);
    if (k < 0.5) {
      // The sky: lightest, with a dithered band of haze at the horizon and
      // a few streaks of cloud.
      float above = sp.y - uHorizon * uRes.y;
      t = 0.0;
      if (above < 10.0 && bayer4(sp) * 10.0 > above) t = 1.0;
      if (hash3(vec3(floor(sp.x / 7.0), sp.y, 5.0)) < 0.05 && mod(sp.y, 3.0) < 1.0 && above > 14.0) t = 1.0;
      gl_FragColor = vec4(uPal[0], 1.0);
      if (t > 0.5) gl_FragColor = vec4(uPal[1], 1.0);
      return;
    }
    float d = dist(vUv);
    vec2 o[4];
    o[0] = vec2(px.x, 0.0); o[1] = vec2(-px.x, 0.0); o[2] = vec2(0.0, px.y); o[3] = vec2(0.0, -px.y);
    bool built = c.b > 0.5;
    bool back = c.a > 0.5;
    // How far back a neighbour must be for an outline: every step on built
    // sand, only real drops on the untouched beach.
    float jump = built ? 0.012 : 0.05;
    for (int i = 0; i < 4; i++) {
      vec2 uv = vUv + o[i];
      float dn = dist(uv);
      float kn = kindAt(uv);
      if (k == ${KIND.water}.0) {
        // Foam where water meets sand that stands at or in front of it.
        if ((kn == ${KIND.sand}.0 || kn == ${KIND.packed}.0) && dn < d * 1.004 && !back) t = 0.0;
      } else if (k != ${KIND.ghost}.0) {
        if (dn > d * (1.0 + jump) + 0.25) t = 3.0;
        if (k == ${KIND.packed}.0 && kn != ${KIND.packed}.0 && dn < d * (1.0 + jump)) t = 3.0;
      }
    }
    if (k == ${KIND.grain}.0) t = 3.0;
    gl_FragColor = vec4(uPal[int(t)], 1.0);
  }
`;

// The four faces' corners, counter-clockwise seen from outside.
const FACES = [
  { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] }, // top
  { n: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] }, // +x
  { n: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] }, // -x
  { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] }, // +z
  { n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] }, // -z
];

export async function createPixelView(canvas, world, opts = {}) {
  const sand = world.sand;
  const { W, D, H } = sand;
  const pal = readPalette();
  const PX = opts.pixel ?? 2.5; // one rendered pixel, in CSS pixels
  const CHUNK = 16;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(1);
  renderer.autoClear = true;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const FOV = opts.fov ?? 44;
  const camera = new THREE.PerspectiveCamera(FOV, 0.5, 4, 900);
  const target = new THREE.Vector3(W / 2, 6, D * 0.56);
  const cam = { angle: 0, want: 0, elev: THREE.MathUtils.degToRad(opts.elevation ?? 40), dist: opts.distance ?? 88 };

  let AW = 2, AH = 2, cssW = 1, cssH = 1;
  let rt = null;

  const voxelMat = new THREE.ShaderMaterial({ vertexShader: VOXEL_VS, fragmentShader: VOXEL_FS });
  const waterMat = new THREE.ShaderMaterial({ vertexShader: WATER_VS, fragmentShader: WATER_FS, uniforms: { uTime: { value: 0 } } });
  const ghostMat = new THREE.ShaderMaterial({ vertexShader: SIMPLE_VS, fragmentShader: GHOST_FS, uniforms: { uMode: { value: 0 }, uBlink: { value: 0 } }, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const grainMat = new THREE.ShaderMaterial({ vertexShader: SIMPLE_VS, fragmentShader: GRAIN_FS });

  // ---- meshing the blocks ----------------------------------------------------------

  const sceneTop = (x, z) => (x >= 0 && z >= 0 && x < W && z < D ? sand.top[z * W + x] : sand.surfaceAt(x, z));
  const solidAt = (x, y, z) => {
    if (y < 0) return true;
    if (x >= 0 && z >= 0 && x < W && z < D) return y < H && sand.type[(z * W + x) * H + y] !== 0;
    return y < sand.surfaceAt(x, z);
  };

  // Build the faces of the columns in [x0, x1) x [z0, z1). Inside the patch
  // from the live grid; outside it from the untouched beach, as backdrop.
  function meshColumns(x0, x1, z0, z1, backdrop) {
    const pos = [], info = [], idx = [];
    const face = (x, y, z, f, mat, ao, flags) => {
      const F = FACES[f];
      const base = pos.length / 3;
      for (let k = 0; k < 4; k++) {
        const c = F.c[k];
        pos.push(x + c[0], y + c[1], z + c[2]);
        info.push(mat, f, ao ? ao[k] : 0, flags);
      }
      // Flip the quad's diagonal toward the darker corners, so shade is even.
      if (ao && ao[0] + ao[2] > ao[1] + ao[3]) idx.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
      else idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    const occ = (x, y, z) => (solidAt(x, y, z) ? 1 : 0);
    const cornerAo = (x, y, z) => {
      // For each corner of a top face: the two sides and the corner above it.
      const out = [0, 0, 0, 0];
      const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
      for (let k = 0; k < 4; k++) {
        const [dx, dz] = corners[k];
        const s1 = occ(x + dx, y + 1, z), s2 = occ(x, y + 1, z + dz), cc = occ(x + dx, y + 1, z + dz);
        out[k] = s1 && s2 ? 3 : s1 + s2 + cc;
      }
      return out;
    };
    for (let z = z0; z < z1; z++)
      for (let x = x0; x < x1; x++) {
        const h = sceneTop(x, z);
        const lo = Math.max(0, Math.min(h - 1, sceneTop(x + 1, z), sceneTop(x - 1, z), sceneTop(x, z + 1), sceneTop(x, z - 1)));
        const inPatch = !backdrop;
        const base = inPatch ? sand.baseline[z * W + x] : h;
        for (let y = lo; y < h; y++) {
          let mat;
          if (inPatch) { mat = sand.type[(z * W + x) * H + y]; if (!mat) continue; }
          else mat = y < 5 || z < sand.sea.shore + 6 ? WET : DRY;
          const flags = (y >= base ? 1 : 0) | (backdrop ? 2 : 0);
          if (!solidAt(x, y + 1, z)) face(x, y, z, 0, mat, cornerAo(x, y, z), flags);
          if (!solidAt(x + 1, y, z)) face(x, y, z, 1, mat, null, flags);
          if (!solidAt(x - 1, y, z)) face(x, y, z, 2, mat, null, flags);
          if (!solidAt(x, y, z + 1)) face(x, y, z, 3, mat, null, flags);
          if (!solidAt(x, y, z - 1)) face(x, y, z, 4, mat, null, flags);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('info', new THREE.Float32BufferAttribute(info, 4));
    g.setIndex(idx);
    return g;
  }

  // The patch, in chunks of 16 x 16 columns that are rebuilt when they change.
  const NCX = Math.ceil(W / CHUNK), NCZ = Math.ceil(D / CHUNK);
  const chunks = [];
  for (let cz = 0; cz < NCZ; cz++)
    for (let cx = 0; cx < NCX; cx++) {
      const mesh = new THREE.Mesh(new THREE.BufferGeometry(), voxelMat);
      mesh.frustumCulled = false;
      scene.add(mesh);
      chunks.push({ cx, cz, mesh, dirty: true });
    }
  const seen = new Uint32Array(W * D).fill(0xffffffff);
  function remesh() {
    const rev = sand.rev;
    for (let c = 0; c < W * D; c++) {
      if (rev[c] === seen[c]) continue;
      seen[c] = rev[c];
      const x = c % W, z = (c / W) | 0;
      // A column's change can uncover its neighbours' sides and shade their corners.
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, nz = z + dz;
          if (nx < 0 || nz < 0 || nx >= W || nz >= D) continue;
          chunks[((nz / CHUNK) | 0) * NCX + ((nx / CHUNK) | 0)].dirty = true;
        }
    }
    let built = 0;
    for (const ch of chunks) {
      if (!ch.dirty || built > 6) continue;
      ch.dirty = false;
      built++;
      const x0 = ch.cx * CHUNK, z0 = ch.cz * CHUNK;
      ch.mesh.geometry.dispose();
      ch.mesh.geometry = meshColumns(x0, Math.min(W, x0 + CHUNK), z0, Math.min(D, z0 + CHUNK), false);
    }
  }

  // The backdrop: the untouched beach around the patch, and the open sea.
  {
    const M = 56;
    const parts = [
      meshColumns(-M, 0, -8, D + 40, true),
      meshColumns(W, W + M, -8, D + 40, true),
      meshColumns(0, W, D, D + 40, true),
      meshColumns(0, W, -8, 0, true),
    ];
    for (const g of parts) { const m = new THREE.Mesh(g, voxelMat); m.frustumCulled = false; scene.add(m); }
    const seaGeo = new THREE.BufferGeometry();
    const L = sand.sea.base, X0 = -600, X1 = W + 600, Z0 = -700, Z1 = 0;
    const seaPos = [], seaDepth = [], seaBack = [];
    const quad = (x0, z0, x1, z1) => { seaPos.push(x0, L, z0, x0, L, z1, x1, L, z1, x0, L, z0, x1, L, z1, x1, L, z0); for (let k = 0; k < 6; k++) { seaDepth.push(4); seaBack.push(1); } };
    quad(X0, Z0, X1, -8);
    quad(X0, -8, -M, D + 40);
    quad(W + M, -8, X1, D + 40);
    // The shallows of the backdrop beside the patch, at the resting sea.
    for (let z = -8; z < D + 40; z++)
      for (let x = -M; x < W + M; x++) {
        if (x >= 0 && x < W && z >= -8 && z < D) { if (z >= 0) continue; }
        const h = sand.surfaceAt(x, z);
        if (L <= h + 0.02) continue;
        seaPos.push(x, L, z, x, L, z + 1, x + 1, L, z + 1, x, L, z, x + 1, L, z + 1, x + 1, L, z);
        for (let k = 0; k < 6; k++) { seaDepth.push(L - h); seaBack.push(1); }
      }
    seaGeo.setAttribute('position', new THREE.Float32BufferAttribute(seaPos, 3));
    seaGeo.setAttribute('depth', new THREE.Float32BufferAttribute(seaDepth, 1));
    seaGeo.setAttribute('backdrop', new THREE.Float32BufferAttribute(seaBack, 1));
    const sea = new THREE.Mesh(seaGeo, waterMat);
    sea.frustumCulled = false;
    scene.add(sea);
  }

  // ---- the patch's water, rebuilt every frame -------------------------------------------

  const MAXQ = W * D;
  const wPos = new Float32Array(MAXQ * 18), wDepth = new Float32Array(MAXQ * 6), wBack = new Float32Array(MAXQ * 6);
  const waterGeo = new THREE.BufferGeometry();
  waterGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3).setUsage(THREE.DynamicDrawUsage));
  waterGeo.setAttribute('depth', new THREE.BufferAttribute(wDepth, 1).setUsage(THREE.DynamicDrawUsage));
  waterGeo.setAttribute('backdrop', new THREE.BufferAttribute(wBack, 1));
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.frustumCulled = false;
  scene.add(waterMesh);
  function rewater() {
    const { top, water } = sand;
    const wetMin = sand.rules.wetMin;
    let q = 0;
    for (let z = 0; z < D; z++)
      for (let x = 0; x < W; x++) {
        const c = z * W + x, w = water[c];
        if (w <= wetMin) continue;
        const L = top[c] + w;
        const o = q * 18;
        wPos.set([x, L, z, x, L, z + 1, x + 1, L, z + 1, x, L, z, x + 1, L, z + 1, x + 1, L, z], o);
        wDepth.fill(w, q * 6, q * 6 + 6);
        q++;
      }
    waterGeo.setDrawRange(0, q * 6);
    waterGeo.attributes.position.needsUpdate = true;
    waterGeo.attributes.depth.needsUpdate = true;
  }

  // ---- falling grains and the ghost ----------------------------------------------------------

  const grains = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), grainMat, 1500);
  grains.frustumCulled = false;
  scene.add(grains);
  const ghost = new THREE.InstancedMesh(new THREE.BoxGeometry(1.06, 1.06, 1.06), ghostMat, 200);
  ghost.frustumCulled = false;
  ghost.count = 0;
  scene.add(ghost);
  const m4 = new THREE.Matrix4();
  const preview = { cells: [], kind: null, ok: true };

  function placeGrains() {
    const ps = sand.particles;
    const n = Math.min(ps.length, grains.instanceMatrix.count);
    for (let k = 0; k < n; k++) { m4.makeTranslation(ps[k].x, ps[k].y + 0.2, ps[k].z); grains.setMatrixAt(k, m4); }
    grains.count = n;
    grains.instanceMatrix.needsUpdate = true;
  }
  function placeGhost(now) {
    const cells = preview.cells;
    const n = Math.min(cells.length, 200);
    for (let k = 0; k < n; k++) { const [x, y, z] = cells[k]; m4.makeTranslation(x + 0.5, y + 0.5, z + 0.5); ghost.setMatrixAt(k, m4); }
    ghost.count = n;
    ghost.instanceMatrix.needsUpdate = true;
    ghostMat.uniforms.uMode.value = !preview.ok ? 2 : preview.kind === 'add' ? 0 : 1;
    ghostMat.uniforms.uBlink.value = ((now / 260) | 0) & 1;
  }

  // ---- the post pass ---------------------------------------------------------------------------

  const post = new THREE.ShaderMaterial({
    vertexShader: POST_VS,
    fragmentShader: POST_FS,
    uniforms: {
      tColor: { value: null }, tDepth: { value: null }, uRes: { value: new THREE.Vector2(1, 1) },
      uPal: { value: pal.map(([r, g, b]) => new THREE.Vector3(r / 255, g / 255, b / 255)) },
      uNear: { value: camera.near }, uFar: { value: camera.far }, uHorizon: { value: 0.8 },
    },
    depthTest: false, depthWrite: false,
  });
  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));

  // ---- the camera ---------------------------------------------------------------------------------

  function placeCamera() {
    const a = cam.angle, e = cam.elev, r = cam.dist;
    camera.position.set(target.x + Math.sin(a) * Math.cos(e) * r, target.y + Math.sin(e) * r, target.z + Math.cos(a) * Math.cos(e) * r);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    // Where the horizon falls on screen, for the haze.
    const far = new THREE.Vector3(camera.position.x - Math.sin(a) * 5000, sand.sea.base, camera.position.z - Math.cos(a) * 5000).project(camera);
    post.uniforms.uHorizon.value = (far.y + 1) / 2;
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    cssW = r.width; cssH = r.height;
    AW = Math.max(2, Math.round(cssW / PX));
    AH = Math.max(2, Math.round(cssH / PX));
    renderer.setSize(AW, AH, false);
    camera.aspect = AW / AH;
    // On a tall phone the beach is wider than the view: widen the view a
    // little so the patch's near corners are not cut much.
    camera.fov = FOV * Math.max(1, Math.min(1.35, 0.62 / camera.aspect));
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
    // Turning eases toward the step asked for.
    const d = cam.want - cam.angle;
    if (Math.abs(d) > 1e-3) { cam.angle += d * 0.18; placeCamera(); } else if (cam.angle !== cam.want) { cam.angle = cam.want; placeCamera(); }
    remesh();
    rewater();
    placeGrains();
    placeGhost(now);
    waterMat.uniforms.uTime.value = now;
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
  }

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pick(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -(((clientY - r.top) / r.height) * 2 - 1));
    ray.setFromCamera(ndc, camera);
    const o = ray.ray.origin, v = ray.ray.direction;
    return sand.raycast(o.x, o.y, o.z, v.x, v.y, v.z);
  }

  function project(x, y, z) {
    const p = new THREE.Vector3(x, y, z).project(camera);
    return { x: ((p.x + 1) / 2) * cssW, y: ((1 - p.y) / 2) * cssH };
  }

  return {
    name: '3d',
    resize,
    draw,
    pick,
    project,
    setPreview: (p) => { preview.cells = p ? p.cells : []; preview.kind = p ? p.kind : null; preview.ok = p ? p.ok : true; },
    turn: (dir) => { cam.want += (dir * Math.PI) / 4; },
    get turns() { return Math.round(cam.want / (Math.PI / 4)); },
  };
}
