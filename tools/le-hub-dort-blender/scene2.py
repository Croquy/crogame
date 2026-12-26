# Étape 2 : lit, objets éparpillés, matériel à trouver. Écrit scene_a.blend (abîmée) et scene_b.blend (remise en état)
import bpy,bmesh,math,random,os,json
import numpy as np
from mathutils import Vector,Matrix,Euler
pi=math.pi; E=lambda *a:Euler(a).to_matrix().to_4x4(); T=Matrix.Translation
bpy.ops.wm.open_mainfile(filepath='scene_fix.blend'); S=bpy.context.scene; O=bpy.data.objects
src=open('build.py').read(); code=src[src.index('def load(m,parts=None)'):src.index('T0=TOPZ\n')]; exec(code)
DR={d['id']:d for d in json.load(open('drawers.json'))}; BF=1.43; X1=2.3
for n in list(O):
    if n.name.startswith(('fern4','fern5','fern3','can_rusted')): O.remove(n)
for n in ('combination_wrench.001',): O.remove(O[n])
def bb(o): a=np.array([v.co for v in o.data.vertices]); return Vector(a.min(0)),Vector(a.max(0))
def floorz(x,y,z0):
    dg=bpy.context.evaluated_depsgraph_get(); r=S.ray_cast(dg,Vector((x,y,z0)),Vector((0,0,-1))); return r[1].z if r[0] else 0.
rest(put('vintage_day_bed',(0,0,0)),0); bed=O['vintage_day_bed']; bed.data.transform(T((-2.27+.47,-1.165,0))@E(0,0,pi/2)); bed.data.update(); print('@lit',bb(bed))
bpy.context.view_layer.update(); SEAT=floorz(-1.72,-1.0,.95); print('@assise',SEAT)
# objets nouveaux
def tex(n):
    m=bpy.data.materials.get(n) or bpy.data.materials.new(n)
    if not m.get('ok'):
        m.use_nodes=True; t=m.node_tree; b=next(k for k in t.nodes if k.type=='BSDF_PRINCIPLED'); i=t.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(os.path.abspath(f'../ph/m/{n}/textures/{n}_diff_1k.jpg')); t.links.new(i.outputs[0],b.inputs['Base Color']); m['ok']=1
    return m
def glassm():
    m=bpy.data.materials.get('glass_feuille') or bpy.data.materials.new('glass_feuille'); m.use_nodes=True; return m
def mesh(name,bm,mats,uv,bev=0):
    if bev: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=2,profile=.6,affect='EDGES')
    me=bpy.data.meshes.new(name); L=bm.loops.layers.uv.verify()
    for f in bm.faces:
        for l in f.loops: l[L].uv=uv(l.vert.co,f.normal)
    bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); S.collection.objects.link(o); [me.materials.append(m) for m in mats]; o['kind']='item'; o['item']=name; o['mat']=1; me.shade_smooth()
    bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.shade_auto_smooth(angle=.6); [bpy.ops.object.modifier_apply(modifier=m.name) for m in list(o.modifiers)]; return o
def boxbm(sx,sy,sz,cuts=0):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(sx,sy,sz),verts=bm.verts)
    if cuts: bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if abs((e.verts[0].co-e.verts[1].co).x)>.5*sx],cuts=cuts)
    return bm
def planche(n,L,off):
    bm=boxbm(L,.145,.024,8); bmesh.ops.bevel(bm,geom=[e for e in bm.edges if e.is_manifold and abs(e.calc_face_angle())>1],offset=.003,segments=2,profile=.6,affect='EDGES')
    uv=lambda c,nn:((c.y if abs(nn.z)>.5 or abs(nn.x)>.7 else c.z)/1.25+.055+off*.125,(c.x if abs(nn.x)<.7 else c.z)/1.25+off*.31)
    return mesh(n,bm,[tex('planche')],uv)
def tole(n,a,b):
    bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=16,y_segments=10,size=.5); 
    for v in bm.verts:
        x,y=v.co.x*a,v.co.y*b; k=max(0,x-a*.28); v.co=Vector((min(x,a*.28)+k*.45,y,k*.85+.012*math.sin(y*19+x*7)+.006*math.sin(x*31)))
    r=bmesh.ops.solidify(bm,geom=bm.faces[:],thickness=.0022); bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]); return mesh(n,bm,[tex('chute')],lambda c,nn:(c.x/.8+.3,c.y/.8+.4))
def vitre(n,a,b):
    bm=boxbm(a,b,.005); 
    for f in bm.faces: f.material_index=0 if abs(f.normal.z)>.5 else 1
    o=mesh(n,bm,[glassm(),tex('verre_tranche')],lambda c,nn:(c.x+.5,c.y+.5)); return o
