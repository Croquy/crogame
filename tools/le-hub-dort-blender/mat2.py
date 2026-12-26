# scène aux matières déjà peintes (rapide) ; séparation des tiroirs ; préparation des objets
import bpy,os,json
import numpy as np
G='wallA wallB floor bench drawers frame door debris'.split()
SC=os.environ.get('SC','a'); TX={'a':'tex','b':'tex_neuf'}[SC]
def load():
    global G
    bpy.ops.wm.open_mainfile(filepath=f'scene_{SC}.blend'); G=[g for g in G if g in bpy.data.objects]
    o=bpy.data.objects.get('carton2')
    if False: o.data.transform(__import__('mathutils').Matrix.Translation((0,0,.433-min(v.co.z for v in o.data.vertices))))
    for g in G:
        m=bpy.data.materials.new('B_'+g); m.use_nodes=True; t=m.node_tree; b=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED')
        for k,s in (('C','Base Color'),('R','Roughness')):
            n=t.nodes.new('ShaderNodeTexImage'); n.image=bpy.data.images.load(os.path.abspath(f'{TX}/{g}_{k}.png'))
            if k=='R': n.image.colorspace_settings.name='Non-Color'
            t.links.new(n.outputs[0],b.inputs[s])
        n=t.nodes.new('ShaderNodeTexImage'); n.name='BK'
        ob=bpy.data.objects[g]; 
        for s in ob.material_slots: s.material=m
        ob.data.materials.clear(); ob.data.materials.append(m); ob.data.polygons.foreach_set('material_index',[0]*len(ob.data.polygons)); ob['kind']='custom'
    # tiroirs
    o=bpy.data.objects['drawers']; did=np.empty(len(o.data.polygons),'i'); o.data.attributes['did'].data.foreach_get('value',did)
    names='C0 C1 L0 L1 L2 L3 R0 R1 R2 R3'.split(); import bmesh
    for i,nm in enumerate(names):
        c=o.copy(); c.data=o.data.copy(); c.name='D_'+nm; c['kind']='drawer'; c['drawer']=nm; bpy.context.scene.collection.objects.link(c)
        bm=bmesh.new(); bm.from_mesh(c.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if did[f.index]!=i],context='FACES'); bm.to_mesh(c.data); bm.free()
    bpy.data.objects.remove(o); bpy.data.objects['glass'].hide_render=True
    for m in bpy.data.materials:
        if m.name.startswith('B_') or not m.use_nodes: continue
        for n in m.node_tree.nodes:
            if n.type=='BSDF_PRINCIPLED':
                for k in ('Metallic','Normal'):
                    for l in list(n.inputs[k].links): m.node_tree.links.remove(l)
                n.inputs['Metallic'].default_value=0
                for l in list(n.inputs['Emission Color'].links): m.node_tree.links.remove(l)
                n.inputs['Emission Strength'].default_value=0
                if 'glass' in m.name: n.inputs['Alpha'].default_value=.15
    bpy.context.scene.world=None
    return {d['id']:d for d in json.load(open('drawers.json'))}
