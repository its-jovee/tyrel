// Plays the sandbox in headless Chrome the way a person would, through real
// mouse events, then real touch events on a 390x844 phone. The first check
// knows nothing about the rules: plain clicks on the middle of the beach, a
// second apart, with the bucket the page starts with. It must build
// something within 5 seconds. Then: holding fills the bucket, the tower and
// the hole ghosts, wet against dry, a moat, the tide, and each patch size on
// a phone. Saves screenshots.
//
//   npm run serve                      (in another terminal)
//   npm run check
//   npm run check -- --out /some/dir   where the screenshots go (default: ./shots)
//
// Uses Chrome's DevTools protocol over the WebSocket built into Node 22+,
// with the cache disabled so the page always runs the code on disk.

import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = process.env.BASE || 'http://localhost:5176';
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
  for (let k = 0; k < 100; k++) {
    await sleep(150);
    try { if (await evaluate('!!(window.__sandbox && window.__sandbox.stats.frames > 5 && document.fonts.status === "loaded")')) return; } catch { /* loading */ }
  }
  throw new Error(`${path} never started: ${errors.join(' | ')}`);
}

async function shot(name) {
  const rect = await evaluate(`(() => { const r = document.querySelector('#phone').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`);
  const { data } = await send('Page.captureScreenshot', { format: 'png', clip: { ...rect, scale: 1 } });
  const file = join(OUT, `${name}.png`);
  writeFileSync(file, Buffer.from(data, 'base64'));
  return file;
}

// ---- a person's hands ------------------------------------------------------------------

const mouse = (type, x, y, buttons = 0) => send('Input.dispatchMouseEvent', {
  type, x, y, button: type === 'mouseMoved' ? (buttons ? 'left' : 'none') : 'left', buttons, clickCount: type === 'mouseMoved' ? 0 : 1, pointerType: 'mouse',
});
async function click(x, y, hold = 90) {
  await mouse('mouseMoved', x, y);
  await mouse('mousePressed', x, y, 1);
  await sleep(hold);
  await mouse('mouseReleased', x, y, 0);
}
async function drag(x0, y0, x1, y1, ms = 700) {
  await mouse('mouseMoved', x0, y0);
  await mouse('mousePressed', x0, y0, 1);
  const n = Math.max(4, Math.round(ms / 30));
  for (let k = 1; k <= n; k++) { await sleep(ms / n); await mouse('mouseMoved', x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, 1); }
  await mouse('mouseReleased', x1, y1, 0);
}
const touch = (type, points) => send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], i) => ({ x, y, id: i, radiusX: 8, radiusY: 8, force: 1 })) });
async function tap(x, y, hold = 80) { await touch('touchStart', [[x, y]]); await sleep(hold); await touch('touchEnd', []); }

// Where to press: the middle of the beach, found the way a person finds it,
// by looking at the screen: the middle of the patch's diamond.
const middle = () => evaluate(`(() => {
  const { world, view } = window.__sandbox, s = world.sand;
  const c = document.querySelector('#beach').getBoundingClientRect();
  const p = view.project(s.W / 2, s.topAt(s.W >> 1, s.D >> 1), s.D / 2);
  return { x: Math.round(c.x + p.x), y: Math.round(c.y + p.y), left: c.x, width: c.width, top: c.y };
})()`);
// Past the naive part, the checks aim at known spots on the beach.
const spot = (x, z) => evaluate(`(() => {
  const { world, view } = window.__sandbox, s = world.sand;
  const c = document.querySelector('#beach').getBoundingClientRect();
  const p = view.project(${x} + 0.5, s.top[${z} * s.W + ${x}], ${z} + 0.5);
  return { x: Math.round(c.x + p.x), y: Math.round(c.y + p.y) };
})()`);
const built = () => evaluate('(() => { const s = window.__sandbox.world.sand.structure(); return { cells: s.cells, tallest: s.tallest }; })()');
// Every grain the player has put down, built up or sitting in a hole.
const owned = () => evaluate('(() => { const s = window.__sandbox.world.sand; return s.countMask(s.ownedMask()); })()');
const state = () => evaluate('(() => { const w = window.__sandbox.world; return { held: w.held(), wet: w.bucket.wet, dry: w.bucket.dry, took: w.sand.sea.took }; })()');
const badgeText = () => evaluate(`(() => { const b = document.querySelector('#badge'); return b.hidden ? '' : b.textContent; })()`);
async function hold(x, y, ms) {
  await mouse('mouseMoved', x, y);
  await mouse('mousePressed', x, y, 1);
  await sleep(ms);
  await mouse('mouseReleased', x, y, 0);
}
async function touchHold(x, y, ms, during) {
  await touch('touchStart', [[x, y]]);
  await sleep(ms / 2);
  if (during) await during();
  await sleep(ms / 2);
  await touch('touchEnd', []);
}
const perf = () => evaluate('(() => { const s = window.__sandbox.stats; return { fps: 0, frame: +(s.frameMs / s.frames).toFixed(2), tick: +(s.tickMs / s.frames).toFixed(2) }; })()');