def pot(n):
    P=[(0,.004),(.066,.004),(.069,0),(.072,.004),(.0715,.012),(.070,.02),(.070,.135),(.0725,.141),(.0725,.146),(.069,.1475),(.064,.1475),(.0625,.142),(.058,.1405),(.02,.1415),(0,.1415)]; bm=bmesh.new(); N=40; R=[]
    for r,z in P: R.append([bm.verts.new((r*math.cos(2*pi*i/N),r*math.sin(2*pi*i/N),z)) for i in range(N)] if r else [bm.verts.new((0,0,z))])
    for a,b in zip(R,R[1:]):
        for i in range(N):
            q=[a[i%len(a)],a[(i+1)%len(a)],b[(i+1)%len(b)],b[i%len(b)]]; q=list(dict.fromkeys(q)); bm.faces.new(q) if len(q)>2 else None
    for s in range(24):  # anse
        pass
    H=[]
    for i in range(25):
        t=pi*i/24; c=Vector((.0735*math.cos(t),-.055*math.sin(t)-.0,.125+.05*math.sin(t))); d=Vector((-math.sin(t),-.7*math.cos(t),.6*math.cos(t))).normalized(); u=d.orthogonal().normalized(); w=d.cross(u); H.append([bm.verts.new(c+.0017*(u*math.cos(k*pi/3)+w*math.sin(k*pi/3))) for k in range(6)])
    for a,b in zip(H,H[1:]): [bm.faces.new((a[k],a[(k+1)%6],b[(k+1)%6],b[k])) for k in range(6)]
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    def uv(c,nn):
        r=math.hypot(c.x,c.y); an=math.atan2(c.y,c.x); lab=.035<c.z<.112 and r>.069 or c.z>.1405 and r<.0685 and nn.z>.8 or c.z>.095+.022*math.sin(an*3)+.012*math.sin(an*7) and r>.069 and c.z<.148 and math.sin(an*3)<-.35
        return (an/(2*pi)+.5 if abs(nn.z)<.8 else c.x*2+.5, (.55+c.z*2.4) if lab else (.06+c.z*2.4))
    return mesh(n,bm,[tex('pot')],uv)
MATS={}
for i,L in enumerate((.92,.80,.98)): planche(f'bois{i+1}',L,i+1)
for i,(a,b) in enumerate(((.24,.17),(.44,.30),(.40,.26))): tole(f'metal{i+1}',a,b)
for i,(a,b) in enumerate(((.36,.32),(.36,.32),(.30,.27))): vitre(f'verre{i+1}',a,b)
pot('peinture'); o=put('cement_bag',(0,0,0),name='platre'); o['kind']='item'; o['item']='platre'; o['mat']=1
for i in range(2,6): c=O['note'].copy(); c.data=O['note'].data.copy(); c.name=f'note{i}'; c['item']=f'note{i}'; S.collection.objects.link(c)
def conv(n,it): o=O[n]; o['kind']='item'; o['item']=it; return o
IT={o['item']:o for o in O if o.get('kind')=='item'}
for n,it in (('combination_wrench','cle_plate'),('rusted_hacksaw','scie'),('wooden_hammer_01','marteau')): IT[it]=conv(n,it)
# --- place finale (rangée)
def dr(id,fx,fy): d=DR[id]; return d['x0']+(d['x1']-d['x0'])*fx,BF+.03+.54*fy,d['floor']
def M(o,rot,x,y,z,mode='z'):
    a,b=bb(o); R=rot@T(-(a+b)/2); vs=[R@v.co for v in o.data.vertices]
    return T((x,y,z-min(v.z for v in vs)+.0008) if mode=='z' else (z-max(v.x for v in vs),x,y))@R   # 'x' : contre le panneau, z = plan du mur
def cible(it,m,drawer=None):
    o=IT[it]; o.data.transform(m); o.data.update()
    if 'drawer' in o: del o['drawer']
    if drawer: o['drawer']=drawer
PX=X1-.031
def debout(o):  # grand axe vers le bas, face contre le mur
    a=np.array([v.co for v in o.data.vertices]); a-=a.mean(0); w,V=np.linalg.eigh(a.T@a); l=Vector(V[:,2]); n=Vector(V[:,0]); s=l.cross(n); R=Matrix((n,s,l)).to_4x4(); 
    if R.determinant()<0: R=Matrix((n,-s,l)).to_4x4()
    return R
o=IT['tournevis']; cible('tournevis',M(o,debout(o),.80,1.44,PX-.012,'x')); o=IT['ruban']; cible('ruban',M(o,E(0,pi/2,0),.45,1.515,PX-.012,'x'))
cible('ampoule',M(IT['ampoule'],E(0,0,.9),*dr('R3',.74,.40)),'R3'); cible('cle_molette',M(IT['cle_molette'],E(0,0,.2),*dr('L0',.5,.42)),'L0')
for i,(x,y,r) in enumerate(((.30,.34,.1),(.72,.42,-.3),(.32,.74,-.15),(.70,.80,.2))): cible(f'note{i+2}',M(O[f'note{i+2}'],E(0,0,r),*dr('C0',x,y)),'C0')
cible('note',M(O['note'],E(0,0,.05),*dr('C0',.5,.56)),'C0')
# --- place de départ (éparpillée)
def start(it,m,drawer=None,flat=1): o=IT[it] ; o['M']=[x for r in m for x in r]; o['sd']=drawer or ''; o['flat']=flat
def pose(it,x,y,z,rot=(0,0,0),drawer=None): start(it,M(IT[it],E(*rot),x,y,z),drawer)
def dpose(it,id,fx,fy,rot=(0,0,0)): pose(it,*dr(id,fx,fy),rot,id)
for it in IT:
    if it not in ('burette','rabot') and not IT[it].get('mat'): IT[it].hide_set(True)
bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get()
for o in O: 
    if o.get('kind')=='item' or o.name in('glass',): o.hide_viewport=True
bpy.context.view_layer.update(); fz=floorz
pose('scie',1.12,-.95,0,(0,pi/2,.5)); pose('marteau',1.88,-1.05,fz(1.88,-1.05,.6),(0,pi/2,1.1)); pose('rabot',1.86,-1.40,fz(1.86,-1.40,.6),(0,0,.6)); pose('cle_molette',.72,.95,0,(0,0,.8)); pose('burette',-.85,-1.72,0,(0,0,1))
dpose('ampoule','L1',.6,.40); dpose('pinces','L2',.45,.42); dpose('note2','C1',.62,.62); dpose('metre','R0',.55,.45); dpose('ruban','R1',.35,.40,(0,pi/2,0)); dpose('note3','L2',.70,.55); dpose('carte','R2',.5,.45); dpose('note','C0',.35,.45); dpose('montre','C0',.75,.40); dpose('cle_plate','C1',.5,.45,(0,pi/2,.7)); dpose('tournevis','L0',.35,.45,(0,pi/2,.4)); dpose('metal1','L0',.70,.55)
dpose('briquet','R3',.5,.45)
pose('multimetre',-1.95,.28,.92,(0,0,pi/2+.3)); pose('baladeur',-1.95,.30,1.41,(0,0,pi/2-.2)); pose('note5',-1.72,-1.02,SEAT+.004,(0,0,1.8)); pose('peinture',-1.93,.62,.43,(0,0,.6))
pose('carnet',-1.68,-1.55,SEAT+.002,(0,0,.5)); pose('thermos',-1.20,-.62,0,(0,0,.9)); pose('lampe',-1.30,-1.55,0,(0,0,1.1)); pose('note4',-1.62,.12,0,(0,0,1.0))
pose('bois1',.05,1.78,0,(0,0,.05)); pose('bois2',-.05,-1.15,0,(0,0,.35)); L=.98; a=.20; start('bois3',T((1.22,-2.2+.03+.5*L*math.sin(a),.5*L*math.cos(a)+.004))@E(a,0,0)@E(0,pi/2,0)@E(pi/2,0,0),flat=0)
pose('metal2',-1.05,.72,0,(0,0,.4)); pose('metal3',1.86,.58,fz(1.86,.58,.8),(0,0,.3))
def lean(w,h,a,x,y): return T((x,y+.5*h*math.sin(a),.5*h*math.cos(a)))@E(a-pi/2+pi,0,0)
start('verre1',T((-1.13,-2.2+.02+.5*.32*math.sin(.22),.16*math.cos(.22)+.004))@E(pi/2+.22,0,0),flat=0)
start('verre2',T((2.3-.022-.5*.32*math.sin(.22),.10,.16*math.cos(.22)+.004))@E(0,0,pi/2)@E(pi/2+.22,0,0),flat=0)
start('verre3',T((.24,2.165-.5*.27*math.sin(.24),.90+.135*math.cos(.24)+.002))@E(pi/2-.24,0,0),flat=0)
pose('platre',1.93,-.42,0,(0,0,.12))
for o in O: o.hide_viewport=False; o.hide_set(False)
for it,o in IT.items():
    m=Matrix([o['M'][i*4:i*4+4] for i in range(4)]) if 'M' in o else None
    if not m: print('@SANS',it); continue
    a=[m@v.co for v in o.data.vertices]; print('@',it,o['sd'],[round(f(v[i] for v in a),2) for i in range(3) for f in (min,max)])
    if o.get('mat'): o.data.transform(m); o.data.update(); o['M']=[x for r in Matrix.Identity(4) for x in r]; o['drawer']=o['sd']   # pas de place à retrouver
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('scene_a.blend'))
# --- remise en état
for o in list(O):
    if o.name.startswith(('debris','ivy','fern','weed','arbuste','cart','cardboard','eta_can','can_rusted')) or o.get('mat'): O.remove(o)
rest(put('potted_plant_04',(1.02,2.20,0),(0,0,.4),1.35,name='plante1'),1.17); 
bpy.context.view_layer.update(); z=[v.co.z for v in O['plante1'].data.vertices]
for (n,x,y,r,s,z) in (('plante2',.60,1.95,2.,1.15,.90),('plante3',1.92,-1.30,4.,1.9,.29)): rest(put('potted_plant_04',(x,y,0),(0,0,r),s,name=n),z)
o=put('wall_clock',(1.45,-2.2+.008,1.78),(0,0,pi),1.,name='horloge'); y=min(v.co.y for v in o.data.vertices); o.data.transform(T((0,-2.2+.002-y,0)))
print('@horloge',bb(o)); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('scene_b.blend')); print('@FIN')
