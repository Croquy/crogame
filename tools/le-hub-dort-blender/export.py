import bpy,sys,os,json,numpy as np
sys.path.insert(0,'.'); import mat2
from mathutils import Matrix
SC=mat2.SC; LM='lm_'+SC; PX='n_' if SC=='b' else ''; OUT='out_'+SC; os.makedirs(OUT,exist_ok=True)
DR=mat2.load(); O=bpy.data.objects
NEW=None
if os.environ.get('FAUX'):
    class F(dict):
        def __missing__(k,n): return np.full((len(O[n.split('#')[0]].data.vertices),3),.12,'f')
        def __contains__(k,n): return True
    A,B=F(),F()
else: A=np.load(LM+'/vert_sky.npz'); B=np.load(LM+'/vert_sun.npz'); A={k:A[k] for k in A.files}; B={k:B[k] for k in B.files}
labels=dict(L0='CLÉS',L1='MESURE',L2='APPAREILS',L3='VEILLE 12',R0='PERSO',R1='CARTES',R2='PINCES',R3='LAMPES',C0='NOTES',C1='SONS')
buf=bytearray(); meshes=[]; used={}
def pad():
    while len(buf)%4: buf.append(0)
def tris(o,light,nom=None):
    me=o.data; me.calc_loop_triangles(); n=len(me.loop_triangles); L=np.empty(n*3,'i'); me.loop_triangles.foreach_get('loops',L); mi=np.empty(n,'i'); me.loop_triangles.foreach_get('material_index',mi)
    vi=np.empty(len(me.loops),'i'); me.loops.foreach_get('vertex_index',vi); P=np.empty(len(me.vertices)*3,'f'); me.vertices.foreach_get('co',P); P=P.reshape(-1,3)
    N=np.empty(len(me.loops)*3,'f'); me.corner_normals.foreach_get('vector',N); N=N.reshape(-1,3); U=np.zeros(len(me.loops)*2,'f')
    if me.uv_layers: (me.uv_layers.get('UVMap') or me.uv_layers[0]).data.foreach_get('uv',U)
    U=U.reshape(-1,2); S=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1)
    li=(NEW if NEW is not None else A[nom or o.name]+B[nom or o.name])[vi[L]] if light else np.zeros((n*3,3),'f'); return S(P[vi[L]]),S(N[L]),U[L],li,mi
def emit(P,N,U,Li,light,**meta):
    Ls=Li if isinstance(Li,list) else [Li]
    q=np.round(N*127).clip(-127,127).astype('i1'); key=np.concatenate([np.round(P*1e5).astype('i4').view('u1').reshape(len(P),-1),q.view('u1').reshape(len(P),-1),np.round(U*65536).astype('i4').view('u1').reshape(len(P),-1)],1)
    key=np.ascontiguousarray(key).view(np.dtype((np.void,key.shape[1]))).ravel(); _,ix,inv=np.unique(key,return_index=True,return_inverse=True); n=len(ix); pad(); vo=len(buf)
    def w(a): buf.extend(np.ascontiguousarray(a).tobytes()); pad()
    w(P[ix].astype('f4')); w(np.c_[q[ix],np.zeros(n,'i1')].astype('i1')); w(U[ix].astype('f4'))
    if light:
        for l in Ls: w(np.c_[l[ix].clip(0,60),np.ones(n)].astype('f2'))
    io=len(buf); big=n>65535; w(inv.ravel().astype('u4' if big else 'u2')); meshes.append(dict(meta,light=len(Ls) if light else 0,buf=[vo,n,io,len(inv),int(big)]))
merge={}
def texname(m):
    if m is None or not m.use_nodes: return None
    for n in m.node_tree.nodes:
        if n.type=='TEX_IMAGE' and n.image and 'diff' in n.image.filepath: return n.image.filepath
    return None
for o in list(O):
    if o.type!='MESH' or o.name in('drawers',) : continue
    k=o.get('kind')
    if o.name=='glass': P,N,U,_,mi=tris(o,False); emit(P,N,U,None,False,kind='glass',name='glass'); continue
    if k=='custom': P,N,U,_,mi=tris(o,False); emit(P,N,U,None,False,kind='custom',name=o.name,tex=PX+o.name,lm=o.name); continue
    if k=='drawer': P,N,U,_,mi=tris(o,False); emit(P,N,U,None,False,kind='drawer',name=o.name,tex=PX+'drawers',drawer=o['drawer'],label=labels[o['drawer']]); continue
    if not k: print('??',o.name); continue
    nt=sum(len(p.vertices)-2 for p in o.data.polygons); ra={'plant':.42,'outside':.40}.get(k,1); ra=.55 if o.name.startswith(('cardboard','carton','power_box')) else ra
    if ra<1 and nt>1500:
        from scipy.spatial import cKDTree
        co=lambda: np.array([v.co for v in o.data.vertices]); a=co(); lt=(A[o.name]+B[o.name]); md=o.modifiers.new('d','DECIMATE'); md.ratio=ra; bpy.context.view_layer.objects.active=o; o.hide_set(False); bpy.ops.object.modifier_apply(modifier='d'); NEW=lt[cKDTree(a).query(co())[1]]
    else: NEW=None
    if k=='item':
        mat=bool(o.get('mat')); nm=[] if SC=='b' else [o.name]
        if not mat: nm.append(o.name+'#t')
        if nm[-1] not in A: print('?? sans lumière',o.name); continue
        P,N,U,_,mi=tris(o,True,nm[0]); LL=[tris(o,True,n)[3] for n in nm]
    else: P,N,U,Li,mi=tris(o,True)
    for i,s in enumerate(o.material_slots):
        m=np.repeat(mi==i,3)
        if not m.any(): continue
        gls='glass' in s.material.name; f=texname(s.material); t='papier'
        if f and not gls: t=os.path.basename(f).replace('_diff_1k.jpg',''); used[t]=(bpy.path.abspath(f),k)
        if k=='item':
            c=(P.min(0)+P.max(0))/2; st=None
            if SC=='a':
                M=Matrix([o['M'][i*4:i*4+4] for i in range(4)]); X=Matrix(((1,0,0),(0,0,1),(0,-1,0))); Q=(X@M.to_3x3()@X.transposed()).to_quaternion(); q0=M@__import__('mathutils').Vector((c[0],-c[2],c[1])); q0=X@q0; st=dict(p=[round(x,5) for x in q0],q=[round(x,6) for x in (Q.x,Q.y,Q.z,Q.w)],dr=o.get('sd') or '',plat=bool(o.get('flat',1)))
            emit(P[m]-c,N[m],U[m],[l[m] for l in LL],True,kind='item',name=o.name,item=o['item'],drawer=o.get('drawer') or '',glass=gls,tex=t,center=[round(float(x),5) for x in c],start=st)
        else: merge.setdefault((k,t,gls),[]).append((P[m],N[m],U[m],Li[m]))
for (k,t,g),L in merge.items(): emit(*[np.concatenate([l[i] for l in L]) for i in range(4)],True,kind=k,name=t,tex=t,glass=g)
open(OUT+'/scene.bin','wb').write(buf); json.dump(dict(meshes=meshes,drawers=list(DR.values()),lightmaps=[g for g in ['floor','bench','wallA','wallB','frame','door','debris','drawersC','drawersO'] if (g in O or g.startswith('drawers')) ],bytes=0),open(OUT+'/scene.json','w'),ensure_ascii=False); json.dump(used,open(f'used_{SC}.json','w'))
print('##',len(buf)/1e6,'Mo',len(meshes),'maillages',sum(m['buf'][3] for m in meshes)//3,'triangles')
