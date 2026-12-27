"""The people, the cat and the old trunk, as sheets of small pictures. Same rules as sprites_mosquito.py in the studio folder.
Usage: python folk.py <samples> <scale> [sleeper grandma guard electrician sweet cat trunk]     scale 1 = final size
People: 16 directions; rows 0 to 3 walk (3 is standing), row 4 and 5 are the blanket flying out when it is shaken."""
import json, math, random, sys, time
from studio_path import OUT, STUDIO
import studio as S, bpy, sprites_mosquito as M
from mathutils import Vector
from sprites_mosquito import ball, tube, bands, empty, film, put, frame, light_all, cool
OUT_SHEETS = OUT / "sheets.json"; INFO = json.loads(OUT_SHEETS.read_text()) if OUT_SHEETS.exists() else {}

def skin_mat(c=(.36, .17, .09)): return S.mat("skin", c, .5, Subsurface_Weight=.25, Subsurface_Scale=.02, Subsurface_Radius=(1, .35, .2))
def head(e, skin, width=1.):
    ball("head", (.02, 0, 1.47), (.105, .092 * width, .125), skin, e, 32); ball("nose", (.125, 0, 1.455), (.022, .018, .026), skin, e, 12); white = S.mat("eyewhite", (.8, .78, .74), .3); dot = S.mat("dot", (.01, .008, .006), .2)
    for q in (-1, 1): ball("eye", (.108, q * .038, 1.487), (.012, .021, .011), white, e, 12); ball("dot", (.117, q * .038, 1.485), (.006, .009, .009), dot, e, 10); ball("ear", (.01, q * .094 * width, 1.46), (.022, .012, .03), skin, e, 12)
def legs(e, step, cloth, foot, sole, wide=1., thick=1.):
    for q in (-1, 1):
        f = q * (1, 0, -1, 0)[step] * .13; lift = max(0, -q * (0, 1, 0, -1)[step]) * .05
        if cloth: tube("leg", [(0, q * .085 * wide, .62), (f * .55 + .02, q * .088 * wide, .34 + lift), (f, q * .09 * wide, .09 + lift)], [.092 * thick, .078 * thick, .066 * thick], cloth, e, 14)
        ball("foot", (f + .055, q * .09 * wide, .05 + lift), (.125, .05, .045), foot, e, 16); ball("sole", (f + .055, q * .09 * wide, .016 + lift), (.138, .057, .015), sole, e, 20)
def trunk_of(e, cloth, k=1.): b = S.lathe("body", S.curve([(0, .55), (.15, .56), (.165, .75), (.155, 1.0), (.185, 1.22), (.12, 1.34), (.05, 1.38), (.045, 1.42)], 5), cloth, (0, 0, 0), 40); b.scale = (.72 * k, 1.05 * k, 1); b.parent = e
def arm(e, q, cloth, skin, hand, elbow=None): tube("arm", [(0, q * .19, 1.24), elbow or (.12, q * .27, 1.06), hand], [.055, .046, .036], cloth, e, 12); ball("hand", hand, (.044, .036, .045), skin, e, 14)

