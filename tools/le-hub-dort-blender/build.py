import bpy,bmesh,math,random,os,sys,json
from mathutils import Vector,Matrix,Euler
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
import nodes; M=nodes.mats(); random.seed(7); R=random.uniform
S=bpy.context.scene; pi=math.pi
PARTS={}   # groupe -> objets
def reg(o,group,mat,w=1.,smooth=True):
    if mat: o.data.materials.clear(); o.data.materials.append(M[mat])
    a=o.data.attributes.new('uvw','FLOAT','FACE'); a.data.foreach_set('value',[w]*len(o.data.polygons))
    if smooth: o.data.shade_smooth()
    PARTS.setdefault(group,[]).append(o); return o
def obj(bm,name='p'):
    me=bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new(name,me); S.collection.objects.link(o); return o
def bevel(bm,w,seg=2,ang=.6):
    if w<=0: return
    es=[e for e in bm.edges if len(e.link_faces)==2 and e.calc_face_angle(0)>ang]
    bmesh.ops.bevel(bm,geom=es,offset=w,segments=seg,profile=.6,affect='EDGES',clamp_overlap=True)
def box(g,mat,lo,hi,b=.003,w=1.,seg=2,rot=None,piv=None):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    lo,hi=Vector(lo),Vector(hi); c=(lo+hi)/2; d=hi-lo
    for v in bm.verts: v.co=Vector((v.co.x*d.x,v.co.y*d.y,v.co.z*d.z))+c
    bevel(bm,min(b,min(abs(x) for x in d)*.45),seg)
    if rot: 
        p=Vector(piv) if piv else c; bmesh.ops.transform(bm,matrix=Matrix.Translation(p)@Euler(rot).to_matrix().to_4x4()@Matrix.Translation(-p),verts=bm.verts)
    return reg(obj(bm),g,mat,w)
def cyl(g,mat,a,b,r,seg=12,bv=.0,w=1.,r2=None):
    a,b=Vector(a),Vector(b); d=b-a; bm=bmesh.new()
    bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r2 if r2 is not None else r,depth=d.length)
    if bv: bevel(bm,bv,2,1.0)
    bmesh.ops.transform(bm,matrix=Matrix.Translation((a+b)/2)@d.to_track_quat('Z','Y').to_matrix().to_4x4(),verts=bm.verts)
    return reg(obj(bm),g,mat,w)
def screw(g,p,n=(0,-1,0),r=.004,mat='acier'):
    p=Vector(p); n=Vector(n); cyl(g,mat,p,p+n*.0022,r,10,.0008,1.6)
def pipe(g,mat,pts,r,seg=14,fl=None):
    cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=4; cu.resolution_u=5
    sp=cu.splines.new('BEZIER'); P=[Vector(p) for p in pts]; Q=[]
    for i,p in enumerate(P):
        if 0<i<len(P)-1:
            k=r*2.6; Q+= [p+(P[i-1]-p).normalized()*k, p+(P[i+1]-p).normalized()*k]
        else: Q.append(p)
    sp.bezier_points.add(len(Q)-1)
    for i,(b,q) in enumerate(zip(sp.bezier_points,Q)): b.co=q; b.handle_left_type=b.handle_right_type='VECTOR'
    # arrondir les coudes
    for i in range(1,len(P)-1):
        a,b=sp.bezier_points[2*i-1],sp.bezier_points[2*i]
        for h in (a,b): h.handle_left_type=h.handle_right_type='FREE'
        a.handle_left=a.co-(P[i]-a.co)*.5; a.handle_right=a.co+(P[i]-a.co)*.55; b.handle_left=b.co+(P[i]-b.co)*.55; b.handle_right=b.co-(P[i]-b.co)*.5
    o=bpy.data.objects.new('t',cu); S.collection.objects.link(o); dg=bpy.context.evaluated_depsgraph_get()
    me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); o=bpy.data.objects.new('pipe',me); S.collection.objects.link(o); reg(o,g,mat)
    for f in (fl or []):
        p,d=Vector(f[0]),Vector(f[1]).normalized(); cyl(g,mat,p-d*.022,p-d*.002,r*1.7,20,.002); cyl(g,mat,p+d*.002,p+d*.022,r*1.7,20,.002)
        t=d.orthogonal().normalized(); 
        for k in range(6):
            q=p+Matrix.Rotation(k*pi/3,3,d)@t*r*1.38; cyl(g,'acier',q-d*.032,q+d*.032,.006,6)
def text(g,s,p,size,rot=(pi/2,0,0),mat='encre',w=2.):
    cu=bpy.data.curves.new('t','FONT'); cu.body=s; cu.size=size; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.resolution_u=2
    o=bpy.data.objects.new('t',cu); S.collection.objects.link(o); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
    me.transform(Matrix.Translation(p)@Euler(rot).to_matrix().to_4x4()); o=bpy.data.objects.new('txt',me); S.collection.objects.link(o); return reg(o,g,mat,w,False)

