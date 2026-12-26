import bpy,sys,os,time
sys.path.insert(0,'.'); bpy.ops.wm.open_mainfile(filepath='scene_uv.blend'); S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.use_denoising=False; S.render.bake.margin=8; S.render.threads_mode='FIXED'; S.render.threads=2
exec([l for l in open('btex.py') if l.startswith('RES=')][0]); os.makedirs('tex_neuf',exist_ok=True)
import nodes_neuf; N=nodes_neuf.mats()
if 'debris' in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects['debris'])
for o in [o for o in S.objects if o.get('kind')=='item' or o.name.startswith(('cart','cardboard','eta_','can_rusted'))]: bpy.data.objects.remove(o)   # pas d'ombre d'objets peinte au fond des tiroirs
for o in S.objects:
    for s in o.material_slots:
        if s.material:
            k=s.material.name.split('.')[0]
            if k in N: s.material=N[k]
for g in sys.argv[1:]:
    o=bpy.data.objects[g]; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    mats=[s.material for s in o.material_slots]; print('@@',g,[m.name for m in mats],flush=True)
    for kind in 'CRN':
        t0=time.time(); res=RES[g] if kind=='C' else RES[g]//2; im=bpy.data.images.new(f'{g}_{kind}',res,res); im.colorspace_settings.name='sRGB' if kind=='C' else 'Non-Color'; S.cycles.samples=2 if kind=='C' else 4
        for m in mats:
            t=m.node_tree; n=t.nodes.get('BK') or t.nodes.new('ShaderNodeTexImage'); n.name='BK'; n.image=im; t.nodes.active=n
            t.links.new(t.nodes[{'C':'EC','R':'ER','N':'BSDF'}[kind]].outputs[0],t.nodes['OUT'].inputs[0])
        bpy.ops.object.bake(type='NORMAL' if kind=='N' else 'EMIT'); im.filepath_raw=os.path.abspath(f'tex_neuf/{g}_{kind}.png'); im.file_format='PNG'; im.save(); print('@@',g,kind,round(time.time()-t0),flush=True)
