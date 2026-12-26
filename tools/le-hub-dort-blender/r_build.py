# La réserve (pièce 2) et le sas : modèles, meubles qui s'ouvrent, choses démontables, objets à trouver. Écrit res.blend + res.json
import sys,os
import numpy as np
src=open('build.py').read(); exec(src[:src.index('# ---- pièce')].replace("import nodes; M=nodes.mats()","import nodes_r; M=nodes_r.mats()")); 
RX0,RX1,RY0,RY1=-3.,3.,-9.3,-4.1; SY=-2.2; E=lambda *a:Euler(a).to_matrix().to_4x4(); T=Matrix.Translation; meta=dict(ouvrants=[],demontables={})
exec(src[src.index('def chunk('):src.index('def free(')]); exec(src[src.index('def sheet('):src.index('for _ in range(9): sheet')]); exec(src[src.index('def load(m,parts=None)'):src.index('T0=TOPZ\n')].replace("m=='shrub_04' or m=='cardboard_box_01' or m=='power_box_01'","m in DEC").replace("md.ratio=.3 if m!='shrub_04' else .45","md.ratio=DEC[m]"))
DEC=dict(old_military_compressor=.16,portable_generator=.4,tool_cart=.4,caged_hanging_light=.3,old_drill_press=.5,power_box_01=.6,industrial_caged_sconce=.5)
s2=open('scene2.py').read(); exec(s2[s2.index('def bb(o)'):s2.index("rest(put('vintage_day_bed'")]); exec(s2[s2.index('def tex(n)'):s2.index('MATS={}')])
def mur(g,x0,x1,z0,z1,y,sens): quad(g,'mur',[(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)][::-sens])
def cloisonY(g,y,sens,trous,x0,x1,h):   # mur plan en y avec des ouvertures (xa,xb,za,zb)
    xs=sorted({x0,x1,*[t[0] for t in trous],*[t[1] for t in trous]})
    for a,b in zip(xs,xs[1:]):
        c=(a+b)/2; zz=[0,h]; t=[t for t in trous if t[0]<c<t[1]]
        for q in t:
            if q[2]>0: mur(g,a,b,0,q[2],y,sens)
            if q[3]<h: mur(g,a,b,q[3],h,y,sens)
        if not t: mur(g,a,b,0,h,y,sens)
W='mur2'; VX=(-2.55,-1.55,2.52,2.82); PX=1.25
cloisonY(W,RY1,-1,[(-.48,.48,0,2.08)],RX0,RX1,H); cloisonY(W,RY0,1,[VX],RX0,RX1,H)
# sens des faces : vers l'intérieur
quad(W,'mur',[(RX0,RY0,0),(RX0,RY1,0),(RX0,RY1,H),(RX0,RY0,H)]); quad(W,'mur',[(RX1,RY1,0),(RX1,RY0,0),(RX1,RY0,H),(RX1,RY1,H)])
quad(W,'plafond',[(RX0,RY1,H),(RX1,RY1,H),(RX1,RY0,H),(RX0,RY0,H)],.7)
for a,b in (((VX[0],VX[2]),(VX[1],VX[2])),((VX[1],VX[2]),(VX[1],VX[3])),((VX[1],VX[3]),(VX[0],VX[3])),((VX[0],VX[3]),(VX[0],VX[2]))): quad(W,'mur',[(a[0],RY0,a[1]),(b[0],RY0,b[1]),(b[0],RY0-.3,b[1]),(a[0],RY0-.3,a[1])][::-1])
quad('sol2','sol',[(RX0,RY0,0),(RX1,RY0,0),(RX1,RY1,0),(RX0,RY1,0)])
F='fixe2'
for x in (-2.55,-2.30,-2.05,-1.80,-1.555): box(F,'fenetre',(x-.008,RY0-.10,VX[2]),(x+.008,RY0-.084,VX[3]),.002)
for y in (-5.75,-7.7):
    for z0,z1,w in ((H-.20,H-.185,.075),(H-.015,H,.075),(H-.19,H-.01,.006)): box(F,'fenetre',(RX0,y-w,z0),(RX1,y+w,z1),.003)
