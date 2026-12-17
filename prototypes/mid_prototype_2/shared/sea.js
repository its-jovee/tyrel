// How high the sea stands at a moment, in rows above its resting level.
// The sand engine holds the sea at this level in its leftmost columns and
// the water does the rest. Shared by the sandbox and the game.

const ease = (u) => u * u * (3 - 2 * u);

// A gentle swell that never stops, so the sea is never a flat line.
export const swell = (t) => 0.8 * Math.sin(t / 1300) + 0.4 * Math.sin(t / 530);

// A wave runs up and back: { at, rise, ms }. A tide comes up, stays, and
// goes back out: { at, rise, riseMs, holdMs, ms }.
export function surgeAt(t, s) {
  const u = t - s.at;
  if (u < 0 || u > s.ms) return 0;
  if (s.holdMs == null) return s.rise * Math.sin((Math.PI * u) / s.ms);
  if (u < s.riseMs) return s.rise * ease(u / s.riseMs);
  if (u < s.riseMs + s.holdMs) return s.rise;
  return s.rise * (1 - ease((u - s.riseMs - s.holdMs) / (s.ms - s.riseMs - s.holdMs)));
}
