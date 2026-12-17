// Plays the sandbox in headless Chrome the way a person would, through real
// mouse events, then real touch events on a 390x844 phone. The first check
// knows nothing about the rules: plain clicks on the middle of the screen, a
// second apart. It must build something within 5 seconds. Then: holding
// grows the handful, a drag carries it, wet against dry, a teddy, deep
// water, the camera (right-drag, the wheel, the turn buttons, two-finger
// twist, pinch and drag, carrying to the edge), a second finger putting a
// grab back, and every canvas pixel in the active palette, in both. Saves
// screenshots, with enlarged crops of what is a few pixels wide on a phone.
//
//   npm run serve                      (in another terminal)
//   npm run check
//   npm run check -- --out /some/dir   where the screenshots go (default: ./shots)
//
// Uses Chrome's DevTools protocol over the WebSocket built into Node 22+,
// with the cache disabled so the page always runs the code on disk, and
// software WebGL (SwiftShader): its frame times say nothing about a phone's.

import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = process.env.BASE || 'http://localhost:5177';
const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : def; };
const OUT = arg('out', 'shots');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });

// ---- Chrome and the protocol -------------------------------------------------------

const port = 9300 + Math.floor(Math.random() * 500);
const profile = mkdtempSync(join(tmpdir(), 'beach-check-'));
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
  '--window-size=1280,1000', 'about:blank',
], { stdio: 'ignore' });
const cleanup = () => { try { chrome.kill(); } catch { /* gone */ } try { rmSync(profile, { recursive: true, force: true }); } catch { /* fine */ } };
process.on('exit', cleanup);

async function connect() {
  for (let k = 0; k < 50; k++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch { /* not up yet */ }
    await sleep(200);
  }
  throw new Error('Chrome did not start');
}

const ws = new WebSocket(await connect());
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let seq = 0;
const waiting = new Map();
const errors = [];
ws.addEventListener('message', (m) => {
  const msg = JSON.parse(m.data);
  if (msg.id && waiting.has(msg.id)) { const { ok, no } = waiting.get(msg.id); waiting.delete(msg.id); msg.error ? no(new Error(msg.error.message)) : ok(msg.result); }
  if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
  if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') errors.push(msg.params.entry.text);
});
const send = (method, params = {}) => new Promise((ok, no) => { const id = ++seq; waiting.set(id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};

await send('Runtime.enable');
await send('Log.enable');
await send('Page.enable');
await send('Network.enable');
await send('Network.setCacheDisabled', { cacheDisabled: true });

async function open(path) {
  errors.length = 0;
  await send('Page.navigate', { url: `${BASE}${path}` });
  for (let k = 0; k < 120; k++) {
    await sleep(150);
    try { if (await evaluate('!!(window.__sandbox && window.__sandbox.stats.frames > 5 && document.fonts.status === "loaded")')) return; } catch { /* loading */ }
  }
  throw new Error(`${path} never started: ${errors.join(' | ')}`);
}

const phoneRect = () => evaluate(`(() => { const r = document.querySelector('#phone').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`);
async function shot(name, crops = []) {
  const rect = await phoneRect();
  const { data } = await send('Page.captureScreenshot', { format: 'png', clip: { ...rect, scale: 1 } });
  writeFileSync(join(OUT, `${name}.png`), Buffer.from(data, 'base64'));
  // Enlarged crops, around points on the screen: what is a few pixels wide on a phone.
  for (const [k, c] of crops.entries()) {
    const w = c.w || 130, h = c.h || 110;
    const clip = { x: Math.max(rect.x, c.x - w / 2), y: Math.max(rect.y, c.y - h / 2), width: w, height: h, scale: 3 };
    const r = await send('Page.captureScreenshot', { format: 'png', clip });
    writeFileSync(join(OUT, `${name}-zoom${k + 1}.png`), Buffer.from(r.data, 'base64'));
  }
}

// ---- a person's hands ------------------------------------------------------------------

const mouse = (type, x, y, buttons = 0, button = 'left') => send('Input.dispatchMouseEvent', {
  type, x, y, button: type === 'mouseMoved' ? (buttons ? button : 'none') : button, buttons, clickCount: type === 'mouseMoved' ? 0 : 1, pointerType: 'mouse',
});
async function click(x, y, hold = 90) {
  await mouse('mouseMoved', x, y);
  await mouse('mousePressed', x, y, 1);
  await sleep(hold);
  await mouse('mouseReleased', x, y, 0);
}
async function drag(x0, y0, x1, y1, ms = 600, hold = 0, button = 'left') {
  const b = button === 'left' ? 1 : button === 'right' ? 2 : 4;
  await mouse('mouseMoved', x0, y0);
  await mouse('mousePressed', x0, y0, b, button);
  if (hold) await sleep(hold);
  const n = Math.max(4, Math.round(ms / 30));
  for (let k = 1; k <= n; k++) { await sleep(ms / n); await mouse('mouseMoved', x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, b, button); }
  await mouse('mouseReleased', x1, y1, 0, button);
}
const touch = (type, points) => send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y, id = 0]) => ({ x, y, id, radiusX: 8, radiusY: 8, force: 1 })) });
async function tap(x, y, hold = 80) { await touch('touchStart', [[x, y]]); await sleep(hold); await touch('touchEnd', []); }
async function swipe(x0, y0, x1, y1, ms = 600, hold = 0) {
  await touch('touchStart', [[x0, y0]]);
  if (hold) await sleep(hold);
  const n = Math.max(4, Math.round(ms / 30));
  for (let k = 1; k <= n; k++) { await sleep(ms / n); await touch('touchMove', [[x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]]); }
  await touch('touchEnd', []);
}
// Two fingers about a middle point: from angle a0 and spread r0 to a1 and r1, the middle moving by (mx, my).
async function twoFingers(cx, cy, { a0 = 0, a1 = 0, r0 = 60, r1 = 60, mx = 0, my = 0, ms = 600 }) {
  const at = (u) => {
    const a = a0 + (a1 - a0) * u, r = r0 + (r1 - r0) * u, x = cx + mx * u, y = cy + my * u;
    return [[x + Math.cos(a) * r, y + Math.sin(a) * r, 0], [x - Math.cos(a) * r, y - Math.sin(a) * r, 1]];
  };
  const p = at(0);
  await touch('touchStart', [p[0]]);
  await sleep(30);
  await touch('touchStart', p);
  const n = Math.max(6, Math.round(ms / 30));
  for (let k = 1; k <= n; k++) { await sleep(ms / n); await touch('touchMove', at(k / n)); }
  await touch('touchEnd', []);
}