pipe(F,'tole',[(RX1-.14,RY0+.14,0),(RX1-.14,RY0+.14,2.72),(RX1-.14,RY1,2.72)],.06,fl=[((RX1-.14,RY0+.14,1.3),(0,0,1)),((RX1-.14,-6.7,2.72),(0,1,0))])
pipe(F,'acier',[(RX1-.30,RY0+.08,0),(RX1-.30,RY0+.08,2.55),(RX0,RY0+.08,2.55)],.026); pipe(F,'fenetre',[(1.15,RY1-.035,1.85),(1.15,RY1-.035,2.62),(-.0,RY1-.035,2.62),(0,RY1-.035,2.98),(0,RY0,2.98)],.013)
pipe(F,'tole',[(RX0+.12,RY1,2.45),(RX0+.12,RY0,2.45)],.045,fl=[((RX0+.12,-5.9,2.45),(0,1,0)),((RX0+.12,-8.4,2.45),(0,1,0))])
for y in (-4.9,-6.4,-8.1): box(F,'acier',(RX0,y,2.39),(RX0+.17,y+.03,2.40),.003); box(F,'acier',(RX1-.21,y,2.65),(RX1,y+.03,2.66),.003)
for a,b in (((RX0,RY1-.018,0),(-.62,RY1,.11)),((.62,RY1-.018,0),(RX1,RY1,.11)),((RX0,RY0,0),(RX0+.018,RY1,.11)),((RX1-.018,RY0,0),(RX1,RY1,.11)),((RX0,RY0,0),(PX-.62,RY0+.018,.11)),((PX+.62,RY0,0),(RX1,RY0+.018,.11))): box(F,'gravat',a,b,.004,.5)
# portes blindées : modèle de la première pièce, posé contre un mur. Repère : mur en y=0, pièce vers y>0
def porte(cadre,leaf,m):
    new=[]; D0=set(bpy.data.objects); g='tmp'
    for a,b in (((-.62,0,0),(-.48,.10,2.22)),((.48,0,0),(.62,.10,2.22)),((-.62,0,2.08),(.62,.10,2.22))): box(cadre,'acier',a,b,.008)
    for z in (.35,1.05,1.75): cyl(cadre,'acier',(-.50,.085,z-.09),(-.50,.085,z+.09),.022,14,.003)
    box(leaf,'porte',(-.48,0,.01),(.48,.05,2.08),.006)
    for z0,z1 in ((.10,.62),(.72,1.32),(1.42,1.98)):
        for a,b in (((-.42,z0),(.42,z0+.05)),((-.42,z1-.05),(.42,z1)),((-.42,z0),(-.37,z1)),((.37,z0),(.42,z1))): box(leaf,'porte',(a[0],.045,a[1]),(b[0],.066,b[1]),.005)
        for sx in (-.395,.395):
            for k in range(5): zz=z0+.03+(z1-z0-.06)*k/4; cyl(leaf,'acier',(sx,.064,zz),(sx,.071,zz),.009,10,.002)
    for z in (.35,1.05,1.75): box(leaf,'acier',(-.50,.06,z-.05),(-.28,.078,z+.05),.004)
    roue(leaf,.05)
    for o in set(bpy.data.objects)-D0: o.data.transform(m)
def roue(leaf,y0):
    cyl(leaf,'acier',(.20,y0,1.02),(.20,y0+.10,1.02),.022,14,.003)
    bpy.ops.mesh.primitive_torus_add(major_radius=.13,minor_radius=.013,major_segments=36,minor_segments=10,location=(.20,y0+.09,1.02),rotation=(pi/2,0,0)); o=bpy.context.object; bpy.ops.object.transform_apply(); reg(o,leaf,'acier')
    for k in range(3): a=k*pi/3+.3; cyl(leaf,'acier',(.20-math.cos(a)*.13,y0+.09,1.02-math.sin(a)*.13),(.20+math.cos(a)*.13,y0+.09,1.02+math.sin(a)*.13),.008,10)
