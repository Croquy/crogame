# python3 r_bake.py tex a|b fils groupes…   : images peintes     (écrit tex_r/<a|b>_<groupe>_<C|R|N>.png)
# python3 r_bake.py lum a|b fils passes [rapide] : lumière cuite  (écrit lm_r/<a|b>_*.npy)
# python3 r_bake.py vue a|b exposition vues… : aperçus            (écrit prev_r_*.png)
import sys,os,time,json,math
QUOI,ET=sys.argv[1:3]; os.environ['NEUF']='1' if ET=='b' else '0'
import bpy,numpy as np; from mathutils import Vector,Matrix
bpy.ops.wm.open_mainfile(filepath='res.blend'); S=bpy.context.scene; O=bpy.data.objects; J=json.load(open('res.json')); S.render.engine='CYCLES'; S.cycles.use_denoising=False; S.render.threads_mode='FIXED'
RES=dict(mur2=4096,sol2=4096,fixe2=2048,porte2=2048,sas=2048); os.makedirs('tex_r',exist_ok=True); os.makedirs('lm_r',exist_ok=True)
if ET=='b':
    for o in [o for o in O if o.get('kind') in('demonte','item')]: O.remove(o)
def sel(L):
    bpy.ops.object.select_all(action='DESELECT')
    for o in L: o.hide_set(False); o.select_set(True)
    bpy.context.view_layer.objects.active=L[0]
if QUOI=='tex':
    S.render.threads=int(sys.argv[3]); S.render.bake.margin=8
    for o in O: 
        if o.get('kind') in('demonte','item'): o.hide_render=True       # pas d'ombre peinte sous ce qui peut disparaître
    if ET=='b':
        import nodes_r; N=nodes_r.mats()
        for o in O:
            for s in o.material_slots:
                k=s.material.name.split('.')[0] if s.material else ''
                if k in N: s.material=N[k]
    for g in sys.argv[4:]:
        o=O[g]; sel([o]); ms=[s.material for s in o.material_slots if s.material]
        for kind in 'CRN':
            t0=time.time(); res=RES[g] if kind=='C' else RES[g]//2; im=bpy.data.images.new(g+kind,res,res); im.colorspace_settings.name='sRGB' if kind=='C' else 'Non-Color'; S.cycles.samples=2 if kind=='C' else 4
            for m in ms:
                t=m.node_tree; n=t.nodes.get('BK') or t.nodes.new('ShaderNodeTexImage'); n.name='BK'; n.image=im; t.nodes.active=n; t.links.new(t.nodes[{'C':'EC','R':'ER','N':'BSDF'}[kind]].outputs[0],t.nodes['OUT'].inputs[0])
            bpy.ops.object.bake(type='NORMAL' if kind=='N' else 'EMIT'); im.filepath_raw=os.path.abspath(f'tex_r/{ET}_{g}_{kind}.png'); im.file_format='PNG'; im.save(); print('@@',ET,g,kind,round(time.time()-t0),flush=True)
    sys.exit()
# ---- matières déjà peintes et lampes
for g in RES:
    o=O[g]; m=bpy.data.materials.new('B_'+g); m.use_nodes=True; t=m.node_tree; b=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED'); st='a' if g=='sas' else ET
    for k,s in (('C','Base Color'),('R','Roughness')):
        n=t.nodes.new('ShaderNodeTexImage'); n.image=bpy.data.images.load(os.path.abspath(f'tex_r/{st}_{g}_{k}.png')); t.links.new(n.outputs[0],b.inputs[s])
        if k=='R': n.image.colorspace_settings.name='Non-Color'
    n=t.nodes.new('ShaderNodeTexImage'); n.name='BK'; o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('material_index',[0]*len(o.data.polygons))
for m in bpy.data.materials:
    if m.name.startswith('B_') or not m.use_nodes: continue
    for n in m.node_tree.nodes:
        if n.type=='BSDF_PRINCIPLED':
            for k in ('Metallic','Normal','Emission Color'):
                for l in list(n.inputs[k].links): m.node_tree.links.remove(l)
            n.inputs['Metallic'].default_value=0; n.inputs['Emission Strength'].default_value=0
