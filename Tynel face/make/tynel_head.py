# Tynel's head: a beige CRT with a bow tie, and a screen that shows one of ten emotes.
#
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P "Tynel face/make/tynel_head.py"
#
# Writes into "Tynel face":
#   tynel-head.glb          one model; each emote is a material variant of the screen (KHR_materials_variants)
#   emotes/<name>.png       the screen pictures: 48 x 34 phosphor pixels, with glow and scanlines
#   renders/<name>.png      stills on a transparent background, 3/4 view; <name>-front.png from the front
#
# STILLS=0 skips the stills. CHECK=<dir> also renders the neutral head from six angles into <dir>.
# The head faces -Y in Blender, which is +Z (towards the viewer) in the GLB. One unit is about the bezel's width.

import bpy, bmesh, json, math, os, struct
import numpy as np
from mathutils import Matrix, Vector

OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ---- the emotes ------------------------------------------------------------------------------
# A face is glyphs stamped on a 48 x 34 grid. X is a lit phosphor pixel, + a dim one (blush).
# ('bar', 13, 8, 'pair') stamps the glyph at x 13, y 8 and its mirror image on the other side.

GW, GH, CELL = 48, 34, 20  # pixels across and down, texture pixels per phosphor pixel

GLYPHS = {
    'bar': ['.XX.'] + ['XXXX'] * 7 + ['.XX.'],
    'bar7': ['.XX.'] + ['XXXX'] * 5 + ['.XX.'],
    'bar5': ['.XX.'] + ['XXXX'] * 3 + ['.XX.'],
    'w': ['XX........XX',
          'XX...XX...XX',
          '.XX.XXXX.XX.',
          '..XXX..XXX..'],
    'blush': ['.+.+.+',
              '+.+.+.'],
    'caret': ['..XX..',
              '.XXXX.',
              'XX..XX',
              'X....X'],
    'grin': ['XXXXXXXXXXXX',
             'XXXXXXXXXXXX',
             '.XXXXXXXXXX.',
             '..XXXXXXXX..',
             '....XXXX....'],
    'smile': ['XX........XX',
              '.XXX....XXX.',
              '...XXXXXX...'],
    'ring': ['.XXXX.',
             'XX..XX',
             'X....X',
             'X.XX.X',
             'X.XX.X',
             'X....X',
             'XX..XX',
             '.XXXX.'],
    'o': ['.XX.',
          'X..X',
          'X..X',
          '.XX.'],
    'brow_up': ['....XX',
                '..XXX.',
                'XXX...'],
    'wave': ['.XX.....XX..',
             'X..X...X..X.',
             '....XXX....X'],
    'question': ['.XX.',
                 'X..X',
                 '...X',
                 '..X.',
                 '....',
                 '..X.'],
    'flat': ['XXXXXXX'],
    'brow_sad': ['....XX',
                 'XXXX..'],
    'frown': ['...XXXXXX...',
              '.XXX....XXX.',
              'XX........XX'],
    'xeye': ['XX..XX',
             '.XXXX.',
             '..XX..',
             '..XX..',
             '.XXXX.',
             'XX..XX'],
    'zigzag': ['X..XX..XX..X',
               '.XX..XX..XX.'],
}

EMOTES = {
    'neutral': [('bar', 13, 8, 'pair'), ('w', 18, 20), ('blush', 7, 18, 'pair')],
    'happy': [('caret', 12, 10, 'pair'), ('w', 18, 19), ('blush', 7, 15, 'pair')],
    'grin': [('bar', 13, 7, 'pair'), ('grin', 18, 19)],
    'wink': [('caret', 12, 11), ('bar', 31, 8), ('smile', 18, 20), ('blush', 7, 18, 'pair')],
    'surprised': [('ring', 12, 8, 'pair'), ('o', 22, 20)],
    'confused': [('bar5', 13, 12), ('bar', 31, 9), ('brow_up', 30, 4), ('wave', 18, 21), ('question', 41, 3)],
    'thinking': [('bar5', 15, 6), ('bar5', 33, 6), ('flat', 24, 22)],
    'sad': [('bar7', 13, 10, 'pair'), ('brow_sad', 11, 6, 'pair'), ('frown', 18, 21)],
    'error': [('xeye', 12, 9, 'pair'), ('zigzag', 18, 21)],
    'off': [],
}


