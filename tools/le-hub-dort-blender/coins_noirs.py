# Première pièce : bouche les coins noirs de la porte (images et lumière), là où deux planches se superposent.  Usage : python3 coins_noirs.py <dossier jeux/le-hub-dort/>
import sys,json,numpy as np,cv2; from PIL import Image; from scipy.ndimage import distance_transform_edt as D
R=sys.argv[1]
def bouche(a,m): ix=D(m,return_distances=False,return_indices=True); return a[ix[0],ix[1]]
for n in ('door','n_door'):
    p=f'{R}tex/{n}_C.webp'; a=np.asarray(Image.open(p).convert('RGB')); m=a.max(2)<12; print(n,m.mean())
    if m.any(): Image.fromarray(bouche(a,m)).save(p,quality=82,method=4)
for d in ('data/','data/neuf/'):
    j=json.load(open(R+d+'scene.json')); b=open(R+d+'lumiere.bin','rb').read(); out=bytearray()
    for k,e in sorted(j['pack'].items(),key=lambda x:x[1][1]):
        h=b[e[1]:e[1]+e[2]]
        if k.endswith('lm_door.hdr'):
            im=cv2.imdecode(np.frombuffer(h,'u1'),-1); v=im.max(2); _,l,st,_=cv2.connectedComponentsWithStats((v<.02).astype('u1')); ok=(st[:,4]<170)&(st[:,2]<16)&(st[:,3]<26); ok[0]=False; m=(v<1e-4)|cv2.dilate(ok[l].astype('u1'),np.ones((3,3)))>0; print(d,m.mean(),im.mean()); h=cv2.imencode('.hdr',bouche(im,m))[1].tobytes()
        e[1]=len(out); e[2]=len(h); out+=h
    open(R+d+'lumiere.bin','wb').write(out); json.dump(j,open(R+d+'scene.json','w'),ensure_ascii=False)
# Les deux grands coins du cadre : deux planches y ont exactement la même face. On recopie la lumière juste à côté.
for d in ('data/','data/neuf/'):
    j=json.load(open(R+d+'scene.json')); B=open(R+d+'scene.bin','rb').read(); L=bytearray(open(R+d+'lumiere.bin','rb').read()); k=d+'lm_door.hdr'; e=j['pack'][k]; im=cv2.imdecode(np.frombuffer(L[e[1]:e[1]+e[2]],'u1'),-1).copy(); H,W=im.shape[:2]; pos=np.full((H,W,3),np.nan)
    for m in j['meshes']:
        if m['name']!='door' or m['kind']!='custom': continue
        vo,n,io,ni,big=m['buf']; o=(vo+n*12+3)&~3; o=(o+n*4+3)&~3; P=np.frombuffer(B,'<f4',n*3,vo).reshape(-1,3); U=np.frombuffer(B,'<f4',n*2,o).reshape(-1,2); I=np.frombuffer(B,'<u4' if big else '<u2',ni,io).reshape(-1,3)
        for t in I:
            p=P[t]; q=np.cross(p[1]-p[0],p[2]-p[0]); 
            if np.linalg.norm(q)<1e-6 or q[2]/np.linalg.norm(q)>-.95 or p[:,2].min()>2.115: continue
            u=U[t]*[W,H]-.5; x0,y0=np.floor(u.min(0)).astype(int)-1; x1,y1=np.ceil(u.max(0)).astype(int)+2; A=np.array([u[1]-u[0],u[2]-u[0]]).T
            for y in range(max(0,y0),min(H,y1)):
                for x in range(max(0,x0),min(W,x1)):
                    a,b=np.linalg.solve(A,[x-u[0,0],y-u[0,1]])
                    if a>-.08 and b>-.08 and a+b<1.08: pos[y,x]=p[0]+a*(p[1]-p[0])+b*(p[2]-p[0])
    X=np.abs(pos[...,0]); Y=pos[...,1]; coin=(X>.468)&(Y>2.068); bon=np.isfinite(X)&~coin&(X<.625)&((Y>2.09)|(X>.49)); ys,xs=np.where(bon); Q=pos[bon]
    for y,x in zip(*np.where(coin)):
        i=np.argsort(((Q-pos[y,x])**2).sum(1)+100*(np.sign(Q[:,0])!=np.sign(pos[y,x,0])))[:6]; im[y,x]=im[ys[i],xs[i]].mean(0)
    print(d,coin.sum(),bon.sum()); h=cv2.imencode('.hdr',im)[1].tobytes(); vieux=bytes(L); out=bytearray()
    for kk,ee in sorted(j['pack'].items(),key=lambda x:x[1][1]): b=h if kk==k else vieux[ee[1]:ee[1]+ee[2]]; ee[1]=len(out); ee[2]=len(b); out+=b
    open(R+d+'lumiere.bin','wb').write(out); json.dump(j,open(R+d+'scene.json','w'),ensure_ascii=False)
