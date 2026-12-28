#!/usr/bin/env python3
"""Motifs abstraits de Sable chill (dunes, nuages, vitraux, cœurs, mandalas…), dessinés par le calcul : aucune image à générer.
Usage : tools/build-sable-motifs.py [planche.png]
Écrit jeux/img/sable/m<n>.webp (ce qu'on voit) et jeux/sable-motifs.js (la famille de couleur de chaque grain, même format que
sable-tableaux.js). Ajouter un motif : une ligne dans LISTE (à la fin, sinon tous les niveaux changent de dessin).
"""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
W, H, Z = 252, 216, 3
A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
Y, X = np.mgrid[0:H * Z, 0:W * Z]
X = (X - W * Z / 2) / (H * Z / 2); Y = (Y - H * Z / 2) / (H * Z / 2)      # le demi-côté vertical vaut 1
R = np.hypot(X, Y); T = np.arctan2(Y, X)
hx = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
# fond, puis 4 couleurs franches
PAL = {
 'licorne': '#6b4fc4 #ff8ecb #7fdcf2 #ffe08a #f6efff', 'galaxie': '#2b2470 #8a4de8 #ff5fb8 #45c8ee #ffd36b',
 'lagon': '#0e6f8f #39d0c8 #b9f3e4 #ff9fc0 #ffd98a', 'bonbon': '#ff6fae #fff0f7 #8b6cf0 #6fe0d2 #ffcf5c',
 'fleurs': '#3f9b78 #ff9ec4 #ffd9e6 #c07be8 #ffe07a', 'couchant': '#7a2f8f #ff6b6b #ffa94d #ffe29a #f29ac8',
 'aurore': '#1f3a7a #43e0b0 #7db4ff #d08bff #f7f3a6', 'pourpre': '#5a1f7d #e056b8 #ff9fd6 #9b8cff #ffd0a0',
 'foret': '#1d6b5a #7fdc8c #d8f59a #ff9fb8 #ffe28a', 'royal': '#1c3f9c #4fb3ff #e9f4ff #b06cf0 #ffc94d'}

class Toile:
    """Des formes posées les unes sur les autres : chacune a une couleur, un bombé et un dégradé."""
    def __init__(s, pal, graine):
        s.c = [hx(h) for h in PAL[pal].split()]; s.r = np.random.default_rng(graine)
        s.f = np.zeros(X.shape, int); s.h = np.zeros(X.shape); s.t = .5 + .35 * np.cos(R * 3); s.o = np.zeros(X.shape); s.n = 0
    def pose(s, d, coul, bombe=.05, t=None, filet=.007):
        """d : distance au bord, positive à l'intérieur."""
        m = d > 0; s.n += .02
        s.f[m] = coul; b = np.clip(d / bombe, 0, 1); s.h[m] = (s.n + np.sqrt(1 - (1 - b) ** 2) * bombe * .9)[m]
        s.t[m] = (np.clip(d / (bombe * 2.2), 0, 1) if t is None else np.broadcast_to(np.clip(t, 0, 1), d.shape))[m]
        s.o[m] = 0
        if filet: s.o = np.maximum(s.o, np.clip(1.6 - np.abs(d) / filet, 0, 1))
    def rendu(s):
        c = np.array(s.c)[s.f]; t = s.t[..., None]; hsv = c / 255
        fonce = hsv ** 1.7 * .62; clair = 1 - (1 - hsv) * .5
        im = np.where(t < .5, fonce + (hsv - fonce) * t * 2, hsv + (clair - hsv) * (t - .5) * 2)
        o = s.o[..., None]; im = im * (1 - o) + np.array([1., .84, .5]) * o          # filets dorés
        h = nd.gaussian_filter(s.h + s.o * .012, 1.6); gy, gx = np.gradient(h, 2 / (H * Z)); n = np.sqrt(gx ** 2 + gy ** 2 + 1)
        l = (-.5 * gx - .62 * gy + .6) / n; l = l / .6
        im = im * np.clip(.42 + .58 * l, .35, 1.4)[..., None] + np.clip(l - 1.18, 0, 1)[..., None] * .5
        ao = nd.gaussian_filter(s.h, 9) - s.h; im *= (1 - np.clip(ao * 5, 0, .4))[..., None]
        g = s.r.random(X.shape); im += (nd.gaussian_filter(g - .5, .7) * .22)[..., None]; im[g > .9985] += .4       # grain et paillettes
        im = (np.clip(im, 0, 1) * 255).reshape(H, Z, W, Z, 3).mean((1, 3))
        return im.astype('uint8'), s.f.reshape(H, Z, W, Z)[:, 1, :, 1]

