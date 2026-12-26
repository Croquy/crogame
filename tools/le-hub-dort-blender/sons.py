import subprocess,numpy as np,os,json,sys
from scipy.signal import butter,sosfiltfilt
SR=48000; OUT='../../jeux/le-hub-dort/son/'; os.makedirs(OUT,exist_ok=True)
def rd(f,ch=1,ss=None,t=None):
    c=['ffmpeg','-v','error']+(['-ss',str(ss)] if ss is not None else [])+(['-t',str(t)] if t else [])+['-i',f,'-ac',str(ch),'-ar',str(SR),'-f','f32le','-']; return np.frombuffer(subprocess.run(c,capture_output=True).stdout,'f4').reshape(-1,ch).copy()
def bp(a,lo,hi,o=2): return sosfiltfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),a,axis=0)
def wr(n,a,br='64k'):
    p=subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac',str(a.shape[1]),'-i','-','-c:a','libvorbis','-q:a','3',OUT+n+'.ogg'],input=a.astype('f4').tobytes()); return os.path.getsize(OUT+n+'.ogg')
rms=lambda a:float(np.sqrt((a**2).mean()))
# vent : 70 s calmes, étouffées par les murs, raccord en fondu de 6 s
w=rd('park_ambience_wind.wav',2); n=len(w)//SR; e=np.array([rms(bp(w[i*SR:(i+1)*SR],80,700)) for i in range(n-1)]); L=76
best=min(range(5,n-L-2),key=lambda i:e[i:i+L].std()/e[i:i+L].mean()+3*abs(e[i:i+6].mean()-e[i+L-6:i+L].mean())/e[i:i+L].mean()); a=bp(w[best*SR:(best+L)*SR],70,620,2)
# rafales trop fortes adoucies
env=np.sqrt(np.convolve((a**2).mean(1),np.ones(SR)/SR,'same'))+1e-6; a*=(np.median(env)/env)[:,None]**.8
F=6*SR; k=np.linspace(0,1,F)[:,None]; o=a[F:].copy(); o[-F:]=o[-F:]*np.cos(k*np.pi/2)+a[:F]*np.sin(k*np.pi/2); o*=.08/rms(o); print('vent depuis',best,'s, durée',len(o)/SR,'pic',abs(o).max(),'octets',wr('vent',np.clip(o,-1,1)))
two=np.concatenate([o,o]); j=len(o); s=lambda x:[round(rms(x[j+int(d*SR):j+int((d+.5)*SR)]),3) for d in np.arange(-3,3,.5)]; print(' niveaux autour du raccord',s(two),'saut',abs(two[j]-two[j-1]).max(),'écart habituel',np.abs(np.diff(o,axis=0)).max())
def one(n,a,peak=.6,fi=.004,fo=.06):
    a=a.copy(); m=np.abs(a).max(1); t=np.where(m>m.max()*.02)[0]; a=a[max(0,t[0]-200):t[-1]+2000]; i=int(fi*SR); q=min(len(a)//2,int(fo*SR)); a[:i]*=np.linspace(0,1,i)[:,None]; a[-q:]*=np.linspace(1,0,q)[:,None]; a*=peak/np.abs(a).max(); return round(len(a)/SR,2),wr(n,a)
# oiseaux : phrases séparées par des silences, un peu étouffées
b=bp(rd('birds-isaiah658_0.ogg'),1200,6500); v=np.convolve(np.abs(b[:,0]),np.ones(4800)/4800,'same'); on=v>np.quantile(v,.45)*.8; seg=[]; i=0
while i<len(on):
    if on[i]:
        j=i
        while j<len(on) and on[j:j+int(.28*SR)].any(): j+=int(.05*SR)
        if .5<(j-i)/SR<5: seg.append((i,j))
        i=j
    i+=480
print('oiseaux',len(seg),[round((j-i)/SR,1) for i,j in seg]); seg=sorted(seg,key=lambda s:-rms(b[s[0]:s[1]]))[:6]
if len(seg)<4: seg=[(int(x*SR),int((x+d)*SR)) for x,d in ((1,3.2),(8.3,2.8),(12.6,2.6),(24.8,3.2))]
for q,(i,j) in enumerate(seg): print(' oiseau',q,one(f'oiseau{q}',b[i:j],.5,.15,.35))
# gouttes : attaques les plus nettes du sous-sol
g=bp(rd('atmosbasement.mp3_.flac'),500,9000); m=np.convolve(np.abs(g[:,0]),np.ones(240)/240,'same'); T=[]; mm=m.copy()
while len(T)<5: i=int(mm.argmax()); T.append(i); mm[max(0,i-SR):i+SR]=0
for q,i in enumerate(T): x=g[max(0,i-int(.03*SR)):i+int(.75*SR)].copy(); x*=np.exp(-np.arange(len(x))/SR*4.2)[:,None]; print(' goutte',q,round(i/SR,1),one(f'goutte{q}',x,.5,.006,.3))
S=dict(craque0='v/floor_creak1.wav',craque1='v/floor_creak2.wav',craque2='v/floor_creak3.wav',craque3='k/OGG/creak2.ogg',ouvre='v/drawer_open.wav',ferme='v/drawer_close.wav',lampe='v/switch_on.wav',page='v/turn_page.wav',pose='k/OGG/metalClick.ogg',prend='k/OGG/handleSmallLeather.ogg',sac='k/OGG/clothBelt.ogg',tape='v/clang_metal.wav',bois='k/OGG/bookPlace1.ogg',**{f'pas{i}':f'k/OGG/footstep0{i}.ogg' for i in range(5)})
tot=0
for n,f in S.items(): a=rd(f); d,z=one(n,bp(a,60,11000),.6); print(' ',n,round(len(a)/SR,2),d,z)
print('total',sum(os.path.getsize(OUT+f) for f in os.listdir(OUT))/1e3,'Ko')
