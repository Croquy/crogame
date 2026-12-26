import numpy as np,os,cv2,shutil
from PIL import Image
def hs(a):
    mx=a.max(2);mn=a.min(2);d=mx-mn+1e-6;r,g,b=a[...,0],a[...,1],a[...,2]
    return np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))*60,d/(mx+1e-6)
def red(m,to,k):
    f=f'../ph/m/{m}/textures/{m}_diff_1k.jpg'
    if not os.path.exists(f+'.r'): shutil.copy(f,f+'.r')
    a=np.asarray(Image.open(f+'.r').convert('RGB')).astype('f')/255; h,s=hs(a); w=np.clip(1-np.abs((h+180)%360-180)/34,0,1)**.4*np.clip((s-.22)/.2,0,1); w=(w*k)[...,None]; L=(a@[.4,.5,.1])[...,None]
    a=a*(1-w)+np.clip(L*np.array(to),0,1)*w
    if m=='wall_clock': a[208*1:246,238:296]=a[180:218,238:296]; 
    Image.fromarray((a*255).astype('u1')).save(f,quality=94)
red('cement_bag',(.62,.92,.95),1); red('vintage_day_bed',(1.0,.86,.86),.6); red('wall_clock',(.5,.6,.6),1)
def mk(n,C,N=None,rough=170,metal=0):
    d=f'../ph/m/{n}/textures'; os.makedirs(d,exist_ok=True); C=C.clip(0,255).astype('u1'); Image.fromarray(C).save(f'{d}/{n}_diff_1k.jpg',quality=93)
    (Image.open(N).convert('RGB').resize((1024,1024)) if N else Image.new('RGB',(1024,1024),(128,128,255))).save(f'{d}/{n}_nor_gl_1k.jpg',quality=93)
    R=rough if isinstance(rough,np.ndarray) else np.full(C.shape[:2],rough); Image.fromarray(np.stack([np.full_like(R,255),R,np.full_like(R,metal)],2).astype('u1')).save(f'{d}/{n}_arm_1k.jpg',quality=93)
op=lambda t,k='Diffuse': np.asarray(Image.open(f'../ph/t/{t}/{k}.jpg').convert('RGB').resize((1024,1024))).astype('f')
gr=lambda a,k: a@np.array([.3,.59,.11])[:,None]*(1-k)+a*k if False else (a@np.array([.3,.59,.11]))[...,None]*(1-k)+a*k
mk('planche',gr(op('weathered_planks'),.45)*np.array([1.28,1.2,1.08]),'../ph/t/weathered_planks/nor_gl.jpg',op('weathered_planks','Rough')[...,0])
mk('chute',gr(op('green_metal_rust'),.0)*np.array([1.25,1.32,1.32])+22,'../ph/t/green_metal_rust/nor_gl.jpg',120,150)
p=gr(op('painted_plaster_wall'),.1)
pot=p*.92; pot[:]=pot*np.array([.92,.95,.94]); pot[:512]=pot[:512]*np.array([.36,.70,.65])   # haut de l'image : bleu-vert (peinture), bas : fer blanc
mk('pot',pot,None,95,0); mk('verre_tranche',np.full((64,64,3),(120,165,150.)),None,40)
red('vintage_flashlight',(.45,.72,.70),1); red('can_rusted',(.62,.60,.58),1)
red('screwdriver',(.42,.80,.72),1)
red('pliers',(.45,.78,.72),1)