// Where things are on the screen, for the checks past the naive part.
const screenOf = (x, y, z) => evaluate(`(() => {
  const c = document.querySelector('#beach').getBoundingClientRect();
  const p = window.__sandbox.view.project(${x}, ${y}, ${z});
  return { x: Math.round(c.x + p.x), y: Math.round(c.y + p.y) };
})()`);
// A column near `near`, well inside the screen (clear of the top bar, the
// hint, the turn buttons and the edges, where carrying scrolls), and away
// from the teddies. The checks past the naive part aim at these.
const find = (near, { zMin = 0, zMax = 999 } = {}) => evaluate(`(() => {
  const { world, view } = window.__sandbox, s = world.sand;
  const r = document.querySelector('#beach').getBoundingClientRect();
  let best = null, bd = 1e9;
  for (let z = 0; z < s.D; z++) for (let x = 1; x < s.W - 1; x++) {
    if (z < ${zMin} || z > ${zMax}) continue;
    if (world.teddies.some((t) => x > t.x0 - 4 && x < t.x1 + 3 && z > t.z0 - 4 && z < t.z1 + 3)) continue;
    const p = view.project(x + 0.5, s.top[z * s.W + x], z + 0.5);
    if (p.x < 70 || p.x > r.width - 70 || p.y < 140 || p.y > r.height - 90) continue;
    const h = view.pick(r.x + p.x, r.y + p.y); // not hidden behind a teddy or a heap
    if (!h || h.x !== x || h.z !== z) continue;
    const d = Math.hypot(x - ${near[0]}, z - ${near[1]});
    if (d < bd) { bd = d; best = { x, z, sx: Math.round(r.x + p.x), sy: Math.round(r.y + p.y) }; }
  }
  return best;
})()`);
const reframe = async () => { await evaluate('window.__sandbox.view.frame()'); await sleep(150); };

