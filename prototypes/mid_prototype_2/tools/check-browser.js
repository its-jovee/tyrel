// Plays the sandboxes in headless Chrome the way a person would, through real
// mouse events, then real touch events on a 390x844 phone. No knowledge of
// the rules: plain clicks and drags on the middle of the beach, with the
// tool the page starts with. Checks that this builds a pile within 5
// seconds, then tries each tool, the turn and the tide, and saves screenshots.
//
//   npm run serve                      (in another terminal)
//   npm run check                      both views
//   npm run check -- --view iso        one view
//   npm run check -- --out /some/dir   where the screenshots go (default: ./shots)
//
// Uses Chrome's DevTools protocol over the WebSocket built into Node 22+,
// with the cache disabled so the page always runs the code on disk.

import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = process.env.BASE || 'http://localhost:5175';
const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : def; };
const OUT = arg('out', 'shots');
const VIEWS = arg('view', 'iso,3d').split(',');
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
    try { if (await evaluate('!!(window.__sandbox && window.__sandbox.stats.frames > 5)')) return; } catch { /* loading */ }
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
const key = async (k) => {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, text: k });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k });
};
const touch = (type, points) => send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], i) => ({ x, y, id: i, radiusX: 8, radiusY: 8, force: 1 })) });
async function tap(x, y, hold = 80) { await touch('touchStart', [[x, y]]); await sleep(hold); await touch('touchEnd', []); }
async function swipe(x0, y0, x1, y1, ms = 700) {
  await touch('touchStart', [[x0, y0]]);
  const n = Math.max(4, Math.round(ms / 30));
  for (let k = 1; k <= n; k++) { await sleep(ms / n); await touch('touchMove', [[x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]]); }
  await touch('touchEnd', []);
}

// Where to press: the middle of the beach, between the top bar and the tools,
// found the way a person finds it, by looking at the screen.
const middle = () => evaluate(`(() => {
  const c = document.querySelector('#beach').getBoundingClientRect();
  const tools = document.querySelector('.tools').getBoundingClientRect();
  return { x: c.x + c.width / 2, y: c.y + (c.height - (c.bottom - tools.top)) * 0.62, left: c.x, width: c.width, top: c.y };
})()`);
// Past the naive part, the checks aim at known spots on the beach.
const spot = (x, z) => evaluate(`(() => {
  const { world, view } = window.__sandbox, s = world.sand;
  const c = document.querySelector('#beach').getBoundingClientRect();
  const p = view.project(${x} + 0.5, s.top[${z} * s.W + ${x}], ${z} + 0.5);
  return { x: c.x + p.x, y: c.y + p.y };
})()`);
const built = () => evaluate('(() => { const s = window.__sandbox.world.sand.structure(); return { cells: s.cells, tallest: s.tallest }; })()');
const state = () => evaluate('(() => { const w = window.__sandbox.world; return { tool: w.tool, held: w.held(), took: w.sand.sea.took }; })()');
const perf = () => evaluate('(() => { const s = window.__sandbox.stats; return { fps: 0, frame: +(s.frameMs / s.frames).toFixed(2), tick: +(s.tickMs / s.frames).toFixed(2) }; })()');

// ---- the checks ------------------------------------------------------------------------------

