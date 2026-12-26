// Circuit Néon : physique sur la courbe, circuits au hasard, édition, sauvegardes. La logique est lue dans la page (bloc <script id="logique">).
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const page = fs.readFileSync(path.join(__dirname, '../circuit-neon.html'), 'utf8');
const C = new Function(page.match(/<script id="logique">([\s\S]*?)<\/script>/)[1] + '\nreturn Circuit;')();
const Jeu = require('../jeu-mobile.js');
let THREE; const courbe = pts => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), true, 'centripetal');
test.before(async () => {                                      // three-bundle est un module en .js : on le charge par une adresse data:
  THREE = await import('data:text/javascript;base64,' + fs.readFileSync(path.join(__dirname, '../lib/three/three-bundle.min.js')).toString('base64'));
});
const piste = c => { const p = C.piste(courbe(c.points), c.points.length); p.boosters = c.boosters.map(u => p.sDe(u)); return p; };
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
