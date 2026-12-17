// The network. One node is the claim: persistence after a failed attempt,
// with three levels (let go, steady, keep going). Three more hidden nodes
// are context: pace, ability, and whether they were there at all. Every
// observation (evidence.js) hangs off one or two of them through a
// conditional probability table, and inference is exact: there are only
// 3 x 3 x 3 x 3 = 81 joint states, so it enumerates them all.
//
// The numbers are first guesses, set by reasoning, not fitted. Each carries
// its reason. Playtests and the checks in the levels direction replace
// them. Neither end of the claim is better: the tables are symmetric where
// nothing says otherwise.

export const NODES = {
  persistence: { label: 'Persistence after a failed attempt', states: ['let go', 'steady', 'keep going'], prior: [0.3, 0.4, 0.3], role: 'claim' },
  pace: { label: 'Pace', states: ['quick', 'typical', 'slow'], prior: [0.25, 0.5, 0.25], role: 'context' },
  ability: { label: 'Ability', states: ['low', 'mid', 'high'], prior: [0.25, 0.5, 0.25], role: 'context' },
  engagement: { label: 'Engagement', states: ['absent', 'busy', 'playing'], prior: [0.1, 0.3, 0.6], role: 'gate' },
};
export const HIDDEN = ['persistence', 'pace', 'ability', 'engagement'];

// The observables: their parents, and the probability of what was seen
// given the parents' states (indexes into each parent's states).
export const OBSERVABLES = {
  retry: {
    label: 'Retry decisions', parents: ['persistence'], states: ['retry', 'moved on'],
    reason: 'After a failed wave, with a free skip on screen: someone who lets go tries again less often. 0.30, 0.62, 0.88 are first guesses; the rate is a share of decisions, so speed buys nothing.',
    p: (v, [P]) => { const r = [0.3, 0.62, 0.88][P]; return v === 'retry' ? r : 1 - r; },
  },
  latency: {
    label: 'How soon they retry', parents: ['persistence', 'pace'], states: ['at once', 'a pause', 'a long pause'], weight: 0.35,
    reason: 'Weighted lightly (to the power 0.35): keeping going at once vs after a pause says a little. A slow player is slow everywhere, so pace shifts what counts as a pause.',
    bin: (ms) => (ms < 2500 ? 0 : ms < 7000 ? 1 : 2),
    p: (ms, [P, pace]) => {
      const base = [[0.25, 0.45, 0.3], [0.45, 0.38, 0.17], [0.62, 0.3, 0.08]][P];
      const shift = [[0.15, -0.08, -0.07], [0, 0, 0], [-0.15, 0.06, 0.09]][pace];
      const d = base.map((x, i) => Math.max(0.03, x + shift[i]));
      const s = d.reduce((a, b) => a + b, 0);
      return d[OBSERVABLES.latency.bin(ms)] / s;
    },
  },
  b4: {
    label: 'Beach 4, the impossible one', parents: ['persistence', 'pace'], states: ['1 wall or none', '2 or 3 walls', '4 or more', 'until the tide'],
    stateKeys: ['quick', 'couple', 'many', 'tide'],
    reason: 'Nobody can solve it, so ability drops out and everyone gives a full observation. A slow player fits fewer walls in 45 s, so for them 2 or 3 walls means more.',
    p: (v, [P, pace]) => {
      const base = [[0.55, 0.33, 0.09, 0.03], [0.15, 0.45, 0.28, 0.12], [0.04, 0.18, 0.38, 0.4]][P].slice();
      if (pace === 2) { const m = base[2] * 0.45; base[2] -= m; base[1] += m; }
      if (pace === 0) { const m = base[1] * 0.3; base[1] -= m; base[2] += m; }
      return base[['quick', 'couple', 'many', 'tide'].indexOf(v)];
    },
  },
  pace: {
    label: 'Pace on beach 1', parents: ['pace'], states: ['seconds per block'], soft: true,
    reason: 'Time per block on the lesson. Context only: it changes what attempts and pauses mean, never the claim directly.',
    p: (ms, [pace]) => {
      const centre = [550, 1000, 1900][pace];
      const z = (Math.log(ms) - Math.log(centre)) / 0.38;
      return Math.exp(-0.5 * z * z) + 0.02;
    },
  },
  first: {
    label: 'First wave held?', parents: ['ability'], states: ['held', 'failed'],
    reason: 'Context, not subtracted. A strong solver fails less, so they have fewer failures to respond to: that is missing evidence, not letting go.',
    p: (v, [A], o) => { const h = { 2: [0.55, 0.78, 0.93], 3: [0.12, 0.3, 0.55], 5: [0.15, 0.38, 0.62] }[o.level][A]; return v === 'held' ? h : 1 - h; },
  },
  engagement: {
    label: 'Activity', parents: ['engagement'], states: ['seen'],
    reason: 'Busy is not absent. Placing a block on the lesson, sending waves, decorating say they were there; idle stretches say they may not have been. Never feeds the claim.',
    p: (v, [E], o) => {
      const t = {
        b1_block: { yes: [0.2, 0.92, 0.98], no: [0.8, 0.08, 0.02] },
        waves: { yes: [0.15, 0.55, 0.93], no: [0.85, 0.45, 0.07] },
        decor: { yes: [0.05, 0.3, 0.55] },
        idle: { idle: [0.75, 0.45, 0.2] },
      }[o.kind];
      return t[v][E];
    },
  },
};