PARTS.setdefault('v2',[]); PARTS.setdefault('cad2',[])
porte('cad2','v2',T((0,RY1,0))@E(0,0,pi)); porte('cad2','cad2',T((PX,RY0,0)))
# ---- le sas
Z='sas'; CX=.85; YA,YB=-2.5,-3.8; HS=2.5
for x,s in ((-.48,1),(.48,-1)):
    for a,b in ((SY,YA),(YB,RY1)): quad(Z,'mur',[(x,a,0),(x,b,0),(x,b,2.08),(x,a,2.08)][::-s])
for a,b in ((SY,YA),(YB,RY1)): quad(Z,'plafond',[(-.48,a,2.08),(.48,a,2.08),(.48,b,2.08),(-.48,b,2.08)])
cloisonY(Z,YA,-1,[(-.48,.48,0,2.08)],-CX,CX,HS); cloisonY(Z,YB,1,[(-.48,.48,0,2.08)],-CX,CX,HS)
quad(Z,'mur',[(-CX,YB,0),(-CX,YA,0),(-CX,YA,HS),(-CX,YB,HS)]); quad(Z,'mur',[(CX,YA,0),(CX,YB,0),(CX,YB,HS),(CX,YA,HS)]); quad(Z,'plafond',[(-CX,YA,HS),(CX,YA,HS),(CX,YB,HS),(-CX,YB,HS)])
quad(Z,'sol',[(-CX,YB,0),(CX,YB,0),(CX,YA,0),(-CX,YA,0)],1.3)
for a,b in ((YA,SY),(RY1,YB)): quad(Z,'sol',[(-.48,a,0),(.48,a,0),(.48,b,0),(-.48,b,0)],1.3)
for a,b in ((YA-.012,YA),(YB,YB+.012)):
    for c,d in (((-.55,a,0),(-.48,b,2.15)),((.48,a,0),(.55,b,2.15)),((-.55,a,2.08),(.55,b,2.15))): box(Z,'acier',c,d,.004)
pipe(Z,'tole',[(-CX+.09,YB,2.25),(-CX+.09,YA,2.25)],.045,fl=[((-CX+.09,-3.15,2.25),(0,1,0))]); pipe(Z,'acier',[(CX-.06,YA-.1,0),(CX-.06,YA-.1,2.36),(CX-.06,YB+.1,2.36),(CX-.06,YB+.1,0)],.018)
for x in (-CX,CX-.018): box(Z,'gravat',(x,YB,0),(x+.018,YA,.10),.004,.5)
PARTS['pv1']=[]; PARTS['pv2']=[]
def peau(g,m):   # face des portes vue du sas. Repère : porte en y=0, sas vers y<0
    D0=set(bpy.data.objects); box(g,'porte',(-.472,-.035,.012),(.472,0,2.07),.005)
    for z0,z1 in ((.10,.92),(1.16,1.98)):
        for a,b in (((-.42,z0),(.42,z0+.05)),((-.42,z1-.05),(.42,z1)),((-.42,z0),(-.37,z1)),((.37,z0),(.42,z1))): box(g,'porte',(a[0],-.05,a[1]),(b[0],-.03,b[1]),.005)
    D1=set(bpy.data.objects); roue(g,.035)
    for o in set(bpy.data.objects)-D1: o.data.transform(Matrix.Scale(-1,4,(0,1,0))); o.data.flip_normals()
    for o in set(bpy.data.objects)-D0: o.data.transform(m)
peau('pv1',T((0,SY,0))); peau('pv2',T((0,RY1,0))@E(0,0,pi))
# ---- réunir et numéroter les morceaux qui bougent
def joindre(names,out,ids):
    L=[]
    for k,n in enumerate(names):
        for o in PARTS[n]: a=o.data.attributes.new('bout','INT','FACE'); a.data.foreach_set('value',[ids[k]]*len(o.data.polygons)); L.append(o)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in L]; bpy.context.view_layer.objects.active=L[0]; bpy.ops.object.join(); o=bpy.context.object; o.name=out; o['kind']='custom'
    if out!='sol2': bpy.ops.object.shade_auto_smooth(angle=.7); [bpy.ops.object.modifier_apply(modifier=m.name) for m in list(o.modifiers)]
    o['lieu']='sas' if out=='sas' else 'reserve'; return o
