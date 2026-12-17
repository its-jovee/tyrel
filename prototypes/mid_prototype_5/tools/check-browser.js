// Plays the prototype in headless Chrome the way a person would, with real
// mouse events, then lets every bot play it in the page, then looks at it on
// a 390 x 844 phone. Fails on any console error. Saves screenshots.
//
//   npm run serve                      (in another terminal)
//   npm run check
//   npm run check -- --out /some/dir   where the screenshots go (default: ./shots)
//   npm run check -- --quick           skip the bot runs
//
// Software WebGL (SwiftShader): its frame times say nothing about a phone's.

import { mkdirSync } from 'node:fs';
import { launch, sleep } from './cdp.js';

const BASE = process.env.BASE || 'http://localhost:5177';
const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : def; };
const OUT = arg('out', 'shots');
const QUICK = process.argv.includes('--quick');
mkdirSync(OUT, { recursive: true });

const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); };

async function page(w, h, mobile, path) {
  const b = await launch();
  await b.size(w, h, mobile);
  await b.goto(`${BASE}${path}`);
  const until = async (expr, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await b.eval(expr).catch(() => false)) return true; await sleep(80); } throw new Error(`timed out waiting for ${expr}`); };
  const xy = (expr) => b.eval(`(() => { const r = (${expr}).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
  const cell = (i, lift = 0) => b.eval(`(() => { const s = window.__beach.view.screenOf(${i}, ${lift}); const c = document.querySelector('#beach').getBoundingClientRect(); return [c.x + s.x, c.y + s.y]; })()`);
  const tapCell = async (i, lift = 0) => { await b.click(...(await cell(i, lift))); await sleep(250); };
  const tap = async (sel) => { await b.click(...(await xy(`document.querySelector('${sel}')`))); await sleep(300); };
  const phone = async () => b.eval(`(() => { const p = document.querySelector('#phone').getBoundingClientRect(); return { x: p.x, y: p.y, width: p.width, height: p.height }; })()`);
  const say = () => b.eval(`document.querySelector('#bubble').hidden ? '' : document.querySelector('#bubble').dataset.line`);
  const types = () => b.eval('window.__beach.game.events.map((e) => e.type)');
  return { b, until, tapCell, tap, phone, say, types };
}

// ---- a person plays the lesson, decorates, fails a wave, and moves on ------------------
{
  const { b, until, tapCell, tap, phone, say, types } = await page(1440, 960, false, '/play/?skipintro=1');
  try {
    await until(`!document.querySelector('#bubble .cta').hidden && window.__beach.head`);
    check('the 3D head loads and switches on', await b.eval('!!window.__beach.head'), await say());
    await sleep(500);
    await tap('#bubble .cta');
    await until(`window.__beach.game.phase === 'build'`);
    await sleep(300);
    check('beat 1: the head says to tap the sand, a hand points at the dotted line', /Tap the sand/.test(await say()) && await b.eval('!document.querySelector("#hand").hidden'));
    const guide = await b.eval('window.__beach.game.level.beach.guide');
    await tapCell(guide[0]); await tapCell(guide[1]); await tapCell(guide[2]);
    await sleep(500);
    check('beat 2: after 3 blocks, it shows how to pick one up', /pick it up/.test(await say()));
    await b.shot(`${OUT}/1-lesson.png`, await phone());
    await tapCell(guide[2]);
    check('a tap on a block takes it back', (await b.eval('window.__beach.game.level.blocks.length')) === 2);
    await tapCell(guide[2]); await tapCell(guide[3]);
    await sleep(400);
    check('beat 3: the dotted line full, it says send the wave', /Send the wave/.test(await say()));
    await tap('#send');
    await until(`window.__beach.game.phase === 'held'`);
    check('beach 1 holds on the first wave', true);
    await sleep(1800);
    check('beat 4: the castle kit unlocks and opens', await b.eval(`document.querySelector('#tray').classList.contains('open')`), await say());
    const teddy = await b.eval('window.__beach.game.level.beach.teddy');
    await tapCell(teddy - 1); await tapCell(teddy - 1, 0.45);
    await tap('#tray .item[data-item=turret]'); await tapCell(teddy - 1, 0.9);
    await tap('#tray .item[data-item=flag]'); await tapCell(teddy - 1, 1.4);
    await tap('#tray .item[data-item=umbrella]'); await tapCell(teddy + 1);
    const stack = await b.eval(`(window.__beach.game.level.decor.get(${teddy - 1}) || []).map((p) => p.item).join(',')`);
    check('a castle: two towers, a turret, a flag, on one cell', stack === 'tower,tower,turret,flag', stack);
    check('the lesson quest is complete', await b.eval(`document.querySelectorAll('#quest .qi.done').length === 5`));
    await sleep(600);
    await b.shot(`${OUT}/2-castle.png`, await phone());
    await tap('#next');
    await until(`window.__beach.game.level?.def.id === 2 && window.__beach.game.phase === 'build'`);
    await sleep(300);
    check('beach 2: the hourglass line', /until the sand runs out/.test(await say()));
    await tapCell(5 * 9 + 4);
    await tap('#send');
    await until(`window.__beach.game.phase === 'fail'`);
    await sleep(1200);
    check('the first failure: the head says both are fine, thinking', /Both are fine/.test(await say()) && (await b.eval('window.__beach.head.emote')) === 'thinking');
    check('Try again and Next beach, side by side, both lit', await b.eval(`!document.querySelector('#retry').hidden && !document.querySelector('#next').hidden && document.body.classList.contains('choice')`));
    await b.shot(`${OUT}/3-choice.png`, await phone());
    await tap('#retry');
    check('Try again logs a retry; the sea takes the wall, its footprints stay', (await types()).includes('retry') && (await b.eval('window.__beach.game.level.blocks.length')) === 0 && (await b.eval('window.__beach.game.level.footprints.length')) === 1);
    await tap('#skip');
    for (const id of [3, 4, 5]) { await until(`window.__beach.game.level?.def.id === ${id} && window.__beach.game.phase === 'build'`); await tap('#skip'); }
    await until(`!document.querySelector('#result').hidden`, 15000);
    await sleep(800);
    check('the day ends with Thomas\'s card and five postcards', await b.eval(`document.querySelectorAll('#result .pc').length === 5 && [...document.querySelectorAll('#result .pc')].every((p) => p.style.backgroundImage.includes('data:image'))`));
    check('the lab shows the outcome of the test', await b.eval(`!document.querySelector('.outcome').hidden && document.querySelectorAll('.outcome .check').length === 6`));
    const obs = await b.eval('window.__beach.evidence.all.map((o) => o.node + ":" + o.value).join(" ")');
    check('the retry decision reached the network', /retry:retry/.test(obs), obs);
    await tap('#result .react');
    check('That\'s it logs a reaction', (await types()).includes('result_reaction'));
    await b.shot(`${OUT}/4-card.png`);
    const errs = b.logs.filter((l) => l.type === 'error' || l.type === 'exception');
    check('no console errors', errs.length === 0, errs.map((e) => e.text).join(' | ').slice(0, 200));
  } catch (err) { check('the person\'s run', false, err.message); } finally { b.close(); }
}

// ---- every bot, in the page, reads as it does headless -------------------------------------
if (!QUICK) {
  const EXPECT = { keep: 'keep_going', steady: 'steady', let_go: 'let_go', skip_all: 'gate', solver: 'first guess' };
  for (const [bot, want] of Object.entries(EXPECT)) {
    const { b, until } = await page(1440, 960, false, `/play/?bot=${bot}&speed=10`);
    try {
      await until('window.__beach && window.__beach.reading', 120000);
      const r = await b.eval('(() => { const r = window.__beach.reading; return { key: r.key, open: r.open, band: r.confidence.band, p: r.P.map((x) => x.toFixed(2)).join("/") }; })()');
      const got = !r.open ? 'gate' : want === 'first guess' ? (r.band === 0 ? 'first guess' : `band ${r.band}`) : r.key;
      check(`bot ${bot} reads ${want} in the page`, got === want, `${got}, P ${r.p}`);
      if (bot === 'keep') { await sleep(500); await b.shot(`${OUT}/5-lab-keep.png`); }
      const errs = b.logs.filter((l) => l.type === 'error' || l.type === 'exception');
      if (errs.length) check(`bot ${bot}: no console errors`, false, errs[0].text.slice(0, 200));
    } catch (err) { check(`bot ${bot}`, false, err.message); } finally { b.close(); }
  }
}

// ---- a phone ------------------------------------------------------------------------------------
{
  const { b, until, tap } = await page(390, 844, true, '/play/');
  try {
    await until(`document.querySelectorAll('#intro .chip').length === 4`);
    check('phone: Thomas\'s offer and the one said question', true);
    await b.shot(`${OUT}/6-phone-intro.png`);
    await tap('#intro .chip');
    await until(`document.querySelector('#intro .go')`);
    await tap('#intro .go');
    await until(`!document.querySelector('#bubble .cta').hidden`);
    await sleep(900);
    check('phone: the said answer is logged', (await b.eval('window.__beach.game.events.map((e) => e.type)')).includes('said'));
    await b.shot(`${OUT}/7-phone-boot.png`);
    await tap('#labtoggle');
    await sleep(500);
    check('phone: the lab opens over the game, the network scrolls sideways', await b.eval(`document.body.classList.contains('lab-open') && document.querySelector('.net-scroll').scrollWidth > document.querySelector('.net-scroll').clientWidth`));
    await b.shot(`${OUT}/8-phone-lab.png`);
  } catch (err) { check('phone', false, err.message); } finally { b.close(); }
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length} of ${results.length} passed. Screenshots in ${OUT}/`);
process.exit(failed.length ? 1 : 0);
