# range les lumières calculées dans un seul fichier ; les photos restent de vraies images .webp (exigé par l'hébergement)
import os,json,shutil,glob
shutil.rmtree('dist',ignore_errors=True); shutil.copytree('web','dist',ignore=lambda d,f:[x for x in f if x.endswith('.hdr')]); ix={}; b=bytearray()
for f in sorted(os.listdir('web/data')):
    if f.endswith('.hdr'): d=open(f'web/data/{f}','rb').read(); ix[f'data/{f}']=['data/lumiere.bin',len(b),len(d)]; b+=d
open('dist/data/lumiere.bin','wb').write(b)
j=json.load(open('dist/data/scene.json')); j['pack']=ix; j['bytes']=sum(os.path.getsize(f) for f in glob.glob('dist/data/*.bin')+glob.glob('dist/tex/*')); json.dump(j,open('dist/data/scene.json','w'),ensure_ascii=False)
print(j['bytes']/1e6,sum(len(f) for _,_,f in os.walk('dist')))