X0,X1,Y0,Y1,H=-2.3,2.3,-2.2,2.2,3.05
WX0,WX1,WZ0,WZ1=-1.0,1.35,1.16,2.72; TH=.34
def quad(g,mat,vs,w=1.):
    bm=bmesh.new(); f=bm.faces.new([bm.verts.new(v) for v in vs]); me=bpy.data.meshes.new('q'); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('q',me); S.collection.objects.link(o); return reg(o,g,mat,w)
# ---- pièce (faces vers l'intérieur ; coques extérieures pour bloquer la lumière)
def rectY(g,x0,x1,z0,z1,y,w=1.): quad(g,'mur',[(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)],w)
rectY('wallA',X0,WX0,0,H,Y1); rectY('wallA',WX1,X1,0,H,Y1); rectY('wallA',WX0,WX1,0,WZ0,Y1); rectY('wallA',WX0,WX1,WZ1,H,Y1)
quad('wallA','mur',[(WX0,Y1,WZ0),(WX0,Y1,WZ1),(WX0,Y1+TH,WZ1),(WX0,Y1+TH,WZ0)][::-1]); quad('wallA','mur',[(WX1,Y1,WZ0),(WX1,Y1,WZ1),(WX1,Y1+TH,WZ1),(WX1,Y1+TH,WZ0)])
quad('wallA','mur',[(WX0,Y1,WZ1),(WX1,Y1,WZ1),(WX1,Y1+TH,WZ1),(WX0,Y1+TH,WZ1)])
quad('wallA','mur',[(X0,Y0,0),(X0,Y1,0),(X0,Y1,H),(X0,Y0,H)])
quad('wallB','mur',[(X1,Y1,0),(X1,Y0,0),(X1,Y0,H),(X1,Y1,H)]); quad('wallB','mur',[(X1,Y0,0),(X0,Y0,0),(X0,Y0,H),(X1,Y0,H)])
SX0,SX1,SY0,SY1=-.80,.40,-.75,.12; HT=H+.30
def ceil(x0,x1,y0,y1): quad('wallB','plafond',[(x0,y1,H),(x1,y1,H),(x1,y0,H),(x0,y0,H)],.7)
ceil(X0,SX0,Y0,Y1); ceil(SX1,X1,Y0,Y1); ceil(SX0,SX1,Y0,SY0); ceil(SX0,SX1,SY1,Y1)
for a,b in (((SX0,SY0),(SX1,SY0)),((SX1,SY0),(SX1,SY1)),((SX1,SY1),(SX0,SY1)),((SX0,SY1),(SX0,SY0))): quad('wallB','plafond',[(*a,H),(*b,H),(*b,HT),(*a,HT)],.7)
quad('floor','sol',[(X0,Y0,0),(X1,Y0,0),(X1,Y1,0),(X0,Y1,0)])
# ---- métal fixe : fenêtre, poutre, tuyaux, porte, plinthe, panneau à outils
F='frame'; yw=Y1+.17
box(F,'gravat',(WX0-.04,Y1-.075,WZ0-.055),(WX1+.04,Y1+TH,WZ0+.0),.008)
for a,b in (((WX0,yw-.03,WZ0),(WX0+.045,yw+.03,WZ1)),((WX1-.045,yw-.03,WZ0),(WX1,yw+.03,WZ1)),((WX0,yw-.03,WZ0),(WX1,yw+.03,WZ0+.045)),((WX0,yw-.03,WZ1-.045),(WX1,yw+.03,WZ1))): box(F,'fenetre',a,b,.004)
NC,NR=6,4; cw=(WX1-WX0-.09)/NC; rh=(WZ1-WZ0-.09)/NR
for i in range(1,NC):
    x=WX0+.045+cw*i; t=.017 if i%2 else .026; box(F,'fenetre',(x-t/2,yw-.022,WZ0+.04),(x+t/2,yw+.022,WZ1-.04),.003)
for j in range(1,NR):
    z=WZ0+.045+rh*j; t=.016 if j!=2 else .03; box(F,'fenetre',(WX0+.04,yw-.019,z-t/2),(WX1-.04,yw+.019,z+t/2),.003)
