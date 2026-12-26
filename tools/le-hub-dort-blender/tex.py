import json,os,sys,cv2,numpy as np
os.environ['X']='1'; from PIL import Image
o='web/tex/'; Q=dict(quality=82,method=4)
def sv(a,n,q=82): Image.fromarray(a).save(o+n,quality=q,method=4)
def arm(d,t):
    z=lambda k,v: Image.open(f'{d}/{t}_{k}_1k.jpg').convert('L') if os.path.exists(f'{d}/{t}_{k}_1k.jpg') else Image.new('L',(1024,1024),v)
    print(t,os.listdir(d)); return Image.merge('RGB',(z('ao',255),z('rough',180),z('metal',z('metallic',0).getpixel((0,0)))))
for g in 'wallA wallB floor bench drawers frame door debris'.split():
    if not os.path.exists(f'tex/{g}_N.png'): print('manque',g); continue
    sv(np.asarray(Image.open(f'tex/{g}_C.png').convert('RGB')),g+'_C.webp',80)
    N=np.asarray(Image.open(f'tex/{g}_N.png').convert('RGB')); R=np.asarray(Image.open(f'tex/{g}_R.png').convert('RGB')); a=np.stack([N[...,0],R[...,0],N[...,1]],2); hole=(N.sum(2)<30)
    if g=='floor': # flaque : bord lisse, sans dentelle de reflets
        w=cv2.GaussianBlur(cv2.dilate((R[...,0]<95).astype('f4'),np.ones((9,9))),(0,0),4)[...,None]; a=a.copy(); a[...,[0,2]]=(a[...,[0,2]]*(1-w)+127.5*w).round(); r=a[...,1].astype('f4'); a[...,1]=(cv2.GaussianBlur(r,(0,0),2.2)*w[...,0]+r*(1-w[...,0])).round()
    a[hole]=(128,200,128); sv(a,g+'_N.webp',86)
if len(sys.argv)>1:
    for t,(f,k) in json.load(open('used.json')).items():
        d=os.path.dirname(f); sv(np.asarray(Image.open(f).convert('RGB')),t+'_C.webp',80)
        for a,b,s in (('nor_gl','N',1024 if k=='prop' else 512),('arm','A',512)): im=arm(d,t) if a=='arm' and not os.path.exists(f'{d}/{t}_arm_1k.jpg') else Image.open(f'{d}/{t}_{a}_1k.jpg').convert('RGB'); sv(np.asarray(im.resize((s,s),Image.LANCZOS)),f'{t}_{b}.webp',82)
    p=np.full((64,64,3),(196,190,168),'u1'); 
    rng=np.random.default_rng(3); H=512; p=np.clip(np.array([186,180,158])+cv2.GaussianBlur(rng.normal(0,60,(H,H)),(0,0),14)[...,None]*4+rng.normal(0,3,(H,H,1)),0,255)
    for i in range(9):
        y=70+i*44; x=60
        while x<420+rng.integers(-60,30): w=rng.integers(14,52); cv2.polylines(p,[np.stack([np.arange(x,x+w),y+rng.normal(0,2.6,w).cumsum()*.0+rng.normal(0,3.4,w)],1).astype('i4')],False,(52,56,70),2,cv2.LINE_AA); x+=w+12
    sv(p.astype('u1'),'papier_C.webp'); sv(np.full((8,8,3),(128,128,255),'u1'),'papier_N.webp'); sv(np.full((8,8,3),(255,225,0),'u1'),'papier_A.webp')
    # vitre sale
    H=1024; n=sum(cv2.resize(rng.random((2**k,2**k)).astype('f'),(H,H),interpolation=cv2.INTER_CUBIC)*2.**-(k*.75) for k in range(2,10)); n=(n-n.min())/np.ptp(n); st=cv2.resize(rng.random((6,220)).astype('f'),(H,H),interpolation=cv2.INTER_CUBIC); s2=cv2.resize(rng.random((1024,1024)).astype('f'),(H,H)); dirt=np.clip((n-.42)*2.3,0,1)*.7+np.clip(st-.55,0,1)*.6*n+(s2>.997)*.4; dirt=np.clip(cv2.GaussianBlur(dirt.astype('f'),(0,0),.8),0,1); sv((np.stack([dirt,n,dirt],2)*255).clip(0,255).astype('u1'),'vitre.webp',85)
    # dehors : trouée de ciel centrée sur la fenêtre (-z = u .25 dans three)
    a=cv2.imread('../ph/garden.hdr',-1)[...,::-1]; a=np.roll(a,int(round((.25-.60)*2048)),1); a=cv2.GaussianBlur(a,(0,0),2.2); sc=np.quantile(a[250:560],.93); a=np.clip(a/sc/1.6,0,1); a=np.where(a<=.0031308,a*12.92,1.055*a**(1/2.4)-.055); sv((a*255).astype('u1'),'dehors.webp',82)
print('ok',sum(os.path.getsize(o+f) for f in os.listdir(o))/1e6,'Mo')
