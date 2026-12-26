# Écrit data/reserve, data/reserve/neuf, data/sas ; ouvre le mur du fond et détache la porte de la première pièce.  Usage : python3 r_export.py [faux]
import sys,os,json,shutil,re,numpy as np
from PIL import Image
sys.path.insert(0,'.'); FAUX='faux' in sys.argv; R=os.environ.get('SORTIE','../../jeux/le-hub-dort/'); TX=R+'tex/'
src=open('export.py').read(); code=src[src.index('def pad():'):src.index('merge={}')]+src[src.index('def texname'):src.index('for o in list(O):\n    if o.type')]
import bpy; from mathutils import Matrix
bpy.ops.wm.open_mainfile(filepath='res.blend'); O=bpy.data.objects; J=json.load(open('res.json')); used={}; NEW=None
S3=lambda v:[round(float(v[0]),5),round(float(v[2]),5),round(float(-v[1]),5)]
def lumiere(et): return np.load(f'lm_r/{et}_vert.npz') if not FAUX else None
class Vert:
    def __init__(s,et): s.z=None if FAUX else dict(np.load(f'lm_r/{et}_vert.npz'))
    def __getitem__(s,n): return s.z[n] if s.z else np.full((len(O[n].data.vertices),3),.05,'f')
class Zero:
    def __getitem__(s,n): return 0.
buf=bytearray(); meshes=[]; exec(code); B=Zero()
def mats(o,P,N,U,Li,mi,**k):
    for i,s in enumerate(o.material_slots):
        m=np.repeat(mi==i,3)
        if not m.any(): continue
        nm=s.material.name; gls='glass' in nm; f=texname(s.material); t='papier'
        if f and not gls: t=re.sub(r'_diff_1k\.jpg$','',os.path.basename(f)); used[t]=(bpy.path.abspath(f),k['kind'])
        yield m,gls,t
def scene(et,dest,lieu):
    global buf,meshes,A,NEW
    buf=bytearray(); meshes=[]; A=Vert('a' if lieu=='sas' else et); merge={}; px='n_' if et=='b' else ''
    for o in list(O):
        k=o.get('kind'); 
        if o.type!='MESH' or not k or o.get('lieu')!=lieu: continue
        if et=='b' and k in('demonte','item'): continue
        if k=='custom':
            me=o.data; me.calc_loop_triangles(); pt=np.empty(len(me.loop_triangles),'i'); me.loop_triangles.foreach_get('polygon_index',pt); b=np.zeros(len(me.polygons),'i'); me.attributes['bout'].data.foreach_get('value',b); b=np.repeat(b[pt],3); P,N,U,_,mi=tris(o,False)
            for v in np.unique(b): m=b==v; emit(P[m],N[m],U[m],None,False,kind='battant' if v else 'custom',name=o.name+(str(v) if v else ''),tex=px+o.name,lm=o.name,porte=int(v) if lieu=='sas' else 2)
            continue
        P,N,U,Li,mi=tris(o,True)
        for m,gls,t in mats(o,P,N,U,Li,mi,kind=k):
            if k=='prop': merge.setdefault((t,gls),[]).append((P[m],N[m],U[m],Li[m])); continue
            if k=='ouvre': emit(P[m],N[m],U[m],Li[m],True,kind='ouvre',name=o.name,id=o['id'],tex=t,glass=gls); continue
            c=(P.min(0)+P.max(0))/2; q=[round(float(x),5) for x in c]
            emit(P[m]-c,N[m],U[m],Li[m],True,kind=k,name=o.name,item=o.get('item') or o['id'],drawer='',glass=gls,tex=t,center=q,start=dict(p=q,q=[0,0,0,1],dr=o.get('drawer') or '',plat=True))
    for (t,g),L in merge.items(): emit(*[np.concatenate([l[i] for l in L]) for i in range(4)],True,kind='prop',name=t,tex=t,glass=g)
    ouv=[]
    if lieu=='reserve':
        for d in J['ouvrants']:
            a,b=S3(d['lo']),S3(d['hi']); e=dict(id=d['id'],type=d['type'],min=[a[0],a[1],b[2]],max=[b[0],b[1],a[2]])
            if d['type']=='tire': e.update(dir=[d['dir'][0],-d['dir'][1]],open=d['open'])
            else: e.update(pivot=[d['pivot'][0],-d['pivot'][1]],angle=d['angle'])
            ouv.append(e)
    lms=['mur2','sol2','fixe2','porte2'] if lieu=='reserve' else ['sas']; return ouv,lms