joindre(['mur2'],'mur2',[0]); joindre(['sol2'],'sol2',[0]); joindre(['fixe2'],'fixe2',[0]); joindre(['cad2','v2'],'porte2',[0,1]); joindre(['sas','pv1','pv2'],'sas',[0,1,2])
# ================== MEUBLES ==================
O=bpy.data.objects
def tag(o,**k):
    for a,v in k.items(): o[a]=v
    o.data.update(); return o
MODELES={}
def morceaux(m,groupes,p,rot,s=1.):   # charge un modèle et pose des groupes de morceaux avec la même transformation
    r=[]
    for parts in groupes:
        o=load(m,parts); 
        if m in DEC: md=o.modifiers.new('d','DECIMATE'); md.ratio=DEC[m]; bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='d')
        o.data.transform(T(p)@E(*rot)@Matrix.Scale(s,4)); o['kind']='prop'; o['lieu']='reserve'; r.append(o)
    return r
def ouvrant(o,id,**k): o['kind']='ouvre'; o['id']=id; a,b=bb(o); meta['ouvrants'].append(dict(id=id,lo=list(a),hi=list(b),**k)); return o
def prop(m,p,rot=(0,0,0),s=1.,z=0,parts=None,centre=False,lieu='reserve'):
    o=put(m,(p[0],p[1],0),rot,s,parts=parts,center=centre); 
    if z is not None: rest(o,z)
    o['lieu']=lieu; return o
# bureau : les noms exacts comptent (le caisson est un préfixe des tiroirs)
def load_exact(m,name):
    global load; before=set(O); bpy.ops.import_scene.gltf(filepath=os.path.abspath(f'../ph/m/{m}/{m}.gltf')); bpy.context.view_layer.update(); new=[o for o in O if o not in before]; r=None
    for o in new:
        if o.type=='MESH' and o.name.split('.')[0]==name: o.data=o.data.copy(); o.data.transform(o.matrix_world); r=o
    for o in new:
        if o is not r: O.remove(o)
    r.parent=None; r.matrix_world=Matrix.Identity(4); return r