def grandma(step):
    e = empty(); skin = skin_mat((.40, .20, .115)); hair = S.mat("white", (.70, .68, .64), .6); sari = bands("sari", (.74, .70, .60), (.72, .68, .57), 3, "z", .75); red = S.mat("border", (.42, .015, .03), .6)
    head(e, skin); cap = ball("hair", (-.012, 0, 1.495), (.112, .101, .118), hair, e, 32); ball("bun", (-.135, 0, 1.50), (.056, .062, .056), hair, e, 20); ball("dot", (.122, 0, 1.522), .009, red, e, 10)
    r = random.Random(4)
    for k in range(60): a = r.uniform(-1.9, 1.9) + math.pi; z = r.uniform(1.44, 1.60); w = math.sqrt(max(0, 1 - ((z - 1.495) / .118) ** 2)); p = (-.012 + .115 * w * math.cos(a), .104 * w * math.sin(a), z); tube("lock", [p, (p[0] * .6 - .055, p[1] * .55, p[2] + .012), (-.125, p[1] * .2, 1.51)], [.006, .007, .005], hair, e, 5)
    steel = S.mat("gold", (.75, .55, .22), .25, 1.)
    for q in (-1, 1): tube("glass", [(.128, q * .043 + .033 * math.cos(a), 1.484 + .027 * math.sin(a)) for a in [i / 20 * 6.2832 for i in range(21)]], .0042, steel, e, 6); tube("side", [(.126, q * .076, 1.487), (.01, q * .098, 1.492)], .0035, steel, e, 5)
    f = (.05, 0, -.05, 0)[step]; o = S.lathe("skirt", S.curve([(0, .06), (.235, .06), (.225, .3), (.19, .62), (.16, .9), (0, .92)], 5), sari, (0, 0, 0), 64, lambda a, d, z: d * (1 + .05 * math.sin(11 * a + z * 3) * (1 - z))); o.scale = (.95, 1.05, 1); o.location.x = f * .3; o.parent = e; b = S.lathe("hem", [(.236, .055), (.244, .06), (.240, .13), (.232, .13)], red, (0, 0, 0), 64, lambda a, d, z: d * (1 + .05 * math.sin(11 * a + z * 3) * (1 - z))); b.scale = o.scale; b.location.x = f * .3; b.parent = e
    legs(e, step, None, skin, S.mat("sole", (.10, .05, .03), .6)); trunk_of(e, red, .95); arm(e, 1, red, skin, (.20, .12, 1.03)); arm(e, -1, red, skin, (.16, -.30, 1.27), (.03, -.33, 1.10))
    s = M.slipper(); s.parent = e; s.location = (.19, -.31, 1.40); s.rotation_euler = (0, S.math.radians(-62), .2); s.scale = (1.15,) * 3; e.scale = (.93,) * 3; return e
def guard(step):
    e = empty(); skin = skin_mat((.27, .125, .065)); khaki = S.mat("khaki", (.33, .235, .115), .85); dark = S.mat("dark", (.018, .015, .012), .45); brass = S.mat("brass2", (.78, .55, .2), .25, 1.); cap = S.mat("cap", (.24, .165, .075), .85)
    head(e, skin); hair = S.mat("hair", (.012, .009, .008), .6); ball("hair", (-.02, 0, 1.485), (.103, .097, .108), hair, e, 28)
    for q in (-1, 1): tube("tash", [(.135, q * .004, 1.432), (.132, q * .034, 1.425), (.112, q * .062, 1.442)], [.012, .012, .004], hair, e, 8)
    c = S.lathe("cap", [(.108, 1.535), (.112, 1.575), (.152, 1.615), (.15, 1.635), (.09, 1.648), (0, 1.65)], cap, (0, 0, 0), 48); c.scale = (1.02, .96, 1); c.parent = e; b = S.lathe("band", [(.1125, 1.533), (.1145, 1.535), (.1155, 1.566), (.113, 1.568)], dark, (0, 0, 0), 48); b.scale = c.scale; b.parent = e; ball("badge", (.122, 0, 1.582), (.008, .019, .022), brass, e, 14)
    v = [(.095 + .075 * math.sin(a) * k, .098 * math.cos(a) * (1 + .05 * k), 1.537 - .022 * k) for k in (0, 1) for a in [i / 14 * math.pi for i in range(15)]]; p = S.mesh("peak", v, [(i, i + 1, i + 16, i + 15) for i in range(14)], dark, True, e); p.modifiers.new("t", "SOLIDIFY").thickness = .006
    legs(e, step, khaki, dark, dark); trunk_of(e, khaki); belt = S.lathe("belt", [(.168, .86), (.172, .86), (.172, .91), (.168, .91)], dark, (0, 0, 0), 40); belt.scale = (.74, 1.06, 1); belt.parent = e; arm(e, 1, khaki, skin, (.20, .10, 1.03)); arm(e, -1, khaki, skin, (-.20, -.36, 1.02), (-.04, -.31, 1.06))
    t = S.model("vintage_flashlight"); t.parent = e; aim_model(t, Vector((-.29, -.37, 1.02)), .29); t.rotation_euler[2] += math.pi; return e   # he shines it behind him
