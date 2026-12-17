// Engine-side classification of what a player did in the round after a setback.
// The label is logged, so the scoring never has to reverse-engineer coordinates
// (Kim et al. 2016). Thresholds are in config.classify.
//
// The four classes:
//   same      rebuilt in the same place, same kind of build
//   different came back to the same goal another way (moved, walls instead of
//             towers)
//   elsewhere stayed on the beach but left the goal lying (decorating, building
//             without the flag)
//   stopped   sat down and stayed, or did next to nothing
//
// When the game names a goal (variant A: the flag), one question separates
// "different" from "elsewhere": is the flag standing at the end of the round?
// When it doesn't (variant B), the thing undone is whatever the player was
// doing, and "elsewhere" means switching from building to decorating.

export function classifyResponse(pre, win, setbackType, c, flagIsGoal) {
  if (win.sat === 'stayed' || win.sat === 'carried' || win.taps < c.minActions) return 'stopped';

  if (flagIsGoal) {
    if (!win.flagUp) return 'elsewhere';
  } else {
    const decorating = win.decorationTaps / win.taps >= c.decorationShare;
    if (decorating) return pre.decorationShare >= c.decorationShare ? 'same' : 'elsewhere';
  }

  const moved = pre.sandTotal > 0 && win.sand > 0 && win.shift > c.samePlaceRadius[setbackType];
  if (moved) return 'different';
  if (win.sand > 0 && Math.abs(win.wallShare - pre.wallShare) > c.wallShareDelta) return 'different';
  return 'same';
}
