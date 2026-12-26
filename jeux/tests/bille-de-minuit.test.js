// La Bille de Minuit : physique reproductible, tuto, pose et sauvegardes (jeux/bille-de-minuit.js).
const test = require('node:test'), assert = require('node:assert');
const B = require('../bille-de-minuit.js');
const r = (x, y, x2, y2) => ({ t: 'rampe', x, y, x2, y2 }), o = (t, x, y, tour) => ({ t, x, y, r: tour || 0 });
// Un circuit qui utilise toutes les pièces.
const TOUT = { H: 28, pieces: [o('bille', 0, 0), r(0, 3, 1, 5), o('dominos', 3, 6), o('dominos', 6, 6), o('relais', 8, 6), o('cloche', 9, 8), r(5, 11, 9, 9), o('moulin', 3, 14), o('entonnoir', 5, 17), o('bascule', 5, 20, 1),
  o('trampo', 3, 24, 1), o('trampo', 7, 25, 3), o('tige', 5, 23), o('bille', 7, 1), o('tige', 7, 3), o('seau', 1, 26)] };
const fin = c => { const d = B.deroule(c, true); return B.empreinte(d.m) + '/' + d.trace.map(t => t.length).join(); };

test('le même circuit donne toujours le même déroulé, quel que soit l\'ordre de pose ou le sens où une rampe a été tirée', () => {
  for (const c of [TOUT, ...B.TUTO.map((_, n) => B.tuto(n))]) {
    const ref = fin(c); B.deroule(TOUT);
    assert.strictEqual(fin(c), ref);
    assert.strictEqual(fin({ H: c.H, pieces: c.pieces.slice().reverse().map(p => p.t === 'rampe' ? r(p.x2, p.y2, p.x, p.y) : p) }), ref);
    assert.strictEqual(fin(JSON.parse(JSON.stringify(c))), ref, 'après sauvegarde');
  }
});
test('une pièce posée loin du trajet ne change rien au trajet', () => {
  const a = B.deroule(B.tuto(2), true).trace, c = B.tuto(2); c.pieces.push(o('tige', 0, 13), r(0, 8, 2, 8));
  assert.deepStrictEqual(B.deroule(c, true).trace, a);
});
test('tuto : perdu sans les pièces manquantes, gagné avec la solution, tout est posable', () => {
  B.TUTO.forEach((T, n) => {
    assert.ok(!B.deroule(B.tuto(n, [])).gagne, T.nom + ' se gagne sans rien poser');
    for (let i = 0; i < T.manque.length; i++) if (T.manque.length > 1) assert.ok(!B.deroule(B.tuto(n, T.manque.filter((_, j) => j !== i))).gagne, T.nom + ' se gagne sans la pièce ' + i);
    assert.ok(B.deroule(B.tuto(n)).gagne, T.nom + ' : la solution rate');
    const l = T.fixe.concat(T.manque); l.forEach((p, i) => assert.ok(B.posable(p, l.filter((_, j) => j !== i), T.H), T.nom + ' : ' + p.t + ' mal posé'));
  });
});
test('une rangée de dominos tombe jusqu\'au bout, dans les deux sens, et tient debout toute seule', () => {
  const rang = [1, 4, 7].map(x => o('dominos', x, 8));
  let m = B.deroule({ H: 14, pieces: rang.concat(o('bille', 9, 0)) }).m; assert.ok(m.dominos.every(d => d.b.angle === 0));
  for (const s of [1, -1]) {
    m = B.monde({ H: 14, pieces: rang.concat(o('bille', 9, 0)) }); const d = m.dominos[s > 0 ? 0 : 14]; d.b.anglePrev = d.b.angle - s * .08;
    for (let i = 0; i < 1200; i++) { m.fini = false; m.pas(); } assert.ok(m.dominos.every(d => d.b.angle * s > 1), 'sens ' + s + ' : ' + m.dominos.map(d => d.b.angle.toFixed(1)));
  }
});
test('tout circuit se termine, même construit n\'importe comment, et rien ne traverse les murs', () => {
  const alea = require('../jeu-mobile.js').alea(7), types = Object.keys(B.PIECES);
  for (let k = 0; k < 60; k++) {
    const pieces = [o('bille', 1 + k % 8, 0)]; for (let i = 0; i < 25; i++) { const x = Math.floor(alea() * 10), y = 1 + Math.floor(alea() * 13), t = types[Math.floor(alea() * types.length)], p = t === 'rampe' ? r(x, y, Math.min(9, x + 1 + Math.floor(alea() * 3)), Math.min(13, y + Math.floor(alea() * 3))) : o(t, x, y, Math.floor(alea() * (B.PIECES[t].tours || 1))); if (B.posable(p, pieces, 14)) pieces.push(p); }
    const d = B.deroule({ H: 14, pieces }); assert.ok(d.t <= 60.1);
    d.m.billes.forEach(b => assert.ok(b.b.position.x > -5 && b.b.position.x < 405, 'bille hors du tableau')); d.m.dominos.forEach(q => assert.ok(Number.isFinite(q.b.angle)));
  }
});
test('nettoie : les pièces inconnues, hors tableau ou abîmées sont écartées, le reste est gardé', () => {
  const c = B.nettoie({ H: 14, pieces: [o('tige', 2, 2), null, { t: 'fusee', x: 1, y: 1 }, { t: 'constructor', x: 1, y: 1 }, o('tige', 12, 2), r(0, 0, 9, 9), { t: 'trampo', x: 1, y: 1, r: 99 }] });
  assert.deepStrictEqual(c.pieces, [{ t: 'tige', x: 2, y: 2 }, { t: 'trampo', x: 1, y: 1, r: 0 }]); assert.deepStrictEqual(B.nettoie(null).pieces, []);
});
test('pose : une pièce mobile a besoin de sa place, deux rampes peuvent se toucher', () => {
  assert.ok(B.posable(r(4, 4, 7, 6), [r(1, 2, 4, 4)], 14)); assert.ok(!B.posable(o('moulin', 4, 4), [o('tige', 5, 4)], 14)); assert.ok(!B.posable(o('dominos', 0, 4), [], 14));
  assert.ok(B.posable(o('dominos', 6, 6), [o('dominos', 3, 6)], 14)); assert.ok(!B.posable(o('dominos', 5, 6), [o('dominos', 3, 6)], 14));
});
test('sinus et compagnie maison : justes, et le vrai Math est remis en place', () => {
  const vrai = [Math.sin, Math.cos, Math.atan2, Math.hypot, Math.pow]; for (let a = -20; a < 20; a += .37) { assert.ok(Math.abs(B.MAISON.sin(a) - Math.sin(a)) < 1e-13); assert.ok(Math.abs(B.MAISON.cos(a) - Math.cos(a)) < 1e-13); for (const x of [-3, -.2, 0, .5, 7]) assert.ok(Math.abs(B.MAISON.atan2(a, x) - Math.atan2(a, x)) < 1e-12, a + ' ' + x); }
  B.deroule(TOUT); assert.deepStrictEqual([Math.sin, Math.cos, Math.atan2, Math.hypot, Math.pow], vrai);
});
