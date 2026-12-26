# Le sac à dos ouvert : une toile à poches cousues, le corps du sac au bout, sangles et boucles. Écrit sac.bin/json et tex/sac_C, sac_N.
import bpy,bmesh,math,os,json,sys,numpy as np
from mathutils import Vector,Matrix,Euler
sys.path.insert(0,'.'); bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; from nodes import G
pi=math.pi
def n2(x,y,f,s): return math.sin(x*f+s+1.7*math.sin(y*f*.7+s*2.1))*math.sin(y*f*1.13+s*3+1.3*math.sin(x*f*.6+s))
P=[(-.73,-.185,.075,.39),(-.73,-.185,-.10,.06),(-.17,.73,.10,.39),(-.17,.30,-.10,.085),(.315,.73,-.10,.085),(-.73,.73,-.39,-.115)]   # x0,x1,y0,y1 (y vers le haut du sac)
def h(x,y):
    q=0
    for a,b,c,d in P:
        if a<x<b and c<y<d: u=min(x-a,b-x,.05)/.05; v=min(y-c,d-y,.05)/.05; q=max(q,.0065*math.sqrt(max(0,1-(1-u)**2))*math.sqrt(max(0,1-(1-v)**2)))
    e=min(.755-abs(x),.425-abs(y)); ourlet=.0035*max(0,1-((e-.009)/.009)**2) if e<.018 else 0
    return .004+q+ourlet+.0022*n2(x,y,9,1.3)+.0012*n2(x,y,23,4.1)+.0006*n2(y,x,51,2.2)
def obj(name,bm,mat,sm=True):
    me=bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); S.collection.objects.link(o); me.materials.append(mat); 
    if sm: me.shade_smooth()
    return o
def mat(nm,rgb,sc,st,seams=False,r=.86):
    g=G(nm); t=g.hsv(g.tex('rough_linen','Diffuse',sc),sa=0,v=1.0); c=g.tint(t,rgb); c=g.scale(c,g.ss(g.noise(5,8,.65),.25,.78,.70,1.18)); c=g.scale(c,g.ss(g.noise(21,5,.6,off=(3,1,2)),.56,.70,1.,.80)); c=g.scale(c,g.ss(g.ao(.05),.15,.95,.32,1.))
    if seams: 
        line=0
        for a,b,cc,d in P:
            for k,(v,lo,hi,w) in enumerate(((g.x,cc,d,a),(g.x,cc,d,b),(g.y,a,b,cc),(g.y,a,b,d))):
                o=g.y if k<2 else g.x; s=(1 if k in(0,2) else -1); m=g.mul(g.ss(g.ma('ABSOLUTE',g.sub(v,w+s*.006)),.0012,.0005),g.mul(g.ma('GREATER_THAN',o,lo+.004),g.ma('LESS_THAN',o,hi-.004))); dash=g.ma('GREATER_THAN',g.ma('FRACT',g.mul(o,110.)),.38); line=g.mx(line,g.mul(m,dash))
        c=g.mix(c,(.52,.56,.50),g.mul(line,.8))
    return g.out(c,r,g.bump(g.tex('rough_linen','Displacement',sc),st))
toile=mat('toile',(.42,.52,.47),.22,.0011,True); sangle=mat('sangle',(.13,.15,.15),.07,.0012); corps=mat('corps',(.33,.42,.39),.22,.0011)
g=G('boucle'); acier=g.out(g.scale((.42,.44,.44),g.ss(g.noise(40,6),.3,.7,.7,1.1)),.38)
W,H=300,170; bm=bmesh.new(); V=[[bm.verts.new((x:=-.755+1.51*i/W,y:=-.425+.85*j/H,h(x,y))) for i in range(W+1)] for j in range(H+1)]
for j in range(H):
    for i in range(W): bm.faces.new((V[j][i],V[j][i+1],V[j+1][i+1],V[j+1][i]))
bd=[V[0][i] for i in range(W+1)]+[V[j][W] for j in range(1,H+1)]+[V[H][i] for i in range(W-1,-1,-1)]+[V[j][0] for j in range(H-1,0,-1)]; dn=[bm.verts.new((v.co.x*1.002,v.co.y*1.002,0)) for v in bd]; n=len(bd)
for i in range(n): bm.faces.new((bd[i],dn[i],dn[(i+1)%n],bd[(i+1)%n]))
obj('toile',bm,toile)
def bloc(name,c,s,m,pw=4.,puff=.0,seg=26,rot=0):   # boîte molle
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=2); bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=seg,use_grid_fill=True)
    for v in bm.verts:
        p=v.co.copy(); r=(abs(p.x)**pw+abs(p.y)**pw+abs(p.z)**pw)**(1/pw); p/=r; q=Vector((p.x*s[0],p.y*s[1],p.z*s[2])); w=n2(q.x*1.3+c[0]*7,q.y*1.3+q.z,13,c[1]*9)*.006+n2(q.x+q.z,q.y,31,2.)*.0022; q+=p.normalized()*w*min(1,min(s)/.04); v.co=q
        v.co=Euler((0,0,rot)).to_matrix()@v.co+Vector(c)
        if v.co.z<0: v.co.z=0
    return obj(name,bm,m)