def petales(n, r0, r1, larg=1., rot=0., pointe=1.):
    """Distance au bord d'une couronne de n pétales allant de r0 à r1."""
    a = (T + rot) % (2 * np.pi / n) - np.pi / n; x = R * np.cos(a) - r0; y = np.abs(R * np.sin(a)); L = r1 - r0
    u = np.clip(x / L, 0, 1); w = larg * np.sin(np.pi * u ** (.8 * pointe)) ** .8 * min(L * .5, np.pi / n * (r0 + r1) * .55)
    return np.where((x > 0) & (x < L), w - y, -1.) * .8, u
def disque(r): return r - R
def feston(n, r, amp, rot=0): return r + amp * np.abs(np.cos((T + rot) * n / 2)) - R
def perles(n, r, t, rot=0):
    a = (T + rot) % (2 * np.pi / n) - np.pi / n; return t - np.hypot(R * np.cos(a) - r, R * np.sin(a))
def bruit(g, e, o=1): 
    r = g.random((int(H * Z / 8) + 1, int(W * Z / 8) + 1)); b = nd.zoom(nd.gaussian_filter(r, e, mode='wrap'), 8, order=1)[:H * Z, :W * Z]; return (b - b.mean()) / b.std()

def mandala(s, n, v):
    s.pose(feston(n * 2, 1.02, .1), 1, .06, .3 + .5 * np.cos(T * n * 2) ** 2 * R)
    d, u = petales(n, .5, 1.12, 1.05, 0, .9); s.pose(d, 2, .09, 1 - u * .8)
    d, u = petales(n, .56, .98, .55, 0, .9); s.pose(d, 4, .05, u)
    d, u = petales(n, .34, .9, .8, np.pi / n, 1.1); s.pose(d, 3 if v % 2 else 1, .07, 1 - u * .7)
    s.pose(feston(n, .52, .07), 0, .05, R * 1.6)
    d, u = petales(n, .16, .54, 1.1, 0); s.pose(d, 3 if v % 2 == 0 else 1, .06, 1.1 - u)
    s.pose(perles(n, .6, .035, np.pi / n), 4, .03)
    s.pose(disque(.21), 4, .06); d, u = petales(8, .02, .2, .9); s.pose(d, 2, .03, u); s.pose(disque(.06), 4, .05)
def dentelle(s, n, v):
    for i, (r, c) in enumerate([(1.13, 1), (.9, 2), (.68, 3), (.46, 1), (.27, 4)]):
        s.pose(feston(n, r - .06, .09, np.pi / n * (i % 2)), c, .07, .2 + .8 * np.abs(np.sin((T + np.pi / n * (i % 2 + 1)) * n / 2)))
        s.pose(perles(n, r - .1, .03 + .01 * (r > .5), np.pi / n * (i % 2 + 1)), 4 if c != 4 else 2, .03)
        s.pose(perles(n * 3, r - .19, .013, 0), 0, .01, filet=0) if r > .5 else 0
    d, u = petales(6, .02, .2, 1); s.pose(d, 2, .04, u)
