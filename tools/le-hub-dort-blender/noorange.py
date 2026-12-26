import glob,numpy as np,os,shutil
from PIL import Image
for f in glob.glob('../ph/m/*/textures/*diff*')+glob.glob('../ph/m/*/textures/*col*'):
    if any(k in f for k in ('fern','weed','shrub','periwinkle')) or f.endswith('.orig'): continue
    if os.path.exists(f+'.orig'): continue
    shutil.copy(f,f+'.orig'); im=Image.open(f); a=np.asarray(im.convert('RGB')).astype('f')/255
    mx=a.max(2);mn=a.min(2);d=mx-mn+1e-6; r,g,b=a[...,0],a[...,1],a[...,2]
    h=np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))*60; s=d/(mx+1e-6)
    ora=np.clip(1-np.abs(((h-26+180)%360)-180)/26,0,1)**.5*np.clip((s-.18)/.25,0,1)
    red=np.clip(1-np.abs(((h+180)%360)-180)/14,0,1)*np.clip((s-.55)/.2,0,1)*.45
    k=(1-.66*np.maximum(ora,red))[...,None]; L=(a@[.3,.59,.11])[...,None]; o=L+(a-L)*k; o=o*(1-.10*ora[...,None])
    Image.fromarray((o.clip(0,1)*255).astype('u1')).save(f,quality=93)
