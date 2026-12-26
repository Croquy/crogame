import bpy,sys,os
sys.path.insert(0,'.'); import mat2,light
DR=mat2.load(); S=bpy.context.scene; light.setup(samples=int(sys.argv[2])); 
if sys.argv[1]=='pano':
    light.cam((.1,-.25,1.45),(2,-.25,1.45)); c=S.camera.data; c.type='PANO'; c.panorama_type='EQUIRECTANGULAR'; S.render.resolution_x=2048; S.render.resolution_y=1024; S.render.image_settings.file_format='HDR'; S.view_settings.view_transform='Raw' ; S.render.filepath=os.path.abspath('lm/pano.hdr'); bpy.ops.render.render(write_still=True)
else:
    V=dict(a=((-1.35,-1.75,1.6),(.45,2.0,1.0),78),b=((.1,.35,1.55),(.1,1.8,.75),75),c=((1.6,1.7,1.6),(-1.6,-1.5,.9),80),d=((-1.6,-.6,1.55),(2.2,1.1,1.1),75))
    S.render.resolution_x=640; S.render.resolution_y=360; S.view_settings.exposure=float(sys.argv[3])
    for v in sys.argv[1]: light.cam(*V[v]); S.render.filepath=os.path.abspath(f'prev_{v}.png'); bpy.ops.render.render(write_still=True)
