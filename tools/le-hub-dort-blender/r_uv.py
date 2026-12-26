for g in ('mur2','sol2','fixe2','porte2','sas'):
    o=O[g]; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name='UVMap'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.unwrap() if g=='sol2' else bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=0,correct_aspect=True,scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    w=np.empty(len(o.data.polygons),'f'); o.data.attributes['uvw'].data.foreach_get('value',w); lt=np.empty(len(w),'i'); o.data.polygons.foreach_get('loop_total',lt)
    uv=np.empty(len(o.data.loops)*2,'f'); L=o.data.uv_layers[0]; L.data.foreach_get('uv',uv); uv=uv.reshape(-1,2)*np.repeat(w,lt)[:,None]; L.data.foreach_set('uv',uv.ravel())
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True,rotate_method='CARDINAL',margin_method='FRACTION',margin=.0012,shape_method='AABB' if g in('fixe2','porte2') else 'CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
