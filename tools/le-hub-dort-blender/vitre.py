# Vitres : une seule texture pour toute la fenêtre. R = saleté, V = teinte de la saleté, B = éclat (tranche et fêlures), A = verre présent
import numpy as np,cv2,sys
from PIL import Image
out,neuf=sys.argv[1],len(sys.argv)>2
W,H=2048,1360; NC,NR=6,4; Wm,Hm=2.35,1.56; mx,mz=.045/Wm*W,.045/Hm*H; cw,ch=(W-2*mx)/NC,(H-2*mz)/NR; g=np.random.default_rng(21)
def noise(kx,ky,o=5,p=.6):
    t=np.zeros((H,W),'f4'); a=1.;s=0
    for i in range(o): t+=a*cv2.resize(g.random((min(H,ky*2**i)+3,min(W,kx*2**i)+3)).astype('f4'),(W,H),interpolation=cv2.INTER_CUBIC); s+=a; a*=p
    return t/s
Y,X=np.mgrid[0:H,0:W].astype('f4'); u=((X-mx)%cw)/cw; v=((Y-mz)%ch)/ch   # v=0 en haut du carreau
ci=np.clip((X-mx)//cw,0,NC-1).astype(int); cj=np.clip((Y-mz)//ch,0,NR-1).astype(int)
px=np.minimum(u,1-u)*cw; pt=v*ch; pb=(1-v)*ch; m=max(W,H)/1e3
grime=np.exp(-px/13)*.42+np.exp(-pt/10)*.35+np.exp(-pb/26)*.75; cor=np.exp(-np.hypot(px,pb)/62)
big=noise(7,5); mid=noise(26,18); fine=noise(180,130,4,.7); run=noise(210,4,3,.55); run2=noise(95,3,3,.6)
per=g.random((NR,NC))[cj,ci]; amt=.55+.75*per
film=.02+.13*np.clip((big-.40)*3,0,1)*mid*1.6
streak=np.clip((run-.57)*4.2,0,1)*np.clip(1.15-v*.9+big*.3,0,1)*.30+np.clip((run2-.60)*4,0,1)*.17
d=film+streak+(grime*(.35+.9*mid)+cor*.5)*(.55+.6*fine)
clean=np.clip((noise(9,7,4)-.52)*7,0,1); d*=1-.55*clean
for _ in range(900):   # traces de gouttes séchées
    x,y,r=g.integers(0,W),g.integers(0,H),g.uniform(1.2,4.6); cv2.circle(d,(int(x),int(y)),int(r)+1,float(d[y,x]+g.uniform(.05,.17)),1,cv2.LINE_AA)
d*=amt; edge=np.zeros((H,W),'f4'); A=np.ones((H,W),'f4')
def cell(i,j): return mx+i*cw,mz+(NR-1-j)*ch
S=2
def poly(img,pts,val): cv2.fillPoly(img,[np.round(np.array(pts)*16).astype('i4')],val,cv2.LINE_AA,4)
def line(p,q,w,val):
    cv2.line(edge,tuple(int(a*16) for a in p),tuple(int(a*16) for a in q),val,w,cv2.LINE_AA,4)
def crack(p,a,L,box,w=1,dep=0):
    p=np.array(p,'f8'); x0,y0,x1,y1=box; n=int(L/16)+1
    for k in range(n):
        a+=g.normal(0,.10); q=p+16*np.array([np.cos(a),np.sin(a)])
        if not(x0<p[0]<x1 and y0<p[1]<y1): return
        line(p,q,w+1,float(g.uniform(.45,.95))); p=q
        if dep<2 and g.random()<.055: crack(p,a+g.choice([-1,1])*g.uniform(.35,.8),L*.5,box,1,dep+1)
if not neuf:
    miss=[(1,3),(4,2),(5,0)]; broken=[(2,1),(4,3),(0,2)]; fele=[(3,2),(1,0)]
    for i,j in miss:   # carreau parti : il reste des dents de verre dans les coins
        x,y=cell(i,j); M=np.zeros((H,W),'f4'); cv2.rectangle(M,(int(x),int(y)),(int(x+cw),int(y+ch)),1.,-1)
        for cx,cy,sx,sy in ((x,y+ch,1,-1),(x+cw,y+ch,-1,-1),(x,y,1,1)):
            if g.random()<.8:
                a,b=g.uniform(.25,.75)*cw,g.uniform(.2,.6)*ch; T=[(cx-sx*3,cy-sy*3),(cx+sx*a,cy-sy*3),(cx+sx*a*g.uniform(.2,.4),cy+sy*b*g.uniform(.15,.35)),(cx-sx*3,cy+sy*b)]; poly(M,T,0.); line(T[1],T[2],5,.9); line(T[2],T[3],5,.8)
        A*=1-M
    for i,j in broken:   # impact : trou anguleux d'où partent des fêlures droites
        x,y=cell(i,j); c=np.array([x+cw*g.uniform(.40,.60),y+ch*g.uniform(.38,.58)]); n=int(g.integers(5,8)); P=[]; an=[]; a0=g.uniform(0,6)
        for k in range(n):   # bords droits loin du centre, pointes de verre vers l'intérieur
            w=2*np.pi/n; b0=a0+k*w; ro=g.uniform(.25,.44)*ch
            for a,r in ((b0+w*g.uniform(.10,.25),ro),(b0+w*g.uniform(.55,.72),ro*g.uniform(.8,1.1)),(b0+w*g.uniform(.90,1.02),ro*g.uniform(.45,.80))): P.append(c+r*np.array([np.cos(a),np.sin(a)])); an.append(a)
        n=len(P)
        poly(A,P,0.)
        for k in range(n): line(P[k],P[(k+1)%n],5,float(g.uniform(.55,1.)))
        for k in range(n):
            if k%2==0 or g.random()<.4: crack(P[k],an[k],cw*1.3,(x+2,y+2,x+cw-2,y+ch-2))
    for i,j in fele: x,y=cell(i,j); [crack((x+cw*.06,y+ch*.9),a,cw*1.6,(x+2,y+2,x+cw-2,y+ch-2)) for a in (-.45,-.95)]
else: d*=.10
A=cv2.GaussianBlur(A,(0,0),.7); edge=cv2.GaussianBlur(edge,(0,0),.8)*1.25*np.clip(A*1.5+.35,0,1)
tone=np.clip(mid*.8+fine*.3,0,1); im=(np.stack([np.clip(d,0,1),tone,np.clip(edge,0,1),A],2)*255).round().astype('u1')
# A passe dans un 2e bandeau : pas de canal alpha, le navigateur le prémultiplie parfois
Image.fromarray(np.concatenate([im[...,:3],np.repeat(im[...,3:],3,2)],0)).save(out,quality=88,method=5); print(im[...,0].mean()/255,im.shape)