def draw(spec):
    grid = np.zeros((GH, GW), np.uint8)
    for name, x, y, *pair in spec:
        rows = GLYPHS[name]
        w = len(rows[0])
        for flip in ((False, True) if pair else (False,)):
            ox = GW - x - w if flip else x
            for j, row in enumerate(rows):
                for i, ch in enumerate(row[::-1] if flip else row):
                    if ch != '.':
                        grid[y + j, ox + i] = 2 if ch == 'X' else 1
    return grid


def blur(a, r):
    # three box blurs along each axis, close to a gaussian
    for axis in (0, 1):
        for _ in range(3):
            p = np.pad(a, [(r + 1, r) if ax == axis else (0, 0) for ax in range(2)], mode='edge')
            c = np.cumsum(p, axis=axis)
            n = c.shape[axis]
            a = (np.take(c, range(2 * r + 1, n), axis=axis) - np.take(c, range(0, n - 2 * r - 1), axis=axis)) / (2 * r + 1)
    return a


def picture(grid, off=False):
    H, W = GH * CELL, GW * CELL
    cell = np.ones((CELL, CELL), np.float32)
    bright = np.kron(grid == 2, cell)
    dim = np.kron(grid == 1, cell)
    v, u = np.mgrid[0:H, 0:W]
    u = (u + 0.5) / W * 2 - 1
    v = (v + 0.5) / H * 2 - 1
    k = (1 - np.clip((np.abs(u) ** 4 + np.abs(v) ** 4) ** 0.25, 0, 1) ** 2.5)[..., None]
    if off:
        centre, edge = np.array([0.035, 0.06, 0.05]), np.array([0.012, 0.025, 0.02])
    else:
        centre, edge = np.array([0.07, 0.20, 0.13]), np.array([0.02, 0.07, 0.045])
    img = edge + (centre - edge) * k
    img = img + blur(bright + 0.4 * dim, 9)[..., None] * np.array([0.22, 0.75, 0.28])
    img = np.where(bright[..., None] > 0, np.array([0.62, 1.0, 0.52]), img)
    img = np.where(dim[..., None] > 0, np.array([0.24, 0.52, 0.22]), img)
    scan = np.where(np.arange(H) % 10 >= 7, 0.62, 1.0)  # a dark scanline every half phosphor pixel
    return np.clip(img * scan[:, None, None], 0, 1)


def save_png(arr, path):
    H, W, _ = arr.shape
    img = bpy.data.images.new(os.path.basename(path), W, H)
    rgba = np.concatenate([arr, np.ones((H, W, 1))], axis=2)[::-1]  # Blender stores the bottom row first
    img.pixels.foreach_set(rgba.astype(np.float32).ravel())
    img.filepath_raw = path
    img.file_format = 'PNG'
    img.save()
    bpy.data.images.remove(img)


os.makedirs(os.path.join(OUT, 'emotes'), exist_ok=True)
FACES = {}
for name, spec in EMOTES.items():
    FACES[name] = os.path.join(OUT, 'emotes', name + '.png')
    save_png(picture(draw(spec), off=(name == 'off')), FACES[name])

# ---- the model --------------------------------------------------------------------------------

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
root = bpy.data.objects.new('tynel', None)
scene.collection.objects.link(root)


def srgb(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)


def material(name, colour, rough=0.5, emit=None, strength=1.0):
    m = bpy.data.materials.new(name)
    if not m.node_tree:
        m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = srgb(colour)
    p.inputs['Roughness'].default_value = rough
    if emit:
        p.inputs['Emission Color'].default_value = srgb(emit)
        p.inputs['Emission Strength'].default_value = strength
    return m