// The middle of the screen: where someone who knows nothing presses.
const middle = () => evaluate(`(() => { const c = document.querySelector('#beach').getBoundingClientRect(); return { x: Math.round(c.x + c.width / 2), y: Math.round(c.y + c.height / 2) }; })()`);
const built = () => evaluate('(() => { const s = window.__sandbox.world.sand.structure(); return { cells: s.cells, tallest: s.tallest }; })()');
const hand = () => evaluate('(() => { const w = window.__sandbox.world; return { state: w.hand.state, held: w.held(), wet: w.hand.wet, dry: w.hand.dry }; })()');
const cam = () => evaluate('(() => { const c = window.__sandbox.view.camera; return { yaw: c.yaw, pitch: c.pitch, dist: c.dist, x: c.target.x, z: c.target.z }; })()');
const badgeText = () => evaluate(`(() => { const b = document.querySelector('#badge'); return b.hidden ? '' : b.textContent; })()`);
const countPacked = () => evaluate('(() => { let n = 0; for (const t of window.__sandbox.world.sand.type) if (t === 4) n++; return n; })()');
// The player's sand within r columns of (x, z), above the untouched beach.
const pileAt = (x, z, r = 3) => evaluate(`(() => { const s = window.__sandbox.world.sand; let n = 0, top = 0;
  for (let dz = -${r}; dz <= ${r}; dz++) for (let dx = -${r}; dx <= ${r}; dx++) { const h = s.heightAt(${x} + dx, ${z} + dz); if (h > 0) n += h; top = Math.max(top, h); }
  return { n, top }; })()`);
const palette = () => evaluate('(() => { const c = window.__sandbox.view.capture(); return { palette: c.palette, outside: c.outside, used: c.colours.length, w: c.w, h: c.h, top: c.colours.slice(0, 8) }; })()');
const settle = (ms = 400) => sleep(ms);
const perf = () => evaluate('(() => { const s = window.__sandbox.stats; return { frame: +(s.frameMs / s.frames).toFixed(2), tick: +(s.tickMs / s.frames).toFixed(2), draw: +(s.drawMs / s.frames).toFixed(2), fps: +(s.frames / ((performance.now() - s.since) / 1000)).toFixed(1) }; })()');
const teddy = (k) => evaluate(`(() => { const t = window.__sandbox.world.teddies[${k}]; return { x: t.cx, z: t.cz, y: t.y, x0: t.x0, z0: t.z0, wet: t.wet, lookAt: t.lookAt }; })()`);

// ---- the checks ------------------------------------------------------------------------------

