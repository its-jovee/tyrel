// Every string the player reads, in one place. The head's lines follow the
// levels direction's first-time table: one line and one action per beat,
// and nothing mentions persistence, setbacks or what is being read.

export const OFFER = [
  "That was from what you told me. There's one thing I can't learn by asking.",
  'Five little beaches, about two minutes, nothing to win. Afterwards I\'ll tell you what I saw.',
];
export const SAID_Q = 'One quick one first. When something you\'re working on doesn\'t work out, what do you usually do?';
export const SAID_OPTIONS = [
  { key: 'let_go', text: 'Drop it and move on to something else' },
  { key: 'steady', text: 'Give it another go or two, then move on' },
  { key: 'keep_going', text: 'Keep at it until it works' },
];

// The head. emote is the screen it shows; wait means the line stays until
// the beat is done.
export const HEAD = {
  boot: { text: 'Hi! Five little beaches. Keep the teddy dry.', emote: 'happy', cta: 'Tap to start' },
  place: { text: 'Tap the sand to put down a block.', emote: 'neutral', wait: true },
  remove: { text: 'Tap a block to pick it up again.', emote: 'neutral', wait: true },
  line: { text: 'Fill the dotted line.', emote: 'neutral', wait: true },
  send: { text: 'Ready? Send the wave.', emote: 'neutral', wait: true },
  held: { text: 'Dry teddy.', emote: 'happy' },
  decor: { text: 'Want to make it nice? Build the teddy a castle.', emote: 'grin', wait: true },
  timer: { text: 'Each beach has until the sand runs out.', emote: 'neutral' },
  choice: { text: 'The water got through there. Try again, or skip to the next beach. Both are fine.', emote: 'thinking', wait: true },
  tide: { text: "The tide's turning. Next beach.", emote: 'neutral' },
  end: { text: "That's the day. Let me show you what I saw.", emote: 'thinking' },
};

// The lesson as a short quest, shown on beach 1 only.
export const QUEST = [
  { key: 'place', text: 'Put down a block' },
  { key: 'line', text: 'Fill the dotted line' },
  { key: 'send', text: 'Send the wave' },
  { key: 'held', text: 'Keep the teddy dry' },
  { key: 'decor', text: 'Decorate' },
];

// Why a tap did nothing.
export const WHY = {
  spot: "That's the teddy's spot. Build round it",
  rock: "Rocks don't move",
  sea: 'Too wet to build',
  dune: 'Too high for a wall',
  empty: 'The bucket\'s empty. Tap a block to take it back',
  held: 'This one is held',
  not_here: 'Decorations go round the teddy',
  towel: 'Towels go on the sand',
  no_blocks: 'Put down a block first',
  guide: 'Fill the dotted line first',
};

export const CARD = {
  label: 'What I saw on the beaches · only you confirm',
  sure: 'Today, on these beaches.',
  buttons: [
    { key: 'fits', text: "That's it" },
    { key: 'not_quite', text: 'Not quite' },
    { key: 'set_aside', text: 'Leave it aside' },
  ],
  after: {
    fits: 'Kept in Explore together, marked "from the beach".',
    not_quite: "Noted. I'll ask you about it next time, instead of assuming.",
    set_aside: "Left aside. I won't use it.",
  },
};