for i in range(6): xx=SX0+(SX1-SX0)*i/5; box(F,'fenetre',(xx-.013,SY0,HT-.03),(xx+.013,SY1,HT),.003)
for yy in (SY0,(SY0+SY1)/2,SY1): box(F,'fenetre',(SX0,yy-.016,HT-.035),(SX1,yy+.016,HT+.005),.003)
for a,b in (((SX0-.05,SY0-.05),(SX1+.05,SY0)),((SX0-.05,SY1),(SX1+.05,SY1+.05)),((SX0-.05,SY0),(SX0,SY1)),((SX1,SY0),(SX1+.05,SY1))): box(F,'fenetre',(*a,H-.012),(*b,H+.02),.003)
# loquet
box(F,'acier',(.16,yw-.05,WZ0+.045+rh*2-.012),(.2,yw-.02,WZ0+.045+rh*2+.012),.003); box(F,'acier',(.17,yw-.06,WZ0+.045+rh*2-.09),(.19,yw-.045,WZ0+.045+rh*2+.005),.004)
# vitres : certaines manquent, une est cassée
gl=bmesh.new(); uvl=gl.loops.layers.uv.new('UVMap'); miss={(1,3),(4,2),(5,0)}; broken={(2,1),(4,3),(0,2)}
for i in range(NC):
    for j in range(NR):
        if (i,j) in miss: continue
        x=WX0+.045+cw*i; z=WZ0+.045+rh*j; cs=[(x,z),(x+cw,z),(x+cw,z+rh),(x,z+rh)]; polys=[cs]
        if (i,j) in broken:
            cx,cz=x+cw*R(.4,.6),z+rh*R(.4,.6); per=[]; n=16
            for k in range(n):
                a=k/n*4; s=int(a); f=a-s; p,q=cs[s],cs[(s+1)%4]; per.append((p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f))
            inn=[((p[0]*(1-u)+cx*u),(p[1]*(1-u)+cz*u)) for p in per for u in [R(.12,.62)]]
            polys=[[per[k],per[(k+1)%n],inn[(k+1)%n],inn[k]] for k in range(n)]
        for P in polys:
            f=gl.faces.new([gl.verts.new((p[0],yw,p[1])) for p in P])
            for l,p in zip(f.loops,P): l[uvl].uv=((p[0]-WX0)/1.6+(i*7%5)*.13,(p[1]-WZ0)/1.6+(j*3%4)*.21)
me=bpy.data.meshes.new('glass'); gl.to_mesh(me); gl.free(); glass=bpy.data.objects.new('glass',me); S.collection.objects.link(glass)
# poutre en I au plafond + tuyaux
for z0,z1,w in ((H-.20,H-.185,.075),(H-.015,H,.075),(H-.19,H-.01,.006)): box(F,'fenetre',(X0,.35-w,z0),(X1,.35+w,z1),.003)
for x in (-1.6,-.4,.8,1.9): 
    for s in (-1,1): cyl(F,'acier',(x,.35+s*.045,H-.215),(x,.35+s*.045,H-.198),.011,6)
pipe(F,'tole',[(X0+.13,Y1-.14,0),(X0+.13,Y1-.14,2.80),(X1,Y1-.14,2.80)],.055,fl=[((X0+.13,Y1-.14,1.45),(0,0,1)),((-1.2,Y1-.14,2.80),(1,0,0)),((1.7,Y1-.14,2.80),(1,0,0))])
pipe(F,'acier',[(X0+.30,Y1-.07,0),(X0+.30,Y1-.07,2.62),(X0+.05,Y1-.07,2.62),(X0+.05,Y0,2.62)],.024)
pipe(F,'fenetre',[(X1-.05,Y1-.30,H),(X1-.05,Y1-.30,1.95)],.012); pipe(F,'fenetre',[(X1-.05,Y1-.36,H),(X1-.05,Y1-.36,.0)],.016)
for z in (.5,1.3,2.1): box(F,'acier',(X1-.075,Y1-.40,z),(X1,Y1-.26,z+.025),.003)
for z in (.35,1.9): box(F,'acier',(X0+.05,Y1-.085,z),(X0+.36,Y1,z+.03),.003)
# plinthes
for a,b in (((X0,Y1-.018,0),(X1,Y1,.11)),((X0,Y0,0),(X0+.018,Y1,.11)),((X1-.018,Y0,0),(X1,Y1,.11)),((X0,Y0,0),(-.62,Y0+.018,.11)),((.62,Y0,0),(X1,Y0+.018,.11))): box(F,'gravat',a,b,.004,.5)
# porte blindée du fond
D='door'; y=Y0
for a,b in (((-.62,y,0),(-.48,y+.10,2.22)),((.48,y,0),(.62,y+.10,2.22)),((-.62,y,2.08),(.62,y+.10,2.22))): box(D,'acier',a,b,.008)
box(D,'porte',(-.48,y,.01),(.48,y+.05,2.08),.006)
for z0,z1 in ((.10,.62),(.72,1.32),(1.42,1.98)):
    for a,b in (((-.42,z0),(.42,z0+.05)),((-.42,z1-.05),(.42,z1)),((-.42,z0),(-.37,z1)),((.37,z0),(.42,z1))): box(D,'porte',(a[0],y+.045,a[1]),(b[0],y+.066,b[1]),.005)
    for sx in (-.395,.395):
        for k in range(5): zz=z0+.03+(z1-z0-.06)*k/4; cyl(D,'acier',(sx,y+.064,zz),(sx,y+.071,zz),.009,10,.002)