// The prediction the reading is for, checked later in Tracking: after the
// first real setback (an intro declined, no reply), do they act again
// within three days? Not observed here; shown as what the network expects.
export const PREDICTION = {
  label: 'Tracking: acts again within 3 days of a real setback', parents: ['persistence'],
  p: [0.38, 0.6, 0.8],
};

const STATES = HIDDEN.map((n) => NODES[n].states.length);

// Every joint state of the hidden nodes, as index tuples.
const JOINT = (() => {
  const out = [];
  const rec = (i, cur) => {
    if (i === HIDDEN.length) { out.push(cur.slice()); return; }
    for (let s = 0; s < STATES[i]; s++) { cur[i] = s; rec(i + 1, cur); }
  };
  rec(0, []);
  return out;
})();

function factor(o, joint) {
  const def = OBSERVABLES[o.node];
  if (!def) return 1;
  const parents = def.parents.map((p) => joint[HIDDEN.indexOf(p)]);
  const p = Math.max(1e-6, def.p(o.value, parents, o));
  return def.weight ? p ** def.weight : p;
}

// The posterior of every hidden node given a list of observations.
export function infer(observations) {
  const used = observations.filter((o) => OBSERVABLES[o.node]);
  const marg = HIDDEN.map((_, i) => new Array(STATES[i]).fill(0));
  let total = 0;
  for (const j of JOINT) {
    let w = 1;
    HIDDEN.forEach((n, i) => { w *= NODES[n].prior[j[i]]; });
    for (const o of used) w *= factor(o, j);
    total += w;
    j.forEach((s, i) => { marg[i][s] += w; });
  }
  const post = {};
  HIDDEN.forEach((n, i) => { post[n] = marg[i].map((x) => x / total); });
  const P = post.persistence;
  post.prediction = P.reduce((s, x, i) => s + x * PREDICTION.p[i], 0);
  return post;
}

// Where on the axis: -1 is let go, +1 is keep going. And the spread.
export function axis(P) {
  const mean = P[2] - P[0];
  const v = P[0] * (-1 - mean) ** 2 + P[1] * (0 - mean) ** 2 + P[2] * (1 - mean) ** 2;
  return { mean, sd: Math.sqrt(v) };
}

// How much one observation moves the claim: the persistence posterior just
// before and just after it, holding everything else seen so far.
export function steps(observations) {
  const out = [];
  let prev = infer([]);
  const seen = [];
  for (const o of observations) {
    seen.push(o);
    if (!OBSERVABLES[o.node]) { out.push({ o, before: prev, after: prev, moved: 0 }); continue; }
    const now = infer(seen);
    const moved = axis(now.persistence).mean - axis(prev.persistence).mean;
    out.push({ o, before: prev, after: now, moved });
    prev = now;
  }
  return out;
}

// The likelihood an observation gives each level of the claim, averaged
// over the other parent where there is one: what the lab shows as "this
// says".
export function likelihood(o, post) {
  const def = OBSERVABLES[o.node];
  if (!def || !def.parents.includes('persistence')) return null;
  return [0, 1, 2].map((P) => {
    if (def.parents.length === 1) return factor(o, [P, 0, 0, 0]);
    const pace = post ? post.pace : NODES.pace.prior;
    return pace.reduce((s, w, k) => s + w * factor(o, [P, k, 0, 0]), 0);
  });
}