let p; // a point on the screen
const results = [];
const check = (name, ok, detail) => { results.push({ name, ok, detail }); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}  ${detail}`); };

// ---- desktop, mouse
await send('Emulation.setTouchEmulationEnabled', { enabled: false });
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 960, deviceScaleFactor: 1, mobile: false });
await open('/sandbox/?palette=29');
await sleep(500);
const t = [await teddy(0), await teddy(1), await teddy(2)];
const tScreen = [];
for (const k of [0, 1, 2]) tScreen.push(await screenOf(t[k].x, t[k].y + 2.5, t[k].z));
await shot('1-fresh', tScreen);

// The naive player: five plain clicks on the middle of the screen, about a
// second apart.
let m = await middle();
const t0 = Date.now();
for (let k = 0; k < 5 && Date.now() - t0 < 4200; k++) { await click(m.x, m.y); await sleep(650); }
let b = await built();
check('plain clicks build something within 5 s', b.cells >= 10 && b.tallest >= 2 && Date.now() - t0 <= 5000, `${b.cells} grains above the beach, ${b.tallest} tall, ${Date.now() - t0} ms`);
await shot('2-clicked', [m]);

// Holding still grows the handful, up to a full hand; the handful is drawn
// above the pointer while it is held.
await reframe();
let A = await find([10, 40], { zMin: 30 });
await mouse('mouseMoved', A.sx, A.sy);
await mouse('mousePressed', A.sx, A.sy, 1);
await sleep(100);
const first = (await hand()).held;
await sleep(220);
const mid = (await hand()).held;
await shot('3-holding', [{ x: A.sx, y: A.sy - 20, w: 140, h: 130 }]);
await sleep(700);
const full = await hand();
check('a press lifts a handful at once, holding still grows it to a full hand', first >= 15 && mid > first && full.held === 30, `${first} at 0.1 s, ${mid} at 0.3 s, ${full.held} at 1 s`);
const fullBadge = await badgeText();
check('while a full hand is held, the badge says so', fullBadge === 'Full hand', `badge "${fullBadge}"`);
// Carry it away and let go there.
let B = await find([22, 46], { zMin: 36 });
const before = await pileAt(B.x, B.z);
const n = 20;
for (let k = 1; k <= n; k++) { await sleep(25); await mouse('mouseMoved', A.sx + ((B.sx - A.sx) * k) / n, A.sy + ((B.sy - A.sy) * k) / n, 1); }
await shot('4-carrying', [{ x: B.sx, y: B.sy - 10, w: 140, h: 130 }]);
await mouse('mouseReleased', B.sx, B.sy, 0);
await settle(500);
let after = await pileAt(B.x, B.z);
check('a drag carries the handful and drops it where it lets go', after.n - before.n >= 25, `+${after.n - before.n} grains around (${B.x}, ${B.z}), ${after.top} tall`);
await mouse('mouseMoved', A.sx, A.sy);
await sleep(200);
await shot('4b-dip', [{ x: A.sx, y: A.sy, w: 140, h: 110 }]);

// Wet against dry: sand from the shore lands as a packed lump, sand from
// the dry beach pours into a cone.
const packed0 = await countPacked();
const shoreZ = await evaluate('window.__sandbox.world.sand.sea.shore');
A = await find([30, shoreZ + 1], { zMin: shoreZ, zMax: shoreZ + 2 });
const L = await find([8, 26], { zMin: 20, zMax: 30 });
await drag(A.sx, A.sy, L.sx, L.sy, 500, 900);
await settle(500);
const packed1 = await countPacked();
const lump = await pileAt(L.x, L.z, 4);
check('sand from the shore is wet and lands as a packed lump', packed1 - packed0 >= 25, `+${packed1 - packed0} packed, ${lump.top} tall`);
A = await find([38, 52], { zMin: 44 });
const C = await find([40, 36], { zMin: 32, zMax: 40 });
await drag(A.sx, A.sy, C.sx, C.sy, 500, 900);
await settle(900);
const packed2 = await countPacked();
const cone = await pileAt(C.x, C.z, 4);
check('sand from the dry beach pours into a cone, lower than the lump', packed2 === packed1 && cone.n >= 25 && cone.top < lump.top, `+${packed2 - packed1} packed, ${cone.top} tall against the lump's ${lump.top}`);
await mouse('mouseMoved', m.x + 120, m.y + 200);
await sleep(150);
await shot('5-wet-and-dry', [{ x: L.sx, y: L.sy - 10 }, { x: C.sx, y: C.sy - 10 }]);

// A teddy: nothing is grabbed, it looks up, the badge says why.
const tp = await screenOf(t[1].x, t[1].y + 2.5, t[1].z);
const look0 = (await teddy(1)).lookAt;
await mouse('mouseMoved', tp.x, tp.y);
await mouse('mousePressed', tp.x, tp.y, 1);
await sleep(200);
const tb = await badgeText();
const th = await hand();
await shot('6-teddy', [tp]);
await mouse('mouseReleased', tp.x, tp.y, 0);
const look1 = (await teddy(1)).lookAt;
check('touching a teddy grabs nothing, and it looks up', th.held === 0 && look1 > look0, `held ${th.held}, looked up at ${Math.round(look1)} ms`);
check('the badge says why', tb === 'Teddies stay put', `badge "${tb}"`);
await mouse('mouseMoved', m.x, m.y);
await sleep(150);
const gone = await badgeText();
check('the note goes when the pointer leaves the teddy', gone === '', `badge "${gone}"`);
// Deep water, then off the beach.
const deep = await find([24, 0], { zMax: 1 });
await mouse('mouseMoved', deep.sx, deep.sy);
await mouse('mousePressed', deep.sx, deep.sy, 1);
await sleep(150);
const db = await badgeText();
await mouse('mouseReleased', deep.sx, deep.sy, 0);
check('deep water: nothing, and the badge says why', db === 'Too deep' && (await hand()).held === 0, `badge "${db}"`);
const rect = await phoneRect();
await mouse('mouseMoved', rect.x + rect.width - 20, rect.y + 140);
await sleep(150);
const ob = await badgeText();
check('off the beach, the badge says so before you press', ob === 'Off the beach', `badge "${ob}"`);

