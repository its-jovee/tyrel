// A teddy as a small voxel model, in half-block voxels, facing the sea (-z).
// It sits on a 4 x 4 pad: 8 x 8 half-blocks, 6 blocks tall with its ears.
// No DOM and no three.js: the view builds meshes from this.
//
// Each part turns about its pivot, so a posture is a few angles. The head,
// arms and ears hang off the body, so a slumped body takes them with it.
//
// Boxes are [x0, y0, z0, x1, y1, z1, material], half-open; a later box in a
// part paints over an earlier one. Materials: body, muzzle, eye.

export const TEDDY_PARTS = [
  {
    name: 'body', parent: null, pivot: [0, 0, 1],
    boxes: [
      [-3, 0, -1, 3, 5, 3, 'body'],
      [-2, 1, -1, 2, 4, 0, 'muzzle'], // the tummy
    ],
  },
  {
    name: 'legL', parent: null, pivot: [-2, 1, -1],
    boxes: [[-3, 0, -4, -1, 2, -1, 'body'], [-3, 0, -4, -1, 2, -3, 'muzzle']],
  },
  {
    name: 'legR', parent: null, pivot: [2, 1, -1],
    boxes: [[1, 0, -4, 3, 2, -1, 'body'], [1, 0, -4, 3, 2, -3, 'muzzle']],
  },
  { name: 'armL', parent: 'body', pivot: [-3.5, 4.5, 0.5], boxes: [[-4, 1, -1, -3, 5, 1, 'body']] },
  { name: 'armR', parent: 'body', pivot: [3.5, 4.5, 0.5], boxes: [[3, 1, -1, 4, 5, 1, 'body']] },
  {
    name: 'head', parent: 'body', pivot: [0, 5, 0.5],
    boxes: [
      [-3, 5, -2, 3, 10, 3, 'body'],
      [-2, 5, -3, 2, 8, -2, 'muzzle'],
      [-1, 6, -3, 1, 7, -2, 'eye'], // the nose, under the muzzle's top row
      [-2, 8, -2, -1, 9, -1, 'eye'],
      [1, 8, -2, 2, 9, -1, 'eye'],
    ],
  },
  { name: 'earL', parent: 'head', pivot: [-2.5, 10, 0.5], boxes: [[-4, 10, 0, -1, 12, 1, 'body'], [-3, 10, 0, -2, 11, 1, 'muzzle']] },
  { name: 'earR', parent: 'head', pivot: [2.5, 10, 0.5], boxes: [[1, 10, 0, 4, 12, 1, 'body'], [2, 10, 0, 3, 11, 1, 'muzzle']] },
];

export const TEDDY_SCALE = 0.5; // a half-block voxel
export const TEDDY_HEIGHT = 6; // blocks, ears included

// The voxels of a part: Map "x,y,z" -> material.
export function partVoxels(part) {
  const v = new Map();
  for (const [x0, y0, z0, x1, y1, z1, m] of part.boxes)
    for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) v.set(`${x},${y},${z}`, m);
  return v;
}

const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

// How a teddy holds itself now: angles in radians about each part's pivot
// (pitch about x: positive tips the front up; roll about z), and how far it
// has sunk. Dry, it sits up. Wet, it droops. Touched, it looks up at you for
// a moment.
export function posture(t, ms) {
  const wet = t.wet ? ease((ms - (t.wetAt ?? ms)) / 700) : 0;
  const since = ms - t.lookAt;
  const look = since < 0 || since > 1500 ? 0 : ease(since / 180) * (1 - ease((since - 1100) / 400));
  return {
    sink: -0.5 * wet,
    body: { pitch: -0.08 * wet, roll: 0 },
    head: { pitch: -0.32 * wet + 0.42 * look, roll: 0.14 * wet },
    armL: { pitch: 0.6 * look, roll: -0.3 * look },
    armR: { pitch: 0.6 * look, roll: 0.3 * look },
    earL: { pitch: 0, roll: 0.7 * wet },
    earR: { pitch: 0, roll: -0.7 * wet },
    legL: { pitch: 0, roll: 0 },
    legR: { pitch: 0, roll: 0 },
  };
}