def aim_model(o, at, length):
    """Lays a long model along +x with its middle at a point and scales it to a length."""
    bpy.context.view_layer.update(); pts = [m.matrix_world @ Vector(c) for m in S.meshes(o) for c in m.bound_box]; lo = [min(p[i] for p in pts) for i in range(3)]; hi = [max(p[i] for p in pts) for i in range(3)]; size = [hi[i] - lo[i] for i in range(3)]; long = size.index(max(size)); k = length / max(size)
    o.scale = o.scale * k; print("model", [round(v, 3) for v in size], "long", "xyz"[long]); o.rotation_euler = {0: (0, 0, 0), 1: (0, 0, -math.pi / 2), 2: (0, math.pi / 2, 0)}[long]; bpy.context.view_layer.update(); o.location = at
def electrician(step):
    e = empty(); skin = skin_mat((.31, .145, .075)); blue = S.mat("overall", (.035, .12, .34), .85); shirt = S.mat("shirt", (.55, .55, .52), .8); boot = S.mat("boot", (.05, .028, .014), .5); yellow = S.mat("hat", (.90, .52, .01), .22, Coat_Weight=.6); glove = S.mat("glove", (.75, .16, .02), .6); dark = S.mat("dark", (.02, .02, .022), .5)
    head(e, skin); hair = S.mat("hair", (.012, .009, .008), .6); ball("hair", (-.02, 0, 1.48), (.103, .097, .104), hair, e, 28)
    h = S.lathe("hat", [(.150, 1.525), (.156, 1.527), (.150, 1.536), (.124, 1.545), (.122, 1.575), (.105, 1.618), (.065, 1.648), (0, 1.658)], yellow, (0, 0, 0), 56); h.scale = (1.06, .96, 1); h.parent = e
    for y in (-.03, 0, .03): tube("ridge", [(-.10, y, 1.592), (-.05, y, 1.645), (0, y, 1.662), (.05, y, 1.645), (.10, y, 1.592)], .008, yellow, e, 8)
    ball("lamp", (.135, 0, 1.585), (.022, .032, .028), dark, e, 16); ball("lampglass", (.150, 0, 1.585), (.010, .024, .021), film("led", (.95, .97, 1.), 1., .1, 14.), e, 16)
    legs(e, step, blue, boot, boot); trunk_of(e, shirt); bib = S.lathe("bib", S.curve([(.160, .54), (.172, .56), (.176, .75), (.168, 1.0), (.178, 1.10)], 5), blue, (0, 0, 0), 40); bib.scale = (.76, 1.06, 1); bib.parent = e
    for q in (-1, 1): tube("strap", [(.125, q * .07, 1.08), (.09, q * .085, 1.27), (0, q * .09, 1.325), (-.10, q * .06, 1.22)], [.017] * 4, blue, e, 8); arm(e, q, shirt, glove, (.24, q * .16, 1.04))
    belt = S.lathe("belt", [(.180, .84), (.186, .84), (.186, .895), (.180, .895)], boot, (0, 0, 0), 40); belt.scale = (.80, 1.10, 1); belt.parent = e
    for k, (c, l) in enumerate((((.7, .05, .01), .16), ((.02, .25, .6), .13), ((.5, .5, .5), .15))): tube("tool", [(-.02 + k * .05, -.205, .90), (-.02 + k * .05, -.215, .90 - l)], .013, S.mat("t%d" % k, c, .35), e, 8)
    return e
