// Engine-side classification of what a player did in the round after a
// setback. The label is logged, so the scoring never has to reverse-engineer
// positions (Kim et al. 2016). Thresholds are in config.classify.
//
// The four classes, now read from sand:
//   same      rebuilt in the same place, the same way
//   different came back to the same goal another way: the poured sand went
//             somewhere new, or into walls against the sea, or the player
//             started (or stopped) packing it
//   elsewhere stayed on the beach but left the goal lying (shells, or
//             building without the flag)
//   stopped   sat down and stayed, or did next to nothing
//
// When the game names a goal (variant A: the flag), one question separates
// "different" from "elsewhere": did the flag go back up? It counts if it
// stood at any point in the window, or stands at the end. With real sand a
// replanted flag can fall again on its own; that is still coming back to it.
// When it doesn't (variant B), the thing undone is whatever the player was
// doing, and "elsewhere" means switching from building to shells.

export function classifyResponse(pre, win, setbackType, c, flagIsGoal) {
  if (win.sat === 'stayed' || win.sat === 'carried' || win.actions < c.minActions) return 'stopped';

  if (flagIsGoal) {
    if (!win.flagUp && !win.flagStood) return 'elsewhere';
  } else {
    const decorating = win.decorationActions / win.actions >= c.decorationShare;
    if (decorating) return pre.decorationShare >= c.decorationShare ? 'same' : 'elsewhere';
  }

  // Where the sand went: the centre of what was poured in the window, against
  // the centre of the castle the setback hit.
  const moved = pre.centroidX != null && win.poured > 0 && win.shift > c.samePlace[setbackType];
  if (moved) return 'different';
  // What shape it made: walls toward the sea, or packing, where there were none.
  if (win.poured > 0 && Math.abs(win.wallShare - pre.wallShare) > c.wallShareDelta) return 'different';
  if (Math.abs(win.packShare - pre.packShare) > c.packShareDelta) return 'different';
  return 'same';
}