def debruite(et,g):
    import oidn; from scipy.ndimage import distance_transform_edt as D
    if FAUX: return np.full((64,64,3),.05,'f4')
    a=np.load(f'lm_r/{et}_{g}.npy'); mk=a[...,3]>.5; mk&=(a[...,:3].max(2)>1e-4)|(et=='a' and g!='sas'); ix=D(~mk,return_distances=False,return_indices=True); c=np.ascontiguousarray(np.nan_to_num(a[...,:3])[ix[0],ix[1]].astype('f4')); out=np.zeros_like(c); dev=oidn.NewDevice(); oidn.CommitDevice(dev); f=oidn.NewFilter(dev,'RTLightmap')
    for n,x in (('color',c),('output',out)): oidn.SetSharedFilterImage(f,n,x,oidn.FORMAT_FLOAT3,x.shape[1],x.shape[0])
    oidn.CommitFilter(f); oidn.ExecuteFilter(f); oidn.ReleaseFilter(f); return np.maximum(out[ix[0],ix[1]],0)
import cv2
def range_(dest,ouv,lms,et,sac=None):
    d=R+dest; os.makedirs(d,exist_ok=True); L=bytearray(); ix={}
    for n in lms+['pano']:
        f='/tmp/_l.hdr'
        if n=='pano': 
            if FAUX: cv2.imwrite(f,np.full((64,128,3),.05,'f4'))
            else: shutil.copy(f'lm_r/{"sas" if "sas" in lms else et}_pano.hdr',f)
        else: cv2.imwrite(f,debruite('a' if n=='sas' else et,n)[...,::-1])
        b=open(f,'rb').read(); ix[dest+('pano.hdr' if n=='pano' else f'lm_{n}.hdr')]=[dest+'lumiere.bin',len(L),len(b)]; L+=b
    open(d+'lumiere.bin','wb').write(L); open(d+'scene.bin','wb').write(buf)
    T={m['tex'] for m in meshes if m.get('tex')}; fs=[TX+t+x for t in T for x in('_C.webp','_N.webp','_A.webp')]
    json.dump(dict(meshes=meshes,drawers=ouv,lightmaps=lms,pack=ix,bytes=len(L)+len(buf)+sum(os.path.getsize(f) for f in fs if os.path.exists(f))),open(d+'scene.json','w'),ensure_ascii=False); print('##',dest,len(buf)/1e6,len(L)/1e6,len(meshes),sum(m['buf'][3] for m in meshes)//3)
# ---- images
def sv(a,n,q=82): Image.fromarray(a).save(TX+n,quality=q,method=4)
def custom(et,g,nom):
    p=f'tex_r/{et}_{g}_'
    if not os.path.exists(p+'N.png'): print('manque',p); return
    op=lambda k: np.asarray(Image.open(p+k+'.png').convert('RGB')); C=op('C'); N=op('N'); K=op('R'); C=np.clip(255*(C/255.)**.82*1.04,0,255).astype('u1') if (et,g)==('b','sol2') else C; a=np.stack([N[...,0],K[...,0],N[...,1]],2)
    if (et,g)==('a','sol2'): w=cv2.GaussianBlur(cv2.dilate((K[...,0]<95).astype('f4'),np.ones((9,9))),(0,0),4)[...,None]; a[...,[0,2]]=(a[...,[0,2]]*(1-w)+127.5*w).round(); r=a[...,1].astype('f4'); a[...,1]=(cv2.GaussianBlur(r,(0,0),2.2)*w[...,0]+r*(1-w[...,0])).round()
    a[N.sum(2)<30]=(128,200,128); sv(C,nom+'_C.webp',80); sv(a,nom+'_N.webp',86)
if 'tex' in sys.argv:
    for g in ('mur2','sol2','fixe2','porte2'): custom('a',g,g); custom('b',g,'n_'+g)
    custom('a','sas','sas')
def objets():
    for t,(f,k) in used.items():
        if os.path.exists(TX+t+'_C.webp'): continue
        d=os.path.dirname(f); sv(np.asarray(Image.open(f).convert('RGB')),t+'_C.webp',80); print('+',t)
        for a,b,s in (('nor_gl','N',1024),('arm','A',512)):
            q=f'{d}/{t}_{a}_1k.jpg'; im=Image.open(q).convert('RGB') if os.path.exists(q) else Image.new('RGB',(8,8),(128,128,255) if b=='N' else (255,180,0)); 
            if not os.path.exists(q): print('?? sans',a,t)
            sv(np.asarray(im.resize((s,s),Image.LANCZOS)),f'{t}_{b}.webp',82)
# ---- réserve
r1=scene('a','data/reserve/','reserve'); objets(); range_('data/reserve/',*r1,'a'); r2=scene('b','data/reserve/neuf/','reserve'); range_('data/reserve/neuf/',*r2,'b')
# ---- sas, avec les choses que le sac doit toujours savoir montrer
r3=scene('a','data/sas/','sas')
def extra(o,id):
    P,N,U,_,mi=tris(o,False)
    for m,gls,t in mats(o,P,N,U,None,mi,kind='sac'): c=(P.min(0)+P.max(0))/2; emit(P[m]-c,N[m],U[m],None,False,kind='sac',name=id,item=id,glass=gls,tex=t,center=[0,0,0])
for a,b in (('metal4','metal1'),('bois4','bois1'),('cable1','cable1'),('note6','note6')): extra(O[a],b)
def outil(m,id):
    before=set(O); bpy.ops.import_scene.gltf(filepath=os.path.abspath(f'../ph/m/{m}/{m}.gltf')); bpy.context.view_layer.update(); o=[o for o in O if o not in before and o.type=='MESH'][0]; o.data.transform(o.matrix_world); extra(o,id); [O.remove(o) for o in list(O) if o not in before]
outil('crowbar_01','pied'); outil('bolt_cutters_01','pince')
sa=json.load(open(R+'data/scene.json')); sb=open(R+'data/scene.bin','rb').read()
def lis(m,data):
    vo,n,io,ni,big=m['buf']; o=vo; P=np.frombuffer(data,'f4',n*3,o).reshape(-1,3); o+=n*12; N=np.frombuffer(data,'i1',n*4,o).reshape(-1,4); o+=n*4; U=np.frombuffer(data,'f4',n*2,o).reshape(-1,2); I=np.frombuffer(data,'u4' if big else 'u2',ni,io); return P,N[:,:3]/127.,U,I
for m in sa['meshes']:
    if m.get('item') in('verre1','platre','peinture'): P,N,U,I=lis(m,sb); emit(P[I],N[I],U[I],None,False,kind='sac',name=m['item'],item=m['item'],glass=m['glass'],tex=m['tex'],center=[0,0,0])
objets(); range_('data/sas/',*r3,'sas')
# ---- première pièce : trou derrière la porte, battant à part (une seule fois)
for D in ('data/','data/neuf/'):
    j=json.load(open(R+D+'scene.json')); data=open(R+D+'scene.bin','rb').read()
    if any(m['kind']=='battant' for m in j['meshes']): continue
    buf=bytearray(data); meshes=[]; keep=[]
    for m in j['meshes']:
        if m['kind']!='custom' or m['name'] not in('wallB','door'): keep.append(m); continue
        P,N,U,I=lis(m,data); T_=I.reshape(-1,3); base=dict(kind='custom',name=m['name'],tex=m['tex'],lm=m['lm'])
        if m['name']=='wallB':
            f=(np.abs(P[T_][:,:,2]-2.2)<1e-3).all(1)&(np.abs(N[T_][:,:,2]+1)<.02).all(1); print('faces du mur',f.sum()); q=T_[f].ravel(); X=np.c_[P[q][:,:2],np.ones(len(q))]; K,*_=np.linalg.lstsq(X,U[q],rcond=None); print('écart uv',np.abs(X@K-U[q]).max())
            r=[(-2.3,-.48,0,3.05),(.48,2.3,0,3.05),(-.48,.48,2.08,3.05)]; V=[]
            for a,b,c,d in r: V+=[(b,c),(a,c),(a,d),(b,c),(a,d),(b,d)]
            V=np.array(V); Pn=np.c_[V,np.full(len(V),2.2)]; Un=np.c_[V,np.ones(len(V))]@K; g=T_[~f].ravel(); emit(np.r_[P[g],Pn].astype('f4'),np.r_[N[g],np.tile([0,0,-1.],(len(V),1))],np.r_[U[g],Un].astype('f4'),None,False,**base)
        else:
            key={}; w=np.array([key.setdefault(tuple(np.round(p,5)),len(key)) for p in P]); par=np.arange(len(key))
            def F(x):
                while par[x]!=x: par[x]=par[par[x]]; x=par[x]
                return x
            for t in w[T_]:
                a=F(t[0])
                for v in t[1:]: par[F(v)]=a
            isl=np.array([F(x) for x in w]); bat=np.zeros(len(P),bool)
            for i in np.unique(isl): s=P[isl==i]; lo,hi=s.min(0),s.max(0); c=(lo+hi)/2; bat[isl==i]=bool(abs(c[0])<.485 and hi[1]<2.085 and lo[0]>-.502 and not(abs(c[0]+.5)<.004) and not (c[1]>2.05 and hi[0]-lo[0]>1.))
            for v in (0,1): t=T_[bat[T_[:,0]]==bool(v)].ravel(); emit(P[t],N[t],U[t],None,False,**{**base,'kind':'battant' if v else 'custom','porte':1}); print(D,'battant' if v else 'cadre',P[t].min(0),P[t].max(0))
    j['meshes']=keep+meshes; j['bytes']+=len(buf)-len(data); open(R+D+'scene.bin','wb').write(buf); json.dump(j,open(R+D+'scene.json','w'),ensure_ascii=False)
