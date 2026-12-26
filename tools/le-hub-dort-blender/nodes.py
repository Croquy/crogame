# Matières "peintes" par calcul à partir de photos CC0 (Poly Haven). Chaque matière expose 3 sorties : couleur, rugosité, relief.
import bpy, os
PH=os.path.abspath(os.path.join(os.path.dirname(__file__),'../ph/t'))
class G:
    def __init__(s,name):
        s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.t.nodes.clear()
        s.tc=s.n('ShaderNodeTexCoord'); s.geo=s.n('ShaderNodeNewGeometry')
        s.pos=s.tc.outputs['Object']; s.sep=s.n('ShaderNodeSeparateXYZ'); s.l(s.pos,s.sep.inputs[0])
        s.x,s.y,s.z=s.sep.outputs
        sn=s.n('ShaderNodeSeparateXYZ'); s.l(s.geo.outputs['Normal'],sn.inputs[0]); s.nz=sn.outputs[2]
    def n(s,t,**k):
        n=s.t.nodes.new(t)
        for a,v in k.items(): setattr(n,a,v)
        return n
    def l(s,a,b):
        if isinstance(a,bpy.types.NodeSocket): s.t.links.new(a,b)
        elif isinstance(a,(tuple,list)):
            b.default_value=(*a,1)[:len(b.default_value)] if len(a)==3 else a
        else:
            try: b.default_value=a
            except TypeError: b.default_value=[a]*len(b.default_value)
    def ma(s,op,a,b=0.,c=None,clamp=False):
        n=s.n('ShaderNodeMath',operation=op,use_clamp=clamp); s.l(a,n.inputs[0]); s.l(b,n.inputs[1])
        if c is not None: s.l(c,n.inputs[2])
        return n.outputs[0]
    def mul(s,a,b): return s.ma('MULTIPLY',a,b)
    def add(s,a,b): return s.ma('ADD',a,b)
    def sub(s,a,b): return s.ma('SUBTRACT',a,b)
    def mx(s,a,b): return s.ma('MAXIMUM',a,b)
    def mn(s,a,b): return s.ma('MINIMUM',a,b)
    def inv(s,a): return s.ma('SUBTRACT',1.,a,clamp=True)
    def ss(s,v,a,b,o0=0.,o1=1.):
        n=s.n('ShaderNodeMapRange',interpolation_type='SMOOTHSTEP')
        for i,q in enumerate((v,a,b,o0,o1)): s.l(q,n.inputs[i])
        return n.outputs[0]
    def noise(s,scale,detail=6.,rough=.6,sc=(1,1,1),off=(0,0,0),dist=0.):
        mp=s.n('ShaderNodeMapping'); s.l(s.pos,mp.inputs[0]); mp.inputs['Scale'].default_value=sc; mp.inputs['Location'].default_value=off
        n=s.n('ShaderNodeTexNoise'); s.l(mp.outputs[0],n.inputs['Vector'])
        n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=detail; n.inputs['Roughness'].default_value=rough; n.inputs['Distortion'].default_value=dist
        return n.outputs[0]
    def mix(s,a,b,f,mode='MIX'):
        n=s.n('ShaderNodeMix',data_type='RGBA',blend_type=mode); s.l(f,n.inputs[0]); s.l(a,n.inputs[6]); s.l(b,n.inputs[7]); return n.outputs[2]
    def scale(s,c,f):   # couleur * facteur scalaire
        cb=s.n('ShaderNodeCombineXYZ')
        for i in range(3): s.l(f,cb.inputs[i])
        n=s.n('ShaderNodeVectorMath',operation='MULTIPLY'); s.l(c,n.inputs[0]); s.l(cb.outputs[0],n.inputs[1]); return n.outputs[0]
    def tint(s,c,rgb):
        n=s.n('ShaderNodeVectorMath',operation='MULTIPLY'); s.l(c,n.inputs[0]); n.inputs[1].default_value=rgb; return n.outputs[0]
    def hsv(s,c,h=.5,sa=1.,v=1.):
        n=s.n('ShaderNodeHueSaturation'); n.inputs['Hue'].default_value=h; n.inputs['Saturation'].default_value=sa; n.inputs['Value'].default_value=v; s.l(c,n.inputs['Color']); return n.outputs[0]
    def tex(s,name,kind,size,rot=(0,0,0),off=(0,0,0)):
        p=f'{PH}/{name}/{kind}.jpg'
        im=bpy.data.images.load(p,check_existing=True)
        if kind!='Diffuse': im.colorspace_settings.name='Non-Color'
        mp=s.n('ShaderNodeMapping'); s.l(s.pos,mp.inputs[0]); mp.inputs['Scale'].default_value=(1/size,)*3; mp.inputs['Rotation'].default_value=rot; mp.inputs['Location'].default_value=off
        n=s.n('ShaderNodeTexImage',image=im,projection='BOX',projection_blend=.15); s.l(mp.outputs[0],n.inputs[0]); return n.outputs[0]
    def bump(s,h,dist,normal=None):
        n=s.n('ShaderNodeBump'); n.inputs['Strength'].default_value=1; s.l(dist,n.inputs['Distance']); s.l(h,n.inputs['Height'])
        if normal is not None: s.l(normal,n.inputs['Normal'])
        return n.outputs[0]
    def ao(s,dist,samples=12):
        n=s.n('ShaderNodeAmbientOcclusion',samples=samples); n.inputs['Distance'].default_value=dist; return n.outputs['AO']
    def edge(s,r):
        b=s.n('ShaderNodeBevel',samples=10); b.inputs['Radius'].default_value=r
        d=s.n('ShaderNodeVectorMath',operation='DOT_PRODUCT'); s.l(b.outputs[0],d.inputs[0]); s.l(s.geo.outputs['True Normal'],d.inputs[1])
        return s.sub(1.,d.outputs['Value'])
    def out(s,col,rough,nor=None):
        b=s.n('ShaderNodeBsdfPrincipled'); s.l(col,b.inputs['Base Color']); s.l(rough,b.inputs['Roughness'])
        if nor is not None: s.l(nor,b.inputs['Normal'])
        o=s.n('ShaderNodeOutputMaterial',name='OUT'); s.l(b.outputs[0],o.inputs[0]); b.name='BSDF'
        e=s.n('ShaderNodeEmission',name='EC'); s.l(col,e.inputs[0]); e=s.n('ShaderNodeEmission',name='ER'); s.l(rough,e.inputs[0]); return s.m

