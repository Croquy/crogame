import bpy,math
from mathutils import Vector
SUN=Vector((.42,-1,-.60)).normalized(); SUNC=(1.0,.93,.80); SUNP=26.
def setup(sun=1,sky=1,samples=64):
    S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.samples=samples; S.cycles.use_denoising=True; S.cycles.max_bounces=5; S.cycles.diffuse_bounces=4; S.cycles.glossy_bounces=3; S.cycles.transparent_max_bounces=12
    S.cycles.sample_clamp_indirect=6; S.cycles.caustics_reflective=False; S.cycles.caustics_refractive=False; S.render.threads_mode='AUTO'
    S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast' if False else 'None'
    if sun:
        l=bpy.data.lights.new('sun','SUN'); l.energy=SUNP*sun; l.color=SUNC; l.angle=math.radians(.6); o=bpy.data.objects.new('sun',l); o.rotation_mode='QUATERNION'; o.rotation_quaternion=SUN.to_track_quat('-Z','Y'); S.collection.objects.link(o)
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; t=w.node_tree; t.nodes.clear()
    tc=t.nodes.new('ShaderNodeTexCoord'); sp=t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(tc.outputs['Generated'],sp.inputs[0])
    r=t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.42; r.color_ramp.elements[0].color=(.20,.24,.15,1); r.color_ramp.elements[1].position=.60; r.color_ramp.elements[1].color=(.72,.88,1.,1)
    m=t.nodes.new('ShaderNodeMapRange'); m.inputs[1].default_value=-1; m.inputs[2].default_value=1; t.links.new(sp.outputs[2],m.inputs[0]); t.links.new(m.outputs[0],r.inputs[0])
    b=t.nodes.new('ShaderNodeBackground'); b.inputs[1].default_value=5.0*sky; t.links.new(r.outputs[0],b.inputs[0]); o=t.nodes.new('ShaderNodeOutputWorld'); t.links.new(b.outputs[0],o.inputs[0])
    if sky:
        l=bpy.data.lights.new('portal','AREA'); l.shape='RECTANGLE'; l.size=2.35; l.size_y=1.56; l.cycles.is_portal=True; o=bpy.data.objects.new('portal',l); o.location=(.175,2.2+.33,1.94); o.rotation_euler=(-math.pi/2,0,0); S.collection.objects.link(o)
def fix_props():
    # pas d'orange : on désature les teintes orangées des textures d'objets ; feuillages traversés par la lumière
    pass
def cam(p,t,fov=70):
    S=bpy.context.scene; c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); S.collection.objects.link(o); o.location=p; o.rotation_mode='QUATERNION'; o.rotation_quaternion=(Vector(t)-Vector(p)).to_track_quat('-Z','Y'); c.angle=math.radians(fov); c.clip_start=.02; S.camera=o
