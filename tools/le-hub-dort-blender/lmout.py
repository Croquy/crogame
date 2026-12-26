import numpy as np,cv2,ctypes,os,sys
SC=sys.argv[1]; LM='lm_'+SC; OUT='out_'+SC; os.makedirs(OUT,exist_ok=True)
import oidn
from scipy.ndimage import distance_transform_edt
R=oidn.capi if hasattr(oidn,'capi') else oidn
dev=oidn.NewDevice(); oidn.CommitDevice(dev)
def den(a):
    a=np.ascontiguousarray(a.astype('f4')); out=np.zeros_like(a); f=oidn.NewFilter(dev,'RTLightmap'); oidn.SetSharedFilterImage(f,'color',a,oidn.FORMAT_FLOAT3,a.shape[1],a.shape[0]); oidn.SetSharedFilterImage(f,'output',out,oidn.FORMAT_FLOAT3,a.shape[1],a.shape[0]); oidn.CommitFilter(f); oidn.ExecuteFilter(f); print(oidn.GetDeviceError(dev)); oidn.ReleaseFilter(f); return out
for g in 'floor bench wallA wallB frame door debris drawersC drawersO'.split():
    if not os.path.exists(f'{LM}/{g}_sun.npy'): print('manque',g); continue
    t=0
    for m in ('sky','sun'):
        a=np.load(f'{LM}/{g}_{m}.npy'); mask=a[...,3]>.5; ix=distance_transform_edt(~mask,return_distances=False,return_indices=True); fill=np.nan_to_num(a[...,:3])[ix[0],ix[1]]; t=t+den(fill)
    # le débruitage mélange les îlots : on reprend le remplissage depuis l'intérieur
    ix=distance_transform_edt(~mask,return_distances=False,return_indices=True); t=t[ix[0],ix[1]]; t=np.maximum(t,0); print(g,t[mask].mean(0),np.quantile(t[mask],[.05,.5,.95])); cv2.imwrite(f'{OUT}/lm_{g}.hdr',t[...,::-1].astype('f4'))
