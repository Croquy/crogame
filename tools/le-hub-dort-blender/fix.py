import bpy,bmesh,math,random,os,json
from mathutils import Vector,Matrix,Euler
bpy.ops.wm.open_mainfile(filepath='scene_uv.blend'); S=bpy.context.scene; random.seed(11); R=random.uniform; pi=math.pi; O=bpy.data.objects
src=open('build.py').read(); a=src.index('def load(m,parts=None)'); b=src.index('T0=TOPZ\n'); code=src[a:b].replace("m=='shrub_04' or m=='cardboard_box_01' or m=='power_box_01'","m=='shrub_04'"); exec(code)
X0,X1,Y0,Y1,H=-2.3,2.3,-2.2,2.2,3.05; WX0,WX1,WZ0,WZ1=-1.0,1.35,1.16,2.72; TOPZ=.90
for o in list(O):
    if o.name.startswith(('branche','cardboard_box','carton','power_box','rusted_hacksaw')): O.remove(o)
rest(put('power_box_01',(X0+.055,-1.15,1.5),(0,0,pi/2),1.2),1.2)
rest(put('cardboard_box_01',(1.86,.62,0),(0,0,-.35),1.),0); rest(put('cardboard_box_01',(-1.95,.15,0),(0,0,1.5),.9,name='carton2'),.433); rest(put('cardboard_box_01',(-1.98,.45,0),(0,0,1.45),.85,name='carton3'),1.903)
rest(put('rusted_hacksaw',(X1-.06,.55,1.8),(0,0,pi/2),1.),1.74)
# végétation dehors : on garde ce qui est au-delà de la vitre
def cut(o,f):
    bm=bmesh.new(); bm.from_mesh(o.data); seen=set(); rm=[]
    for v0 in bm.verts:
        if v0 in seen: continue
        st=[v0]; seen.add(v0); isl=[]
        while st:
            q=st.pop(); isl.append(q)
            for e in q.link_edges:
                w=e.other_vert(q)
                if w not in seen: seen.add(w); st.append(w)
        if any(f(v.co) for v in isl) and len(isl)<200: rm+=isl
        elif len(isl)>=200: rm+=[v for v in isl if f(v.co)]
    bmesh.ops.delete(bm,geom=rm,context='VERTS'); bm.to_mesh(o.data); bm.free()
for i in range(13):
    o=put('shrub_04',([R(-1.7,-.7),R(.5,1.3),R(-.9,.4)][i%3],Y1+R(.75,1.9),[R(1.35,2.1),R(1.2,1.9),R(.7,1.2)][i%3]),(R(-.25,.25),R(-.25,.25),R(-.5,.5)+(0 if i%2 else pi)),R(3.2,5.4),kind='outside',name='branche')
    cut(o,lambda c:c.y<2.58 or c.z<.6 or c.z>3.6)
o=put('shrub_04',(-2.15,1.86,0),(.0,.0,-.08),4.2,kind='plant',name='arbuste'); cut(o,lambda c:not(-2.27<c.x<-1.16 and 1.5<c.y<2.17 and c.z>-.01))
for i in range(20):
    x=[R(WX0-.12,WX0+.5),R(WX1-.45,WX1+.08),R(WX0,WX1)][i%3]; put('periwinkle_plant',(x,Y1+R(-.05,.03),WZ1+R(-.04,.10)),(pi+R(-.3,.3),R(-.4,.4),R(0,6)),R(1.0,2.0),kind='plant',parts=[f'periwinkle_plant_0{random.choice([2,3,4,5])}'],name='ivyT')
for i in range(9): put('periwinkle_plant',(X0+.13+R(-.05,.07),Y1-.14-R(.04,.09),R(1.7,2.85)),(pi+R(-.4,.4),R(-.4,.4),R(0,6)),R(.8,1.5),kind='plant',parts=[f'periwinkle_plant_0{random.choice([3,4,5])}'],name='ivyP')
put('fern_02',(-1.72,-.42,0),(0,0,1.),.75,kind='plant',parts=['fern_02_b'],name='fern4'); put('fern_02',(-2.02,-1.9,0),(0,0,2.4),.8,kind='plant',parts=['fern_02_c'],name='fern5')
for i in range(3): put('weed_plant_02',(R(.2,1.9),R(-.6,.3),0),(0,0,R(0,6)),R(.9,1.3),kind='plant',parts=['weed_plant_02_'+'abc'[i]],name=f'weedf{i}')
# quelques objets de plus
rest(put('binder_notebook',(-.02,1.62,0),(0,0,-.25),1.,parts=['binder_notebook_LOD','binder_notebook'],name='classeur'),TOPZ) if False else None
rest(put('vintage_oil',(0,0,0)),0) if False else None
# papiers retournés face au ciel
def up(o,test):
    bm=bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); seen=set(); fl=[]
    for f in bm.faces:
        if f.index in seen or not test(f): continue
        st=[f]; seen.add(f.index); isl=[]
        while st:
            q=st.pop(); isl.append(q)
            for e in q.edges:
                for g in e.link_faces:
                    if g.index not in seen: seen.add(g.index); st.append(g)
        if sum(q.normal.z*q.calc_area() for q in isl)<0: fl+=isl
    bmesh.ops.reverse_faces(bm,faces=fl); bm.to_mesh(o.data); bm.free(); o.data.update(); return len(fl)
d=O['debris']; pi_=[i for i,s in enumerate(d.material_slots) if s.material.name=='papier']; print('retournés',up(d,lambda f:f.material_index in pi_),up(O['note'],lambda f:True))
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('scene_fix.blend'))