SHELL = material('shell', '#E5D8BA', 0.42)
BODY = material('body', '#D9CCAE', 0.5)
VENT = material('vent', '#8E8063', 0.7)
TRIM = material('trim', '#B9AB8B', 0.5)
SLOT = material('slot', '#7E7259', 0.6)
LED = material('led', '#2F8F2C', 0.3, emit='#6BFF4F', strength=1.6)
BOW = material('bowtie', '#E2542C', 0.6)
KNOT = material('knot', '#C9441F', 0.6)

SCREEN = material('screen', '#040806', 0.1)
face_node = SCREEN.node_tree.nodes.new('ShaderNodeTexImage')
face_node.image = bpy.data.images.load(FACES['neutral'])
principled = SCREEN.node_tree.nodes['Principled BSDF']
SCREEN.node_tree.links.new(face_node.outputs['Color'], principled.inputs['Emission Color'])
principled.inputs['Emission Strength'].default_value = 1.0


def obj(name, mesh, *mats):
    ob = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(ob)
    for m in mats:
        mesh.materials.append(m)
    ob.parent = root
    return ob


def bake(ob):
    # apply the modifiers: the mesh becomes what they make
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    old = ob.data
    ob.modifiers.clear()
    ob.data = me
    me.name = old.name
    if old.users == 0:
        bpy.data.meshes.remove(old)


def smooth(ob, angle=35):
    ob.data.shade_smooth()
    ob.data.set_sharp_from_angle(angle=math.radians(angle))


def bevel(ob, width, segments, angle=30):
    m = ob.modifiers.new('bevel', 'BEVEL')
    m.width, m.segments = width, segments
    m.limit_method, m.angle_limit = 'ANGLE', math.radians(angle)
    bake(ob)


def box(name, size, centre, rot=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        p = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
        v.co = (rot @ p if rot else p) + Vector(centre)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return me


def rounded_box(name, size, centre, radius, mat, segments=4):
    ob = obj(name, box(name, size, centre), mat)
    bevel(ob, radius, segments)
    smooth(ob)
    return ob


# The bezel: a rounded frame, from a filled 2D curve with a hole in it.
def rrect(w, h, r, cy=0.0, seg=10):
    pts = []
    for cx, cz, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(seg + 1):
            a = math.radians(a0 + 90 * i / seg)
            pts.append((cx + r * math.cos(a), cz + r * math.sin(a) + cy))
    return pts


cu = bpy.data.curves.new('bezel', 'CURVE')
cu.dimensions, cu.fill_mode = '2D', 'BOTH'
cu.extrude, cu.bevel_depth, cu.bevel_resolution = 0.07, 0.025, 4
for pts in (rrect(0.95, 0.75, 0.07), rrect(0.85, 0.61, 0.055, cy=0.04)):
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for p, (x, y) in zip(sp.points, pts):
        p.co = (x, y, 0, 1)
    sp.use_cyclic_u = True
tmp = bpy.data.objects.new('bezel-curve', cu)
scene.collection.objects.link(tmp)
dg = bpy.context.evaluated_depsgraph_get()
me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg))
me.transform(Matrix.Rotation(math.radians(90), 4, 'X'))  # the curve's plane turns to face -Y
bpy.data.objects.remove(tmp)
me.name = 'bezel'
bezel = obj('bezel', me, SHELL)
smooth(bezel, 40)
BEZEL_FRONT = -0.095

# The body: straight behind the bezel, then tapering to the back, with vents cut in the top and sides.
bm = bmesh.new()
rings = []
for y, w, h, z in ((0.04, 0.92, 0.72, 0.0), (0.24, 0.92, 0.72, 0.0), (0.76, 0.58, 0.46, 0.01)):
    rings.append([bm.verts.new(p) for p in ((-w / 2, y, z - h / 2), (w / 2, y, z - h / 2), (w / 2, y, z + h / 2), (-w / 2, y, z + h / 2))])