for z in (.35,1.05,1.75): cyl(D,'acier',(-.50,y+.085,z-.09),(-.50,y+.085,z+.09),.022,14,.003); box(D,'acier',(-.50,y+.06,z-.05),(-.28,y+.078,z+.05),.004)
cyl(D,'acier',(.20,y+.05,1.02),(.20,y+.15,1.02),.022,14,.003)
bpy.ops.mesh.primitive_torus_add(major_radius=.13,minor_radius=.013,major_segments=36,minor_segments=10,location=(.20,y+.14,1.02),rotation=(pi/2,0,0)); o=bpy.context.object; bpy.ops.object.transform_apply(); reg(o,D,'acier')
for k in range(3): a=k*pi/3+.3; cyl(D,'acier',(.20-math.cos(a)*.13,y+.14,1.02-math.sin(a)*.13),(.20+math.cos(a)*.13,y+.14,1.02+math.sin(a)*.13),.008,10)
# panneau à outils (mur de droite)
PB=(X1-.03,.15,1.25,1.15,2.05) # x, y0,y1,z0,z1
box(F,'tole',(PB[0],PB[1],PB[3]),(PB[0]+.012,PB[2],PB[4]),.003)
for a,b in (((PB[1],PB[3]),(PB[2],PB[3]+.025)),((PB[1],PB[4]-.025),(PB[2],PB[4])),((PB[1],PB[3]),(PB[1]+.025,PB[4])),((PB[2]-.025,PB[3]),(PB[2],PB[4]))): box(F,'tole',(PB[0]-.018,a[0],a[1]),(PB[0]+.014,b[0],b[1]),.003)
for yy in (.27,.45,.62,.80,.97,1.12):
    for zz in (1.88,1.55): cyl(F,'acier',(PB[0],yy,zz),(PB[0]-.05,yy,zz+.006),.0032,8)

# ================== L'ÉTABLI ==================
B='bench'; BX0,BX1,BF,BB=-1.06,1.30,1.43,2.15; TOPZ=.90
ys=BF-.035; n=5; pw=(BB+.0-ys)/n
for i in range(n):
    dz=R(-.0015,.0015); ex=R(-.012,.012)
    box(B,'bois',(BX0-.035+ex,ys+i*pw+.0015,TOPZ-.058+dz),(BX1+.035+ex*.5,ys+(i+1)*pw-.0015,TOPZ+dz),.005,1.7,3)
box(B,'acier',(BX0-.01,BF-.012,TOPZ-.075),(BX1+.01,BF+.03,TOPZ-.058),.003); box(B,'acier',(BX0,BB-.04,TOPZ-.075),(BX1,BB,TOPZ-.058),.003,.3)
for x in (BX0+.09,.12,BX1-.09):
    for i in (0,n-1): p=(x,ys+(i+.5)*pw,TOPZ+.0005); cyl(B,'acier',p,(p[0],p[1],p[2]+.004),.011,14,.0016,1.6)
PW=.62; Z0,Z1=.075,TOPZ-.075; T=.012
cols={'L':(BX0,BX0+PW),'R':(BX1-PW,BX1)}
hs={'L':[.13,.14,.20,.24],'R':[.13,.16,.16,.26]}
for c,(a,b) in cols.items():
    box(B,'tole',(a,BF+.006,Z0),(a+T,BB,Z1),.002); box(B,'tole',(b-T,BF+.006,Z0),(b,BB,Z1),.002)
    box(B,'tole',(a,BB-.006,Z0),(b,BB,Z1),.001,.4); box(B,'tole',(a,BF+.006,Z0),(b,BB,Z0+.012),.002,.6)
    # socle et pieds
    box(B,'acier',(a+.02,BF+.05,.0),(b-.02,BB-.03,Z0),.004,.7)
    # panneau latéral embouti
    for sx,dd in ((a,-1),(b,1)):
        for u,v in (((BF+.05,Z0+.06),(BF+.075,Z1-.06)),((BB-.075,Z0+.06),(BB-.05,Z1-.06)),((BF+.05,Z0+.06),(BB-.05,Z0+.085)),((BF+.05,Z1-.085),(BB-.05,Z1-.06))): box(B,'tole',(min(sx,sx+dd*.005),u[0],u[1]),(max(sx,sx+dd*.005),v[0],v[1]),.002)
        for yy in (BF+.03,BB-.03):
            for zz in (Z0+.03,Z1-.03): cyl(B,'acier',(sx,yy,zz),(sx+dd*.004,yy,zz),.006,10,.0015)
cz0=Z1-.135; xa,xb=cols['L'][1],cols['R'][0]; xm=(xa+xb)/2
box(B,'tole',(xa,BF+.006,cz0-.012),(xb,BB,cz0),.002); box(B,'tole',(xm-T/2,BF+.006,cz0),(xm+T/2,BB,Z1),.002); box(B,'tole',(xa,BB-.012,.35),(xb,BB,Z1),.002,.8)
for k in (0,1): # équerres
    x=(xa+.001,xb-.013)[k]; box(B,'acier',(x,BF+.03,cz0-.07),(x+.012,BF+.10,cz0-.012),.003)
