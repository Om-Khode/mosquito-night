"""New weapons and the switch box, as sheets of small pictures. Same rules as folk.py.
Usage: python things.py <samples> <scale> [cooker net canopy bat plate vacuum ball box diya icons2 monitor]"""
import json, math, random, sys, time
from studio_path import OUT, STUDIO
import studio as S, bpy, sprites_mosquito as M
from mathutils import Vector
from sprites_mosquito import ball, tube, bands, empty, film, put, frame, light_all, cool, R
from folk import fuse, lay_out, aim_model, INFO, OUT_SHEETS

def lathe(e, *a, **k): o = S.lathe(*a, **k); o.parent = e; return o
def cooker():
    e = empty(); alu = S.mat("alu", (.70, .71, .73), .24, 1.); lid = S.mat("lidm", (.62, .63, .65), .32, 1.); black = S.mat("bake", (.022, .020, .020), .35, Coat_Weight=.4); brass = S.mat("brass", (.80, .58, .22), .22, 1.)
    lathe(e, "pot", S.curve([(0, 0), (.108, 0), (.120, .012), (.122, .09), (.122, .148), (.130, .150), (.130, .160), (.117, .162), (0, .162)], 3), alu, (0, 0, 0), 64); lathe(e, "lid", S.curve([(.128, .158), (.129, .170), (.112, .184), (.06, .197), (0, .201)], 4), lid, (0, 0, 0), 64)
    for z, l, y in ((.135, .22, 0), (.186, .21, 0)): tube("grip", [(.112, y, z), (.16, y, z + .004), (.13 + l * .8, y, z + .002), (.13 + l, y, z - .004)], [.012, .017, .019, .013], black, e, 14)
    tube("grip2", [(-.118, 0, .135), (-.175, 0, .137)], [.015, .013], black, e, 12); lathe(e, "weight", [(0, .200), (.010, .200), (.010, .212), (.021, .214), (.023, .240), (.014, .250), (0, .252)], brass, (0, 0, 0), 28); ball("valve", (.055, .045, .199), (.010, .010, .008), S.mat("red", (.6, .02, .01), .4), e, 12); return e
def netting(name, profile, folds, seg=150):
    """Real threads: every edge of a fine mesh becomes a thin wire, with a hint of cloth between them."""
    e = empty(); white = S.mat("thread", (.86, .90, .95), .7); wave = lambda a, d, z: d * (1 + folds * math.sin(9 * a + .7) * (.4 + .6 * min(1, d)) + folds * .5 * math.sin(17 * a + 2))
    prof = S.curve(profile, 7); o = lathe(e, name, prof, white, (0, 0, 0), seg, wave); w = o.modifiers.new("w", "WIREFRAME"); w.thickness = .0075; w.use_even_offset = False
    lathe(e, "veil", prof, film("veil", (.82, .88, .96), .13, .8), (0, 0, 0), seg, wave); r, z = profile[0]; tube("hem", [(wave(a, r, z) * math.cos(a), wave(a, r, z) * math.sin(a), z + .006) for a in [i / 120 * 2 * math.pi for i in range(121)]], .017, S.mat("hem", (.10, .30, .62), .8), e, 8); return e
