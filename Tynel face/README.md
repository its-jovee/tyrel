# Tynel face

Tynel's head in 3D: a cream CRT with an orange bow tie, and a screen that shows one of ten emotes.

![The ten emotes](renders/emotes-sheet.png)

| File | What it is |
| --- | --- |
| [tynel-head.glb](tynel-head.glb) | The model, 1.4 MB, about 10K triangles. The emotes are built in as variants of the screen |
| [emotes/](emotes/) | The ten screen pictures (960 × 680), also usable flat in the UI |
| [renders/](renders/) | Stills on a transparent background, 1024 px: `<emote>.png` in 3/4 view, `<emote>-front.png` from the front |
| [make/tynel_head.py](make/tynel_head.py) | The Blender script that builds all of the above |
| `00_sketch.png` to `05_turnaround.jpg` | Jovi's sketch and the Nano Banana sheets it was built from |

Emotes: `neutral` (the default), `happy`, `grin`, `wink`, `surprised`, `confused`, `thinking`, `sad`, `error`, `off`.

## Switching the emote

With [model-viewer](https://modelviewer.dev), one attribute:

```html
<model-viewer src="tynel-head.glb" variant-name="happy" camera-controls></model-viewer>
```

In three.js, swap the screen's picture:

```js
const screen = gltf.scene.getObjectByName('screen');
const face = await new THREE.TextureLoader().loadAsync('emotes/happy.png');
face.colorSpace = THREE.SRGBColorSpace;
face.flipY = false; // glTF's texture convention
screen.material.emissiveMap = face;
```

The parts are separate nodes under `tynel` (`screen`, `bezel`, `body`, `bowtie`, `knot`, `neck`, `led`...), so the bow tie can wiggle and the head can turn on its own.

## Changing it

```bash
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P "Tynel face/make/tynel_head.py"
```

It rewrites the GLB, the pictures and the stills in about 15 seconds (not `emotes-sheet.png`, which was put together by hand). A face is a few glyphs on a 48 × 34 grid (`GLYPHS` and `EMOTES` at the top of the script), so a new emote is one line. The colours are the `material(...)` lines.