def sweet(step):
    e = empty(); skin = skin_mat((.42, .215, .12)); pj = S.mat("pj", (.62, .20, .27), .95, Sheen_Weight=.6); foot = S.mat("fluff", (.82, .76, .66), .95); head(e, skin, 1.18); hair = S.mat("hair", (.016, .010, .008), .55); ball("hair", (-.02, 0, 1.49), (.106, .108, .118), hair, e, 28)
    for q in (-1, 1): ball("cheek", (.075, q * .062, 1.435), (.045, .042, .040), skin, e, 14)
    legs(e, step, pj, foot, foot, 1.2, 1.25); b = S.lathe("body", S.curve([(0, .52), (.19, .54), (.245, .74), (.25, .92), (.215, 1.2), (.13, 1.34), (.05, 1.38), (.045, 1.42)], 5), pj, (0, 0, 0), 40); b.scale = (.92, 1.08, 1); b.parent = e
    for q in (-1, 1): arm(e, q, pj, skin, (.27, q * .07, 1.10), (.17, q * .30, 1.03))
    ball("sweet", (.315, 0, 1.14), (.038, .038, .034), S.mat("syrup", (.28, .07, .015), .08, Coat_Weight=1.), e, 20); return e

# ---------- cloth ----------
def settle(o, dummies, pin, frames=62, stiff=.35):
    c = o.modifiers.new("cloth", "CLOTH"); q = c.settings; q.quality = 7; q.mass = .35; q.tension_stiffness = 18; q.compression_stiffness = 18; q.shear_stiffness = 8; q.bending_stiffness = stiff; q.air_damping = 2
    g = o.vertex_groups.new(name="pin"); g.add(pin, 1., "REPLACE"); q.vertex_group_mass = "pin"; c.collision_settings.use_self_collision = True; c.collision_settings.distance_min = .008; c.collision_settings.self_distance_min = .008; c.collision_settings.collision_quality = 3
    for d in dummies: d.modifiers.new("c", "COLLISION"); d.collision.thickness_outer = .012; d.collision.cloth_friction = 22
    s = bpy.context.scene; s.frame_start = 1; s.frame_end = frames; c.point_cache.frame_end = frames
    for k in range(1, frames + 1): s.frame_set(k)
    d = bpy.context.evaluated_depsgraph_get(); m = S.W.meshes.new_from_object(o.evaluated_get(d)); o.modifiers.clear(); o.data = m
    for d in dummies: S.W.objects.remove(d)
    return o
def dummies(m, k=1.): return [ball("d", (0, 0, 1.18), (.16 * k, .27 * k, .17), m), ball("d", (0, 0, .85), (.20 * k, .26 * k, .42), m), ball("d", (.13 * k, 0, 1.03), (.14, .23 * k, .12), m), S.box("ground", (4, 4, .1), m, (0, 0, -.1))]
def patchwork():
    """An old quilt sewn from many cloths. The colours hang on the points of the cloth, see quilt()."""
    m = S.mat("quilt", (1, 1, 1), .92, Sheen_Weight=.3); n, l = m.node_tree.nodes, m.node_tree.links; a = n.new("ShaderNodeVertexColor"); a.layer_name = "patch"; l.new(a.outputs[0], n["Principled BSDF"].inputs["Base Color"]); return m
