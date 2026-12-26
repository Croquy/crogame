# images des nouveaux objets et de la pièce remise en état, puis rangement dans le dépôt
import json,os,sys,cv2,shutil,glob,numpy as np
from PIL import Image
R='../../jeux/le-hub-dort/'; o=R+'tex/'
def sv(a,n,q=82): Image.fromarray(a).save(o+n,quality=q,method=4)
if 'tex' in sys.argv:
    for g in 'wallA wallB floor bench drawers frame door'.split():
        C=np.asarray(Image.open(f'tex_neuf/{g}_C.png').convert('RGB'))
        if g=='floor': C=np.clip(255*(C/255.)**.82*1.04,0,255).astype('u1')
        sv(C,f'n_{g}_C.webp',80); N=np.asarray(Image.open(f'tex_neuf/{g}_N.png').convert('RGB')); K=np.asarray(Image.open(f'tex_neuf/{g}_R.png').convert('RGB'))
        if K.shape!=N.shape: K=cv2.resize(K,N.shape[1::-1])
        a=np.stack([N[...,0],K[...,0],N[...,1]],2); a[N.sum(2)<30]=(128,200,128); sv(a,f'n_{g}_N.webp',86)
U={}
for s in 'ab':
    if os.path.exists(f'used_{s}.json'): U.update(json.load(open(f'used_{s}.json')))
for t,(f,k) in U.items():
    if os.path.exists(o+t+'_C.webp') and t not in('vintage_flashlight','can_rusted','screwdriver','pliers'): continue
    d=os.path.dirname(f); sv(np.asarray(Image.open(f).convert('RGB')),t+'_C.webp',80); print('+',t)
    for a,b,s in (('nor_gl','N',1024 if k=='prop' else 512),('arm','A',512)): im=Image.open(f'{d}/{t}_{a}_1k.jpg').convert('RGB'); sv(np.asarray(im.resize((s,s),Image.LANCZOS)),f'{t}_{b}.webp',82)
for s,D in (('a','data/'),('b','data/neuf/')):
    if not os.path.exists(f'out_{s}/scene.json'): continue
    os.makedirs(R+D,exist_ok=True); ix={}; b=bytearray(); shutil.copy(f'lm_{s}/pano.hdr',f'out_{s}/pano.hdr')
    for f in sorted(os.listdir(f'out_{s}')):
        if f.endswith('.hdr'): d=open(f'out_{s}/{f}','rb').read(); ix[D+f]=[D+'lumiere.bin',len(b),len(d)]; b+=d
    open(R+D+'lumiere.bin','wb').write(b); shutil.copy(f'out_{s}/scene.bin',R+D+'scene.bin'); j=json.load(open(f'out_{s}/scene.json')); j['pack']=ix
    T={m['tex'] for m in j['meshes'] if m.get('tex')}; p='n_' if s=='b' else ''; F=[o+t+x for t in T for x in('_C.webp','_N.webp','_A.webp')]+[o+'dehors.webp',o+('vitre_neuf.webp' if p else 'vitre.webp')]
    j['bytes']=len(b)+os.path.getsize(R+'data/sac.bin')+os.path.getsize(o+'sac_C.webp')+os.path.getsize(o+'sac_N.webp')+os.path.getsize(R+D+'scene.bin')+sum(os.path.getsize(f) for f in F if os.path.exists(f)); json.dump(j,open(R+D+'scene.json','w'),ensure_ascii=False); print(s,j['bytes']/1e6,'Mo',len(j['meshes']))
