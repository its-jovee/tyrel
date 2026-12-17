// Every word the player reads, in one place. English only for the prototype.

export const LEVEL_NAMES = { let_go: 'let go', steady: 'steady', keep_going: 'keep going' };

export const CHAT = {
  header: 'Thomas',
  sub: 'your Tynel coach',
  earlier: 'Earlier today',
  userRecap: 'So that is roughly where I am right now.',
  thanks: 'Thanks. That gives me a good first picture.',
  question: 'One more thing before I go looking. When something you worked on falls apart, what do you usually do?',
  answers: ['Start again right away', 'Step back, then try another way', 'Put my energy somewhere else', 'It depends'],
  // Changes the subject on purpose, so the question is not the last thing in
  // the player's head when the beach opens.
  noted: 'Noted, thank you. I will start with roles close to your last one and widen from there.',
  invite:
    'While I pull those together: two minutes on a beach? It is another way for me to get to know you. No right answers, and you will see everything I noticed at the end.',
  accept: 'Okay, show me',
  decline: 'Not now',
  declined: 'No problem. I will message you when your first roles are ready.',
  changedMind: 'Open the beach anyway',
};

// The same in A and B: how the hands work, never what to do with them.
export const INTRO = {
  how: [
    '<b>Hold</b> the sand to scoop a handful. <b>Drag</b>, and <b>let go</b> to pour it.',
    '<b>Tap</b> a heap to pat it firm. <b>Pinch</b> to squeeze it together.',
    'Carry the flag to the top of a mound and it will stand.',
  ],
  start: 'Start',
};

export const HUD = {
  sit: 'Sit and watch the sea',
  sitting: 'Tap the sand to get back up',
  flagTooLow: 'Too low. A flag needs a mound to stand on.',
  flagTheirs: 'That is the neighbour\'s castle.',
  flagWater: 'Not in the water.',
  help: [
    'Hold the sand: your hand fills. Drag it, and let go to pour.',
    'Sand from near the water is wet. It holds a steeper heap.',
    'Tap a heap to pat it firm. Firm sand stands straight and lasts longer.',
    'Pinch a heap with two fingers to squeeze it narrower and taller.',
    'Press the flag or a shell to pick it up. Let go to put it down.',
    'You can sit and watch the sea whenever you like, and get back up whenever you like.',
  ],
  helpClose: 'Got it',
  setback: {
    sea: 'The tide came all the way up.',
    accident: '"Sorry!!"',
    neighbour: 'Next door needed more room.',
  },
  sunset: 'Sunset.',
};

export const RESULT = {
  snapshotFlagUp: 'Your beach at sunset. Flag standing.',
  snapshotFlagDown: 'Your beach at sunset.',
  reveal: 'The sea always wins. What I watched was what you did each time it did.',
  admission:
    'The tide, the kid and the neighbour were planned. They happen to everyone who plays, in the same order. Nothing you did caused them.',
  momentsTitle: 'Three moments',
  momentTitles: {
    sea: 'The tide came in',
    accident: 'A kid ran through it',
    neighbour: 'The neighbour took your spot',
  },
  showWork: 'How I read this',
  axisTitle: 'Today, on this beach',
  axisLeft: 'Let go',
  axisRight: 'Keep going',
  axisNote:
    'Neither end is the good one. Letting go early saves months on the wrong thing. Keeping going gets hard things finished. The shaded part is how unsure I am: three moments is very little.',
  reactionTitle: 'Sounds like you?',
  reactions: [['yes', 'Yes'], ['partly', 'Partly'], ['no', 'Not really']],
  back: 'Back to Thomas',
  notEnough: {
    gate: {
      title: 'I could not read anything from that',
      body: 'The beach probably was not clear enough about what you could do. That is on the game, not on you. I will not guess.',
    },
    sat_out: {
      title: 'You sat that one out',
      body: 'You sat down before anything had happened, so there was nothing for me to read. Fair enough. I will not guess.',
    },
    no_setbacks: {
      title: 'Nothing to read this time',
      body: 'Nothing of yours was standing when the tide, the kid or the neighbour came, so I did not see how you take a setback. I will not guess.',
    },
  },
};

const secs = (ms) => `${(ms / 1000).toFixed(ms < 10000 ? 1 : 0)} s`;