def quilt(o, N):
    q = random.Random(8); C = [(.80, .36, .03), (.62, .06, .16), (.05, .33, .36), (.78, .66, .46), (.72, .16, .05), (.22, .10, .34), (.84, .52, .12)]; pick = {}
    a = o.data.color_attributes.new("patch", "FLOAT_COLOR", "POINT")
    for j in range(N + 1):
        for i in range(N + 1):
            k = (i // 9, j // 9); old = {pick.get((k[0] - 1, k[1])), pick.get((k[0], k[1] - 1))}
            if k not in pick: pick[k] = q.choice([c for c in range(len(C)) if c not in old])
            f = .45 if i % 9 == 0 or j % 9 == 0 else 1; a.data[j * (N + 1) + i].color = (*[v * f for v in C[pick[k]]], 1)
def hood(m, k=1., stiff=.35, front=.13):
    N, w, l = 74, 1.86 * k, 1.66 * (1 + (k - 1) * .5); v = [((i / N - 1) * l + front, (j / N - .5) * w, 1.645 + .012 * math.sin(i * .5) * math.sin(j * .4)) for j in range(N + 1) for i in range(N + 1)]; f = [(a, a + 1, a + N + 2, a + N + 1) for j in range(N) for i in range(N) for a in [j * (N + 1) + i]]
    o = S.mesh("blanket", v, f, m); quilt(o, N) if m.name.startswith("quilt") else None; return settle(o, [ball("d", (-.02, 0, 1.47), (.128, .118 * k ** .5, .145), m)] + dummies(m, k), [a for a, (x, y, z) in enumerate(v) if -.10 < x < .09 and abs(y) < .055], stiff=stiff)
def cape(m, long=.95, open_front=.35, k=1.):
    """Lies around the neck and over the shoulders, open at the front."""
    R, C = 34, 90; v = []; span = 2 * math.pi - open_front
    for j in range(R + 1):
        for i in range(C + 1): a = open_front / 2 + span * i / C; d = .115 + (long - .02) * j / R; v.append((d * math.cos(a) * .95, d * math.sin(a), 1.415 - .02 * j / R + .010 * math.sin(a * 9) * j / R))
    f = [(a, a + 1, a + C + 2, a + C + 1) for j in range(R) for i in range(C) for a in [j * (C + 1) + i]]; o = S.mesh("cape", v, f, m); neck = ball("d", (0, 0, 1.36), (.085, .09, .09), m)
    return settle(o, [neck] + dummies(m, k), list(range(C + 1)))
def flare(o, k):
    """The same cloth, thrown out to all sides."""
    n = o.copy(); n.data = o.data.copy(); S.link(n)
    for p in n.data.vertices:
        x, y, z = p.co; h = max(0, min(1, (1.30 - z) / .85)); a = math.atan2(y, x); w = 1 + .10 * math.sin(5 * a + .6) + .05 * math.sin(11 * a); d = math.hypot(x, y); t = d + (1.02 * k * h ** .75 * w) * (1 - .25 * d); s = t / max(d, .05); p.co = (x * s, y * s, z + k * h * (.30 + .10 * math.sin(3 * a + 1)) * (1.15 - h * .35))
    return n
def finish(o): o.modifiers.new("t", "SOLIDIFY").thickness = .014; u = o.modifiers.new("s", "SUBSURF"); u.levels = u.render_levels = 1; o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons)); return o

# ---------- one picture sheet ----------
def fuse(e):
    """Turns everything that hangs on an empty into one mesh, so that many copies cost almost nothing."""
    bpy.context.view_layer.update(); parts = S.meshes(e); bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        if p.data.users > 1: p.data = p.data.copy()
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.convert(target="MESH"); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; w = o.matrix_world.copy(); o.parent = None; o.matrix_world = w; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); h = empty("hold"); o.parent = h; return h
def lay_out(name, makers, dirs, cell, px, samples, scale, up=0., size=1.):
    rows = len(makers)
    for r, e in enumerate(makers):
        for c in range(dirs):
            n = e if c == dirs - 1 else empty()
            if n is not e: k = e.children[0].copy(); S.link(k); k.parent = n
            put(n, c, r, dirs, rows, cell, size, -2 * math.pi * c / dirs, up)
    frame(dirs, rows, cell, px, samples, scale); S.render(OUT / f"{name}.png"); INFO[name] = dict(dirs=dirs, rows=rows, cell=cell, px=px, up=up)
WHO = {
    "sleeper": (M.person, lambda: hood(S.tex_mat("waffle_pique_cotton", 1.7, (.62, .20, .13), .1, 1.6))),
    "grandma": (grandma, lambda: cape(S.tex_mat("poly_wool_herringbone", 1.6, (1.35, .42, .85), .1, 1.4), .80, .9)),
    "guard": (guard, lambda: cape(S.tex_mat("knitted_fleece", 2.2, (1.25, 1.45, .62), .1, 1.4), .78, 1.0)),
    "electrician": (electrician, lambda: cape(S.tex_mat("gingham_check", 2.2, (1., .92, .85), .1, 1.), .52, .6)),
    "sweet": (sweet, lambda: hood(patchwork(), 1.22, .5, .34)),
}
def person(name, samples, scale):
    t = time.time(); S.reset(samples); light_all(); make, cloth = WHO[name]; sheet = cloth(); rows = []
    for r in range(6):
        e = make(min(r, 3) if r != 2 else 2); k = finish(sheet.copy()) if r < 4 else finish(flare(sheet, (.5, 1.)[r - 4] * (dict(sweet=.52, sleeper=.62).get(name, 1))))
        if r < 4: k.data = sheet.data.copy(); S.link(k)
        k.parent = e; s = e.scale[0]; rows.append(fuse(e))
    S.W.objects.remove(sheet); lay_out(name, rows, 16, 2.3, 210, samples, scale, .72); print("OK", name, round(time.time() - t, 1), "s", flush=True)

