// The four tones, read from palette.css so they live in one place.
// Tone 0 is the lightest, 3 the darkest.

export const TONE_VARS = ['--lightest', '--light', '--dark', '--darkest'];

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

export function readPalette() {
  const cs = getComputedStyle(document.documentElement);
  return TONE_VARS.map((v) => hex(cs.getPropertyValue(v).trim()));
}

// Tones as little-endian RGBA words, for writing straight into ImageData.
export function paletteWords(pal) {
  return pal.map(([r, g, b]) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0);
}

export const toneCss = (pal, k) => `rgb(${pal[k].join(',')})`;