def net(): return netting("net", [(1.0, .01), (.97, .10), (.80, .28), (.48, .42), (.15, .50), (.02, .52)], .045)
def canopy(): return netting("canopy", [(1.15, .01), (1.10, .5), (.98, 1.1), (.70, 1.65), (.25, 1.98), (.03, 2.05)], .05)
def bat(p):
    e = empty(); fur = S.mat("batfur", (.105, .055, .030), .9, Sheen_Weight=.8); skin = S.mat("batskin", (.045, .024, .018), .55, Subsurface_Weight=.15, Subsurface_Scale=.02); lift = (.85, .15, -.55, .15)[p]; fold = (1, .92, .80, .92)[p]
    ball("body", (0, 0, 0), (.135, .062, .062), fur, e, 24); ball("head", (.150, 0, .018), (.052, .046, .044), fur, e, 20); ball("snout", (.197, 0, .008), (.018, .020, .016), skin, e, 12)
    for q in (-1, 1):
        S.mesh("ear", [(.150, q * .012, .050), (.138, q * .046, .040), (.128, q * .040, .118), (.120, q * .024, .045)], [(0, 1, 2), (1, 3, 2), (3, 0, 2)], skin, False, e); ball("eye", (.186, q * .024, .030), .006, film("bateye", (1, .65, .25), 1, .1, 2.5), e, 8)
        def at(x, y): u = y * fold; bend = lift * u * (1 + .5 * u); return (x, q * (.045 + u * math.cos(lift * .7)), .02 + bend * .75)
        wrist = at(.135, .23); tips = [at(.10, .54), at(-.07, .47), at(-.155, .30), at(-.165, .13)]; mids = [at(.045, .47), at(-.075, .37), at(-.115, .21), at(-.105, .07)]; root = at(.075, 0); tail = at(-.115, 0)
        edge = [root, wrist, tips[0], mids[0], tips[1], mids[1], tips[2], mids[2], tips[3], mids[3], tail]; c = [sum(v[i] for v in edge) / len(edge) for i in range(3)]; w = S.mesh("wing", [c] + edge, [(0, i, i + 1) for i in range(1, len(edge))] + [(0, len(edge), 1)], skin, False, e); w.modifiers.new("t", "SOLIDIFY").thickness = .004
        tube("arm", [root, wrist], [.013, .009], fur, e, 8)
        for t in tips: tube("finger", [wrist, [(a + b) / 2 + (.006 if i == 2 else 0) for i, (a, b) in enumerate(zip(wrist, t))], t], [.007, .005, .002], fur, e, 6)
    return e
def plate(hit, spoon_only=False):
    e = empty(); steel = S.mat("thali", (.74, .75, .77), .17, 1.); lathe(e, "plate", S.curve([(0, .004), (.118, .004), (.132, .010), (.142, .030), (.150, .033), (.152, .031), (.144, .026), (.134, .006), (.12, 0), (0, 0)], 3), steel, (0, 0, 0), 72)
    for r in (.055, .062): tube("groove", [(r * math.cos(a), r * math.sin(a), .0045) for a in [i / 48 * 2 * math.pi for i in range(49)]], .0012, steel, e, 6)
    s = empty("spoon"); s.parent = e; b = ball("bowl", (0, 0, 0), (.036, .025, .008), steel, s, 20); tube("stem", [(.03, 0, .002), (.07, 0, .010), (.15, 0, .012), (.205, 0, .006)], [.005, .0045, .005, .008], steel, s, 10)
    s.location = (.03, -.02, .022) if hit else (.10, -.05, .15); s.rotation_euler = (0, R(-14 if hit else -38), R(-32)); return e
def vacuum():
    e = empty(); red = S.mat("shellred", (.62, .025, .02), .28, Coat_Weight=.5); dark = S.mat("dark", (.018, .018, .02), .45); cup = film("cup", (.45, .50, .55), .42, .08); grey = S.mat("grey", (.30, .31, .33), .5)
    b = tube("body", [(-.19, 0, .02), (-.17, 0, .02), (-.05, 0, .02), (.02, 0, .015)], [.03, .058, .064, .058], red, e, 28); tube("cup", [(.02, 0, .015), (.10, 0, .008), (.14, 0, 0)], [.057, .054, .044], cup, e, 28); ball("dust", (.07, 0, -.012), (.048, .040, .026), S.mat("fluffd", (.16, .14, .12), 1.), e, 16)
    n = tube("nozzle", [(.14, 0, 0), (.20, 0, -.012), (.27, 0, -.022)], [.040, .030, .030], dark, e, 4); n.scale = (1, 1.45, .8); tube("handle", [(-.15, 0, .07), (-.12, 0, .125), (-.03, 0, .130), (.0, 0, .075)], [.014, .016, .016, .014], dark, e, 12); ball("switch", (-.03, 0, .149), (.018, .010, .006), grey, e, 12); tube("ring", [(.012, 0, .015), (.026, 0, .015)], [.061, .061], grey, e, 28)
    for q in (-1, 1):
        for k in range(4): tube("vent", [(-.15 + k * .022, q * .058, .035), (-.15 + k * .022, q * .062, .005)], .003, dark, e, 6)
    return e