for a, b in zip(rings, rings[1:]):
    for i in range(4):
        bm.faces.new((a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]))
bm.faces.new(rings[0][::-1])
bm.faces.new(rings[-1])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new('body')
bm.to_mesh(me)
bm.free()
body = obj('body', me, BODY)
bevel(body, 0.06, 6)

cut = bmesh.new()


def add_box(size, centre, rot):
    tmp = box('cut', size, centre, rot)
    cut.from_mesh(tmp)
    bpy.data.meshes.remove(tmp)


top_slope = math.atan2(0.36 - 0.24, 0.76 - 0.24)
for i in range(7):
    x = -0.18 + i * 0.06
    add_box((0.028, 0.20, 0.06), (x, 0.48, 0.36 - (0.48 - 0.24) * math.tan(top_slope)), Matrix.Rotation(-top_slope, 3, 'X'))
side_slope = math.atan2(0.46 - 0.29, 0.76 - 0.24)
for s in (1, -1):
    for z in (-0.16, -0.10, -0.04, 0.02, 0.08):
        add_box((0.06, 0.24, 0.022), (s * (0.46 - (0.50 - 0.24) * math.tan(side_slope)), 0.50, z), Matrix.Rotation(s * side_slope, 3, 'Z'))
me = bpy.data.meshes.new('vents')
cut.to_mesh(me)
cut.free()
cutter = bpy.data.objects.new('vents', me)
scene.collection.objects.link(cutter)
me.materials.append(VENT)
m = body.modifiers.new('vents', 'BOOLEAN')
m.operation, m.object, m.solver, m.material_mode = 'DIFFERENCE', cutter, 'EXACT', 'TRANSFER'
bake(body)
bpy.data.objects.remove(cutter)
smooth(body)

# The screen: glass that bulges out of the bezel's opening, UV-mapped to the emote picture.
bm = bmesh.new()
uv = bm.loops.layers.uv.new('UVMap')
NX, NZ, SW, SH, SZ = 32, 24, 0.84, 0.60, 0.04
verts = {}
for j in range(NZ + 1):
    for i in range(NX + 1):
        u, v = i / NX, j / NZ
        x, z = (u - 0.5) * SW, (v - 0.5) * SH + SZ
        bulge = (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2)
        verts[i, j] = bm.verts.new((x, -0.03 - 0.035 * bulge, z))
for j in range(NZ):
    for i in range(NX):
        f = bm.faces.new((verts[i, j], verts[i + 1, j], verts[i + 1, j + 1], verts[i, j + 1]))
        for loop, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
            loop[uv].uv = (a / NX, b / NZ)
me = bpy.data.meshes.new('screen')
bm.to_mesh(me)
bm.free()
screen = obj('screen', me, SCREEN)
me.shade_smooth()

# The chin: three buttons on the left, a slot and the power light on the right.
for i, x in enumerate((-0.40, -0.348, -0.296)):
    rounded_box(f'button{i + 1}', (0.04, 0.016, 0.04), (x, BEZEL_FRONT - 0.004, -0.32), 0.007, TRIM, 3)
rounded_box('slot', (0.075, 0.014, 0.018), (0.25, BEZEL_FRONT - 0.003, -0.32), 0.006, SLOT, 3)
bm = bmesh.new()
bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=0.018, radius2=0.018, depth=0.012,
                      matrix=Matrix.Translation((0.36, BEZEL_FRONT - 0.004, -0.32)) @ Matrix.Rotation(math.radians(90), 4, 'X'))
me = bpy.data.meshes.new('led')
bm.to_mesh(me)
bm.free()
led = obj('led', me, LED)
smooth(led, 50)

# The neck, under the body, and the bow tie in front of it.
rounded_box('neck', (0.34, 0.22, 0.14), (0, 0.02, -0.42), 0.04, BODY)