def spirale(s, n, v):
    k = 2.2 + v % 3 * .5; a = (T + k * np.log(R + .06) * 1.5) % (2 * np.pi); b = a / (2 * np.pi) * n; i = b.astype(int); f = b - i
    d = np.minimum(f, 1 - f) * R * 2 * np.pi / n * .45
    for j in range(n): s.pose(np.where(i == j, d, -1), [1, 2, 3, 4][j % (4 if n % 4 == 0 else 3)], .07, .15 + f)
    # perles le long des bras
    q = (np.log(R + .06) * 5) % 1 - .5; p = np.hypot((f - .5) * 2 * np.pi / n, q / 5 * 1.6) * (R + .02); s.pose(np.where(R > .16, .045 * np.sqrt(R) * 1.1 - p, -1), 4, .03)
    s.pose(disque(.14), 4, .08)
def tournesol(s, n, v):
    a = np.pi * (3 - 5 ** .5); N = 150; k = np.arange(1, N); r = .092 * np.sqrt(k); th = k * a; D = np.full(X.shape, 9.); I = np.zeros(X.shape, int)
    for q, (rr, t) in enumerate(zip(r, th)):
        e = np.hypot(X - rr * np.cos(t), Y - rr * np.sin(t)) / (.045 + rr * .055); m = e < D; D[m] = e[m]; I[m] = q
    d = (1 - D) * .06; bande = (I % n); s.f[D < 2.2] = np.array([1, 2, 3, 4])[bande % 4][D < 2.2]
    for j in range(n): s.pose(np.where(bande == j, d, -1), j % 4 + 1, .05, 1.1 - D * .8)
def agate(s, n, v):
    b = bruit(s.r, 7) * .11 + bruit(s.r, 3) * .035; r = np.hypot(X * .82 - .12 * (v % 3 - 1), Y) + b; q = r * n; i = np.floor(q).astype(int); f = q - i
    for j in range(max(0, i.min()), i.max() + 1): s.pose(np.where(i == j, np.minimum(f, 1 - f) / n, -1), [4, 1, 2, 0, 3][j % 5], .05, .5 + .5 * np.sin(f * 9 + j), .006)