def clump():
    e = empty(); q = random.Random(3); ball("core", (0, 0, 0), .185, S.mat("core", (.055, .040, .030), 1.), e, 24)
    for k in range(46):
        z = 1 - 2 * (k + .5) / 46; a = k * 2.39996; d = math.sqrt(1 - z * z); m = M.mosquito(q.choice(("gnat", "quick", "gnat", "gnat", "quick", "tiger", "full")), k % 2); m.scale = (.30,) * 3; m.location = Vector((d * math.cos(a), d * math.sin(a), z)) * .185; m.rotation_euler = (q.uniform(0, 6.28), q.uniform(0, 6.28), q.uniform(0, 6.28)); m.parent = e
    return e
def box():
    e = empty(); t = S.model("power_box_01"); t.parent = e; bpy.context.view_layer.update(); pts = [m.matrix_world @ Vector(c) for m in S.meshes(t) for c in m.bound_box]; lo = [min(p[i] for p in pts) for i in range(3)]; hi = [max(p[i] for p in pts) for i in range(3)]; print("box size", [round(h - l, 2) for l, h in zip(lo, hi)])
    k = .62 / (hi[2] - lo[2]); t.scale = t.scale * k; t.location = Vector((-(lo[0] + hi[0]) / 2 * k, -(lo[1] + hi[1]) / 2 * k, .62 - lo[2] * k)); post = S.mat("post", (.20, .19, .18), .5, .8)
    for x in (-.12, .12): o = S.box("post", (.05, .05, 1.15), post, (x, .11, 0), bevel=.004); o.parent = e
    o = S.box("foot", (.46, .30, .05), S.mat("concrete", (.36, .34, .31), .95), (0, .10, 0), bevel=.01); o.parent = e; return e
def diya():
    e = empty(); clay = S.mat("terracotta", (.46, .17, .07), .85); oil = S.mat("oil", (.62, .38, .06), .06, Coat_Weight=1.); o = lathe(e, "dish", S.curve([(0, 0), (.030, 0), (.046, .014), (.052, .030), (.047, .031), (.040, .018), (0, .014)], 3), clay, (0, 0, 0), 40, lambda a, d, z: d * (1 + .28 * max(0, math.cos(a)) ** 8)); lathe(e, "oil", [(0, .023), (.043, .023), (.0431, .0225)], oil, (0, 0, 0), 40)
    f, l = S.flame((.052, 0, .030), 1.1, .3); f.parent = e; l.parent = e; return e
def monitor(pose):
    """Two metres of Bengal monitor lizard: dark, spotted pale, long neck, whip of a tail. Unit length here, drawn bigger."""
    e = empty(); skin = S.mat("monitor", (.10, .085, .055), .62); n, l = skin.node_tree.nodes, skin.node_tree.links; geo = n.new("ShaderNodeTexCoord"); cells = n.new("ShaderNodeTexVoronoi"); cells.inputs["Scale"].default_value = 26; ramp = n.new("ShaderNodeValToRGB")
    for i, (at, c) in enumerate(((.16, (.52, .43, .22, 1)), (.34, (.085, .070, .045, 1)))): ramp.color_ramp.elements[i].position = at; ramp.color_ramp.elements[i].color = c
    scales = n.new("ShaderNodeTexVoronoi"); scales.inputs["Scale"].default_value = 110; bump = n.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = .5; bump.inputs["Distance"].default_value = .01; l.new(geo.outputs["Object"], cells.inputs["Vector"]); l.new(geo.outputs["Object"], scales.inputs["Vector"]); l.new(cells.outputs["Distance"], ramp.inputs["Fac"]); shader = next(q for q in n if q.type == "BSDF_PRINCIPLED"); l.new(ramp.outputs["Color"], shader.inputs["Base Color"]); l.new(scales.outputs["Distance"], bump.inputs["Height"]); l.new(bump.outputs["Normal"], shader.inputs["Normal"])
    b = (-1, 0, 1, 0)[pose]; spine = [(.55, 0), (.49, 0), (.42, 0), (.33, b * .01), (.22, b * .03), (.08, b * .045), (-.08, b * .02), (-.20, -b * .04), (-.36, -b * .11), (-.52, -b * .09), (-.66, b * .02), (-.78, b * .10)]; rad = [.016, .034, .045, .040, .062, .080, .078, .054, .038, .025, .014, .004]
    o = tube("body", [(x, y, .075) for x, y in spine], rad, skin, e, 22); o.scale[2] = .82; claw = S.mat("claw", (.02, .018, .015), .3); eye = S.mat("meye", (.55, .30, .04), .08)
    for q in (-1, 1):
        ball("eye", (.455, q * .036, .092), .012, eye, e, 12)
        for x, a0 in ((.20, .70), (-.13, 2.35)):
            w = a0 + b * q * (.45 if x > 0 else -.45); c, s = math.cos(w), math.sin(w) * q; k = (x + c * .11, q * .05 + s * .13, .085); f = (x + c * .15 + .05 * math.cos(a0 * .6), q * .05 + s * .23, .018); tube("leg", [(x, q * .035, .075), k, f], [.036, .027, .019], skin, e, 10)
            for j in range(5): g = math.atan2(s, c) + (j - 2) * .42; m = (f[0] + .042 * math.cos(g), f[1] + .042 * math.sin(g), .012); tube("toe", [f, m], [.010, .008], skin, e, 6); tube("claw", [m, (m[0] + .022 * math.cos(g), m[1] + .022 * math.sin(g), .004)], [.006, .001], claw, e, 5)
    return e