# ---------- the cat ----------
def tabby():
    m = S.mat("fur", (.5, .2, .05), .9, Sheen_Weight=.5); n, l = m.node_tree.nodes, m.node_tree.links; c = n.new("ShaderNodeTexCoord"); w = n.new("ShaderNodeTexWave"); w.bands_direction = "X"; w.inputs["Scale"].default_value = 5.5; w.inputs["Distortion"].default_value = 7; w.inputs["Detail"].default_value = 3; w.inputs["Detail Scale"].default_value = 2.2
    r = n.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .25; r.color_ramp.elements[0].color = (.25, .085, .02, 1); r.color_ramp.elements[1].position = .55; r.color_ramp.elements[1].color = (.56, .25, .08, 1); l.new(c.outputs["Object"], w.inputs["Vector"]); l.new(w.outputs[0], r.inputs[0]); l.new(r.outputs[0], n["Principled BSDF"].inputs["Base Color"]); return m
def cat(p):
    """One moment of a gallop: s is 1 fully stretched and -1 with all feet together."""
    e = empty(); a = 2 * math.pi * p / 6; s = math.cos(a); rise = .035 * abs(s); fur = tabby(); pale = S.mat("pale", (.72, .60, .46), .9); pink = S.mat("pink", (.55, .20, .16), .5); hump = .05 * (1 - s) / 2
    hip, sh = -.17 - .03 * s, .16 + .03 * s; H = .25 + rise
    tube("body", [(hip - .075, 0, H + .005), (hip - .03, 0, H + .015), (hip + .05, 0, H + .02 + hump), (0, 0, H + .01 + hump), (sh - .06, 0, H + .005 + hump * .6), (sh + .02, 0, H + .01), (sh + .09, 0, H + .035), (sh + .13, 0, H + .055)], [.03, .070, .084, .076, .074, .074, .056, .044], fur, e, 20)
    hx = sh + .185; hz = H + .075; ball("head", (hx, 0, hz), (.066, .058, .054), fur, e, 24); ball("muzzle", (hx + .052, 0, hz - .017), (.027, .030, .021), pale, e, 16); ball("nose", (hx + .078, 0, hz - .008), .007, pink, e, 8)
    for q in (-1, 1):
        S.mesh("ear", [(hx - .005, q * .018, hz + .04), (hx - .012, q * .056, hz + .028), (hx - .022, q * .046, hz + .098), (hx - .035, q * .036, hz + .036)], [(0, 1, 2), (1, 3, 2), (3, 0, 2)], fur, False, e); ball("eye", (hx + .045, q * .026, hz + .010), (.011, .010, .011), film("catseye", (.62, .85, .18), 1., .1, 3.), e, 12)
        d = q * .10; fx = sh + .02 + (.19 + d * .25) * s; fz = .012 + (.075 if s > .4 else .05 if s < -.4 else 0) * (1 if s > 0 else .6); tube("front", [(sh, q * .038, H - .02), (sh + (fx - sh) * .45 - .02 * s, q * .042, H * .52 + fz * .5), (fx, q * .040, fz + .015)], [.036, .021, .015], fur, e, 10); ball("paw", (fx + .012, q * .040, fz + .008), (.024, .016, .012), pale, e, 10)
        bx = hip + .02 - (.21 + d * .25) * s + .03 * (1 - s); bz = .012 + (.09 if s > .4 else .04 if s < -.4 else 0); tube("back", [(hip, q * .040, H - .005), (hip + (bx - hip) * .25 + .055, q * .047, H * .60 + bz * .4), (hip + (bx - hip) * .72 - .03, q * .044, H * .34 + bz * .6), (bx, q * .042, bz + .012)], [.052, .036, .018, .014], fur, e, 10); ball("paw", (bx + .015, q * .042, bz + .006), (.028, .016, .012), pale, e, 10)
    tube("tail", [(hip - .07, 0, H + .01), (hip - .15, .01, H + .045 + .03 * s), (hip - .25, -.01, H + .06 + .05 * math.sin(a)), (hip - .35, .015, H + .085 + .06 * math.sin(a + 1)), (hip - .42, .02, H + .13 + .06 * math.sin(a + 1.6))], [.024, .022, .021, .020, .010], fur, e, 10); return e