// One sentence per moment: what the player did, in plain words.
export function momentSentence(sb) {
  if (sb.status === 'missing') {
    return {
      already_stopped: 'You had already stopped by then, so this one told me nothing. I did not count it.',
      lost_nothing: 'It took almost nothing of yours, so there was nothing to react to. I did not count it.',
      session_ended: 'The game ended before I could see what you did next. I did not count it.',
    }[sb.why];
  }
  const ob = Object.fromEntries(sb.observations.map((o) => [o.name, o]));
  const pause = ob.pause ? ` First move after ${secs(ob.pause.raw)}.` : '';
  const replant = ob.replant && ob.replant.raw != null ? ` Flag back up after ${secs(ob.replant.raw)}.` : '';
  switch (ob.response.bin) {
    case 'same':
      return `You went straight back to the same thing.${pause}${replant}`;
    case 'different':
      return `You came back to it, a different way.${pause}${replant}`;
    case 'elsewhere':
      return sb.detail.decorations > 0
        ? `You stayed on the beach and put your time into the shells instead.${pause}`
        : `You stayed on the beach and built, but left the flag where it lay.${pause}`;
    case 'stopped_sat':
      return 'You sat down and watched the sea.';
    default:
      return 'You left it as it was.';
  }
}

const OBSERVATION_LABELS = {
  response: { same: 'Same thing again', different: 'Back, a different way', elsewhere: 'Something else on the beach', stopped_sat: 'Sat and watched', stopped_idle: 'Left it' },
  pause: (o) => `First move after ${secs(o.raw)}`,
  replant: (o) => (o.raw == null ? 'Flag left down' : `Flag back up after ${secs(o.raw)}`),
  effort: (o) => `${o.raw} grains moved per 10 s (${o.bin} for your pace)`,
  sat_returned: () => 'Sat for a while, then got back up',
};

export function observationLabel(o) {
  const l = OBSERVATION_LABELS[o.name];
  return typeof l === 'function' ? l(o) : l[o.bin];
}

// Which way one observation leans, in words. Close to flat says so.
export function leanWords(likelihood) {
  const max = Math.max(...likelihood);
  if (max / Math.min(...likelihood) < 1.6) return 'says little';
  return `leans ${Object.values(LEVEL_NAMES)[likelihood.indexOf(max)]}`;
}

export function headline(reading) {
  const lead = { 'a faint lean': 'A faint lean towards', leaning: 'Leaning', 'fairly clear': 'Fairly clearly' }[reading.confidence_words];
  return `${lead} ${LEVEL_NAMES[reading.level]}`;
}

export function howLine(reading) {
  const kinds = new Set(reading.how);
  if (kinds.size > 1) return 'How you came back changed from one moment to the next.';
  return {
    same: 'Each time, you went back to the same thing.',
    different: 'Each time you came back, you tried it another way.',
    elsewhere: 'Each time, you found something else on the beach to do.',
    stopped: 'When it fell, you let it lie.',
  }[reading.how[0]];
}

// Thomas after the game: what was said next to what was done, used lightly.
export function followUp(reading, said, reaction) {
  const lines = [];
  if (reading.status !== 'ok') {
    lines.push('That one did not tell me anything, so I am going with what you told me.');
    if (said) lines.push(`You said: "${said}". I will work from that.`);
    lines.push('Your first roles are nearly ready.');
    return lines;
  }
  const did = {
    let_go: 'on the beach, when things fell you were quick to leave them and move on',
    steady: 'on the beach, you took a moment and then found your own way back in',
    keep_going: 'on the beach, you went straight back in every time',
  }[reading.level];
  lines.push(said ? `Before the beach you told me: "${said}". And ${did}.` : `So, ${did}.`);
  if (reaction === 'no') {
    lines.push('You said that does not sound like you, so I will hold it loosely. You know yourself better than two minutes of sand does.');
  } else {
    lines.push({
      let_go: 'Here is how I will use it: when an application goes quiet, I will tell you if I think it deserves one more try before you move on.',
      steady: 'Here is how I will use it: when an application goes quiet, I will show you both options, another try or a different door, and let you pick.',
      keep_going: 'Here is how I will use it: when an application goes quiet, I will tell you when I think it is time to stop knocking on that door.',
    }[reading.level]);
  }
  lines.push('It is one afternoon on one beach. If it stops fitting, tell me and I will drop it.');
  return lines;
}
