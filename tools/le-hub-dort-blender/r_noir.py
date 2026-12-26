# Bouche les carrés noirs laissés là où deux pièces du décor se superposent
import numpy as np; from PIL import Image; from scipy.ndimage import distance_transform_edt as D
for f in ('a_porte2','b_porte2','a_sas','a_fixe2','b_fixe2'):
    for k in 'RC':
        p=f'tex_r/{f}_{k}.png'; a=np.asarray(Image.open(p).convert('RGB')); m=np.asarray(Image.open(f'tex_r/{f}_C.png').convert('RGB').resize(a.shape[1::-1],0)).max(2)<9; ix=D(m,return_distances=False,return_indices=True); Image.fromarray(a[ix[0],ix[1]]).save(p); print(f,k,m.mean())
