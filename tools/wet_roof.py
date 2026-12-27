"""The same roof as in the rough test, but with a wet floor. Shown wherever water was spilled, and everywhere after rain.
Usage: python wet_roof.py <px per metre> <samples> [moon bulbs dawn]"""
import sys, time
from studio_path import OUT
import studio as S, bpy, scenes_mosquito as M
def soak(m, deep):
    """Darker, shiny, with puddles where the noise is low."""
    n, l = m.node_tree.nodes, m.node_tree.links; b = n["Principled BSDF"]; src = b.inputs["Base Color"].links[0].from_socket; c = n.new("ShaderNodeTexCoord"); a = n.new("ShaderNodeTexNoise"); a.inputs["Scale"].default_value = .8; a.inputs["Detail"].default_value = 3; a.inputs["Roughness"].default_value = .5
    r = n.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .415; r.color_ramp.elements[0].color = (1, 1, 1, 1); r.color_ramp.elements[1].position = .485; r.color_ramp.elements[1].color = (0, 0, 0, 1); l.new(c.outputs["Object"], a.inputs["Vector"]); l.new(a.outputs[0], r.inputs[0])   # 1 in a puddle, 0 where it is only damp
    x = n.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.inputs[0].default_value = 1; x.inputs[7].default_value = (deep, deep, deep * 1.05, 1); l.new(src, x.inputs[6]); l.new(x.outputs[2], b.inputs["Base Color"])
    q = n.new("ShaderNodeMapRange"); q.inputs["To Min"].default_value = .21; q.inputs["To Max"].default_value = .035; l.new(r.outputs[0], q.inputs[0]); l.new(q.outputs[0], b.inputs["Roughness"])
    nm = next(k for k in n if k.type == "NORMAL_MAP"); f = n.new("ShaderNodeMapRange"); f.inputs["To Min"].default_value = .55; f.inputs["To Max"].default_value = .04; l.new(r.outputs[0], f.inputs[0]); l.new(f.outputs[0], nm.inputs[0]); b.inputs["IOR"].default_value = 1.45; g = n.new("ShaderNodeMapRange"); g.inputs["To Min"].default_value = .10; g.inputs["To Max"].default_value = 1.; l.new(r.outputs[0], g.inputs[0]); l.new(g.outputs[0], b.inputs["Specular IOR Level"])
SHINE = dict(moon=(.13, .20, .35), bulbs=(.13, .155, .235), dawn=(1.35, .84, .58))
def sky(kind):
    """Only mirrors see this sky: it makes puddles shine without lighting the roof."""
    t = bpy.context.scene.world.node_tree; n, l = t.nodes, t.links; plain = n["Background"]; out = next(k for k in n if k.type == "OUTPUT_WORLD"); shine = n.new("ShaderNodeBackground"); shine.inputs[0].default_value = (*SHINE[kind], 1); p = n.new("ShaderNodeLightPath"); x = n.new("ShaderNodeMixShader"); l.new(p.outputs["Is Glossy Ray"], x.inputs[0]); l.new(plain.outputs[0], x.inputs[1]); l.new(shine.outputs[0], x.inputs[2]); l.new(x.outputs[0], out.inputs[0])
if __name__ == "__main__":
    ppm, samples = float(sys.argv[1]), int(sys.argv[2])
    for kind in sys.argv[3:] or ("moon", "bulbs", "dawn"):
        M.cool(); t = time.time(); S.reset(samples); M.roof(False); soak(S.W.materials["brown_floor_tiles"], .52)
        for m in S.W.materials:
            if m.name.startswith(("fabric_pattern", "wool_boucle", "gingham")): b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Coat Weight"].default_value = .25; b.inputs["Coat Roughness"].default_value = .35
        M.eye(ppm); M.lights(kind); sky(kind); S.render(OUT / f"wet_{kind}.png"); print("OK wet", kind, round(time.time() - t, 1), "s", flush=True)
