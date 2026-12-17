// From events to observations, live. Each observation is one piece of
// evidence for one node of the network (bayes.js), at the moment it becomes
// known: a retry decision the moment they place the first block after a
// failed wave, or the moment they skip without one.
//
// The rules are the levels direction's evidence model:
// - Retry decisions come from failed waves on beaches 2, 3 and 5. Each
//   failure is one small decision, the same decision every time.
// - A failure with less than 6 s left can't be answered, so it isn't counted.
// - Beach 4 gives one observation of its own: how long they kept trying on
//   something nobody can solve. Idle time at the end reads as missing, not
//   as persistence.
// - Ability (first waves held) and pace (beach 1) are context. Nothing is
//   subtracted for them.
// - Taste is never scored: decorating only counts as being there at all.

import { LATE_MS } from './levels.js';

export const TIDE_IDLE_MS = 8000; // still trying when the tide turned: touched something in the last 8 s

export function createEvidence() {
  const obs = [];
  const pending = new Map(); // level -> the failure waiting for a decision
  const perLevel = new Map(); // level -> { role, blocks, waves, decor, firstDone, blockTimes }
  let said = null;
  let n = 0;

  const L = (e) => {
    if (!perLevel.has(e.level)) perLevel.set(e.level, { role: null, blocks: 0, waves: 0, decor: 0, firstDone: false, blockTimes: [], lastTouch: 0 });
    return perLevel.get(e.level);
  };
  const add = (o) => { const x = { id: `o${++n}`, ...o }; obs.push(x); return x; };

  function resolve(level, value, e, extra = {}) {
    const f = pending.get(level);
    if (!f) return null;
    pending.delete(level);
    if (f.late) {
      return add({ node: null, kind: 'late', level, t: e.t, value: 'late', text: `Beach ${level}, wave ${f.attempt}: failed with ${(f.left / 1000).toFixed(0)} s left. Too late to answer, not counted` });
    }
    const out = [add({
      node: 'retry', kind: 'retry', level, t: e.t, value,
      attempt: f.attempt, ms: extra.ms ?? null,
      text: value === 'retry'
        ? `Beach ${level}, wave ${f.attempt} failed: tried again after ${(extra.ms / 1000).toFixed(1)} s`
        : `Beach ${level}, wave ${f.attempt} failed: moved on (${extra.how})`,
    })];
    if (value === 'retry' && extra.ms != null) {
      out.push(add({ node: 'latency', kind: 'latency', level, t: e.t, value: extra.ms, text: `How soon: ${(extra.ms / 1000).toFixed(1)} s` }));
    }
    return out;
  }

  // Feed one event; returns the observations it produced (often none).
  function push(e) {
    const before = obs.length;
    const lv = e.level != null ? L(e) : null;
    switch (e.type) {
      case 'said':
        said = e.answer;
        add({ node: 'said', kind: 'said', t: e.t, value: e.answer, text: `Said in the chat: "${SAID_TEXT[e.answer] || e.answer}"` });
        break;
      case 'level_start':
        lv.role = e.role;
        break;
      case 'block_placed':
        lv.blocks++;
        lv.blockTimes.push(e.t);
        lv.lastTouch = e.t;
        if (pending.has(e.level)) resolve(e.level, 'retry', e, { ms: e.t - pending.get(e.level).at });
        break;
      case 'block_removed': case 'decor_removed':
        lv.lastTouch = e.t;
        break;
      case 'decor_placed':
        lv.decor++;
        lv.lastTouch = e.t;
        break;
      case 'retry':
        if (pending.has(e.level)) resolve(e.level, 'retry', e, { ms: e.ms_after_result });
        break;
      case 'wave_sent':
        lv.waves++;
        lv.lastTouch = e.t;
        break;
      case 'wave_result': {
        if (!lv.firstDone && ['easy', 'retry'].includes(lv.role)) {
          lv.firstDone = true;
          add({ node: 'first', kind: 'first', level: e.level, t: e.t, value: e.held ? 'held' : 'failed', text: `Beach ${e.level}, first wave: ${e.held ? 'held' : 'got through'}` });
        }
        if (!e.held && ['easy', 'retry'].includes(lv.role)) {
          pending.set(e.level, { at: e.t, attempt: e.attempt, late: e.left != null && e.left < LATE_MS, left: e.left });
        }
        break;
      }
      case 'idle':
        add({ node: 'engagement', kind: 'idle', level: e.level, t: e.t, value: 'idle', text: `Beach ${e.level}: nothing touched for 5 s (after ${e.after})` });
        break;
      case 'skipped': case 'timer_out': case 'level_end': {
        const how = e.type === 'skipped' ? 'skipped' : e.type === 'timer_out' ? 'the tide turned' : 'next';
        if (pending.has(e.level)) resolve(e.level, 'moved_on', e, { how });
        if (lv.role === 'impossible') {
          const stillTrying = e.type === 'timer_out' && e.idle_ms < TIDE_IDLE_MS && lv.waves >= 1;
          const value = stillTrying ? 'tide' : lv.waves <= 1 ? 'quick' : lv.waves <= 3 ? 'couple' : 'many';
          add({
            node: 'b4', kind: 'b4', level: e.level, t: e.t, value, waves: lv.waves,
            text: stillTrying
              ? `Beach 4: ${lv.waves} walls, still trying when the tide turned`
              : `Beach 4: ${lv.waves} wall${lv.waves === 1 ? '' : 's'}, then ${how === 'skipped' ? 'moved on' : `${how}${e.idle_ms ? `, idle for ${(e.idle_ms / 1000).toFixed(0)} s` : ''}`}`,
          });
        }
        if (lv.role === 'lesson') {
          add({ node: 'engagement', kind: 'b1_block', level: e.level, t: e.t, value: lv.blocks > 0 ? 'yes' : 'no', text: lv.blocks > 0 ? 'Beach 1: built the wall' : 'Beach 1: no block placed' });
          const gaps = lv.blockTimes.slice(1).map((t, i) => t - lv.blockTimes[i]).filter((g) => g < 6000).sort((a, b) => a - b);
          if (gaps.length >= 2) {
            const ms = gaps[Math.floor(gaps.length / 2)];
            add({ node: 'pace', kind: 'pace', level: e.level, t: e.t, value: ms, text: `Pace on beach 1: ${(ms / 1000).toFixed(2)} s per block` });
          }
        } else {
          add({ node: 'engagement', kind: 'waves', level: e.level, t: e.t, value: lv.waves > 0 ? 'yes' : 'no', text: `Beach ${e.level}: ${lv.waves ? `${lv.waves} wave${lv.waves === 1 ? '' : 's'} sent` : 'no wave sent'}` });
        }
        if (lv.decor > 0) add({ node: 'engagement', kind: 'decor', level: e.level, t: e.t, value: 'yes', text: `Beach ${e.level}: decorated (${lv.decor} piece${lv.decor === 1 ? '' : 's'}). What, never scored` });
        break;
      }
      default:
    }
    return obs.slice(before);
  }

  // No reading if they skipped every beach without sending a wave, or never
  // placed a block on beach 1.
  function gate() {
    const levels = [...perLevel.entries()];
    const b1 = perLevel.get(1);
    const anyWave = levels.some(([id, l]) => id !== 1 && l.waves > 0);
    const reasons = [];
    if (b1 && b1.blocks === 0) reasons.push('no block on beach 1');
    if (levels.length >= 5 && !anyWave) reasons.push('no wave on beaches 2 to 5');
    return { open: reasons.length === 0, reasons };
  }

  return {
    push, gate,
    get all() { return obs; },
    get said() { return said; },
    get pending() { return pending; },
    level: (id) => perLevel.get(id),
  };
}

export const SAID_TEXT = {
  let_go: 'I drop it and move on to something else',
  steady: 'I give it another go or two, then move on',
  keep_going: "I keep at it until it works",
};
