# lumière des notes déplacées après coup (départ seulement) -> lm_a/vert_x.npz
import sys,numpy as np
sys.argv=['x','rien','2','96']; src=open('lbake.py').read().split("for MODE in ('sky','sun'):")[0]; exec(src)
for MODE in ('sky','sun'):
    rig(MODE=='sun',MODE=='sky',SPP); r={}
    for o in items:
        if o['item'] not in('note2','note3','note4','note5'): continue
        id=o.get('sd',''); y=-DR[id]['open'] if id else 0
        if id: O['D_'+id].location.y=y
        o.matrix_world=Matrix.Translation((0,y,0))@Matrix([o['M'][i*4:i*4+4] for i in range(4)]); o.hide_render=False; bpy.context.view_layer.update(); r.update(bake([o])); o.hide_render=True; o.matrix_world=Matrix.Identity(4)
        if id: O['D_'+id].location.y=0
    f=f'{LM}/vert_{MODE}.npz'; z=dict(np.load(f)); z.update(r); np.savez(f,**z); print('@@ notes',MODE,{k:float(v.mean()) for k,v in r.items()},flush=True)
