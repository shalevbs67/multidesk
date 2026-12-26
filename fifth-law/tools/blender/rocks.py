"""Blender (bpy) sculpting pass for cliffs and boulders. Run with a Python that has the free `bpy` package:
    python tools/blender/rocks.py [name...]
Chiselled chunks -> voxel remesh -> weathering displacement -> decimation. Writes tools/assets/sculpts/<name>.npz,
which props.py paints, shades and packs. Blender works Z-up; the export swaps to the game's Y-up, front = +Z."""
import bpy, bmesh, sys, os, numpy as np
from mathutils import Vector, noise
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/sculpts/')
def chunk(bm, g, c, h, cuts, vertical=.75):
    """a block with corners and edges struck off by random planes"""
    b = bmesh.new(); bmesh.ops.create_cube(b, size=2)
    a = g.uniform(-.5, .5)
    for v in b.verts: x, y, z = v.co.x * h[0], v.co.y * h[1], v.co.z * h[2]; v.co = Vector((x * np.cos(a) - y * np.sin(a), x * np.sin(a) + y * np.cos(a), z))
    for _ in range(cuts):
        n = Vector(g.normal(size=3)); n.z *= (.25 if g.uniform() < vertical else 1.4); n.normalize()
        sup = abs(n.x) * h[0] + abs(n.y) * h[1] + abs(n.z) * h[2]
        r = bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=n * sup * g.uniform(.66, .92), plane_no=n, clear_outer=True)
        ed = [e for e in r['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
        if ed: bmesh.ops.edgeloop_fill(b, edges=ed)
    m = bpy.data.meshes.new('c'); b.to_mesh(m); b.free(); m.transform(__import__('mathutils').Matrix.Translation(Vector(c))); bm.from_mesh(m); bpy.data.meshes.remove(m)
def finish(name, bm, voxel, tris, rough, freq, seed):
    m = bpy.data.meshes.new(name); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(m); bm.free(); o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    def mod(kind, **k):
        x = o.modifiers.new(kind, kind)
        for a, v in k.items(): setattr(x, a, v)
        bpy.ops.object.modifier_apply(modifier=x.name)
    mod('REMESH', mode='VOXEL', voxel_size=voxel); mod('SMOOTH', factor=.5, iterations=2)
    me = o.data; off = Vector((seed * 7.1, seed * 3.3, seed * 1.7)); co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); no = np.array([v.normal for v in me.vertices])
    d = np.empty(len(co))
    for i, p in enumerate(co): # horizontal strata, fractures, and fine weathering
        q = Vector(p); s = noise.noise(q * .22 + off) * 2.2; band = abs(((p[2] * freq + s) % 1) - .5) * 2; cell = noise.voronoi(Vector((p[0], p[1], p[2] * .45)) * freq * .9 + off)[0]; d[i] = -.55 * (1 - min(1, band * 5)) - .6 * max(0, 1 - (cell[1] - cell[0]) * 9) + .8 * noise.fractal(q * freq * 1.6 + off, 1., 2., 4)
    me.vertices.foreach_set('co', (co + no * (d * rough)[:, None]).ravel()); me.update()
    n0 = len(me.polygons) * 2; hi = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', hi); hin = np.array([v.normal for v in me.vertices]); mod('DECIMATE', ratio=min(1, tris / n0)); me = o.data; me.calc_loop_triangles()
    v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); f = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', f)
    sw = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1); np.savez_compressed(OUT + name + '.npz', v=sw(v).astype(np.float32), f=f.reshape(-1, 3).astype(np.int32)); print(name, len(v), len(f) // 3, flush=True); bpy.data.objects.remove(o)
def cliff(name, seed, W, H, D, n, tris):
    g = np.random.default_rng(seed); bm = bmesh.new()
    for i in range(n):
        t = i / max(n - 1, 1); x = (t * 2 - 1) * W * .72 + g.uniform(-.5, .5); top = H * (1 - .55 * abs(t * 2 - 1) ** 1.6) * g.uniform(.72, 1.05); hh = (top + H) / 2
        chunk(bm, g, (x, g.uniform(-.25, .35) * D, top - hh), (W / n * g.uniform(1.15, 1.75), D * g.uniform(.6, .95), hh), 11)
    for i in range(n // 2 + 2): x = g.uniform(-.85, .85) * W; hh = H * g.uniform(.18, .42); z = g.uniform(-.8, .15) * H; chunk(bm, g, (x, -D * g.uniform(.45, .85), z), (W * g.uniform(.16, .30), D * g.uniform(.3, .5), hh), 9, .6)
    for i in range(2): chunk(bm, g, (g.uniform(-.6, .6) * W, -D * .25, g.uniform(-.1, .75) * H), (W * g.uniform(.3, .5), D * g.uniform(.8, 1.1), H * g.uniform(.05, .08)), 7, .8) # ledges
    finish(name, bm, .17, tris, .17, .42, seed)
def boulder(name, seed, r, tris):
    g = np.random.default_rng(seed); bm = bmesh.new(); chunk(bm, g, (0, 0, 0), (r[0], r[2], r[1]), 16, .45)
    for i in range(2): a = g.uniform(0, 6.28); chunk(bm, g, (np.cos(a) * r[0] * .6, np.sin(a) * r[2] * .6, -r[1] * .4), (r[0] * .5, r[2] * .45, r[1] * .5), 10, .45)
    finish(name, bm, .055, tris, .045, 1.5, seed)
JOBS = {'cliff0': lambda: cliff('cliff0', 3, 5.2, 7, 3.2, 5, 3600), 'cliff1': lambda: cliff('cliff1', 8, 6.8, 5.4, 3.6, 6, 3600), 'cliff2': lambda: cliff('cliff2', 14, 3.9, 8.6, 3.2, 4, 3400), 'cliff3': lambda: cliff('cliff3', 27, 7.6, 6.6, 3.8, 7, 4000),
        'rock0': lambda: boulder('rock0', 1, (1., .72, .9), 700), 'rock1': lambda: boulder('rock1', 2, (1.3, .8, 1.), 700), 'rock2': lambda: boulder('rock2', 5, (.8, 1.15, .85), 700)}
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for k in sys.argv[1:] or JOBS: JOBS[k]()
