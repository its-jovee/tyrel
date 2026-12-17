// Engine-side classification of what a player did in the round after a setback.
// The label is logged, so the scoring never has to reverse-engineer coordinates
// (Kim et al. 2016). Thresholds are in config.classify.
//
// The four classes, and the one question that separates the middle two:
//   same      rebuilt in the same place, same kind of build
//   different came back to the same goal another way (moved, walls, flag only)
//   elsewhere stayed on the beach but left the goal lying (decorating, building
//             somewhere new without the flag)
//   stopped   sat down and stayed, or did next to nothing
// "Did the flag go with you?" decides different vs elsewhere when someone moves.

export function classifyResponse(pre, win, setbackType, c) {
  if (win.sat === 'stayed' || win.sat === 'carried' || win.taps < c.minActions) return 'stopped';

  const decorationShare = win.decorationTaps / win.taps;
  if (!win.flagPlanted && decorationShare >= c.decorationShare) return 'elsewhere';
  if (win.sand === 0) return win.flagPlanted ? 'different' : 'elsewhere';

  const moved = pre.sandTotal > 0 && win.shift > c.samePlaceRadius[setbackType];
  if (moved) return win.flagPlanted || !pre.flagUp ? 'different' : 'elsewhere';
  if (Math.abs(win.wallShare - pre.wallShare) > c.wallShareDelta) return 'different';
  return 'same';
}