// ---- the checks ------------------------------------------------------------------------------

const results = [];
const check = (name, ok, detail) => { results.push({ name, ok, detail }); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}  ${detail}`); };

// ---- desktop, mouse
await send('Emulation.setTouchEmulationEnabled', { enabled: false });
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 960, deviceScaleFactor: 1, mobile: false });
await open('/sandbox/?size=24');
await sleep(600);
await shot('1-fresh');
let m = await middle();

// The naive player: five plain clicks on the middle of the beach, about a
// second apart, with the bucket the page starts with.
const t0 = Date.now();
for (let k = 0; k < 5 && Date.now() - t0 < 4200; k++) { await click(m.x, m.y); await sleep(700); }
let b = await built();
check('plain clicks build something within 5 s', b.cells >= 40 && b.tallest >= 4 && Date.now() - t0 <= 5000, `${b.cells} grains, ${b.tallest} tall, ${Date.now() - t0} ms`);
await shot('2-clicked');

// Holding fills the bucket. First empty whatever is in it, somewhere else.
let s = await state();
if (s.held > 0) { const p = await spot(18, 19); await click(p.x, p.y); await sleep(500); }
let p = await spot(6, 18);
await mouse('mouseMoved', p.x, p.y);
await sleep(250);
const hint = await badgeText();
check('an empty bucket says to hold', hint === 'Hold to fill', `badge "${hint}"`);
await shot('3-empty-hover');
await mouse('mousePressed', p.x, p.y, 1);
await sleep(420);
await shot('4-filling');
const mid = (await state()).held;
await sleep(700);
await mouse('mouseReleased', p.x, p.y, 0);
s = await state();
check('holding fills the bucket, more the longer you hold', mid > 6 && mid < s.held && s.held === 41, `${mid} at 0.4 s, ${s.held} at 1.1 s`);

// A full bucket hangs over the ghost of its tower; a click turns it over.
p = await spot(15, 10);
await mouse('mouseMoved', p.x, p.y);
await sleep(300);
await shot('5-full-hover');
let before = await owned();
await click(p.x, p.y);
await sleep(110);
await shot('6-turning');
await sleep(700);
const after = await owned();
check('a full bucket turned over puts down a bucketful', after - before === 41, `+${after - before} grains`);
await mouse('mouseMoved', p.x + 60, p.y + 40);
await sleep(200);
await shot('7-turned');

// Wet against dry: a bucket from the shore stands as a tower, one from the
// dry beach slumps.
const tall = () => evaluate('(() => { const s = window.__sandbox.world.sand; let packed = 0; for (const t of s.type) if (t === 4) packed++; return packed; })()');
const packed0 = await tall();
p = await spot(16, 5); await hold(p.x, p.y, 1100); await sleep(100);
s = await state();
check('digging at the shore fills the bucket with wet sand', s.wet > s.dry, `wet ${s.wet}, dry ${s.dry}`);
p = await spot(19, 15); await click(p.x, p.y); await sleep(700);
const packed1 = await tall();
check('wet sand stands as a packed tower', packed1 - packed0 >= 38, `+${packed1 - packed0} packed`);
p = await spot(8, 20); await hold(p.x, p.y, 1100); await sleep(100);
s = await state();
check('digging the dry beach fills the bucket with dry sand', s.dry > s.wet, `wet ${s.wet}, dry ${s.dry}`);
p = await spot(6, 12); await click(p.x, p.y); await sleep(1200);
const packed2 = await tall();
check('dry sand slumps: nothing packed', packed2 === packed1, `+${packed2 - packed1} packed`);
await mouse('mouseMoved', m.x - 120, m.y - 90);
await sleep(200);
await shot('8-wet-and-dry');

// A drag with an empty bucket digs a moat.
const d0 = await spot(3, 15), d1 = await spot(14, 15);
await drag(d0.x, d0.y, d1.x, d1.y, 900);
await sleep(300);
const moat = await evaluate('(() => { const s = window.__sandbox.world.sand; let n = 0; for (let x = 3; x <= 14; x++) { let d = false; for (let z = 13; z <= 17; z++) if (s.heightAt(x, z) < 0) d = true; if (d) n++; } return n; })()');
check('a drag with an empty bucket digs along the way', moat >= 9, `${moat} of 12 columns along the drag dug`);
await mouse('mouseMoved', m.x - 40, m.y + 10);
await sleep(200);
await shot('9-moat');

// Off the patch, on the beach past it.
const past = await evaluate(`(() => { const c = document.querySelector('#beach').getBoundingClientRect(); return { x: c.x + 30, y: c.y + 160 }; })()`);
await mouse('mouseMoved', past.x, past.y);
await sleep(150);
const off = await badgeText();
check('off the patch, the badge says so', off === 'Off your patch', `badge "${off}"`);

// The tide.
await evaluate('window.__sandbox.tide()');
await sleep(2600);
await shot('10-tide');
await sleep(4200);
await shot('11-after-tide');
const pf = await perf();
check('frames are cheap on this machine', pf.frame < 30, `${pf.frame} ms a frame, ${pf.tick} ms of it the sand`);
check('no errors in the console', errors.length === 0, errors.slice(0, 3).join(' | '));

// ---- a phone, touch, at each patch size
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
for (const size of [24, 28, 32]) {
  await open(`/sandbox/?size=${size}`);
  await sleep(600);
  await shot(`phone-${size}-1-fresh`);
  m = await middle();
  const t1 = Date.now();
  for (let k = 0; k < 5 && Date.now() - t1 < 4200; k++) { await tap(m.x, m.y); await sleep(700); }
  b = await built();
  check(`phone ${size}: plain taps build something within 5 s`, b.cells >= 40 && b.tallest >= 4, `${b.cells} grains, ${b.tallest} tall`);
  await shot(`phone-${size}-2-tapped`);
  s = await state();
  if (s.held > 0) { const q = await spot(size - 5, size - 4); await tap(q.x, q.y); await sleep(500); }
  p = await spot(5, size - 6);
  await touchHold(p.x, p.y, 1200, async () => { if (size === 24) await shot('phone-24-3-filling'); });
  s = await state();
  check(`phone ${size}: holding a finger down fills the bucket`, s.held === 41, `bucket ${s.held}`);
  p = await spot(size - 8, 9);
  await tap(p.x, p.y);
  await sleep(700);
  await shot(`phone-${size}-4-built`);
  check(`phone ${size}: no errors in the console`, errors.length === 0, errors.slice(0, 3).join(' | '));
}

// ---- poured instead of turned over
await open('/sandbox/?size=24&empty=pour');
await sleep(500);
m = await middle();
for (let k = 0; k < 5; k++) { await tap(m.x, m.y); await sleep(700); }
b = await built();
const pk = await tall();
check('poured: plain taps build a heap, nothing packed', b.cells >= 40 && pk === 0, `${b.cells} grains, ${b.tallest} tall, ${pk} packed`);
await shot('phone-pour');

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length} of ${results.length} passed. Screenshots in ${OUT}/`);
cleanup();
process.exit(failed.length ? 1 : 0);
