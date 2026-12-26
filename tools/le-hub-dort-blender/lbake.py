import bpy,sys,os,time,json
import numpy as np
sys.path.insert(0,'.'); import mat2,light
part=sys.argv[1]; TH=int(sys.argv[2]); DR=mat2.load(); S=bpy.context.scene; O=bpy.data.objects; LM={'a':'lm_a','b':'lm_b'}[mat2.SC]; os.makedirs(LM,exist_ok=True); from mathutils import Matrix
def rig(sun,sky,spp):
    for o in [o for o in O if o.type=='LIGHT']: O.remove(o)
    light.setup(sun,sky,spp); S.cycles.use_denoising=False; S.render.threads_mode='FIXED'; S.render.threads=TH; S.render.bake.margin=0
    S.cycles.use_adaptive_sampling=False
items=[o for o in O if o.get('kind')=='item']
for o in items: o.hide_render=True
def bake(objs,im=None):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.hide_set(False); o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]; t0=time.time()
    pf={'DIRECT','INDIRECT'} if MODE=='sky' else {'INDIRECT'}
    if im:
        for o in objs:
            t=o.material_slots[0].material.node_tree; t.nodes['BK'].image=im; t.nodes.active=t.nodes['BK']
        bpy.ops.object.bake(type='DIFFUSE',pass_filter=pf,use_clear=True)
        a=np.empty(im.size[0]*im.size[1]*4,'f'); im.pixels.foreach_get(a); return a.reshape(im.size[1],im.size[0],4)
    for o in objs:
        for k in list(o.data.color_attributes): o.data.color_attributes.remove(k)
        k=o.data.color_attributes.new('LB','FLOAT_COLOR','POINT'); o.data.color_attributes.active_color=k
    bpy.ops.object.bake(type='DIFFUSE',pass_filter=pf,target='VERTEX_COLORS')
    r={}
    for o in objs: a=np.empty(len(o.data.vertices)*4,'f'); o.data.color_attributes['LB'].data.foreach_get('color',a); r[o.name]=a.reshape(-1,4)[:,:3]
    return r
def img(n,res): im=bpy.data.images.new(n,res,res,float_buffer=True,alpha=True); im.generated_color=(0,0,0,0); return im
SPP=int(sys.argv[3])
def poses(id):
    # chaque objet est éclairé à sa place de départ, puis à sa place rangée ('#t')
    r={}; dy=Matrix.Translation((0,-DR[id]['open'] if id else 0,0))
    for w in 's','t':
        if w=='s' and mat2.SC=='b': continue
        L=[o for o in items if (o.get('sd','') if w=='s' else o.get('drawer','')) ==id and not(w=='t' and o.get('mat')) and not (mat2.SC=='b' and o.get('mat'))]
        if not L: continue
        for o in L: o.matrix_world=dy@(Matrix([o['M'][i*4:i*4+4] for i in range(4)]) if w=='s' else Matrix.Identity(4)); o.hide_render=False
        bpy.context.view_layer.update(); q=bake(L); r.update({k+('#t' if w=='t' else ''):v for k,v in q.items()})
        for o in L: o.hide_render=True; o.matrix_world=Matrix.Identity(4)
    return r
for MODE in ('sky','sun'):
    rig(MODE=='sun',MODE=='sky',SPP)
    if part!='rest':
        for g,res in dict(floor=512,bench=768,wallA=768,wallB=512,frame=512,door=256,debris=384).items():
            if part=='A' and g not in('floor','wallA','door') or part=='B' and g in('floor','wallA','door'): continue
            if g not in O: continue
            t0=time.time(); np.save(f'{LM}/{g}_{MODE}.npy',bake([O[g]],img(g,res)).astype('f4')); print('@@',g,MODE,round(time.time()-t0),flush=True)
    else:
        t0=time.time(); ds=[o for o in O if o.name.startswith('D_')]
        acc=bake(ds,img('dc',768)); np.save(f'{LM}/drawersC_{MODE}.npy',acc.astype('f4')); print('@@ dc',time.time()-t0,flush=True)
        acc=None; vt={}
        for d in ds:
            id=d['drawer']
            d.location.y=-DR[id]['open']; bpy.context.view_layer.update(); a=bake([d],img('do'+id,768)); 
            if acc is None: acc=np.zeros_like(a)
            m=a[...,3]>0; acc[m]=a[m]
            vt.update(poses(id))
            d.location.y=0
        np.save(f'{LM}/drawersO_{MODE}.npy',acc.astype('f4')); print('@@ do',time.time()-t0,flush=True)
        vt.update(poses(''))
        vt.update(bake([o for o in O if o.get('kind') in('prop','plant','outside')])); np.savez(f'{LM}/vert_{MODE}.npz',**vt); print('@@ vert',time.time()-t0,flush=True)