def ruban(name,pts,w,t=.0022,m=None):
    bm=bmesh.new(); L=[]
    for i,p in enumerate(pts):
        a=Vector(pts[max(0,i-1)]); b=Vector(pts[min(len(pts)-1,i+1)]); d=(b-a).normalized(); up=Vector((0,0,1)); s=d.cross(up).normalized() if abs(d.z)<.98 else Vector((1,0,0)); nn=s.cross(d); p=Vector(p); L.append([bm.verts.new(p+s*w*x/2+nn*z) for x,z in((-1,0),(1,0),(1,t),(-1,t))])
    for a,b in zip(L,L[1:]): [bm.faces.new((a[k],a[(k+1)%4],b[(k+1)%4],b[k])) for k in range(4)]
    bm.faces.new(L[0]); bm.faces.new(L[-1][::-1]); return obj(name,bm,m or sangle,False)
def boucle(x,y,z,w=.036,l=.028,rot=0):
    M=Matrix.Translation((x,y,z))@Euler((0,0,rot)).to_matrix().to_4x4()
    for a,b,sx,sy in ((0,l/2,w,.0035),(0,-l/2,w,.0035),(w/2,0,.0035,l),(-w/2,0,.0035,l),(0,0,w,.0028)):
        bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(sx,sy,.0035),verts=bm.verts); bmesh.ops.bevel(bm,geom=bm.edges[:],offset=.0008,segments=2,affect='EDGES'); bmesh.ops.transform(bm,matrix=M@Matrix.Translation((a,b,0)),verts=bm.verts); obj('b',bm,acier)
bloc('corps',(0,.575,.05),(.31,.15,.085),corps); bloc('poche',(0,.60,.12),(.20,.09,.045),corps,5.); bloc('cg',(-.355,.565,.035),(.075,.11,.055),corps); bloc('cd',(.355,.565,.035),(.075,.11,.055),corps); bloc('rouleau',(0,.735,.05),(.27,.052,.052),sangle,2.6)
for sx in (-1,1):
    ruban('s',[(sx*.13,.43+.30*i/30,.012+.165*math.sin(pi*min(1,(i/30)*1.02))**.45 if 0<i<30 else .012) for i in range(31)],.030); boucle(sx*.13,.475,.137,rot=0)
    ruban('p',[(sx*(.42+.20*math.sin(t*pi)),.70-.36*t,.012+.012*math.sin(t*pi)+(.02 if t<.1 else 0)) for t in [i/40 for i in range(41)]],.052,.007,corps); ruban('q',[(sx*(.762+.012*math.sin(t*5)),.30-.62*t,.0045) for t in [i/20 for i in range(21)]],.022); boucle(sx*.766,.14,.009,.030,.024)
o=S.objects; bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active=S.objects['toile']; bpy.ops.object.join(); o=bpy.context.view_layer.objects.active
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.1,island_margin=.003,scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
S.render.engine='CYCLES'; S.cycles.samples=16; S.render.bake.margin=8; os.makedirs('tex_sac',exist_ok=True); im={}
for k,res in (('C',2048),('N',2048)):
    I=im[k]=bpy.data.images.new('sac_'+k,res,res); I.colorspace_settings.name='sRGB' if k=='C' else 'Non-Color'
    for s in o.material_slots:
        t=s.material.node_tree; q=t.nodes.get('BK') or t.nodes.new('ShaderNodeTexImage'); q.name='BK'; q.image=I; t.nodes.active=q; t.links.new(t.nodes['EC' if k=='C' else 'BSDF'].outputs[0],t.nodes['OUT'].inputs[0])
    bpy.ops.object.bake(type='EMIT' if k=='C' else 'NORMAL'); I.filepath_raw=os.path.abspath(f'tex_sac/{k}.png'); I.file_format='PNG'; I.save()
me=o.data; me.calc_loop_triangles(); n=len(me.loop_triangles); L=np.empty(n*3,'i'); me.loop_triangles.foreach_get('loops',L); vi=np.empty(len(me.loops),'i'); me.loops.foreach_get('vertex_index',vi); A=np.empty(len(me.vertices)*3,'f'); me.vertices.foreach_get('co',A); A=A.reshape(-1,3); N=np.empty(len(me.loops)*3,'f'); me.corner_normals.foreach_get('vector',N); N=N.reshape(-1,3); U=np.empty(len(me.loops)*2,'f'); me.uv_layers[0].data.foreach_get('uv',U); U=U.reshape(-1,2)
X=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1); D=np.concatenate([X(A[vi[L]]),X(N[L]),U[L]],1).round(5).astype('f4'); D,inv=np.unique(D,axis=0,return_inverse=True)
R='../../jeux/le-hub-dort/'; b=D.tobytes()+inv.ravel().astype('u4').tobytes(); open(R+'data/sac.bin','wb').write(b); print('@@',len(D),n,len(b))
from PIL import Image
Image.open('tex_sac/C.png').convert('RGB').save(R+'tex/sac_C.webp',quality=84); Image.open('tex_sac/N.png').convert('RGB').save(R+'tex/sac_N.webp',quality=86); json.dump(dict(n=len(D),i=len(inv.ravel())),open('sac.json','w'))