def ecailles(s, n, v):
    q = 2.6 / n
    for l in range(-1, 2 * n + 2):
        cy = -1.25 + l * q * .55; ox = q / 2 * (l % 2); x = (X + ox + 9 * q) % q - q / 2; col = np.floor((X + ox + 9 * q) / q).astype(int); d0 = np.hypot(x, Y - cy); coul = (col + l * (v % 2 + 1) // 1) % 4 + 1
        for j in range(1, 5):
            m = np.where(coul == j, q * .56 - d0, -1); s.pose(m, j, .05, .25 + .75 * (np.sin(d0 / q * 32) * .5 + .5), .008)
            s.pose(np.where(coul == j, q * .2 - d0, -1), j % 4 + 1, .04)
def kaleido(s, n, v):
    a = np.abs((T + np.pi / n) % (2 * np.pi / n) - np.pi / n); x, y = R * np.cos(a), R * np.sin(a); g = s.r; p = g.random((11, 2)) * [1.35, .62] ; c = np.arange(11) % 4 + 1; g.shuffle(c)
    D = np.stack([np.hypot(x - q[0], y - q[1]) for q in p]); o = np.sort(D, 0); i = D.argmin(0); d = (o[1] - o[0]) / 2
    for j in range(11): s.pose(np.where(i == j, d, -1), c[j], .06, 1 - o[0] * 2.4, .009)
    dd, u = petales(n, .02, .34, 1); s.pose(dd, 4, .05, u); s.pose(disque(.08), 2, .05)
def rosace(s, n, v):
    s.pose(disque(1.06), 0, .05); 
    for k, (r0, r1, c, rot, m) in enumerate([(.66, 1.0, 1, 0, 2), (.66, 1.0, 2, np.pi / n / 2, 2), (.3, .68, 3, 0, 1), (.3, .62, 4, np.pi / n, 1)]):
        d, u = petales(n * m, r0, r1, 1.25, rot, .7); s.pose(d, c, .05, 1 - u * .8, .012)
    s.pose(perles(n, .83, .05, np.pi / n * .0), 3, .04); s.pose(disque(.3), 1, .06, R * 3); d, u = petales(n, .04, .29, 1.1); s.pose(d, 2, .04, u); s.pose(disque(.07), 4, .05)
def parterre(s, n, v):
    """Des fleurs de toutes les tailles, les petites dessous."""
    global R, T
    R0, T0 = R, T; g = s.r; P = []
    for q in range(4000):
        r = [.56, .44, .34, .24][min(3, len(P) // 3)]; x, y = g.uniform(-1.15, 1.15), g.uniform(-.98, .98)
        if all(np.hypot(x - a, y - b) > (r + c) * .86 for a, b, c in P): P.append((x, y, r))
        if len(P) >= 9 + n: break
    for k, (x, y, r) in enumerate(P[::-1]):
        R = np.hypot(X - x, Y - y); T = np.arctan2(Y - y, X - x) + k; c = k % 4 + 1; m = 5 + (k + v) % 4
        d, u = petales(m, r * .1, r * 1.05, 1.5, np.pi / m, .75); s.pose(d, c, r * .16, 1 - u * .75)
        d, u = petales(m, r * .1, r * .95, 1.4, 0, .75); s.pose(d, c, r * .16, 1.1 - u * .7)
        d, u = petales(m, r * .08, r * .5, 1.2, 0, .8); s.pose(d, c % 4 + 1, r * .1, u)
        s.pose(disque(r * .17), 4 if c % 4 != 3 else 2, r * .12)
    R, T = R0, T0
def etoile(s, n, v):
    for r, c, rot in [(1.25, 1, 0), (1.0, 2, .5), (.78, 3, 0), (.55, 4, .5), (.34, 1, 0)]:
        a = np.abs((T + rot * 2 * np.pi / n) % (2 * np.pi / n) - np.pi / n); d = (r * .62 + (r * .38) * (a / (np.pi / n)) ** 1.0 - R) * .8
        s.pose(d, c, .08, .25 + .75 * ((T + rot * 2 * np.pi / n) % (np.pi / n) / (np.pi / n)), .01)
    d, u = petales(n, .02, .2, 1); s.pose(d, 3, .04, u)

# ── Motifs qui ne tournent pas autour d'un centre (28/12/2026 : « j'en ai marre des spirales ») ──
def poly(P):
    """Distance au bord d'un polygone convexe, positive à l'intérieur."""
    P = np.array(P, float); q = np.roll(P, -1, 0); s = np.sign(np.sum(P[:, 0] * q[:, 1] - q[:, 0] * P[:, 1])); d = np.full(X.shape, 9.)
    for a, b in zip(P, q):
        e = b - a; d = np.minimum(d, s * (e[0] * (Y - a[1]) - e[1] * (X - a[0])) / np.hypot(*e))
    return d
def ellipse(x, y, rx, ry, a=0):
    c, s_ = np.cos(a), np.sin(a); u = (X - x) * c + (Y - y) * s_; v = -(X - x) * s_ + (Y - y) * c; return (1 - np.hypot(u / rx, v / ry)) * min(rx, ry), u / rx, v / ry
def onde(g, x, n=3): return sum(g.uniform(.3, 1) / k * np.sin(x * k * g.uniform(1.2, 2.2) + g.uniform(0, 6)) for k in range(1, n + 1))
def semis(g, rs, serre=.9):
    P = []
    for r in rs:
        for _ in range(400):
            x, y = g.uniform(-1.15, 1.15), g.uniform(-1, 1)
            if all(np.hypot(x - a, y - b) > (r + c) * serre for a, b, c in P): P.append((x, y, r)); break
    return P
def dunes(s, n, v):
    g = s.r; s.t = .75 - Y * .35; x, y, r = g.uniform(-.7, .7), -.55, g.uniform(.2, .3); s.pose(r - np.hypot(X - x, Y - y), 4, .08, .9 - (Y - y))
    for i in range(n):
        l = -.35 + 1.25 * i / n + .13 * onde(g, X * 1.5); d = Y - l; s.pose(d, [1, 3, 2, 1, 3, 2, 4][(i + v) % 7], .12, .95 - d * 1.6 + .12 * np.sin(d * 60 + onde(g, X * 2) * 2), .01)
def feuillage(s, n, v):
    g = s.r; P = semis(g, [.5] * 4 + [.4] * 7 + [.3] * n, .62)
    for i, (x, y, r) in enumerate(P[::-1]):
        a = g.uniform(0, 6.28); d, u, w = ellipse(x, y, r, r * .42, a); f = np.clip(1 - np.abs(w) * 1.1 - u * .15, 0, 1); d = np.minimum(d, (np.clip(1 - u * u, 0, 1) ** 1.1 - np.abs(w)) * r * .42)
        c = i % 4 + 1; s.pose(d, c, .06, f * .75 + .25 * np.abs(np.sin((u * 5 - np.abs(w) * 3) * 3)), .009); s.pose(np.minimum(d, .009 - np.abs(w) * r * .42), c, .01, filet=.005)
def vitrail(s, n, v):
    g = s.r; p = g.uniform([-1.25, -1.1], [1.25, 1.1], (n, 2))
    for _ in range(3):
        q = np.array([np.hypot(X - a, Y - b) for a, b in p]).argmin(0); p = np.array([[X[q == i].mean(), Y[q == i].mean()] if (q == i).any() else p[i] for i in range(n)])
    D = np.stack([np.hypot(X - a, Y - b) for a, b in p]); o = np.sort(D, 0)[:2]; i = D.argmin(0); e = np.array([[a * .8 + b * 1.1] for a, b in p])[:, 0]; r = np.argsort(np.argsort(e + g.normal(0, .35, n))) * 5 // n
    for j in range(n): s.pose(np.where(i == j, (o[1] - o[0]) / 2 - .012, -1), r[j], .05, .35 + .6 * ((X - p[j][0]) * .8 - (Y - p[j][1])) + .3, .012)
def coeurs(s, n, v):
    P = semis(s.r, [.52, .42, .36] + [.27] * 5 + [.17] * n, .84)
    for i, (x, y, r) in enumerate(P[::-1]):
        a = s.r.uniform(-.45, .45); u = ((X - x) * np.cos(a) + (Y - y) * np.sin(a)) / r; w = (-(X - x) * np.sin(a) + (Y - y) * np.cos(a)) / r + .1
        h = lambda k: k - np.sqrt((u * 1.05) ** 2 + (w * 1.1 + .62 * np.sqrt(np.abs(u) + .02) * -1 + .28) ** 2)
        for k, c in ((.86, i % 4 + 1), (.56, (i + 1) % 4 + 1), (.27, i % 4 + 1)): s.pose(h(k) * r, c, r * .22, .95 - np.hypot(u + .3, w + .4) * .55, .009)
def cristaux(s, n, v):
    g = s.r; s.t = .7 - Y * .4
    for i in range(n):
        x = g.uniform(-1.2, 1.2); L = g.uniform(.7, 1.75) * (1 - i / n * .6); w = g.uniform(.12, .22); a = x * .35 + g.uniform(-.2, .2); c = i % 4 + 1; B = np.array([x * .9, 1.1]); u = np.array([np.sin(a), -np.cos(a)]); p = np.array([-u[1], u[0]])
        for k, (e0, e1, t) in enumerate([(-1, -.25, .3), (-.25, .45, .62), (.45, 1, .95)]):
            s.pose(poly([B + p * w * e0, B + u * L * .82 + p * w * e0 * .95, B + u * L * (1 if k == 1 else .985) + p * w * (.1 if k == 1 else .1 * np.sign(k - 1)), B + u * L * .82 + p * w * e1 * .95, B + p * w * e1]), c, .03, t + .25 * np.sin((X * u[0] + Y * u[1]) * 3), .007)
def nuages(s, n, v):
    g = s.r; s.t = .35 - Y * .4
    for x, y, r in semis(g, [.07] * 9 + [.045] * 14, 1.6): 
        a = np.arctan2(Y - y, X - x); s.pose(r * (.62 + .38 * np.cos(a * 5 + 1.5)) - np.hypot(X - x, Y - y), 4, .03, .9)
    for i in range(n):
        y0 = -.6 + 1.6 * i / n; c = i % 3 + 1; x0 = g.uniform(-1.1, 1.1); W_ = g.uniform(.55, .95); q = [(x0 + W_ * u, y0 - .16 * (1 - u * u) + g.uniform(-.03, .03), g.uniform(.15, .24) * (1.25 - abs(u))) for u in np.linspace(-1, 1, 8)]
        for x, y, r in q[::2] + q[1::2]: d = r - np.hypot(X - x, Y - y); s.pose(d, c, r * .8, .95 - (Y - y + r) / r * .4, .006)
def bulles(s, n, v):
    P = semis(s.r, [.5, .4, .34, .3] + [.22] * 6 + [.14] * n + [.08] * 26, 1.0); s.t = .3 + .25 * np.sin(X * 2 + Y * 3)
    for i, (x, y, r) in enumerate(P):
        d = r - np.hypot(X - x, Y - y); c = i % 4 + 1; s.pose(d, c, r * .9, .35 + .6 * (d / r) + .2 * np.sin(d / r * 9), .009)
        e = ellipse(x - r * .38, y - r * .42, r * .24, r * .12, -.7)[0]; m = e > 0; s.t[m] = 1; s.pose(np.minimum(d, .16 * r - np.abs(d - r * .34)), c % 4 + 1, r * .12, .7) if r > .2 else None
def patchwork(s, n, v):
    g = s.r; B = [(-1.2, -1.02, 1.2, 1.02)]
    while len(B) < n:
        i = max(range(len(B)), key=lambda k: (B[k][2] - B[k][0]) * (B[k][3] - B[k][1]) * g.uniform(.6, 1)); a, b, c, d = B.pop(i); f = g.uniform(.36, .64)
        B += [(a, b, a + (c - a) * f, d), (a + (c - a) * f, b, c, d)] if c - a > d - b else [(a, b, c, b + (d - b) * f), (a, b + (d - b) * f, c, d)]
    for i, (a, b, c, d) in enumerate(B):
        e = np.minimum(np.minimum(X - a, c - X), np.minimum(Y - b, d - Y)) - .008; k = i % 4 + 1; x, y = (a + c) / 2, (b + d) / 2; r = min(c - a, d - b) / 2; k2 = (k + 1) % 4 + 1; u, w = X - x, Y - y; R2 = np.hypot(u, w); A2 = np.arctan2(w, u)
        s.pose(e, k, .05, .45 + .4 * np.sin((u + w * (-1) ** i) * 16) ** 2, .008); z = i % 5
        if z == 0: s.pose(r * (.62 + .16 * np.cos(A2 * 5)) - R2, k2, .07, 1 - R2 / r * .6); s.pose(r * .2 - R2, 4, .05)
        if z == 1: s.pose(np.minimum(e, r * .72 - np.abs(u) - np.abs(w)), k2, .06, .8); s.pose(r * .36 - np.abs(u) - np.abs(w), k, .05, .9)
        if z == 2:
            for q in range(4): s.pose(np.minimum(e, r * .27 - np.hypot(u - r * .45 * (-1) ** q, w - r * .45 * (-1) ** (q // 2))), k2, .06, .85)
        if z == 3: s.pose(np.minimum(e, np.minimum(u + w, 9)), k2, .05, .3 + .6 * np.sin((u + w) * 14) ** 2)
        if z == 4: s.pose(r * (.45 + .33 * np.cos(A2 * 2) ** 2) - R2, k2, .06, 1 - R2 / r * .7)
def cite(s, n, v):
    g = s.r; s.t = .3 - Y * .45; x = g.uniform(-.8, .8); s.pose(.27 - np.hypot(X - x, Y + .55), 4, .1, .95)
    for l in range(3):
        a = -1.25
        while a < 1.2:
            w = g.uniform(.2, .36); h = g.uniform(-.55, 0) + l * .38; c = [3, 1, 2][l] if g.random() < .7 else [1, 2, 3][l]; d = np.minimum(np.minimum(X - a, a + w - X), Y - h); z = g.integers(4)
            if z == 1: d = np.maximum(d, np.minimum(Y - h + w * .8 - np.abs(X - a - w / 2) * 1.6, h + .02 - Y))
            if z == 2: d = np.maximum(d, w / 2 - np.hypot(X - a - w / 2, Y - h))
            s.pose(d, c, .035, .85 - (Y - h) * .55, .008); m = w / 3
            for q in range(2):
                for y in np.arange(h + .1, 1, .17):
                    if g.random() < .72: s.pose(np.minimum(.028 - np.abs(X - a - m * (q + 1)), .042 - np.abs(Y - y)), 4, .02, .95, .005)
            a += w + g.uniform(-.02, .03)
def papillons(s, n, v):
    P = semis(s.r, [.5, .42] + [.34] * 4 + [.22] * n, .88); s.t = .4 + .2 * np.sin(X * 3 - Y * 2)
    for i, (x, y, r) in enumerate(P):
        a = s.r.uniform(-.8, .8); u = np.abs(((X - x) * np.cos(a) + (Y - y) * np.sin(a)) / r); w = (-(X - x) * np.sin(a) + (Y - y) * np.cos(a)) / r; c = i % 4 + 1; c2 = (i + 1) % 4 + 1
        E = lambda cx, cy, rx, ry, t: (1 - np.hypot(((u - cx) * np.cos(t) + (w - cy) * np.sin(t)) / rx, (-(u - cx) * np.sin(t) + (w - cy) * np.cos(t)) / ry)) * min(rx, ry) * r
        s.pose(E(.4, .38, .34, .27, .7), c2, r * .12, 1 - np.hypot(u, w) * .5); s.pose(E(.38, .36, .17, .12, .7), c, r * .08, .8)
        s.pose(E(.5, -.3, .5, .33, -.55), c, r * .14, 1.05 - np.hypot(u, w) * .6); s.pose(E(.58, -.36, .24, .16, -.55), c2, r * .08, .9); s.pose(E(.8, -.52, .07, .07, 0), 4, r * .05, 1)
        s.pose(E(0, 0, .07, .42, 0), 0, r * .05, .4)

F = dict(mandala=mandala, dentelle=dentelle, spirale=spirale, tournesol=tournesol, agate=agate, ecailles=ecailles, kaleido=kaleido, rosace=rosace, parterre=parterre, etoile=etoile)
NOM = dict(mandala='Mandala', dentelle='Dentelle', spirale='Spirale', tournesol='Perles en spirale', agate='Agate', ecailles='Écailles', kaleido='Kaléidoscope', rosace='Rosace', parterre='Parterre', etoile='Étoile')
SUF = dict(licorne='licorne', galaxie='galaxie', lagon='du lagon', bonbon='bonbon', fleurs='en fleurs', couchant='du couchant', aurore='d’aurore', pourpre='pourpre', foret='des fées', royal='royale')
N = dict(mandala=[8, 10, 12, 6], dentelle=[10, 12, 14, 8], spirale=[8, 4, 6, 12], tournesol=[5, 8, 3, 13], agate=[7, 6, 8, 7], ecailles=[5, 6, 4, 5], kaleido=[6, 8, 5, 10], rosace=[8, 6, 10, 12], parterre=[5, 3, 8, 6], etoile=[8, 6, 10, 12])
gen, pal = list(F), list(PAL)
ANCIENS = [(gen[i % 10], pal[(i * 3 + [0, 4, 7, 1][i // 10]) % 10], N[gen[i % 10]][i // 10], i) for i in range(40)]
# Les ronds et les spirales lassaient : on n'en garde que quelques-uns (numéros d'origine, car l'image en dépend), le reste est fait de scènes et de semis.
GARDES = [0, 4, 6, 8, 9, 12, 17, 18, 21, 24, 26, 28, 35]
F2 = dict(dunes=dunes, papillons=papillons, vitrail=vitrail, nuages=nuages, coeurs=coeurs, cristaux=cristaux, feuillage=feuillage, cite=cite, bulles=bulles, patchwork=patchwork); F.update(F2)
NOM.update(dunes='Dunes', papillons='Papillons', vitrail='Vitrail', nuages='Nuages', coeurs='Cœurs', cristaux='Cristaux', feuillage='Feuillage', cite='Cité', bulles='Bulles', patchwork='Patchwork')
N2 = dict(dunes=[7, 6, 8], papillons=[6, 8, 7], vitrail=[26, 38, 20], nuages=[8, 7, 9], coeurs=[10, 12, 9], cristaux=[17, 20, 15], feuillage=[14, 10, 16], cite=[0, 0, 0], bulles=[8, 10, 9], patchwork=[14, 18, 11])
LISTE = [ANCIENS[i] for i in GARDES] + [(g, pal[(i * 3 + [0, 4, 7][v]) % 10], N2[g][v], 40 + v * 10 + i) for v in range(3) for i, g in enumerate(F2) if g != 'dunes' or v == 0]

def main():
    ici = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'jeux'); out = []; ims = []
    os.makedirs(ici + '/img/sable', exist_ok=True)
    for f in os.listdir(ici + '/img/sable'):
        if f[0] == 'm' and f[1:-5].isdigit(): os.remove(f'{ici}/img/sable/{f}')        # les motifs retirés de la liste
    for g, p, n, i in LISTE:
        s = Toile(p, 100 + i); F[g](s, n, i // 10); im, fam = s.rendu()
        # carte de jeu : zones simplifiées, miettes retirées, numéros resserrés
        S = np.stack([nd.gaussian_filter((fam == c).astype(float), 3.2) for c in range(5)]); L = S.argmax(0)
        for c in range(5):
            l, k = nd.label(L == c); sz = nd.sum(L == c, l, range(1, k + 1)) if k else []
            for q, a in enumerate(sz):
                if a < 170: S[c][l == q + 1] = -1
        L = S.argmax(0); part = np.bincount(L.ravel(), minlength=5) / L.size
        while (part[part > 0] < .04).any():
            c = np.where(part > 0, part, 9).argmin(); S[c] = -2; L = S.argmax(0); part = np.bincount(L.ravel(), minlength=5) / L.size
        ids = [c for c in range(5) if part[c] > 0]; M = np.searchsorted(ids, L); cols = ['#%02x%02x%02x' % tuple(int(v) for v in s.c[c]) for c in ids]
        k = 'm%d' % i; Image.fromarray(im).save(f'{ici}/img/sable/{k}.webp', quality=86, method=6); v = M.ravel(); d = ''; a = 0
        while a < len(v):
            b = a
            while b < len(v) and v[b] == v[a] and b - a < 640: b += 1
            d += A[v[a] * 10 + (b - a - 1) // 64] + A[(b - a - 1) % 64]; a = b
        out.append(dict(k=k, n=NOM[g] + ' ' + SUF[p], p=cols, d=d))
        if len(sys.argv) > 1: ims.append(np.vstack([im, np.array([hx(c) for c in cols])[M].astype('uint8')]))
    open(ici + '/sable-motifs.js', 'w').write('// Généré par tools/build-sable-motifs.py, ne pas modifier à la main.\nself.MOTIFS=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(len(out), 'motifs', len(json.dumps(out)) // 1024, 'Ko')
    while ims and len(ims) % 10: ims.append(ims[0] * 0)
    if ims: Image.fromarray(np.vstack([np.hstack(ims[r:r + 10]) for r in range(0, len(ims), 10)])).save(sys.argv[1])
if __name__ == '__main__': main()