DR=[]
labels=dict(L0='CLÉS',L1='MESURE',L2='APPAREILS',L3='VEILLE 12',R0='PERSO',R1='CARTES',R2='PINCES',R3='LAMPES',C0='NOTES',C1='SONS')
def drawer(id,x0,x1,z0,z1):
    g='D_'+id; k=.004; x0+=k;x1-=k;z0+=k;z1-=k; w=x1-x0; h=z1-z0; yf=BF-.014
    # façade emboutie
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts: v.co=Vector(((x0+x1)/2+v.co.x*w,BF-.004+v.co.y*.020,(z0+z1)/2+v.co.z*h))
    ff=min(bm.faces,key=lambda f:f.calc_center_median().y)
    bmesh.ops.inset_region(bm,faces=[ff],thickness=.016,depth=0); bmesh.ops.inset_region(bm,faces=[ff],thickness=.005,depth=-.0045)
    bevel(bm,.0022,2,.35); o=reg(obj(bm),g,'tole',2.)
    # caisse
    dy1=BF+.60; hh=max(.07,h*.72); t=.003; a,b=x0+.014,x1-.014; z=z0+.008
    box(g,'acier',(a,BF,z),(b,dy1,z+t),.0008,1.); box(g,'tole',(a,BF,z),(a+t,dy1,z+hh),.0012); box(g,'tole',(b-t,BF,z),(b,dy1,z+hh),.0012); box(g,'tole',(a,dy1-t,z),(b,dy1,z+hh),.0012)
    for q in (a-.001,b-.004): box(g,'acier',(q,BF+.002,z+hh-.004),(q+.005,dy1,z+hh+.001),.0018)
    for q in (a-.008,b+.001): box(g,'acier',(q,BF+.02,z+hh*.45),(q+.007,dy1-.02,z+hh*.45+.018),.002,.5)
    # poignée coquille
    cx=(x0+x1)/2; cz=z0+h*.40 if h>.15 else z0+h*.42; HW,rr=.056,.024; yp=yf+.0045
    bm=bmesh.new(); rows=[]; ns=8
    xs=[-1,-.97,-.88,-.7,.7,.88,.97,1]
    for i in range(ns+1):
        an=i/ns*pi*.56; rows.append([bm.verts.new((cx+HW*u,yp-(math.sin(an)*rr)*(max(0,1-abs(u)**9)**.45),cz+rr*(math.cos(an)-.35)*1.05*(1 if abs(u)<1 else .92))) for u in xs])
    for i in range(ns):
        for j in range(len(xs)-1): bm.faces.new((rows[i][j],rows[i][j+1],rows[i+1][j+1],rows[i+1][j]))
    bmesh.ops.solidify(bm,geom=bm.faces[:],thickness=.0018); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0001); reg(obj(bm),g,'acier',2.2)
    for s in (-1,1): box(g,'acier',(cx+s*(HW+.007)-.010,yp-.0022,cz-.004),(cx+s*(HW+.007)+.010,yp,cz+.020),.001,2.); screw(g,(cx+s*(HW+.008),yp-.0022,cz+.008))
    # porte-étiquette
    lz=z1-.036 if h>.15 else z1-.031; lw=.046; lh=.0125
    box(g,'papier',(cx-lw,yp-.0008,lz-lh),(cx+lw,yp,lz+lh),0,2.6)
    for p,q in (((-lw-.004,-lh-.004),(lw+.004,-lh)),((-lw-.004,lh),(lw+.004,lh+.003)),((-lw-.004,-lh),(-lw,lh)),((lw,-lh),(lw+.004,lh))): box(g,'acier',(cx+p[0],yp-.0026,lz+p[1]),(cx+q[0],yp,lz+q[1]),.0007,2.2)
    text(g,labels[id],(cx,yp-.0012,lz-.0005),.0155 if len(labels[id])<8 else .013)
    for sx in (x0+.007,x1-.007):
        for sz in (z0+.008,z1-.008): screw(g,(sx,yf,sz),r=.0032)
    if id[0]!='C': cyl(g,'acier',(x1-.045,yp,z1-.032),(x1-.045,yp-.004,z1-.032),.008,16,.001,2.); box(g,'encre',(x1-.0458,yp-.0045,z1-.036),(x1-.0442,yp-.0038,z1-.028),0,2)
    DR.append(dict(id=id,x0=x0,x1=x1,z0=z0,z1=z1,floor=z+t,open=.44 if id!='C1' else .40))
for c,(a,b) in cols.items():
    z=Z1-.004; tot=sum(hs[c]); sc=(Z1-Z0-.02)/tot
    for i,h in enumerate(hs[c]): h*=sc; drawer(f'{c}{i}',a+T,b-T,z-h,z); z-=h
