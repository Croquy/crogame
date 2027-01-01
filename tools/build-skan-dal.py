#!/usr/bin/env python3
"""Images de SKÅN-DAL (jeux/img/skan-dal/).
Usage :
  tools/build-skan-dal.py objets <dossier des sprites détourés>     un PNG transparent par objet, nommé comme son id (voir skan-dal-donnees.js),
                                                                   sorti de snippets/decoupe-planche.py (Ref_coding)
  tools/build-skan-dal.py fonds <planche.png> [modèle ESRGAN.pth]    la planche des 6 décors (3 x 2, légendes sous chaque vignette)
  tools/build-skan-dal.py fond <nom> <image> [modèle ESRGAN.pth]     remplace un seul décor : showroom, cuisine, enfants, bureau, entrepot, caisses, parking
Avec le modèle (RealESRGAN_x4plus_anime_6B.pth, releases GitHub de xinntao ; pip install torch spandrel), l'image est agrandie 4 fois avant d'être réduite.
"""
import sys, os
import numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'jeux', 'img', 'skan-dal')
os.makedirs(OUT, exist_ok=True)
NOMS = ['showroom', 'cuisine', 'enfants', 'bureau', 'entrepot', 'caisses']
# Version « sac » des objets en biais : redressés (degrés) et étirés (largeur, hauteur) pour remplir leurs cases.
SAC = {'etager': (11, 1.25, 1), 'barre_suivant': (18, 1.1, 1), 'spatul': (-49, 1, 1), 'rideau_douch': (0, .62, 1.25), 'rekin': (0, 1.25, 1), 'tapis': (0, 1.12, 1)}

def rogne(im):
    return im.crop(im.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox())

def objets(src):
    for f in sorted(os.listdir(src)):
        n = f[:-4]
        if not f.endswith('.png') or n == 'atlas': continue
        im = rogne(Image.open(os.path.join(src, f)).convert('RGBA'))
        im.save(f'{OUT}/{n}.webp', quality=88, method=6)
        if n in SAC:
            a, lx, ly = SAC[n]
            s = im.resize((im.width * 2, im.height * 2), Image.LANCZOS).rotate(-a, Image.BICUBIC, expand=True)
            s = rogne(s.resize((int(s.width * lx / 2), int(s.height * ly / 2)), Image.LANCZOS))
            s.save(f'{OUT}/{n}-sac.webp', quality=88, method=6)

def agrandit(im, modele):
    import torch
    from spandrel import ModelLoader
    m = ModelLoader().load_from_file(modele).eval()
    with torch.no_grad():
        t = torch.from_numpy(np.array(im.convert('RGB'))).float().permute(2, 0, 1)[None] / 255
        y = m(t)[0].clamp(0, 1).permute(1, 2, 0).numpy()
    return Image.fromarray((y * 255).round().astype(np.uint8))

def fond(nom, im, modele):
    im = im.convert('RGB')
    if modele: im = agrandit(im, modele)
    h = 900
    if im.height > h: im = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    im.save(f'{OUT}/fond-{nom}.webp', quality=82, method=6)
    print(nom, im.size)

mode, a = sys.argv[1], sys.argv[2:]
if mode == 'objets': objets(a[0])
elif mode == 'fonds':
    p = Image.open(a[0]).convert('RGB'); u = p.width / 1344
    for i, n in enumerate(NOMS):
        x = [0, 458, 906][i % 3]; y = [0, 385][i // 3]; l = [438, 429, 438][i % 3]; h = [339, 333][i // 3]
        fond(n, p.crop([round(v * u) for v in (x, y, x + l, y + h)]), a[1] if len(a) > 1 else None)
elif mode == 'fond': fond(a[0], Image.open(a[1]), a[2] if len(a) > 2 else None)
