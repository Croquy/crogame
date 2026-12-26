# Mêmes surfaces après réparation : repeintes et nettoyées, mais pas neuves (petits éclats, patine, coups).
import nodes; from nodes import G
def mats():
    M={}
    for nm,ceil in (('mur',0),('plafond',1)):
        g=G(nm); big=g.noise(1.3,3,.5); fine=g.noise(5.5,12,.68,dist=.4)
        plast=g.hsv(g.tex('cracked_concrete_wall','Diffuse',2.2),sa=.3,v=1.0)
        lvl=g.add(g.add(g.mul(big,.45),g.mul(fine,.6)),g.mul(g.ss(g.z,.35,.0),.07)); peel=g.ss(lvl,.665,.672) if not ceil else g.ss(lvl,.70,.705)
        cream=g.tint(g.hsv(g.tex('painted_plaster_wall','Diffuse',1.9),sa=.18,v=1.22),(.96,.985,.93))
        if ceil: paint=cream
        else:
            teal=g.tint(g.hsv(g.tex('painted_plaster_wall','Diffuse',1.9),sa=.0,v=1.0),(.17,.45,.41)); teal=g.mix(teal,g.tint(g.hsv(g.tex('blue_plaster_weathered','Diffuse',1.8),h=.5,sa=.8,v=.95),(.60,.90,.83)),.35)
            wob=g.add(g.z,g.mul(g.noise(3,2),.004)); paint=g.mix(teal,cream,g.ss(wob,1.352,1.355)); band=g.mul(g.ss(wob,1.318,1.320),g.ss(wob,1.354,1.352)); paint=g.mix(paint,(.035,.085,.078),g.mul(band,.95))
        paint=g.scale(paint,g.ss(g.noise(2.1,6,.6),.25,.75,.90,1.04)); c=g.mix(paint,plast,g.mul(peel,.9))
        c=g.scale(c,g.ss(g.ao(.22),.15,.95,.62,1.)); roll=g.noise(75,3,.5)
        r=g.add(.50,g.mul(g.noise(9),.18)); M[nm]=g.out(c,r,g.bump(roll,.0009,g.bump(g.inv(peel),.0010,g.bump(g.tex('painted_plaster_wall','Displacement',.9),.0012))))
    g=G('sol'); tile=g.tint(g.hsv(g.tex('worn_tile_floor','Diffuse',1.5),sa=.35,v=4.1),(.92,1.0,.97)); tile=g.mix(tile,(.30,.335,.315),.30); ht=g.tex('worn_tile_floor','Displacement',1.5)
    c=g.scale(tile,g.ss(g.noise(2.4,8,.6),.25,.75,.84,1.05)); c=g.scale(c,g.ss(g.ao(.3),.15,.95,.55,1.))
    M['sol']=g.out(c,g.add(.22,g.mul(g.noise(5,10,.65),.34)),g.bump(ht,.0035))
    def metal(nm,rgb,wear,v=1.):
        g=G(nm); base=g.hsv(g.tex('green_metal_rust','Diffuse',.9),sa=.0,v=4.2*v); base=g.tint(g.mix(base,(.52*v,.52*v,.52*v),.72),rgb)
        base=g.scale(base,g.ss(g.noise(3.1,8,.6),.3,.75,1.03,.86)); e=g.edge(.0035); chip=g.ss(g.add(g.mul(g.ss(e,.01,.18),.30*wear),g.mul(g.noise(38,8,.62),.62)),.56,.60)
        c=g.mix(base,(.20,.205,.20),chip); c=g.scale(c,g.ss(g.ao(.03),.25,.95,.45,1.))
        M[nm]=g.out(c,g.mix(g.add(.30,g.mul(g.noise(14,6),.20)),.42,chip),g.bump(g.noise(11,2,.4),.0008,g.bump(g.inv(chip),.0004)))
    metal('tole',(.66,.92,.82),.9,1.0); metal('acier',(.26,.275,.27),.8,.9); metal('fenetre',(.24,.36,.33),.7,.9); metal('porte',(.34,.56,.55),.8)
    g=G('bois'); w=g.tint(g.hsv(g.tex('weathered_planks','Diffuse',1.25,rot=(0,0,1.5708)),sa=.55,v=1.30),(.86,.80,.68)); hw=g.tex('weathered_planks','Displacement',1.25,rot=(0,0,1.5708))
    c=g.mix(w,g.tint(w,(.55,.53,.50)),g.mul(g.ss(g.noise(3.3,8,.6,off=(2,2,2)),.55,.68),.35)); c=g.scale(c,g.ss(g.ao(.05),.2,.95,.5,1.)); M['bois']=g.out(c,g.add(.34,g.mul(g.noise(17),.16)),g.bump(hw,.0022))
    g=G('papier'); M['papier']=g.out((.66,.65,.58),.9); g=G('encre'); M['encre']=g.out((.03,.035,.04),.8)
    g=G('gravat'); c=g.hsv(g.tex('painted_plaster_wall','Diffuse',1.4),sa=.15,v=1.0); M['gravat']=g.out(g.scale(c,g.ss(g.ao(.06),.2,.95,.6,1.)),.6)
    return M