drawer('C0',xa,xm-T/2,cz0,Z1-.004); drawer('C1',xm+T/2,xb,cz0,Z1-.004)

# ---- gravats, éclats, papiers
def chunk(p,s,mat='gravat',g='debris'):
    bm=bmesh.new(); 
    for _ in range(11): bm.verts.new(Vector((R(-1,1),R(-1,1),R(-.62,.62)))*s)
    r=bmesh.ops.convex_hull(bm,input=bm.verts); bmesh.ops.delete(bm,geom=[e for e in r['geom_interior'] if isinstance(e,bmesh.types.BMVert)],context='VERTS')
    zmin=min(v.co.z for v in bm.verts); bmesh.ops.transform(bm,matrix=Matrix.Translation(Vector(p)-Vector((0,0,zmin+s*.12))),verts=bm.verts); return reg(obj(bm),g,mat,1,False)
def free(x,y): return not (BX0-.05<x<BX1+.05 and y>BF-.02 and not(xa+.03<x<xb-.03))
k=0
while k<230:
    side=random.random(); u=abs(random.gauss(0,.30))
    if side<.35: x,y=X0+.03+u,R(Y0,Y1)
    elif side<.6: x,y=X1-.03-u,R(Y0,Y1)
    elif side<.82: x,y=R(X0,X1),Y1-.03-u*1.6
    else: x,y=R(X0,X1),R(Y0,Y1)
    if not(X0<x<X1 and Y0+.1<y<Y1) or not free(x,y): continue
    s=min(.05,.006+random.expovariate(1/.0095)); chunk((x,y,0),s); k+=1
for _ in range(16): chunk((X0+abs(random.gauss(0,.16))+.05,R(-.2,.6) if random.random()<.3 else Y1-.35-abs(random.gauss(0,.25)),0),R(.03,.075))
for _ in range(34): chunk((R(BX0,BX1),R(1.75,2.13),TOPZ),R(.002,.007))
for _ in range(26): chunk((R(WX0,WX1),Y1+R(-.05,.14),WZ0),R(.003,.012))
for _ in range(60): # éclats de carreaux
    x,y=R(X0+.1,X1-.1),R(Y0+.2,1.3); s=R(.012,.035)
    box('debris','gravat',(x-s,y-s*R(.4,1),0),(x+s,y+s*R(.4,1),.006),.0015,1,1,(R(-.12,.12),R(-.12,.12),R(0,6)))
def sheet(p,rot,w=.105,h=.148,curl=.01,g='debris'):
    bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=7,y_segments=7,size=1); a,b=R(0,6),R(1.2,2.4)
    for v in bm.verts:
        x,y=v.co.x,v.co.y; v.co=Vector((x*w,y*h,curl*(max(0,x*math.cos(a)+y*math.sin(a))**2+.25*math.sin(b*x*3+a)+.25)))
    bmesh.ops.transform(bm,matrix=Matrix.Translation(p)@Euler((0,0,rot)).to_matrix().to_4x4(),verts=bm.verts); return reg(obj(bm),g,'papier',1)
for _ in range(9): sheet((R(-1.7,1.6),R(-1.3,1.2),.003),R(0,6),curl=R(.008,.03))
sheet((.36,1.66,TOPZ+.002),.3); sheet((.43,1.72,TOPZ+.004),-.5,curl=.018)

# ================== OBJETS CC0 ==================
def noorange(mat):
    pass
def load(m,parts=None):
    before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.abspath(f'../ph/m/{m}/{m}.gltf')); new=[o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update(); keep=[]
    for o in new:
        if o.type=='MESH' and o.material_slots and (parts is None or any(o.name.startswith(p) for p in parts)): 
            o.data=o.data.copy(); o.data.transform(o.matrix_world); keep.append(o)
    for o in new:
        if o not in keep: bpy.data.objects.remove(o)
    for o in keep: o.parent=None; o.matrix_world=Matrix.Identity(4)
    c=bpy.context; bpy.ops.object.select_all(action='DESELECT')
    for o in keep: o.select_set(True)
    c.view_layer.objects.active=keep[0]
    if len(keep)>1: bpy.ops.object.join()
    o=c.view_layer.objects.active; o.name=m; return o
CACHE={}
def put(m,p,rot=(0,0,0),s=1.,kind='prop',parts=None,name=None,center=False,drawer=None,item=None):
    key=(m,tuple(parts or ())); 
    if key not in CACHE:
        o=load(m,parts)
        if parts or center:
            c=sum((Vector(b) for b in o.bound_box),Vector())/8; zz=min(b[2] for b in o.bound_box); o.data.transform(Matrix.Translation((-c.x,-c.y,-c.z if center else -zz)))
        if m=='shrub_04' or m=='cardboard_box_01' or m=='power_box_01':
            md=o.modifiers.new('d','DECIMATE'); md.ratio=.3 if m!='shrub_04' else .45; bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='d')
        CACHE[key]=o.data; bpy.data.objects.remove(o)
    o=bpy.data.objects.new(name or m,CACHE[key].copy()); S.collection.objects.link(o)
    o.data.transform(Matrix.Translation(p)@Euler(rot).to_matrix().to_4x4()@Matrix.Scale(s,4)); o.data.update()
    o['kind']=kind
    if drawer: o['drawer']=drawer
    if item: o['item']=item
    # poser au contact
    return o