const results = [];
const check = (name, ok, detail) => { results.push({ name, ok, detail }); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}  ${detail}`); };

for (const view of VIEWS) {
  // ---- desktop, mouse
  await send('Emulation.clearDeviceMetricsOverride');
  await send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 960, deviceScaleFactor: 1, mobile: false });
  await open(`/${view}/`);
  await sleep(600);
  await shot(`${view}-1-fresh`);
  let m = await middle();

  // The naive player: five plain clicks on the middle of the beach, about a
  // second apart, with whatever tool the page starts with.
  const t0 = Date.now();
  for (let k = 0; k < 5 && Date.now() - t0 < 4200; k++) { await click(m.x, m.y); await sleep(700); }
  let b = await built();
  check(`${view}: plain clicks build a pile within 5 s`, b.cells >= 60 && b.tallest >= 3 && Date.now() - t0 <= 5000, `${b.cells} grains, ${b.tallest} tall, ${Date.now() - t0} ms`);
  await shot(`${view}-2-clicked`);

  // A naive drag: press and sweep across the beach.
  await click(m.x, m.y); // whatever is left in the bucket
  await key('1');
  for (let k = 0; k < 8; k++) { const p = await spot(44 + (k % 3) * 3, 78); await click(p.x, p.y, 60); }
  let s = await state();
  check(`${view}: the spade fills the bucket`, s.tool === 'spade' && s.held > 60, `tool ${s.tool}, bucket ${s.held}`);
  await key('2');
  const before = (await built()).cells;
  const a = await spot(14, 48), z = await spot(40, 48);
  await drag(a.x, a.y, z.x, z.y, 900);
  await sleep(500);
  b = await built();
  check(`${view}: a drag with the bucket pours a wall`, b.cells - before >= 40, `+${b.cells - before} grains`);
  await mouse('mouseMoved', m.x + 30, m.y + 40);
  await sleep(300);
  await shot(`${view}-3-bucket-hover`);

  // The spade's ghost, the hand.
  await key('1');
  await mouse('mouseMoved', m.x, m.y - 10);
  await sleep(250);
  await shot(`${view}-4-spade-hover`);
  await key('3');
  await click(m.x, m.y);
  await mouse('mouseMoved', m.x + 4, m.y + 2);
  await sleep(250);
  const packed = await evaluate('(() => { const s = window.__sandbox.world.sand; let n = 0; for (const t of s.type) if (t === 4) n++; return n; })()');
  check(`${view}: the hand pats sand firm`, packed > 0, `${packed} packed`);
  await shot(`${view}-5-hand`);

  // Turning, and the tide.
  await key('e');
  await sleep(500);
  await shot(`${view}-6-turned`);
  await key('q');
  await sleep(300);
  await key('t');
  await sleep(2600);
  await shot(`${view}-7-tide`);
  await sleep(4000);
  await shot(`${view}-8-after-tide`);
  const p = await perf();
  check(`${view}: frames are cheap on this machine`, p.frame < 30, `${p.frame} ms a frame, ${p.tick} ms of it the sand`);
  check(`${view}: no errors in the console`, errors.length === 0, errors.slice(0, 3).join(' | '));

  // ---- a phone, touch
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
  await open(`/${view}/`);
  await sleep(600);
  await shot(`${view}-9-phone`);
  m = await middle();
  const t1 = Date.now();
  for (let k = 0; k < 5 && Date.now() - t1 < 4200; k++) { await tap(m.x, m.y); await sleep(700); }
  b = await built();
  check(`${view} phone: plain taps build a pile within 5 s`, b.cells >= 60 && b.tallest >= 3, `${b.cells} grains, ${b.tallest} tall`);
  await swipe(m.x - 120, m.y - 50, m.x + 120, m.y - 50, 800);
  await sleep(400);
  await shot(`${view}-10-phone-built`);
  const st = await evaluate(`(() => { const t = document.querySelector('.tools button[data-tool="spade"]').getBoundingClientRect(); return { x: t.x + t.width / 2, y: t.y + t.height / 2 }; })()`);
  await tap(st.x, st.y);
  await sleep(200);
  for (let k = 0; k < 4; k++) { const p = await spot(46, 80); await tap(p.x, p.y); }
  s = await state();
  check(`${view} phone: tapping the spade button and the sand digs`, s.tool === 'spade' && s.held > 0, `tool ${s.tool}, bucket ${s.held}`);
  check(`${view} phone: no errors in the console`, errors.length === 0, errors.slice(0, 3).join(' | '));
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length} of ${results.length} passed. Screenshots in ${OUT}/`);
cleanup();
process.exit(failed.length ? 1 : 0);
