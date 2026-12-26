// Circuit Néon : physique sur la courbe, circuits au hasard, édition, sauvegardes. La logique est lue dans la page (bloc <script id="logique">).
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const page = fs.readFileSync(path.join(__dirname, '../circuit-neon.html'), 'utf8');
const C = new Function(page.match(/<script id="logique">([\s\S]*?)<\/script>/)[1] + '\nreturn Circuit;')();
const Jeu = require('../jeu-mobile.js');
let THREE; const courbe = pts => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), true, 'centripetal');
test.before(async () => {                                      // three-bundle est un module en .js : on le charge par une adresse data:
  THREE = await import('data:text/javascript;base64,' + fs.readFileSync(path.join(__dirname, '../lib/three/three-bundle.min.js')).toString('base64'));
});
const piste = c => { const p = C.piste(courbe(c.points), c.points.length, c.loopings); p.boosters = c.boosters.map(u => p.sDe(u)); return p; };
// Un ovale penché : une moitié descend, l'autre monte.
const OVALE = { points: [[-12, 12, 0], [-8, 10, 8], [0, 7, 10], [8, 4, 8], [12, 2, 0], [8, 4, -8], [0, 7, -10], [-8, 10, -8]], boosters: [] };

test('la bille accélère en descente, ralentit en montée, et cale sans booster', () => {
  const p = piste(OVALE), b = C.bille(), v = []; let k = 0;
  while (b.v > 0 && k++ < 1e5) { C.avance(b, p, C.PAS); v.push([p.pente(p.depart + b.d), b.v]); }
  for (let i = 1; i < v.length; i++) { if (v[i][0] < -.1) assert.ok(v[i][1] > v[i - 1][1]); if (v[i][0] > .05) assert.ok(v[i][1] < v[i - 1][1]); }
  assert.ok(b.loin > p.L * .5 && b.loin < p.L, 'cale dans la remontée');
  for (let i = 0; i < 240 * 200; i++) C.avance(b, p, C.PAS);
  assert.strictEqual(b.v, 0, 'finit par s\'arrêter'); assert.ok(Math.abs(p.pente(p.depart + b.d)) < .05, 'au creux');
});
test('un booster au bon endroit fait boucler le même circuit', () => {
  const p = piste(OVALE); assert.ok(C.essaie(p, 1) > 0); p.boosters = [p.sDe(4.5)]; assert.strictEqual(C.essaie(p, 3), -1);
});
test('circuits au hasard : toujours trouvés, rails écartés, la bille tient 3 tours, vitesse raisonnable', () => {
  for (let g = 1; g <= 40; g++) {
    const c = C.hasard(Jeu.alea(g * 977), courbe); assert.ok(c, 'graine ' + g);
    assert.deepStrictEqual(C.nettoie(c), c, 'dans les bornes'); const p = piste(c); assert.ok(C.valable(p)); assert.strictEqual(C.essaie(p, 3), -1);
    const b = C.bille(); let max = 0; while (b.d < p.L * 3) { C.avance(b, p, C.PAS); max = Math.max(max, b.v); } assert.ok(max < 32, 'vitesse ' + max);
  }
});
test('le repère du rail ne se retourne jamais et se raccorde, même avec un passage vertical', () => {
  for (const c of [OVALE, C.hasard(Jeu.alea(26), courbe), { points: [[-10, 3, 0], [0, 3, 6], [6, 3, 2], [6, 20, 2], [0, 22, -4], [-10, 12, -4]], boosters: [] }]) {
    const p = piste(c);
    for (let i = 0; i < p.N; i++) { const a = i * 3, b = ((i + 1) % p.N) * 3; assert.ok(p.nor[a] * p.nor[b] + p.nor[a + 1] * p.nor[b + 1] + p.nor[a + 2] * p.nor[b + 2] > .85, 'saut en ' + i); }
  }
});
test('u et s se répondent ; ajouter puis retirer un point laisse les boosters en place', () => {
  const c = { ...OVALE, boosters: [.4, 3.2, 3.9, 7.6] }, p = piste(c), q = [];
  for (let u = 0; u < 8; u += .37) assert.ok(Math.abs(p.uDe(p.sDe(u)) - u) < 1e-6);
  const lieu = (pp, u) => pp.lis(pp.pos, pp.sDe(u), []), ecart = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  const plus = C.insere(c, 3.5, lieu(p, 3.5)), pp = piste(plus);
  assert.strictEqual(plus.points.length, 9); plus.boosters.forEach((u, i) => assert.ok(ecart(lieu(pp, u), lieu(p, c.boosters[i])) < 1));
  for (let i = 0; i < 8; i++) { const m = C.retire(c, i); assert.strictEqual(m.points.length, 7); assert.deepStrictEqual(C.nettoie(m), m, 'point ' + i); }
  assert.ok(ecart(lieu(piste(C.retire(plus, 4)), C.retire(plus, 4).boosters[0]), lieu(p, .4)) < .5);
});
test('sauvegarde illisible refusée, valeurs hors bornes ramenées', () => {
  for (const x of [null, 3, {}, { points: [] }, { points: [[0, 1], [1, 2], [2, 3], [3, 4]] }, { points: [[0, 1, NaN], [0, 0, 0], [0, 0, 0], [0, 0, 0]] }]) assert.strictEqual(C.nettoie(x), null);
  const c = C.nettoie({ points: [[99, 99, -99], [0, -5, 0], [1, 2, 3], [4, 5, 6]], boosters: [1, 9, 'x', -1] });
  assert.deepStrictEqual(c.points[0], [28, 24, -28]); assert.deepStrictEqual(c.boosters, [1]);
});