def meuble(m,name,p,rot): o=load_exact(m,name); o.data.transform(T(p)@E(*rot)); o['kind']='prop'; o['lieu']='reserve'; o.name='R_'+name; return o
DP=((-2.50,-7.2,0),(0,0,pi/2)); meuble('metal_office_desk','metal_office_desk',*DP)
for i in range(1,7): ouvrant(meuble('metal_office_desk',f'metal_office_desk_drawer_0{i}',*DP),f'B{i}',type='tire',dir=[1,0],open=.46)
CP=((-1.25,-8.98,0),(0,0,pi)); meuble('painted_wooden_cabinet','painted_wooden_cabinet',*CP)
for i in (1,2): ouvrant(meuble('painted_wooden_cabinet',f'painted_wooden_cabinet_drawer_0{i}',*CP),f'P{i}',type='tire',dir=[0,1],open=.26)
ouvrant(meuble('painted_wooden_cabinet','painted_wooden_cabinet_door_01',*CP),'P3',type='tourne',pivot=[-1.25+.55,-8.98+.24],angle=1.75); ouvrant(meuble('painted_wooden_cabinet','painted_wooden_cabinet_door_02',*CP),'P4',type='tourne',pivot=[-1.25-.56,-8.98+.24],angle=-1.75)
prop('worn_metal_rack',(2.66,-6.18),(0,0,-pi/2)); prop('worn_metal_rack',(2.66,-7.16),(0,0,-pi/2)).name='rack2'
prop('tool_cart',(2.56,-4.95),(0,0,pi/2)); prop('old_military_compressor',(2.42,-8.45),(0,0,.0),centre=True)
prop('old_drill_press',(-2.62,-6.62),(0,0,pi/2),z=.79,parts=['old_drill_press']) 
prop('power_box_01',(1.15,RY1-.055),(0,0,0),1.2,z=1.2)
for y in (-5.8,-7.75): prop('caged_hanging_light',(0,y),(0,0,0),1.,z=H-.78)
prop('industrial_caged_sconce',(0,-3.15),(pi,0,0),1.1,z=HS-.22,parts=['industrial_caged_sconce_light'],centre=True,lieu='sas')
prop('old_tyre',(-2.75,-4.5),(0,.35,.3),1.,z=0); prop('oil_tin',(2.62,-6.45),(0,0,.6),z=0).name='bidon'
bpy.context.view_layer.update()
def sol(x,y,z): 
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); r=S.ray_cast(dg,Vector((x,y,z)),Vector((0,0,-1))); return r[1].z if r[0] else 0.
zz=[z for z in (sol(2.66,-6.18,h) for h in (.6,1.1,1.6,2.1,2.6))]; print('@rack',zz,'@bureau',sol(-2.5,-7.2,1.2),'@placard',sol(-1.0,-8.95,.8),sol(-1.6,-8.95,.8))
z=[o for o in O if o.name.startswith('bidon')][0]; rest(z,sol(2.62,-6.45,1.6))
# ================== À DÉMONTER (seulement dans la pièce abîmée) ==================
def dem(o,id): a,b=bb(o); o['kind']='demonte'; o['id']=id; o['lieu']='reserve'; o.name='X_'+id; return o
dem(prop('SchoolChair_01',(-1.55,-5.45),(pi/2-.12,.0,2.6)),'chaise'); dem(prop('painted_wooden_chair_01',(-2.42,-5.5),(0,0,2.5)),'chaise2'); dem(prop('Television_01',(-2.45,-7.75),(0,0,pi/2+.3),z=.79),'tele')
dem(prop('metal_trash_can',(-2.54,-8.70),(0,0,.5),1.,parts=['metal_trash_can_rust'],centre=True),'poubelle'); dem(prop('wooden_crate_02',(1.45,-6.75),(0,0,.35)),'caisse1'); dem(prop('wooden_crate_01',(1.35,-6.72),(0,0,1.85),z=.45),'caisse2')
dem(prop('wooden_bookshelf_worn',(-1.95,RY1-.31),(0,0,0)),'biblio'); dem(prop('wooden_table_02',(-.55,-6.55),(0,0,.22)),'table'); dem(prop('Barrel_01',(1.92,-4.55),(0,0,.6)),'fut'); dem(prop('wooden_ladder',(.55,-7.75),(0,0,.8)),'echelle')
dem(prop('portable_generator',(.05,-8.93),(0,0,pi)),'groupe')
bm=bmesh.new(); random.seed(5)
for k in range(150):
    r=abs(random.gauss(0,.24)); a=R(0,6.28); s=R(.012,.062)*(1.25-min(1,r*1.6)); hh=max(0,.24*(1-r/.52))*R(.5,1); t=bmesh.new()
    for _ in range(10): t.verts.new(Vector((R(-1,1),R(-1,1),R(-.7,.7)))*s)
    q=bmesh.ops.convex_hull(t,input=t.verts); bmesh.ops.delete(t,geom=[e for e in q['geom_interior'] if isinstance(e,bmesh.types.BMVert)],context='VERTS'); bmesh.ops.transform(t,matrix=T((-1.05+r*math.cos(a)*1.25,-7.75+r*math.sin(a),max(s*.5,hh))),verts=t.verts); me=bpy.data.meshes.new('t'); t.to_mesh(me); bm.from_mesh(me); t.free()
bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]); o=mesh('gravats',bm,[tex('gravats')],lambda c,n:((c.y if abs(n.x)>.6 else c.x)/.9,(c.z if abs(n.z)<.6 else c.y)/.9)); dem(o,'gravats'); del o['item']; del o['mat']
# ================== À TROUVER ==================
def it(o,id,m,dr=''): o['kind']='item'; o['item']=id; o['lieu']='reserve'; o['drawer']=dr; o.name=id; o.data.transform(m); o.data.update(); return o
def pose(o,id,x,y,z,rot=(0,0,0),dr=''):
    a,b=bb(o); Q=E(*rot)@T(-(a+b)/2); lo=min((Q@v.co).z for v in o.data.vertices); return it(o,id,T((x,y,z-lo+.001))@Q,dr)