# ---------- the old trunk ----------
def tin_trunk(opened):
    e = empty(); tin = S.tex_mat("blue_metal_plate", 1.3, (.62, 1.05, .82)); steel = S.mat("steel2", (.42, .40, .37), .42, .9); inside = S.mat("inside", (.10, .085, .06), .8); L, D, HH = .98, .58, .40
    def part(size, loc, m, bev=.008): o = S.box("p", size, m, loc, bevel=bev); o.parent = e; return o
    part((L, .014, HH), (0, -D / 2, 0), tin); part((L, .014, HH), (0, D / 2, 0), tin); part((.014, D, HH), (-L / 2, 0, 0), tin); part((.014, D, HH), (L / 2, 0, 0), tin); part((L, D, .012), (0, 0, .004), inside)
    for x in (-1, 1):
        for y in (-1, 1): part((.04, .04, HH + .004), (x * (L / 2 - .008), y * (D / 2 - .008), 0), steel, .004)
        tube("handle", [(x * (L / 2 + .01), -.07, .25), (x * (L / 2 + .045), -.055, .21), (x * (L / 2 + .045), .055, .21), (x * (L / 2 + .01), .07, .25)], .008, steel, e, 8)
    for x in (-.24, .24): part((.055, .012, .10), (x, -D / 2 - .010, HH - .08), steel, .003)
    lid = empty("lid"); lid.parent = e
    def cover(size, loc, m): o = S.box("l", size, m, loc, bevel=.008); o.parent = lid; return o
    cover((L + .03, D + .03, .012), (0, -D / 2, .075), tin); cover((L + .03, .012, .085), (0, -D - .012, 0), tin); cover((L + .03, .012, .085), (0, .012, 0), tin); cover((.012, D + .03, .085), (-L / 2 - .012, -D / 2, 0), tin); cover((.012, D + .03, .085), (L / 2 + .012, -D / 2, 0), tin)
    for x in (-.24, .24): cover((.045, D + .036, .006), (x, -D / 2, .086), steel); cover((.05, .014, .11), (x, -D - .020, -.05), steel)
    lid.location = (0, D / 2, HH); lid.rotation_euler[0] = math.radians(-112) if opened else 0
    if opened:
        for k, (n, c, x, y, z, w) in enumerate((("waffle_pique_cotton", (1.2, .42, .16), -.22, 0, .15, .44), ("knitted_fleece", (.55, .85, 1.35), .24, -.02, .12, .42), ("floral_jacquard", (1.9, 1.3, .7), .20, -.03, .25, .36))): o = S.box("fold", (w, .46, .12), S.tex_mat(n, 3., c), (x, y, z), k * 3 - 3, .035); o.parent = e
    e.rotation_euler[2] = 0; return e

def make(name, samples, scale):
    if name in WHO: person(name, samples, scale); return
    t = time.time(); S.reset(samples); light_all()
    if name == "cat": lay_out("cat", [fuse(cat(p)) for p in range(6)], 16, 1.25, 96, samples, scale, .2)
    if name == "trunk": lay_out("trunk", [fuse(tin_trunk(k)) for k in (0, 1)], 1, 2.2, 256, samples, scale, .34)
    print("OK", name, round(time.time() - t, 1), "s", flush=True)
if __name__ == "__main__":
    samples, scale = int(sys.argv[1]), float(sys.argv[2])
    for n in sys.argv[3:] or [*WHO, "cat", "trunk"]: cool(); make(n, samples, scale); OUT_SHEETS.write_text(json.dumps(INFO)); time.sleep(2)
