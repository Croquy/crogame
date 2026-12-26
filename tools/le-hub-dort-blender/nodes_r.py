# Mêmes matières que la première pièce, avec le sol et la peinture adaptés à la réserve (6 x 5,2 m, vert sauge). NEUF=1 : version remise en état.
import nodes,os,types
def lit(f):
    s=open(f).read().replace("g.sub(2.3,g.ma('ABSOLUTE',g.x))","g.sub(3.0,g.ma('ABSOLUTE',g.x))").replace("g.sub(2.2,g.ma('ABSOLUTE',g.y))","g.sub(2.6,g.ma('ABSOLUTE',g.add(g.y,6.7)))").replace("g.sub(g.x,.30),.80","g.add(g.x,.25),.62").replace("g.add(g.y,.10),1.15","g.add(g.y,5.6),.95").replace('(.62,.86,.80))\n        cream','(.80,.84,.60))\n        cream').replace("(.17,.45,.41)","(.30,.40,.27)").replace("(.60,.90,.83)","(.78,.86,.62)").replace("(.035,.075,.07)","(.05,.06,.045)").replace("(.035,.085,.078)","(.05,.065,.045)")
    m=types.ModuleType('x'); m.__file__=os.path.abspath(f); exec(compile(s,f,'exec'),m.__dict__); return m.mats()
def mats(neuf=int(os.environ.get('NEUF','0'))): return lit('nodes_neuf.py' if neuf else 'nodes.py')