def rest(o,z):  # pose l'objet pour que son point bas touche z
    m=min(v.co.z for v in o.data.vertices); o.data.transform(Matrix.Translation((0,0,z-m+.0005))); return o
T0=TOPZ
rest(put('bench_vice_01',(-.86,1.545,T0),(0,0,.0)),T0)
rest(put('metal_toolbox',(.98,1.80,T0),(0,0,-.32)),T0)
rest(put('vintage_spacecraft_instrument',(-.33,1.90,T0),(0,0,.16),1.12),T0)
rest(put('oil_tin',(.52,2.00,T0),(0,0,.5)),T0); rest(put('can_rusted',(.67,1.93,T0),(0,0,2.),.8),T0)
put('hanging_industrial_lamp',(1.45,.35,H-.17),(0,0,.4),.72)
rest(put('wooden_stool_01',(.28,1.18,0),(0,0,.5),1.12),0)
rest(put('worn_metal_rack',(-1.97,.35,0),(0,0,pi/2),1.),0)
rest(put('power_box_01',(X0+.055,-1.15,1.5),(0,0,pi/2),1.2),1.2)
rest(put('old_military_crate',(1.88,-1.25,0),(0,0,pi/2+.08),1.,parts=['old_military_crate_a','old_military_crate_cloth_a','old_military_crate_latch_a','old_military_crate_lid_a','old_military_crate_loop_a']),0)
rest(put('cardboard_box_01',(1.86,.62,0),(0,0,-.35),1.),0); rest(put('cardboard_box_01',(-1.95,.15,.0),(0,0,1.5),.9,name='carton2'),.50)
rest(put('metal_jerrycan_green',(1.93,1.18,0),(0,0,1.9),1.),0)
# étagère : relevé des plateaux
rack=[o for o in bpy.data.objects if o.name.startswith('worn_metal_rack')][0]
from collections import Counter
zc=Counter(round(p.center.z,2) for p in rack.data.polygons if p.normal.z>.95 and p.area>.02); print('PLATEAUX',sorted(zc.items()))
# outils accrochés
rest(put('rusted_hacksaw',(X1-.055,.52,1.8),(0,pi/2,0)and(pi/2,0,pi/2),1.),1.76)
put('wooden_hammer_01',(X1-.055,.97,1.74),(0,0,pi/2)); put('combination_wrench',(X1-.045,1.12,1.44),(pi/2,0,pi/2),1.)
for a in (('oil_tin',(-2.02,.62),(0,0,1.),1.,3),('can_rusted',(-1.9,.70),(0,0,.3),.85,3),('can_rusted',(-2.05,.05),(0,0,3.),.8,2),('modified_thermos',(-1.93,-.02),(0,0,1.),1.,3),('metal_jerrycan_green',(-1.98,.60),(0,0,1.7),.8,2),('old_gas_mask',(0,0),(0,0,0),1.,9)):
    if a[4]==9: continue
    lv=sorted(z for z,c in zc.items()); lv=[z for i,z in enumerate(lv) if i==len(lv)-1 or lv[i+1]-z>.1]; z=lv[a[4]-1] if a[4]<=len(lv) else lv[-1]
    rest(put(a[0],(*a[1],0),a[2],a[3],name='eta_'+a[0]),z)
rest(put('cardboard_box_01',(-1.98,.45,0),(0,0,1.45),.85,name='carton3'),lv[-1])
# ---- plantes
for _ in range(7): put('periwinkle_plant',(random.choice([R(SX0,SX0+.3),R(SX1-.2,SX1)]),R(SY0,SY1),HT-.02),(pi+R(-.4,.4),R(-.4,.4),R(0,6)),R(1.,1.9),kind='plant',parts=[f'periwinkle_plant_0{random.choice([2,3,4])}'],name='ivyS')
fe=['fern_02_b'];put('fern_02',(-1.55,1.93,0),(0,0,.4),.8,kind='plant',parts=['fern_02_b']); put('fern_02',(2.02,1.92,0),(0,0,2.),.62,kind='plant',parts=['fern_02_c'],name='fern2'); put('fern_02',(1.95,-.35,0),(0,0,4.),.55,kind='plant',parts=['fern_02_a'],name='fern3')
for i in range(5): put('weed_plant_02',(R(WX0+.15,WX1-.15),Y1+R(-.03,.10),WZ0),(0,0,R(0,6)),R(.8,1.25),kind='plant',parts=['weed_plant_02_'+'abcde'[i]],name=f'weed{i}')
# lierre qui entre par les carreaux cassés et retombe
def ivy(p,rot,s,k): put('periwinkle_plant',p,rot,s,kind='plant',parts=[f'periwinkle_plant_0{k}'],name='ivy')
xc=lambda i,f=.5: WX0+.045+cw*(i+f); zr=lambda j,f=.5: WZ0+.045+rh*(j+f)
for (i,j) in ((1,3),(5,0)):
    for _ in range(4): ivy((xc(i,R(.15,.85)),Y1+R(-.02,.16),zr(j,R(.1,.6))),(R(1.7,2.7),R(-.3,.3),R(-.5,.5)),R(.9,1.5),random.choice([2,3,4]))