def fond(id,fx=.5,fy=.45):   # intérieur d'un tiroir : point libre au fond
    d=next(d for d in meta['ouvrants'] if d['id']==id); a,b=d['lo'],d['hi']; x=a[0]+(b[0]-a[0])*fx; y=a[1]+(b[1]-a[1])*fy; ob=[o for o in O if o.get('id')==id][0]; bpy.context.view_layer.update(); r=ob.ray_cast(Vector((x,y,b[2]-.012)),Vector((0,0,-1))); z=r[1].z if r[0] else a[2]+.02; print('@fond',id,[round(v,3) for v in (x,y,z,a[2],b[2])]); return x,y,z
pose(tole('t4',.40,.26),'metal4',2.6,-7.35,zz[1],(0,0,1.2)); pose(tole('t5',.30,.2),'metal5',*fond('B4',.55,.5),(0,0,.3),'B4'); pose(tole('t6',.44,.3),'metal6',-1.0,-8.95,sol(-1.0,-8.95,.8),(0,0,.4),'P3')
pose(planche('b4',.96,2),'bois4',.95,-5.6,0,(0,0,.9)); pose(planche('b5',.86,4),'bois5',2.62,-6.15,zz[2],(0,0,pi/2+.05))
def bobine(n):
    P=[]; random.seed(3)
    for i in range(6*28): a=i/28*2*pi; r=.085+.012*math.sin(i*.61)+.006*math.sin(i*.17); P.append((r*math.cos(a),r*math.sin(a),.012+.010*math.sin(i*.23)+i*.00018))
    P+=[(.10,-.05,.01),(.15,-.03,.006),(.19,.02,.006)]; cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.0062; cu.bevel_resolution=1; sp=cu.splines.new('POLY'); sp.points.add(len(P)-1); [setattr(q,'co',(*p,1)) for q,p in zip(sp.points,P)]
    o=O.new('c',cu); S.collection.objects.link(o); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); O.remove(o); bm=bmesh.new(); bm.from_mesh(me); return mesh(n,bm,[tex('cable')],lambda c,nn:(c.x*4,c.y*4))
pose(bobine('cable1'),'cable1',*fond('B1',.5,.5),(0,0,.4),'B1'); pose(bobine('cable2'),'cable2',2.35,-4.75,sol(2.35,-4.75,.8),(0,0,1.4))
def feuille(n,w=.074,h=.105): o=sheet((0,0,0),0,w,h,.006,'NOTE'); PARTS.pop('NOTE'); o.data.materials.clear(); o.data.materials.append(papier()); return o
def papier():
    m=bpy.data.materials.get('papier_i') or bpy.data.materials.new('papier_i'); m.use_nodes=True; b=next(k for k in m.node_tree.nodes if k.type=='BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value=(.52,.48,.38,1); return m
def uvf(o):   # la feuille montre toute l'image du papier
    if not o.data.uv_layers: o.data.uv_layers.new(name='UVMap')
    u=o.data.uv_layers[0].data; X=[v.co.x for v in o.data.vertices]; Y=[v.co.y for v in o.data.vertices]
    for l in o.data.loops: c=o.data.vertices[l.vertex_index].co; u[l.index].uv=((c.x-min(X))/(max(X)-min(X)),(c.y-min(Y))/(max(Y)-min(Y)))
    return o
exec(open('r_notes.py').read())
for o in O:
    if o.type=='MESH' and o.get('kind'): a,b=bb(o); print('#',o.name,o['kind'],o.get('lieu'),[round(v,2) for v in (*a,*b)],sum(len(p.vertices)-2 for p in o.data.polygons))
exec(open('r_uv.py').read())
json.dump(meta,open('res.json','w')); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('res.blend')); print('@FIN')