// The camera, by mouse: right-drag turns, the wheel zooms; the turn buttons.
let c0 = await cam();
await drag(m.x, m.y, m.x + 120, m.y + 30, 400, 0, 'right');
let c1 = await cam();
check('right-drag turns the beach', Math.abs(c1.yaw - c0.yaw) > 0.4, `yaw ${c0.yaw.toFixed(2)} -> ${c1.yaw.toFixed(2)}`);
await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: m.x, y: m.y, deltaX: 0, deltaY: -400 });
await sleep(150);
let c2 = await cam();
check('the wheel zooms', c2.dist < c1.dist * 0.8, `distance ${c1.dist.toFixed(1)} -> ${c2.dist.toFixed(1)}`);
await evaluate('window.__sandbox.view.frame()');
c0 = await cam();
await evaluate(`document.querySelector('#turn-right').click()`);
await sleep(700);
c1 = await cam();
check('the turn buttons turn it an eighth', Math.abs(c1.yaw - c0.yaw - Math.PI / 4) < 0.02, `yaw ${c0.yaw.toFixed(2)} -> ${c1.yaw.toFixed(2)}`);
await shot('7-turned');
await evaluate(`document.querySelector('#turn-left').click()`);
await sleep(700);

// Every canvas pixel is a colour of the active palette, in both, on the
// same beach.
let pal = await palette();
check('every canvas pixel is one of the 29', pal.palette === '29' && pal.outside === 0, `${pal.used} colours used, ${pal.outside} pixels outside, ${pal.w}x${pal.h}`);
await shot('8-same-beach-29', tScreen);
await evaluate(`document.querySelector('#palette').click()`);
await sleep(400);
pal = await palette();
check('the palette button switches live; every pixel is one of the four tones', pal.palette === 'kenney' && pal.outside === 0, `${pal.used} colours used, ${pal.outside} pixels outside`);
await shot('8-same-beach-kenney', tScreen);
await evaluate(`document.querySelector('#palette').click()`);
await sleep(300);

// The tide reaches the teddy near the water: it droops.
await evaluate('window.__sandbox.tide()');
await sleep(3200);
const wetNear = (await teddy(0)).wet, wetHigh = (await teddy(2)).wet;
check('the tide wets the teddy near the water, not the one high up', wetNear && !wetHigh, `near ${wetNear}, high ${wetHigh}`);
await shot('9-tide', [tScreen[0]]);
await sleep(4000);
await shot('10-after-tide', [tScreen[0]]);
const pf = await perf();
check('frames here (software WebGL, says nothing about a phone)', pf.frame < 60, `${pf.frame} ms a frame: ${pf.tick} ms the sand, ${pf.draw} ms drawing; ${pf.fps} fps`);
check('no errors in the console', errors.length === 0, errors.slice(0, 3).join(' | '));

// ---- a phone, touch
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
for (const name of ['29', 'kenney']) {
  await open(`/sandbox/?palette=${name}`);
  await sleep(500);
  const ts = [];
  for (const k of [0, 1, 2]) { const tt = await teddy(k); ts.push(await screenOf(tt.x, tt.y + 2.5, tt.z)); }
  await shot(`phone-${name}-1-fresh`, ts);
  pal = await palette();
  check(`phone, ${name}: every canvas pixel is in the palette`, pal.outside === 0, `${pal.used} colours, ${pal.w}x${pal.h}`);
  const on = await evaluate(`(() => { const r = document.querySelector('#beach').getBoundingClientRect(); const pts = ${JSON.stringify(ts)}; return pts.every((q) => q.x > r.left + 8 && q.x < r.right - 8 && q.y > r.top + 60 && q.y < r.bottom - 60); })()`);
  check(`phone, ${name}: the first view shows all three teddies`, on, JSON.stringify(ts));
}
await open('/sandbox/?palette=29');
await sleep(500);
m = await middle();
const t1 = Date.now();
for (let k = 0; k < 5 && Date.now() - t1 < 4200; k++) { await tap(m.x, m.y); await sleep(650); }
b = await built();
check('phone: plain taps build something within 5 s', b.cells >= 10 && b.tallest >= 2, `${b.cells} grains above the beach, ${b.tallest} tall`);
await shot('phone-2-tapped', [m]);

// A finger held still grows the handful, drawn above the finger.
await reframe();
p = await find([12, 40], { zMin: 30 });
p = { x: p.sx, y: p.sy };
await touch('touchStart', [[p.x, p.y]]);
await sleep(500);
await shot('phone-3-holding', [{ x: p.x, y: p.y - 50, w: 140, h: 160 }]);
const h1 = await hand();
await touch('touchEnd', []);
await settle(300);
check('phone: holding a finger still grows the handful', h1.held >= 25, `${h1.held} grains`);