def lampe(n,typ,p,e,c,rot=(0,0,0),**k):
    l=bpy.data.lights.new(n,typ); l.energy=e; l.color=c
    for a,v in k.items(): setattr(l,a,v)
    o=O.new(n,l); o.location=p; o.rotation_euler=rot; S.collection.objects.link(o)
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; next(n for n in w.node_tree.nodes if n.type=='BACKGROUND').inputs[1].default_value=0
VX=(-2.55,-1.55,2.52,2.82)
if ET=='a': lampe('lucarne','AREA',(-2.05,-9.45,2.67),30,(.70,.86,1.),(math.pi/2,0,math.pi),shape='RECTANGLE',size=1.,size_y=.3)
else:
    for y in (-5.8,-7.75): lampe('tube','AREA',(0,y,2.19),62,(1.,.95,.86),(0,0,0),shape='RECTANGLE',size=1.05,size_y=.18); lampe('haut','AREA',(0,y,2.40),16,(1.,.95,.86),(math.pi,0,0),shape='RECTANGLE',size=1.,size_y=.2)
    lampe('lucarne','AREA',(-2.05,-9.45,2.67),60,(.78,.9,1.),(math.pi/2,0,math.pi),shape='RECTANGLE',size=1.,size_y=.3)
lampe('veilleuse','POINT',(0,-3.15,2.22),9,(1.,.93,.80),shadow_soft_size=.05)
S.cycles.max_bounces=6; S.cycles.diffuse_bounces=5; S.cycles.sample_clamp_indirect=6; S.cycles.caustics_reflective=S.cycles.caustics_refractive=False
def cam(p,t,fov):
    c=bpy.data.cameras.new('c'); o=O.new('c',c); S.collection.objects.link(o); o.location=p; o.rotation_mode='QUATERNION'; o.rotation_quaternion=(Vector(t)-Vector(p)).to_track_quat('-Z','Y'); c.angle=math.radians(fov); c.clip_start=.02; S.camera=o; return c
if QUOI=='vue':
    S.render.threads=4; S.cycles.samples=40; S.cycles.use_denoising=True; S.view_settings.view_transform='AgX'; S.view_settings.exposure=float(sys.argv[3]); S.render.resolution_x=720; S.render.resolution_y=405
    if ET=='a': lampe('essai','AREA',(0,-6.7,2.9),140,(1,1,1),size=2.5)
    V=dict(e=((0,-4.3,1.62),(.0,-9.3,.9),78),d=((-1.6,-8.0,1.7),(1.6,-4.3,.8),80),g=((1.6,-8.2,1.7),(-2.4,-5.2,.7),80),b=((-.9,-7.2,1.5),(-2.6,-7.2,.6),70),p=((-1.0,-7.6,1.4),(-1.3,-9.1,.6),70),s=((0,-2.6,1.6),(0,-4.1,1.2),80),r=((1.2,-6.7,1.5),(2.8,-6.7,1.0),80))
    for v in sys.argv[4]: cam(*V[v]); S.render.filepath=os.path.abspath(f'prev_r_{ET}_{v}.png'); bpy.ops.render.render(write_still=True)
    sys.exit()
S.render.threads=int(sys.argv[3]); SPP=int(sys.argv[4]); S.cycles.samples=SPP; S.cycles.use_adaptive_sampling=False; S.render.bake.margin=0; PF={'DIRECT','INDIRECT'}
def cuit(L,im=None):
    sel(L); 
    if im:
        for o in L: t=o.material_slots[0].material.node_tree; t.nodes['BK'].image=im; t.nodes.active=t.nodes['BK']
        bpy.ops.object.bake(type='DIFFUSE',pass_filter=PF,use_clear=True); a=np.empty(im.size[0]*im.size[1]*4,'f'); im.pixels.foreach_get(a); return a.reshape(im.size[1],im.size[0],4)
    for o in L:
        for k in list(o.data.color_attributes): o.data.color_attributes.remove(k)
        k=o.data.color_attributes.new('LB','FLOAT_COLOR','POINT'); o.data.color_attributes.active_color=k
    bpy.ops.object.bake(type='DIFFUSE',pass_filter=PF,target='VERTEX_COLORS'); r={}
    for o in L: a=np.empty(len(o.data.vertices)*4,'f'); o.data.color_attributes['LB'].data.foreach_get('color',a); r[o.name]=a.reshape(-1,4)[:,:3]
    return r
