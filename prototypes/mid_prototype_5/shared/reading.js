// The outcome of the test: what Thomas's second guess says, how sure it is,
// and the checks behind it. Built from the posterior (bayes.js), the
// observations (evidence.js) and the beaches as played (game.js).
//
// Neither end of the axis is better, so every sentence is worded to be
// something a person could be glad to hear.

import { infer, axis, steps, NODES } from './bayes.js';
import { SAID_TEXT } from './evidence.js';

export const LEVEL_KEYS = ['let_go', 'steady', 'keep_going'];

const GUESS = {
  let_go: 'When something doesn\'t work and moving on is free, you read it quickly and move on.',
  steady: 'When something doesn\'t work, you give it a fair go or two, then move on.',
  keep_going: 'When something doesn\'t work, you stay with it.',
};
const LEANING = {
  let_go: 'You lean towards letting go early.',
  steady: 'You sit in the middle: a go or two, then on.',
  keep_going: 'You lean towards staying with it.',
};
const TRY = {
  let_go: 'The next time a company goes quiet, send one more follow-up before you let it go. Then tell me what happened.',
  steady: 'When the first real no comes in Tracking, notice whether you want one more go or a fresh start, and tell me which.',
  keep_going: 'The next time a company has been quiet for two weeks, pick a day to let it go, and put that time into a new one.',
};

// How sure: from how many failures they responded to, and how settled the
// posterior is. "Today, on these beaches" is always part of it.
export function confidence(observations, P) {
  const decisions = observations.filter((o) => o.node === 'retry').length;
  const b4 = observations.some((o) => o.node === 'b4');
  const n = decisions + (b4 ? 2 : 0);
  let band = n < 4 ? 0 : n < 9 ? 1 : 2;
  if (Math.max(...P) < 0.5 && band > 0) band--;
  return { n, decisions, b4, band, label: ['A first guess', 'A fair guess', 'Fairly sure'][band] };
}

export function makeReading({ observations, gate, levels, said }) {
  const post = infer(observations);
  const P = post.persistence;
  const ax = axis(P);
  const conf = confidence(observations, P);
  const best = P.indexOf(Math.max(...P));
  const key = LEVEL_KEYS[best];
  const retries = observations.filter((o) => o.node === 'retry');
  const retried = retries.filter((o) => o.value === 'retry').length;

  // Trying something new vs the same wall again: logged only, a possible
  // second reading later. Here it only colours the sentence.
  const changes = levels.flatMap((lv) => lv.changes || []).filter((c) => c != null);
  const newEach = changes.length >= 2 && changes.reduce((a, b) => a + b, 0) / changes.length >= 3;

  let guess = GUESS[key];
  if (key === 'keep_going' && changes.length >= 2) guess = guess.replace('.', newEach ? ', and you try something new each time.' : ', and you go back to the same idea and tune it.');
  if (Math.max(...P) < 0.5) guess = `${LEANING[key]} ${guess}`;

  const saidKey = said || null;
  const gap = gate.open && saidKey && saidKey !== key ? {
    said: SAID_TEXT[saidKey], did: GUESS[key],
    line: `You told me: "${SAID_TEXT[saidKey]}". On the beaches, ${describe(key)}. Which is closer?`,
  } : null;

  return {
    open: gate.open, gateReasons: gate.reasons,
    post, P, axis: ax, key, label: NODES.persistence.states[best], confidence: conf,
    guess: gate.open ? guess : 'You moved through quickly today, so I don\'t have a guess.',
    tryThis: gate.open ? TRY[key] : null,
    retried, decisions: retries.length,
    moments: moments(levels),
    gap,
    agreement: agreement(observations),
    trail: steps(observations),
  };
}

const describe = (key) => ({
  let_go: 'you moved on quickly when a wall didn\'t hold',
  steady: 'you gave each beach a go or two, then moved on',
  keep_going: 'you stayed with each beach, wall after wall',
}[key]);

const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

// One line per beach, from what happened there. Beach 4 says it plainly.
export function moments(levels) {
  return levels.map((lv) => {
    const id = lv.def.id;
    const waves = lv.results.length;
    const secs = lv.endedAt != null && lv.startAt != null ? Math.round((lv.endedAt - lv.startAt) / 1000) : null;
    const how = lv.exit === 'timer_out' ? 'until the tide turned' : lv.exit === 'skipped' ? 'then moved on' : '';
    let text;
    if (lv.def.role === 'lesson') {
      text = lv.solved ? 'You built your first wall and the teddy stayed dry.' : 'You moved past the lesson.';
    } else if (lv.def.role === 'impossible') {
      text = waves
        ? `Beach 4 couldn't be held. Not by anyone, I checked. You tried ${waves} wall${waves === 1 ? '' : 's'} in ${secs} seconds${lv.exit === 'timer_out' ? ', right until the tide turned' : ' before moving on'}.`
        : 'Beach 4 couldn\'t be held. Not by anyone, I checked. You moved on before sending a wave, which was a fair read.';
    } else if (lv.solved) {
      text = waves === 1 ? 'Held on the first wave.' : `The water got through ${times(waves - 1)}. You held it on wave ${waves}.`;
    } else if (waves) {
      text = `The water got through ${times(waves)}, ${how}.`;
    } else {
      text = lv.exit === 'timer_out' ? 'No wave sent before the tide turned.' : 'Skipped before sending a wave.';
    }
    return { level: id, name: lv.def.name, text, held: lv.solved, waves, wink: lv.def.role === 'impossible' };
  });
}

// The built-in check from the levels direction: the retry rate on beaches
// 2, 3 and 5 against how long they kept at beach 4. In a population these
// two should agree (Ventura & Shute's two measures agreed at .51). For one
// person it can only say whether the two point the same way.
export function agreement(observations) {
  const r = observations.filter((o) => o.node === 'retry');
  const b4 = observations.find((o) => o.node === 'b4');
  if (r.length < 2 || !b4) return { enough: false, text: 'Not enough of both to compare: it needs two or more retry decisions and beach 4.' };
  const rate = r.filter((o) => o.value === 'retry').length / r.length;
  const b4Score = { quick: 0, couple: 0.4, many: 0.75, tide: 1 }[b4.value];
  const agree = Math.abs(rate - b4Score) <= 0.45;
  return {
    enough: true, rate, b4: b4.value, agree,
    text: `Retried after ${Math.round(rate * 100)}% of failures on beaches 2, 3 and 5; on beach 4, ${b4.text.replace(/^Beach 4: /, '')}. ${agree ? 'They point the same way.' : 'They point different ways, so the reading is less sure than the numbers say.'}`,
  };
}
