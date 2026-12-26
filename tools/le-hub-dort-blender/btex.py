import bpy,bmesh,sys,os,time
import numpy as np
bpy.ops.wm.open_mainfile(filepath='scene.blend'); S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.samples=2; S.render.bake.margin=8; S.cycles.use_denoising=False
os.makedirs('tex',exist_ok=True)
RES=dict(wallA=4096,wallB=2048,floor=4096,bench=4096,drawers=4096,frame=2048,door=2048,debris=1024)
# réunir les tiroirs
ds=[o for o in bpy.data.objects if o.name.startswith('D_')]
for i,o in enumerate(sorted(ds,key=lambda o:o.name)):
    a=o.data.attributes.new('did','INT','FACE'); a.data.foreach_set('value',[i]*len(o.data.polygons))
print('ORDRE',sorted(o.name for o in ds))
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in ds]; bpy.context.view_layer.objects.active=ds[0]; bpy.ops.object.join(); ds[0].name='drawers'
for g in RES:
    o=bpy.data.objects[g]; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name='UVMap'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    if g=='floor': bpy.ops.uv.unwrap()
    else: bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=0,correct_aspect=True,scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    w=np.empty(len(o.data.polygons),'f'); o.data.attributes['uvw'].data.foreach_get('value',w)
    ls=np.empty(len(w),'i'); lt=np.empty(len(w),'i'); o.data.polygons.foreach_get('loop_start',ls); o.data.polygons.foreach_get('loop_total',lt)
    uv=np.empty(len(o.data.loops)*2,'f'); L=o.data.uv_layers[0]; L.data.foreach_get('uv',uv); uv=uv.reshape(-1,2); uv*=np.repeat(w,lt)[:,None] if (ls==np.r_[0,np.cumsum(lt)[:-1]]).all() else 1; L.data.foreach_set('uv',uv.ravel())
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True,rotate_method='CARDINAL',margin_method='FRACTION',margin=.0012,shape_method='AABB' if g in('drawers','bench','frame','door','debris') else 'CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('scene_uv.blend'))