// A drag carries sand.
A = await find([26, 38], { zMin: 32 });
B = await find([10, 24], { zMin: 18, zMax: 30 });
const pile0 = await pileAt(B.x, B.z);
await swipe(A.sx, A.sy, B.sx, B.sy, 600, 500);
await settle(400);
const pile1 = await pileAt(B.x, B.z);
check('phone: a drag carries sand to where the finger lets go', pile1.n - pile0.n >= 20, `+${pile1.n - pile0.n} grains around (${B.x}, ${B.z})`);
await shot('phone-3b-carried', [{ x: B.sx, y: B.sy - 10 }]);

// A second finger before the first has moved puts the grab back exactly.
await settle(600);
const snap = await evaluate('(() => { window.__snap = window.__sandbox.world.sand.type.slice(); return window.__sandbox.world.grains(); })()');
m = await middle();
const g0 = await evaluate('window.__sandbox.world.grains()');
await twoFingers(m.x, m.y + 60, { a0: 0.3, a1: 1.1, r0: 70, r1: 70, ms: 500 });
await settle(200);
const same = await evaluate('(() => { const a = window.__snap, b = window.__sandbox.world.sand.type; let d = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++; return d; })()');
check('phone: a second finger puts the first finger\'s grab back exactly', same === 0 && (await evaluate('window.__sandbox.world.grains()')) === g0 && (await hand()).held === 0, `${same} voxels differ`);

// Two fingers: twist turns, pinch zooms, both move across the beach.
await evaluate('window.__sandbox.view.frame()');
c0 = await cam();
await twoFingers(m.x, m.y, { a0: 0, a1: 0.9, r0: 70, r1: 70, ms: 500 });
c1 = await cam();
check('phone: a two-finger twist turns the beach', Math.abs(c1.yaw - c0.yaw) > 0.5, `yaw ${c0.yaw.toFixed(2)} -> ${c1.yaw.toFixed(2)}`);
await shot('phone-4-twisted');
await twoFingers(m.x, m.y, { a0: 0.5, a1: 0.5, r0: 50, r1: 110, ms: 500 });
c2 = await cam();
check('phone: a pinch zooms', c2.dist < c1.dist * 0.7, `distance ${c1.dist.toFixed(1)} -> ${c2.dist.toFixed(1)}`);
await twoFingers(m.x, m.y, { a0: 0.5, a1: 0.5, r0: 60, r1: 60, mx: 0, my: 140, ms: 500 });
const c3 = await cam();
check('phone: two fingers dragged move across the beach', Math.hypot(c3.x - c2.x, c3.z - c2.z) > 3, `target moved ${Math.hypot(c3.x - c2.x, c3.z - c2.z).toFixed(1)} blocks`);
await shot('phone-5-zoomed');
await evaluate('window.__sandbox.view.frame()');
await sleep(300);
c0 = await cam();
const tr = await evaluate(`(() => { const r = document.querySelector('#turn-left').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
await tap(tr.x, tr.y);
await sleep(700);
c1 = await cam();
check('phone: the turn buttons turn it with a tap', Math.abs(c1.yaw - c0.yaw + Math.PI / 4) < 0.02, `yaw ${c0.yaw.toFixed(2)} -> ${c1.yaw.toFixed(2)}`);
await evaluate('window.__sandbox.view.frame()');
await sleep(300);

// Carrying a handful to the screen's edge moves the camera along.
c0 = await cam();
p = await find([24, 34], { zMin: 30 });
p = { x: p.sx, y: p.sy };
const r = await phoneRect();
await touch('touchStart', [[p.x, p.y]]);
await sleep(300);
for (let k = 1; k <= 10; k++) { await sleep(30); await touch('touchMove', [[p.x + ((r.x + r.width - 8 - p.x) * k) / 10, p.y]]); }
await sleep(900);
c1 = await cam();
const carried = await hand();
await touch('touchEnd', []);
check('phone: carrying a handful to the edge moves the camera along', Math.hypot(c1.x - c0.x, c1.z - c0.z) > 3 && carried.state === 'carrying', `target moved ${Math.hypot(c1.x - c0.x, c1.z - c0.z).toFixed(1)} blocks, hand ${carried.state}`);
check('phone: no errors in the console', errors.length === 0, errors.slice(0, 3).join(' | '));

const failed = results.filter((x) => !x.ok);
console.log(`\n${results.length - failed.length} of ${results.length} passed. Screenshots in ${OUT}/`);
cleanup();
process.exit(failed.length ? 1 : 0);