def mats(only=None):
    M={}
    # ---- murs : peinture sarcelle passée en bas, blanc cassé en haut, qui s'écaille sur le plâtre
    for nm,ceil in (('mur',0),('plafond',1)):
        g=G(nm)
        plast=g.hsv(g.tex('cracked_concrete_wall','Diffuse',2.2),sa=.42,v=.85); hpl=g.tex('cracked_concrete_wall','Displacement',2.2)
        big=g.noise(1.3,3,.5); fine=g.noise(5.5,12,.68,dist=.4)
        low=g.ss(g.z,.75,.05); high=g.ss(g.z,2.3,3.1)
        lvl=g.add(g.add(g.mul(big,.55),g.mul(fine,.5)),g.add(g.mul(low,.10),g.mul(high,.07)))
        cut=.545 if not ceil else .56
        peel=g.ss(lvl,cut-.004,cut+.006); rim=g.mul(g.ss(lvl,cut-.03,cut-.004),g.inv(peel))
        teal=g.tint(g.hsv(g.tex('blue_plaster_weathered','Diffuse',1.8),h=.5,sa=.95,v=.85),(.62,.86,.80))
        cream=g.tint(g.hsv(g.tex('painted_plaster_wall','Diffuse',1.9),sa=.35,v=1.05),(.90,.93,.86))
        if ceil: paint=cream
        else:
            wob=g.add(g.z,g.mul(g.noise(3,2),.012))
            paint=g.mix(teal,cream,g.ss(wob,1.352,1.356)); band=g.mul(g.ss(wob,1.318,1.321),g.ss(wob,1.355,1.352)); paint=g.mix(paint,(.035,.075,.07),g.mul(band,.9))
        paint=g.mix(paint,(.62,.63,.58),g.mul(rim,.5))
        c=g.mix(paint,plast,peel)
        streak=g.noise(3.2,6,.62,sc=(3.4,3.4,.16)); st=g.mul(g.ss(streak,.50,.72),g.ss(g.noise(.9,2),.38,.62))
        c=g.scale(c,g.sub(1.,g.mul(st,.5)))
        damp=g.mul(g.ss(g.z,.55,.0),g.ss(g.noise(2.6,8,.6,off=(3,1,0)),.33,.6)); 
        if not ceil: c=g.mix(c,g.tint(c,(.34,.36,.27)),damp)
        moss=g.hsv(g.tex('worn_mossy_plasterwall','Diffuse',1.7),sa=.8,v=.7)
        c=g.mix(c,moss,g.mul(g.ss(g.noise(1.7,9,.66,off=(7,2,5)),.55,.68),.75))
        ao=g.ao(.28); c=g.scale(c,g.ss(ao,.2,.95,.42,1.))
        r=g.add(g.add(g.mul(peel,.22),.66),g.mul(g.noise(14),.12)); 
        h=g.add(g.mul(g.inv(peel),1.0),g.mul(rim,.5)); n1=g.bump(hpl,g.mul(peel,.010)); n2=g.bump(h,.0022,n1); n3=g.bump(g.tex('painted_plaster_wall','Displacement',.9),.0025,n2)
        M[nm]=g.out(c,r,n3)
    # ---- sol : carrelage usé, béton à nu, poussière, gravats fins, flaque
    g=G('sol')
    tile=g.hsv(g.tex('worn_tile_floor','Diffuse',1.5),sa=.55,v=3.0); ht=g.tex('worn_tile_floor','Displacement',1.5); rt=g.tex('worn_tile_floor','Rough',1.5)
    tile=g.tint(tile,(.90,1.0,.97))
    conc=g.hsv(g.tex('concrete_floor_damaged_01','Diffuse',2.1),sa=.35,v=1.7); hc=g.tex('concrete_floor_damaged_01','Displacement',2.1)
    a=g.add(g.mul(g.noise(1.1,3,.5,off=(2,5,0)),.6),g.mul(g.noise(6,10,.65),.42)); bare=g.ss(a,.545,.555)
    c=g.mix(tile,conc,bare)
    ed=g.mn(g.mn(g.sub(2.3,g.ma('ABSOLUTE',g.x)),g.sub(2.2,g.ma('ABSOLUTE',g.y))),9.)
    near=g.ss(ed,.75,.0); gv=g.ss(g.add(g.mul(near,.35),g.noise(3.5,9,.68,off=(1,8,2))),.70,.80)
    grav=g.hsv(g.tex('concrete_debris','Diffuse',1.1),sa=.4,v=.75); hg=g.tex('concrete_debris','Displacement',1.1)
    dust=g.ss(g.noise(2.0,10,.62,off=(4,4,1)),.42,.70); c=g.mix(c,(.31,.30,.262),g.mul(dust,.55)); c=g.mix(c,grav,gv)
    dx=g.ma('POWER',g.mul(g.sub(g.x,.30),.80),2.); dy=g.ma('POWER',g.mul(g.add(g.y,.10),1.15),2.); dd=g.ma('SQRT',g.add(dx,dy))
    pv=g.add(g.mul(g.noise(2.3,7,.55,off=(9,0,3)),1.1),g.mul(dd,-.42)); wet=g.ss(pv,.16,.30); pud=g.ss(pv,.285,.30)
    c=g.mix(c,g.tint(c,(.36,.37,.34)),wet); c=g.mix(c,(.014,.016,.014),g.mul(pud,.80))
    c=g.scale(c,g.ss(g.ao(.35),.15,.95,.38,1.))
    r=g.mix(g.add(g.mul(rt,.55),.34),.93,g.mx(g.mul(dust,.8),gv)); r=g.mix(r,.42,wet); r=g.mix(r,.035,pud)
    dry=g.inv(pud); n1=g.bump(g.mix(ht,hc,bare),g.mul(dry,.010)); n2=g.bump(hg,g.mul(g.mul(gv,dry),.022),n1)
    M['sol']=g.out(c,r,n2)
    # ---- métal peint (3 teintes), usé aux arêtes
    def metal(nm,rgb,wear=1.,rust=.5,v=1.):
        g=G(nm)
        base=g.hsv(g.tex('green_metal_rust','Diffuse',.9),sa=.0,v=5.6*v); base=g.tint(base,rgb)
        base=g.mix(base,g.scale(base,.55),g.ss(g.noise(3.1,8,.6),.42,.72))
        steel=(.17,.165,.155); rst=g.hsv(g.tex('rust_coarse_01','Diffuse',.5),h=.505,sa=.42,v=.62)
        e=g.edge(.0045); fn=g.noise(38,8,.62); chip=g.ss(g.add(g.mul(g.ss(e,.01,.18),.42*wear),g.mul(fn,.62)),.50,.55)
        rn=g.add(g.mul(g.noise(4.2,12,.7,off=(5,2,8)),.8),g.mul(g.inv(g.ao(.05)),.22)); ru=g.ss(rn,.62-.1*rust,.655-.1*rust)
        scr=g.ss(g.noise(9,3,.5,sc=(1,1,26),off=(3,0,0)),.665,.70); scr=g.mul(scr,g.ss(g.noise(2.2),.48,.6))
        c=g.mix(base,rst,ru); c=g.mix(c,g.mix(steel,rst,g.ss(fn,.45,.6)),g.mx(chip,g.mul(scr,.7)))
        run=g.mul(g.ss(g.noise(7,6,.6,sc=(2.6,2.6,.12)),.55,.74),.5); c=g.mix(c,(.07,.062,.052),run)
        c=g.scale(c,g.ss(g.ao(.035),.25,.95,.30,1.))
        du=g.mul(g.ss(g.nz,.6,.95),g.ss(g.noise(6,9,.6),.30,.62)); c=g.mix(c,(.27,.262,.235),g.mul(du,.72))
        r=g.mix(g.add(.40,g.mul(g.noise(22),.22)),.86,ru); r=g.mix(r,.45,chip); r=g.mix(r,.94,du)
        h=g.sub(g.inv(g.mx(chip,g.mul(scr,.5))),g.mul(ru,.6)); n=g.bump(h,.00055); n=g.bump(g.tex('rust_coarse_01','Displacement',.35),g.add(.0002,g.mul(ru,.002)),n); n=g.bump(g.noise(11,2,.4),.0012,n)
        M[nm]=g.out(c,r,n)
    metal('tole',(.60,.78,.70)); metal('acier',(.17,.18,.18),.8,.9); metal('fenetre',(.42,.50,.47),1.1,1.2,.8); metal('porte',(.34,.50,.52),1.,.7)
    # ---- bois du plateau, gris-brun (jamais orange)
    g=G('bois')
    w=g.hsv(g.tex('weathered_planks','Diffuse',1.25,rot=(0,0,1.5708)),sa=.40,v=1.35); hw=g.tex('weathered_planks','Displacement',1.25,rot=(0,0,1.5708))
    w=g.tint(w,(.96,1.,.95)); st=g.ss(g.noise(3.3,8,.6,off=(2,2,2)),.50,.62); c=g.mix(w,g.tint(w,(.30,.29,.28)),g.mul(st,.8))
    wr=g.ss(g.add(g.mul(g.edge(.007),1.6),g.mul(g.noise(20),.25)),.20,.45); c=g.mix(c,(.36,.34,.30),g.mul(wr,.55))
    du=g.mul(g.ss(g.nz,.6,.95),g.ss(g.noise(4,9,.62),.42,.70)); c=g.mix(c,(.30,.29,.262),g.mul(du,.55)); c=g.scale(c,g.ss(g.ao(.06),.2,.95,.32,1.))
    r=g.mix(g.add(.55,g.mul(g.noise(17),.2)),.9,du); M['bois']=g.out(c,r,g.bump(hw,.006))
    # ---- papier, encre, gravats
    g=G('papier'); c=g.mix((.56,.54,.46),(.33,.31,.25),g.ss(g.noise(14,8,.6),.42,.7)); M['papier']=g.out(c,.9)
    g=G('encre'); M['encre']=g.out((.03,.035,.04),.8)
    g=G('gravat'); c=g.hsv(g.tex('cracked_concrete_wall','Diffuse',.7),sa=.3,v=.72); c=g.mix(c,(.16,.25,.24),g.ss(g.noise(9,2),.60,.61)); M['gravat']=g.out(c,.92,g.bump(g.noise(60,8,.7),.004))
    return M