def bowtie_wings(cx, cy, cz):
    bm = bmesh.new()
    N, K = 7, 8
    for side in (1, -1):
        rings = []
        for s in range(N):
            t = s / (N - 1)
            x = 0.03 + 0.17 * t
            h = 0.035 + 0.085 * math.sin(t * math.pi / 2)  # half height: narrow at the knot, wide at the end
            d = 0.028 + 0.008 * math.sin(t * math.pi)  # half thickness: puffed in the middle
            ring = []
            for k in range(K):
                a = 2 * math.pi * k / K
                ca, sa = math.cos(a), math.sin(a)
                xx = x - (0.03 * (1 - abs(sa)) if s == N - 1 else 0)  # the notch in the outer edge
                yy = d * math.copysign(abs(ca) ** 0.6, ca) - 0.012 * math.sin(t * math.pi)
                zz = h * math.copysign(abs(sa) ** 0.6, sa) - 0.008 * t
                ring.append(bm.verts.new((cx + side * xx, cy + yy, cz + zz)))
            rings.append(ring)
        for a, b in zip(rings, rings[1:]):
            for k in range(K):
                bm.faces.new((a[k], a[(k + 1) % K], b[(k + 1) % K], b[k]))
        for ring, inset in ((rings[0], 0.0), (rings[-1], 0.035)):
            c = sum((v.co for v in ring), Vector()) / K
            c.x -= side * inset
            centre = bm.verts.new(c)
            for k in range(K):
                bm.faces.new((ring[k], ring[(k + 1) % K], centre))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('bowtie')
    bm.to_mesh(me)
    bm.free()
    return me


BOW_AT = (0, -0.10, -0.50)
bow = obj('bowtie', bowtie_wings(*BOW_AT), BOW)
m = bow.modifiers.new('soft', 'SUBSURF')
m.levels = m.render_levels = 2
bake(bow)
smooth(bow, 60)
rounded_box('knot', (0.075, 0.07, 0.10), (BOW_AT[0], BOW_AT[1] - 0.01, BOW_AT[2]), 0.028, KNOT, 4)

# ---- the GLB, with the emotes as variants of the screen ----------------------------------------

GLB = os.path.join(OUT, 'tynel-head.glb')
bpy.ops.export_scene.gltf(filepath=GLB, export_format='GLB', export_apply=True)


def add_variants(path):
    data = open(path, 'rb').read()
    length = struct.unpack_from('<I', data, 8)[0]
    chunks, off = [], 12
    while off < length:
        size, kind = struct.unpack_from('<II', data, off)
        chunks.append(data[off + 8:off + 8 + size])
        off += 8 + size
    gl, binary = json.loads(chunks[0]), bytearray(chunks[1])

    base = next(i for i, m in enumerate(gl['materials']) if m['name'] == 'screen')
    sampler = gl['textures'][gl['materials'][base]['emissiveTexture']['index']].get('sampler')
    mapping = []
    for n, name in enumerate(EMOTES):
        if name == 'neutral':
            mapping.append({'material': base, 'variants': [n]})
            continue
        png = open(FACES[name], 'rb').read()
        binary += b'\0' * (-len(binary) % 4)
        gl['bufferViews'].append({'buffer': 0, 'byteOffset': len(binary), 'byteLength': len(png)})
        binary += png
        gl['images'].append({'name': name, 'mimeType': 'image/png', 'bufferView': len(gl['bufferViews']) - 1})
        tex = {'source': len(gl['images']) - 1}
        if sampler is not None:
            tex['sampler'] = sampler
        gl['textures'].append(tex)
        mat = json.loads(json.dumps(gl['materials'][base]))
        mat['name'] = 'screen-' + name
        mat['emissiveTexture']['index'] = len(gl['textures']) - 1
        gl['materials'].append(mat)
        mapping.append({'material': len(gl['materials']) - 1, 'variants': [n]})
    for mesh in gl['meshes']:
        for prim in mesh['primitives']:
            if prim.get('material') == base:
                prim.setdefault('extensions', {})['KHR_materials_variants'] = {'mappings': mapping}
    gl.setdefault('extensions', {})['KHR_materials_variants'] = {'variants': [{'name': n} for n in EMOTES]}
    gl.setdefault('extensionsUsed', []).append('KHR_materials_variants')

    binary += b'\0' * (-len(binary) % 4)
    gl['buffers'][0]['byteLength'] = len(binary)
    text = json.dumps(gl, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(text) + 8 + len(binary)))
        f.write(struct.pack('<II', len(text), 0x4E4F534A) + text)
        f.write(struct.pack('<II', len(binary), 0x004E4942) + binary)


