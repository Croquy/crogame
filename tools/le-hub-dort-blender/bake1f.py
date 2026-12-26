import bpy,sys,os,time
bpy.ops.wm.open_mainfile(filepath='scene_uv.blend'); S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.use_denoising=False; S.render.bake.margin=8; S.render.threads_mode='FIXED'; S.render.threads=int(os.environ.get('T','2'))
exec([l for l in open('btex.py') if l.startswith('RES=')][0])
for g in sys.argv[1:]:
    o=bpy.data.objects[g]
    if g=='floor': sys.path.insert(0,'.'); import nodes; o.material_slots[0].material=nodes.mats()['sol']
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    mats=[s.material for s in o.material_slots]
    for kind in os.environ.get('K','CRN'):
        t0=time.time(); res=RES[g] if kind=='C' else RES[g]//2; im=bpy.data.images.new(f'{g}_{kind}',res,res,float_buffer=False); im.colorspace_settings.name='sRGB' if kind=='C' else 'Non-Color'
        S.cycles.samples=2 if kind=='C' else 4
        for m in mats:
            t=m.node_tree; n=t.nodes.get('BK') or t.nodes.new('ShaderNodeTexImage'); n.name='BK'; n.image=im; t.nodes.active=n
            src={'C':'EC','R':'ER','N':'BSDF'}[kind]; t.links.new(t.nodes[src].outputs[0],t.nodes['OUT'].inputs[0])
        bpy.ops.object.bake(type='NORMAL' if kind=='N' else 'EMIT'); im.filepath_raw=os.path.abspath(f'tex/{g}_{kind}.png'); im.file_format='PNG'; im.save(); print('@@',g,kind,round(time.time()-t0),flush=True)
