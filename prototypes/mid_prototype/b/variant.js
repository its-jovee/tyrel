// Prototype B: one change from A. The goal line is gone, so nothing tells the
// player what to do after a setback. Everything else follows from that line:
// with no flag goal, the comprehension gate cannot ask for a standing flag.
export default {
  variant: 'b',
  goalLine: "It's your beach until sunset.",
  gate: { minHandfuls: 3, needsFlag: false },
};