def torch():
    e = empty(); t = S.model("vintage_flashlight"); t.parent = e; aim_model(t, Vector((0, 0, .03)), .30); return e

T = {
    "cooker": lambda a, b: lay_out("cooker", [fuse(cooker())], 1, .80, 200, a, b, .10), "net": lambda a, b: lay_out("net", [fuse(net())], 1, 2.4, 330, a, b, .16), "canopy": lambda a, b: lay_out("canopy", [fuse(canopy())], 1, 3.0, 380, a, b, .82),
    "bat": lambda a, b: lay_out("bat", [fuse(bat(p)) for p in range(4)], 16, 1.45, 112, a, b), "plate": lambda a, b: lay_out("plate", [fuse(plate(k)) for k in (0, 1)], 1, .50, 120, a, b, .05), "vacuum": lambda a, b: lay_out("vacuum", [fuse(vacuum())], 16, .60, 90, a, b, .04),
    "monitor": lambda a, b: lay_out("monitor", [fuse(monitor(p)) for p in range(4)], 16, 1.66, 210, a, b),
    "ball": lambda a, b: lay_out("ball", [fuse(clump())], 1, .86, 150, a, b), "box": lambda a, b: lay_out("box", [fuse(box())], 1, 1.7, 210, a, b, .62),
}
def one(name, samples, scale):
    t = time.time(); S.reset(samples); light_all()
    if name == "diya": e = diya(); put(e, 0, 0, 1, 1, .16, 1., 0, .03); frame(1, 1, .16, 72, samples, scale); S.render(OUT / "diya.png"); INFO["diya"] = dict(dirs=1, rows=1, cell=.16, px=72, up=.03)
    elif name == "icons2":
        light_all(.15); L = [("cooker", cooker, .52, .5, .10), ("net", net, 2.35, 0, .2), ("bat", lambda: bat(0), 1.12, -1.2, .05), ("plate", lambda: plate(0), .40, .3, .04), ("vacuum", vacuum, .54, .5, .03), ("torch", torch, .36, .6, .02)]
        for i, (n, f, cell, turn, up) in enumerate(L):
            e = f(); put(e, i, 0, len(L), 1, 1., 1 / cell, turn, up / cell)
            if n == "cooker": e.location.x -= .16
        frame(len(L), 1, 1., 160, samples, scale); S.render(OUT / "icons2.png"); INFO["icons2"] = dict(names=[n for n, *_ in L], px=160)
    else: T[name](samples, scale)
    print("OK", name, round(time.time() - t, 1), "s", flush=True)
if __name__ == "__main__":
    samples, scale = int(sys.argv[1]), float(sys.argv[2])
    for n in sys.argv[3:] or [*T, "diya", "icons2"]: cool(); one(n, samples, scale); OUT_SHEETS.write_text(json.dumps(INFO)); time.sleep(1)