for _ in range(11): x=random.choice([R(WX0-.05,WX0+.35),R(WX1-.3,WX1)]); ivy((x,Y1+R(-.03,.1),WZ1-R(-.03,.12)),(pi+R(-.35,.35),R(-.35,.35),R(0,6)),R(.8,1.7),random.choice([2,3,4,5]))
# dehors : branches qui font danser l'ombre
for _ in range(7): put('shrub_04',(random.choice([R(WX0-.9,WX0+.5),R(WX1-.45,WX1+.6),R(WX0,WX1)]),Y1+R(.8,1.8),R(.35,1.05)),(R(-.35,.35),R(-.35,.35),R(0,6)),R(3.2,5.5),kind='outside',name='branche')
# ================== À RAMASSER ==================
def dr(id): return next(d for d in DR if d['id']==id)
def item(m,id,fx,fy,rot,it,s=1.,parts=None,dz=0):
    if id: d=dr(id); p=(d['x0']+(d['x1']-d['x0'])*fx,BF+.03+.54*fy,0); z=d['floor']
    else: p=(fx,fy,0); z=TOPZ
    return rest(put(m,p,rot,s,kind='item',parts=parts,center=True,drawer=id,item=it),z+dz)
item('adjustable_wrench','L0',.30,.42,(pi/2,0,1.2),'cle_molette'); item('screwdriver','L0',.70,.35,(pi/2,0,.5),'tournevis'); item('combination_wrench','L0',.62,.75,(0,0,1.9),'cle_plate')
item('measuring_tape_01','L1',.28,.35,(0,0,.6),'metre'); item('medical_tape','L1',.55,.55,(0,0,0),'ruban',1.3); item('lightbulb_01','L1',.76,.35,(pi/2,0,1.),'ampoule')
item('retro_multimeter','L2',.42,.50,(-pi/2,0,.35),'multimetre',parts=['retro_multimeter_buttons','retro_multimeter_dial','retro_multimeter_handle','retro_multimeter_knob','retro_multimeter_LOD0','retro_multimeter_needle'])
item('modified_thermos','L3',.66,.45,(pi/2,0,1.25),'thermos'); item('binder_notebook','L3',.27,.42,(0,0,.25),'carnet',parts=['binder_notebook_closed'])
item('pocket_watch','R0',.33,.34,(-pi/2,0,.5),'montre',1.15); item('vintage_lighter','R0',.66,.42,(-pi/2,0,-.6),'briquet',1.1)
item('circuit_board','R1',.50,.46,(0,0,.12),'carte',.9)
item('pliers','R2',.42,.38,(pi/2,0,1.),'pinces')
item('vintage_flashlight','R3',.32,.45,(0,0,.4),'lampe')
item('portable_cassette_player','C1',.5,.40,(-pi/2,0,.2),'baladeur',parts=['portable_cassette_player'])
item('small_oil_can_01',None,.10,1.62,(0,0,2.5),'burette'); item('hand_plane_no4',None,.62,1.60,(0,0,.5),'rabot')
o=sheet((0,0,0),0,.074,.105,.006,'NOTE'); PARTS.pop('NOTE'); d=dr('C0'); o.data.transform(Matrix.Translation(((d['x0']+d['x1'])/2,BF+.24,d['floor']+.002))@Euler((0,0,.2)).to_matrix().to_4x4()); o['kind']='item'; o['drawer']='C0'; o['item']='note'; o.name='note'
# ---- réunir par groupe
for g,os_ in PARTS.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in os_: o.select_set(True)
    bpy.context.view_layer.objects.active=os_[0]
    if len(os_)>1: bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active; o.name=g; o['kind']='custom'; bpy.ops.object.shade_auto_smooth(angle=.7) if g not in('floor',) else None
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
json.dump(DR,open('drawers.json','w'))
for o in S.objects:
    if o.type=='MESH': print('#',o.name,o.get('kind'),len(o.data.vertices),sum(len(p.vertices)-2 for p in o.data.polygons))
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('scene.blend'))