// ── Pièces ──
const NOMS = Object.keys(C.PIECES), v3 = (a, i) => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]], pt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
test('pièces : toutes les paires se raccordent sans coude ni torsion', () => {
  for (const a of NOMS) for (const b of NOMS) {
    const p = C.assemble(['droite', a, b, 'droite']);
    for (let i = 1; i < p.N; i++) { assert.ok(pt(v3(p.tan, i), v3(p.tan, i - 1)) > .97, `${a} ${b} coude`); assert.ok(pt(v3(p.nor, i), v3(p.nor, i - 1)) > .97, `${a} ${b} torsion`); }
    assert.ok(p.nor[(p.N - 1) * 3 + 1] > .999, a + ' ' + b + ' : sort à plat');
  }
});
test('looping : la bille est tête en bas au sommet, les tiges ne vrillent pas, il faut de l\'élan', () => {
  const p = C.assemble(['droite', 'looping', 'droite']); let min = 1, haut = 0;
  for (let i = 0; i < p.N; i++) { min = Math.min(min, p.nor[i * 3 + 1]); haut = Math.max(haut, p.pos[i * 3 + 1]); assert.ok(Math.abs(p.bin[i * 3 + 1]) < .3, 'tiges de niveau'); }
  assert.ok(min < -.99); assert.ok(Math.abs(haut - 2 * C.BOUCLE) < .05); assert.deepStrictEqual(C.chocs(p), []);
  const cale = C.essaie(p, 1); assert.ok(cale > p.s[1]); assert.strictEqual(C.avantCale(p, cale), 0);
  assert.strictEqual(C.essaie(C.assemble(['droite', 'booster', 'looping', 'droite']), 1), -1, 'un booster suffit'); assert.strictEqual(C.essaie(C.assemble(['droite', 'descente', 'descente', 'looping']), 1), -1, 'deux descentes suffisent');
});
test('une boucle de pièces se referme, sinon le circuit reste ouvert', () => {
  const carre = ['virage-g', 'virage-g', 'virage-g', 'virage-g'];
  assert.strictEqual(C.assemble(carre).ouverte, false); assert.strictEqual(C.assemble(carre.slice(1)).ouverte, true); assert.strictEqual(C.assemble([...carre.slice(0, 3), 'descente', 'virage-g']).ouverte, true);
  const p = C.assemble(carre), b = C.bille(p); for (let i = 0; i < 240 * 3; i++) C.avance(b, p, C.PAS); assert.ok(b.v < 5 && b.v > 0);
});
test('chocs : une pièce qui en traverse une autre est signalée, un passage un étage plus bas non', () => {
  const croise = ['droite', 'droite', 'droite', 'virage-g', 'virage-g', 'virage-g', 'droite', 'droite'];
  assert.ok(C.chocs(C.assemble(croise)).length); assert.deepStrictEqual(C.chocs(C.assemble(['droite', 'droite', 'droite', 'virage-g', 'descente', 'virage-g', 'virage-g', 'droite', 'droite', 'droite'])), []);
  assert.deepStrictEqual(C.chocs(C.assemble(['droite', 'spirale-g', 'droite', 'spirale-d', 'droite', 'looping', 'looping', 'droite'])), []);
});
test('circuits de pièces au hasard : la bille va au bout, rien ne se touche', () => {
  for (let g = 1; g <= 25; g++) { const c = C.hasardPieces(Jeu.alea(g * 613)); assert.ok(c, 'graine ' + g); const p = C.assemble(c.pieces); assert.strictEqual(C.essaie(p, 1), -1); assert.deepStrictEqual(C.chocs(p), []); assert.deepStrictEqual(C.nettoiePieces(c), c); }
});
test('pièces enregistrées : inconnues retirées, vide refusé', () => {
  assert.deepStrictEqual(C.nettoiePieces({ pieces: ['droite', 'x', 3, 'toString', 'looping'] }), { pieces: ['droite', 'looping'] }); for (const x of [null, {}, { pieces: [] }, { pieces: 'droite' }]) assert.strictEqual(C.nettoiePieces(x), null);
});
// ── Loopings glissés dans une courbe ──
test('la courbe maison est celle de Three.js', () => {
  for (const pts of [OVALE.points, C.hasard(Jeu.alea(4), C.courbe).points]) for (let t = 0; t <= 1; t += .0137) { const a = courbe(pts).getPoint(t), b = C.courbe(pts).getPoint(t); assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-9); }
});
test('looping dans une courbe : pas de coude ni de vrille, tête en bas au sommet, boosters à leur place', () => {
  const c = { ...OVALE, boosters: [1.5, 6.2], loopings: [[3.6, 2.6], [7.3, 3.2]] }, p = piste(c), sans = piste({ ...c, loopings: [] }), dot = (t, i, j) => pt(v3(t, i), v3(t, j));
  assert.ok(p.L > sans.L + 2 * Math.PI * 5.5); assert.strictEqual(p.boucles.length, 2);
  for (let i = 0; i < p.N; i++) { const j = (i + 1) % p.N; assert.ok(dot(p.tan, i, j) > .97, 'coude ' + i); assert.ok(dot(p.nor, i, j) > .95, 'vrille ' + i); }
  p.boucles.forEach((q, k) => { assert.strictEqual(q.r, c.loopings[k][1]); assert.ok(p.lis(p.nor, (q.a + q.b) / 2, [])[1] < -.8); });
  for (let u = 0; u < 8; u += .37) assert.ok(Math.abs(p.uDe(p.sDe(u)) - u) < 1e-6);
  c.boosters.forEach(u => assert.ok(Math.hypot(...p.lis(p.pos, p.sDe(u), []).map((v, i) => v - sans.lis(sans.pos, sans.sDe(u), [])[i])) < .2));
  const plus = C.insere(c, 1.5, [-4, 8, 9]); assert.deepStrictEqual(plus.loopings.map(q => q[0].toFixed(2)), ['4.60', '8.30']); assert.deepStrictEqual(C.retire(plus, 2).loopings.map(q => q[0].toFixed(2)), ['3.60', '7.30']);
  assert.deepStrictEqual(C.nettoie({ ...c, loopings: [[1, 3], [99, 3], 'x', [2, 50]] }).loopings, [[1, 3]]);
});
/* Dans un looping au hasard, la bille colle au rail par sa seule vitesse, sans être aidée. */
const colle = p => { const b = C.bille(); while (b.d < p.L * 2) { C.avance(b, p, C.PAS); const s = C.mod(p.depart + b.d, p.L), q = p.boucles.find(q => s > q.a && s < q.b); if (q && b.d > p.L * .05) assert.ok(b.v * b.v > 10 * q.r, 'flotte dans un looping'); } };
test('circuits au hasard variés : loopings partout, plusieurs familles de tracés', () => {
  for (let g = 1; g <= 20; g++) { const c = C.hasard(Jeu.alea(g * 41), C.courbe); assert.ok(c.loopings.length >= 1); const p = piste(c); colle(p); p.boosters.forEach(s => assert.ok(!p.boucles.some(q => s > q.a && s < q.b), 'booster dans un looping')); }
  for (const g of ['petit', 'grand']) for (const f in C.FAMILLES) { const al = Jeu.alea(9); let ok = 0; for (let i = 0; i < 250 && !ok; i++) { const c = C.dessine(al, C.GENRES[g], f); if (c && C.valable(piste({ ...c, boosters: [] }))) ok++; } assert.ok(ok, g + ' ' + f); }
});
test('mode horloge : un tour pile entre deux minutes, rythme naturel gardé, raccord sans saut, jamais de panne', () => {
  for (const p of [piste(C.hasard(Jeu.alea(26), courbe)), piste(OVALE), C.assemble(['droite', 'looping', 'montee', 'montee', 'droite']), C.assemble(C.hasardPieces(Jeu.alea(3)).pieces), C.assemble(['virage-g', 'virage-g', 'virage-g', 'virage-g'])]) {
    const h = C.horaire(p); assert.strictEqual(h.lis(0).d, 0); assert.ok(Math.abs(h.lis(1).d - p.L) < 1e-6); let av = -1, vit = [];
    for (let i = 0; i <= 600; i++) { const q = h.lis(i / 600); assert.ok(q.d > av && q.v >= 1.4); av = q.d; vit.push(q.v); }
    if (!p.ouverte) assert.ok(Math.abs(h.lis(0).v - h.lis(1).v) < .1, 'vitesse au raccord');
    for (let i = 1; i < 600; i++) { const v = (h.lis((i + .5) / 600).d - h.lis((i - .5) / 600).d) / (h.T / 600); assert.ok(Math.abs(v - vit[i]) < .8, 'vitesse lue et vraie : ' + v + ' ' + vit[i]); }
  }
});
test('grands circuits de l\'horloge : un tour dure à peu près une minute, rien ne se touche', () => {
  for (let g = 1; g <= 12; g++) { const c = C.hasardLong(Jeu.alea(g * 331), C.courbe); assert.ok(c, 'graine ' + g); const p = piste(c), h = C.horaire(p); assert.ok(c.loopings.length >= 3); colle(p); assert.ok(C.valable(p)); assert.ok(h.T > 48 && h.T < 72); assert.strictEqual(C.essaie(p, 2, 5), -1); assert.deepStrictEqual(C.nettoie(c, true), c); }
});