CACHE=[o for o in O if o.get('kind') in('demonte','item')]
for o in CACHE: o.hide_render=True
t0=time.time()
PORTES='portes' in sys.argv
for g,res in dict(mur2=1024,sol2=1024,fixe2=512,porte2=384,sas=512).items():
    if PORTES or g=='sas' and ET=='b': continue
    im=bpy.data.images.new('lm'+g,res,res,float_buffer=True,alpha=True); im.generated_color=(0,0,0,0); np.save(f'lm_r/{ET}_{g}.npy',cuit([O[g]],im).astype('f4')); print('@@',ET,g,round(time.time()-t0),flush=True)
vt=cuit([o for o in O if o.get('kind')=='prop']) if not PORTES else dict(np.load(f'lm_r/{ET}_vert.npz'))
D={d['id']:d for d in J['ouvrants']}
def bouge(o,id):
    d=D[id]
    if d['type']=='tire': o.matrix_world=Matrix.Translation((d['dir'][0]*d['open'],d['dir'][1]*d['open'],0))
    else: p=Vector((*d['pivot'],0)); o.matrix_world=Matrix.Translation(p)@Matrix.Rotation(d['angle'],4,'Z')@Matrix.Translation(-p)
for o in [o for o in O if o.get('kind')=='ouvre' and (not PORTES or D[o['id']]['type']=='tourne')]:
    bouge(o,o['id']); L=[o]
    for i in O:
        if i.get('kind')=='item' and i.get('drawer')==o['id']:
            i.hide_render=False; L.append(i)
            if D[o['id']]['type']=='tire': bouge(i,o['id'])
    bpy.context.view_layer.update(); vt.update(cuit(L))
    if D[o['id']]['type']=='tourne':   # une porte se voit surtout fermée : on garde le plus clair des deux états
        o.matrix_world=Matrix.Identity(4); bpy.context.view_layer.update(); vt[o.name]=np.maximum(vt[o.name],cuit([o])[o.name])
    for i in L: i.matrix_world=Matrix.Identity(4); i.hide_render=i is not o
for o in CACHE:
    if not o.get('drawer'): o.hide_render=False
L=[o for o in CACHE if not o.get('drawer') and not PORTES]
if L: vt.update(cuit(L))
np.savez(f'lm_r/{ET}_vert.npz',**vt); print('@@ sommets',round(time.time()-t0),flush=True)
if PORTES: sys.exit()
S.cycles.samples=40; S.cycles.use_denoising=True; c=cam((0,-6.7,1.45),(3,-6.7,1.45),90); c.type='PANO'; c.panorama_type='EQUIRECTANGULAR'; S.render.resolution_x=1024; S.render.resolution_y=512; S.render.image_settings.file_format='HDR'; S.view_settings.view_transform='Raw'; S.render.filepath=os.path.abspath(f'lm_r/{ET}_pano.hdr'); bpy.ops.render.render(write_still=True); print('@@ pano',flush=True)

if ET=='a':
    c=cam((0,-3.15,1.45),(3,-3.15,1.45),90); c.type='PANO'; c.panorama_type='EQUIRECTANGULAR'; S.render.resolution_x=512; S.render.resolution_y=256; S.render.filepath=os.path.abspath('lm_r/sas_pano.hdr'); bpy.ops.render.render(write_still=True); print('@@ pano sas',flush=True)
