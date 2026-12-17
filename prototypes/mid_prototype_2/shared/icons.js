// Pixel icons, drawn from character maps in the four tones:
// '.' clear, '0' lightest ... '3' darkest. In the bucket, 'i' is the inside:
// sand up to how full it is, the dark tone above that.

const ICONS = {
  spade: [
    '.....3333.....',
    '.....3003.....',
    '.....3333.....',
    '......31......',
    '......31......',
    '......31......',
    '......31......',
    '....333333....',
    '...30000013...',
    '...30000013...',
    '...30000013...',
    '....300013....',
    '.....3013.....',
    '......33......',
  ],
  bucket: [
    '....333333....',
    '...3......3...',
    '..3........3..',
    '.333333333333.',
    '.3iiiiiiiiii3.',
    '..3iiiiiiii3..',
    '..3iiiiiiii3..',
    '..3iiiiiiii3..',
    '..3iiiiiiii3..',
    '...3iiiiii3...',
    '...3iiiiii3...',
    '...33333333...',
  ],
  hand: [
    '....33.33.....',
    '...3003003.33.',
    '...30030033003',
    '...30030030013',
    '.3330030030013',
    '30030000000013',
    '30000000000013',
    '.3000000000013',
    '..300000000013',
    '...30000000013',
    '....311111113.',
    '.....3333333..',
  ],
  left: [
    '..3.......',
    '.33.......',
    '33333333..',
    '.33....33.',
    '..3.....3.',
    '........3.',
    '.......33.',
    '.....333..',
  ],
  right: [
    '.......3..',
    '.......33.',
    '..33333333',
    '.33....33.',
    '.3.....3..',
    '.3........',
    '.33.......',
    '..333.....',
  ],
};

export const iconSize = (name) => [ICONS[name][0].length, ICONS[name].length];

// Draw an icon into a canvas at one canvas pixel per icon pixel; CSS scales it
// up with image-rendering: pixelated. `fill` is how full the bucket is (0-1).
export function drawIcon(canvas, name, pal, { fill = 0, invert = false } = {}) {
  const map = ICONS[name];
  const w = map[0].length, h = map.length;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const inside = map.reduce((a, row, y) => (row.includes('i') ? [...a, y] : a), []);
  const level = inside.length ? inside[inside.length - 1] + 1 - Math.round(fill * inside.length) : 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let ch = map[y][x];
      if (ch === '.') continue;
      if (ch === 'i') ch = y >= level ? ((x * 7 + y * 3) % 5 === 0 ? '2' : '1') : '2';
      let k = +ch;
      if (invert) k = 3 - k;
      const o = (y * w + x) * 4;
      img.data[o] = pal[k][0]; img.data[o + 1] = pal[k][1]; img.data[o + 2] = pal[k][2]; img.data[o + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
}
