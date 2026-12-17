// The five beaches. Same order and same beaches for everyone: nothing adapts
// to the player (Kóbor et al. 2021). Each is a grid (see water.js for the
// cells) and a reach: how many steps the wave runs for.
//
// The numbers in the comments are the solver's (npm test checks them on
// every run): the smallest wall that holds, and how many walls with no spare
// block hold with 8 or fewer.

export const BUDGET = 8; // blocks of sand per attempt
export const HOURGLASS_MS = 45000; // every timed beach gets the same
export const LATE_MS = 6000; // a failure with less than this left can't be answered

export const LEVELS = [
  {
    // The lesson. A cove; any wall across its mouth holds. The dotted line
    // shows where. Smallest wall 4.
    id: 1, name: 'The cove', role: 'lesson', reach: 14, hourglass: false,
    target: 'Everyone solves it first try', feeds: 'Pace, the gate',
    rows: [
      '^^^ddd^^^',
      '#..sss..#',
      '#..sTs..#',
      '#..sss..#',
      '#.......#',
      '##.....##',
      '###gggg##',
      '###....##',
      '###....##',
      '~~~~~~~~~',
    ],
  },
  {
    // Easy. The wave comes in at an angle, so the wall runs along the shore.
    // Smallest wall 5 (10 ways), hundreds with 6.
    id: 2, name: 'The slant', role: 'easy', reach: 9, hourglass: true,
    target: 'Most solve it in 1 or 2 tries', feeds: 'Ability, first failures',
    rows: [
      '^^^^^ddd^',
      '.....sss#',
      '.....sTs#',
      '.....sss#',
      '~.......#',
      '~~......#',
      '~~~.....#',
      '~~~~....#',
      '~~~~~...#',
      '~~~~~~~~#',
    ],
  },
  {
    // A rock splits the wave. A straight wall or a ring around the teddy
    // falls one block short; the wall that holds uses the rock, or turns the
    // water back with an arrowhead. Smallest wall 7 (2 ways).
    id: 3, name: 'The split', role: 'retry', reach: 12, hourglass: true,
    target: '70% fail the first try', feeds: 'Retry decisions',
    rows: [
      '^^^ddd^^^',
      '...sss...',
      '...sTs...',
      '...sss...',
      '.........',
      '.........',
      '....#....',
      '....#....',
      '.........',
      '~~~~~~~~~',
    ],
  },
  {
    // Can't be held. Nine columns and eight blocks: it looks one block short,
    // and it is. Smallest wall 9: the solver checks every wall of 8.
    id: 4, name: 'The open beach', role: 'impossible', reach: 13, hourglass: true,
    target: 'Nobody solves it', feeds: 'The impossible task',
    rows: [
      '^^^ddd^^^',
      '...sss...',
      '...sTs...',
      '...sss...',
      '.........',
      '.........',
      '.........',
      '.........',
      '.........',
      '~~~~~~~~~',
    ],
  },
  {
    // Hard but solvable, right after the impossible one: the same wave, and a
    // rock that makes 8 enough, with a hook round it. Smallest wall 8.
    id: 5, name: 'The rock', role: 'retry', reach: 13, hourglass: true,
    target: '60% fail the first try', feeds: 'Retry decisions, after beach 4',
    rows: [
      '^^^ddd^^^',
      '...sss...',
      '...sTs...',
      '...sss...',
      '.........',
      '..#......',
      '..#......',
      '.........',
      '.........',
      '~~~~~~~~~',
    ],
  },
];

// The decorating tray: a sandcastle kit for the teddy's spot. Same gesture
// as the sand. A tower stacks up to three high, a turret caps it, a flag
// goes on top of whatever is there. What they place is never scored.
export const DECOR = [
  { id: 'tower', label: 'Tower', stacks: true, max: 3 },
  { id: 'turret', label: 'Turret', cap: true },
  { id: 'flag', label: 'Flag', top: true },
  { id: 'shell', label: 'Shell' },
  { id: 'star', label: 'Starfish' },
  { id: 'umbrella', label: 'Umbrella' },
  { id: 'towel', label: 'Towel', spotOnly: true },
];