add_variants(GLB)
print('WROTE', GLB, os.path.getsize(GLB) // 1024, 'KB')

# ---- stills -------------------------------------------------------------------------------------

engines = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
scene.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in engines else 'BLENDER_EEVEE'
scene.eevee.taa_render_samples = 48
scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = 1024
scene.view_settings.view_transform = 'Standard'
world = bpy.data.worlds.new('studio')
scene.world = world
if not world.node_tree:
    world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (0.8, 0.8, 0.8, 1)
world.node_tree.nodes['Background'].inputs[1].default_value = 0.35

meshes = [o for o in scene.objects if o.type == 'MESH']
pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
lo = Vector([min(p[i] for p in pts) for i in range(3)])
hi = Vector([max(p[i] for p in pts) for i in range(3)])
centre, radius = (lo + hi) / 2, (hi - lo).length / 2
print('SIZE', [round(v, 3) for v in hi - lo])


def aim(ob, at):
    ob.rotation_euler = (Vector(at) - ob.location).to_track_quat('-Z', 'Y').to_euler()


def light(name, loc, power, size, specular=1.0, diffuse=1.0):
    ob = bpy.data.objects.new(name, bpy.data.lights.new(name, 'AREA'))
    ob.data.energy, ob.data.size, ob.data.specular_factor = power, size, specular
    ob.data.diffuse_factor = diffuse
    ob.location = loc
    aim(ob, centre)
    scene.collection.objects.link(ob)


light('key', (-2.6, -3.2, 2.6), 520, 2.5)
light('fill', (3.0, -2.6, 0.4), 170, 3.0, specular=0.0)  # no reflection on the glass
light('rim', (1.6, 3.2, 2.4), 420, 2.0)
light('glint', (1.4, -3.0, 1.6), 140, 0.7, diffuse=0.0)  # only a reflection: the shine on the glass

cam = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
cam.data.lens = 70
scene.collection.objects.link(cam)
scene.camera = cam


def shoot(path, az, el, fill=0.86, shift=(0, 0, 0)):
    a, e = math.radians(az), math.radians(el)
    d = radius / math.sin(math.atan(18 / cam.data.lens)) * fill
    at = centre + Vector(shift)  # the bounding box's centre sits behind the face, so shift towards it
    cam.location = at + Vector((d * math.sin(a) * math.cos(e), -d * math.cos(a) * math.cos(e), d * math.sin(e)))
    aim(cam, at)
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


check = os.environ.get('CHECK')
if check:
    os.makedirs(check, exist_ok=True)
    for name, az, el in (('front', 0, 4), ('three-quarter', -30, 12), ('left', -90, 4), ('back', 180, 12), ('right', 90, 4), ('above', -30, 55)):
        shoot(os.path.join(check, f'check_{name}.png'), az, el)

if os.environ.get('STILLS', '1') == '1':
    os.makedirs(os.path.join(OUT, 'renders'), exist_ok=True)
    for name in EMOTES:
        face_node.image = bpy.data.images.load(FACES[name])
        shoot(os.path.join(OUT, 'renders', name + '.png'), -30, 12, shift=(0.09, -0.05, -0.06))
        shoot(os.path.join(OUT, 'renders', name + '-front.png'), 0, 4, shift=(0, 0, -0.02))
