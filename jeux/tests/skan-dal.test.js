// SKÅN-DAL : données, étages, cabas, prix, visite (jeux/skan-dal.js).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const S = require('../skan-dal.js'), D = S.D;
const progres = am => Object.assign(S.nouvelle(), { am: am || {} });
test('données : chaque objet a son dessin, une forme pleine et sert quelque part ; chaque amélioration est bien rangée', () => {
  const utilises = new Set(D.etages.flatMap(e => e.objets).concat('bouji'));
  for (const id in D.objets) { const o = D.objets[id]; assert.ok(utilises.has(id), id); assert.ok(fs.existsSync(path.join(__dirname, '../son/skan-dal', o.son + '.ogg')), 'son de ' + id); assert.ok(o.forme.every(l => l.length === o.forme[0].length) && S.taille(o.forme) > 0, id); for (const s of o.sac ? ['', '-sac'] : ['']) assert.ok(fs.existsSync(path.join(__dirname, '../img/skan-dal', id + s + '.webp')), id + s); }
  for (const id of utilises) assert.ok(D.objets[id], id);
  assert.deepStrictEqual(D.branches.flatMap(b => b.ids).sort(), Object.keys(D.ameliorations).sort());
  for (const e of D.etages) { assert.ok(D.salles[e.biome].length >= 10); if (e.piege) assert.ok(D.pieges[e.biome].length); assert.ok(fs.existsSync(path.join(__dirname, '../img/skan-dal/fond-' + e.fond + '.webp'))); }
});
test('étages : sortie et bougie loin de l\'entrée, toutes les salles atteignables sans demi-tour', () => {
  for (let num = 1; num <= 6; num++) for (let k = 0; k < 60; k++) {
    const R = S.commencer(S.nouvelle(), num), E = R.E; assert.ok(S.dist(E.n, E.entree, E.sortie) >= E.n);
    if (num === 5) { assert.ok(S.dist(E.n, E.entree, E.bouji) >= 5); assert.ok(E.bouji !== E.sortie); }
    assert.ok(S.routes(R).every(Boolean), 'étage ' + num); assert.ok(S.voisine(E, E.entree, S.cote(E.face, 2)) < 0, 'dos au mur');
  }
});
test('portes : jamais celle du dos, toujours au moins une ; une salle vue est gratuite, une neuve coûte 1 Pas', () => {
  for (let k = 0; k < 200; k++) {
    const N = S.nouvelle(), R = S.commencer(N, 1); R.pas = 1000;
    for (let i = 0; i < 40; i++) {
      const p = Object.values(S.portes(R)).filter(Boolean); assert.ok(p.length >= 1 && p.length <= 3); assert.strictEqual(S.aller(N, R, S.cote(R.E.face, 2)), null);
      const c = p[Math.floor(Math.random() * p.length)], avant = R.pas, ev = S.aller(N, R, c.dir); assert.strictEqual(R.E.ici, c.i); assert.strictEqual(avant - R.pas, c.vue ? 0 : 1 - (ev.gain || 0) + (ev.perte || 0));
    }
  }
});
test('les flèches du flair mènent au but, sans demi-tour', () => {
  for (let k = 0; k < 100; k++) { const N = progres({ flair: 3 }), R = S.commencer(N, 5); R.pas = 99; assert.ok(S.flairer(R)); let g = 0; const but = S.cible(R); while (R.E.ici !== but && g++ < 30) { const d = S.fleche(R); assert.notStrictEqual(d, S.cote(R.E.face, 2)); R.pas = 99; assert.ok(S.aller(N, R, d)); } assert.strictEqual(R.E.ici, but); }
});
test('cabas : rotation, chevauchement, place automatique, trop gros', () => {
  const R = { sac: { w: 2, h: 2, objets: [] }, E: { ici: 0, num: 1, salles: [{ objets: [] }] } }, L = { id: 'evier_inox', rot: 0 }, k = { id: 'krayon', rot: 0 };
  R.E.salles[0].objets.push(L, k); assert.ok(S.ranger(R, L)); assert.ok(!S.tient(R.sac, k, 0, 0)); assert.ok(S.ranger(R, k)); assert.deepStrictEqual([k.x, k.y], [1, 0]); assert.strictEqual(R.E.salles[0].objets.length, 0);
  assert.ok(S.rentreraJamais(R.sac, { id: 'rekin', rot: 0 })); assert.ok(!S.rentreraJamais(R.sac, { id: 'tapis', rot: 0 }));
  S.jeter(R, L); assert.strictEqual(R.sac.objets.length, 1); assert.strictEqual(R.E.salles[0].objets[0], L);
  let f = D.objets.buro_angle.forme; for (let i = 0; i < 4; i++) f = S.tourner(f); assert.deepStrictEqual(f, D.objets.buro_angle.forme);
});
test('prix : qualité, boîte de vis collée, annonce, carton d\'origine', () => {
  const t = { id: 'lattabl', rot: 0, x: 0, y: 0 }, v = { id: 'boit_vis', rot: 0, x: 2, y: 0 }, sac = { w: 4, h: 4, objets: [t, v] }, N = progres();
  assert.strictEqual(S.revente(N, sac, t).prix, 36); v.x = 3; assert.strictEqual(S.revente(N, sac, t).prix, 18); v.x = 2; v.y = 2; assert.strictEqual(S.revente(N, sac, t).prix, 18, 'en diagonale, rien');
  t.q = 'or'; assert.strictEqual(S.revente(N, sac, t).prix, 45); N.am = { carton: 4, annonce: 1 }; assert.strictEqual(S.revente(N, sac, t).prix, 144);
});
test('pièges, radio, lampe, thermos, boulette, plante', () => {
  const pose = (N, t) => { const R = S.commencer(N, 4), d = Object.values(S.portes(R)).find(Boolean); R.E.salles[d.i] = { t, objets: [] }; return [R, d.dir]; };
  let N = progres(), [R, d] = pose(N, 'piege'); R.pas = 9; R.sac.objets.push({ id: 'radio_magasin', rot: 0, x: 0, y: 0 }); assert.strictEqual(S.aller(N, R, d).perte, 2); assert.strictEqual(R.pas, 6);
  N = progres({ slalom: 3 }); [R, d] = pose(N, 'piege'); R.pas = 9; assert.ok(S.aller(N, R, d).esquive); assert.strictEqual(R.pas, 8);
  N = progres({ slalom: 2, lampe: 1, thermos: 1 }); [R, d] = pose(N, 'normal'); R.pas = 1; assert.ok(S.aller(N, R, d).lampe); assert.strictEqual(R.pas, 1); assert.strictEqual(R.noir, 1);
  assert.ok(S.boireThermos(R)); assert.ok(!S.boireThermos(R)); assert.strictEqual(R.pas, 4);
  const b = { id: 'boulet', rot: 0, x: 0, y: 0 }, p = { id: 'plant_plastik', rot: 0, x: 1, y: 0 }; R.sac.objets.push(b, p); assert.strictEqual(S.manger(R, b), 2);
  R.E.ici = R.E.sortie; assert.ok(S.descendre(N, R)); assert.strictEqual(S.prixBase(p), 35); assert.strictEqual(R.E.num, 5);
});
test('parking : achats, prérequis, vente, victoire seulement avec la bougie', () => {
  const N = progres(); N.kr = 40; assert.ok(!S.acheter(N, 'carton')); assert.ok(S.acheter(N, 'cabas')); assert.ok(S.acheter(N, 'carton')); N.am.carton = 0; assert.deepStrictEqual(S.tailleSac(N), [3, 2]); assert.strictEqual(N.kr, 0);
  const R = S.commencer(N, 6); R.E.ici = R.E.sortie; assert.ok(!S.peutSortir(R)); R.sac.objets.push({ id: 'bouji', rot: 0, x: 0, y: 0 }, { id: 'mugg', rot: 0, x: 1, y: 0 }); assert.ok(S.peutSortir(R));
  const s = JSON.parse(JSON.stringify({ N, R })); assert.strictEqual(S.terminer(s.N, s.R, true).total, 7); assert.strictEqual(s.N.kr, 7); assert.strictEqual(s.N.gagne, 1);
});
test('blagues : aucune ne revient avant que le paquet soit vide', () => {
  const N = S.nouvelle(), vues = []; for (let i = 0; i < 60; i++) { const R = S.commencer(N, 1); vues.push(S.salle(R).titre + S.salle(R).txt); }
  for (let i = 1; i < vues.length; i++) assert.notStrictEqual(vues[i], vues[i - 1]);
  const propres = vues.filter(v => D.salles.showroom.some(s => s[0] + s[1] === v)); assert.strictEqual(new Set(propres.slice(0, D.salles.showroom.length)).size, D.salles.showroom.length);
});

test('départ : toujours un petit objet à ramasser, qui tient dans le cabas de départ', () => {
  for (const etage of [1, 3, 5]) for (let i = 0; i < 60; i++) { const N = S.nouvelle(), R = S.commencer(N, etage), o = S.salle(R).objets; assert.equal(o.length, 1); assert.ok(S.ranger(R, o[0])); }
});

test('états : « Vis Manquantes » seulement sur ce qui a des vis', () => {
  const avecVis = Object.keys(D.objets).filter(id => D.objets[id].q !== 0 && !D.objets[id].abime);
  assert.deepEqual(avecVis.sort(), ['armoir_kazie', 'buro_angle', 'kofr_joue', 'kuisin_kit']);
});

test('prix : jamais deux objets connus au même prix, et il ne bouge plus ; liste du cabas dans l\'ordre d\'acquisition', () => {
  const prix = Object.keys(D.objets).map(id => D.objets[id].prix); assert.equal(new Set(prix).size, prix.length, 'deux prix de base identiques');
  for (let k = 0; k < 150; k++) {
    const N = progres({ semelles: 12, cabas: 4, carton: k % 9, annonce: k % 2, oeil: 4 }), R = S.commencer(N, 1 + k % 6); R.pas = 99;
    for (let i = 0; i < 40; i++) {
      const P = Object.values(S.portes(R)).filter(Boolean); S.aller(N, R, P[i % P.length].dir); R.pas = 99;
      if (i % 2) S.salle(R).objets.slice().forEach(o => S.ranger(R, o));
      if (i % 5 === 4 && R.E.num < 6 && S.peutDescendre(R)) S.descendre(N, R);
      const l = R.sac.objets.concat(...R.E.salles.filter(s => s.vue).map(s => s.objets)).filter(o => o.id !== 'bouji').map(o => S.affiche(N, o));
      assert.equal(new Set(l).size, l.length, 'prix en double : ' + l); assert.ok(l.every(p => p >= 1));
    }
  }
  const N = S.nouvelle(), R = S.commencer(N, 1), a = { id: 'mugg', rot: 0 }, b = { id: 'krayon', rot: 0 }; S.salle(R).objets = [a, b]; S.ranger(R, a); S.ranger(R, b); const n = a.n; S.poser(R, a, 1, 1); assert.equal(a.n, n); assert.ok(b.n > a.n);
});

test('dessins des blagues : chacun correspond à une salle', () => {
  const titres = Object.values(D.salles).flat().map(s => s[0]); for (const t of Object.keys(require('../skan-dal-affiches.js'))) assert.ok(titres.includes(t), t);
});

test('arbre : les achats d\'avant le nouveau découpage sont gardés', () => {
  const vieux = am => { const s = S.nouvelle(); delete s.arbre; s.am = am; s.kr = 12; return S.migrer(JSON.parse(JSON.stringify(s))); };
  assert.deepEqual(vieux({ postit: 1, flair: 2, thermos: 1 }).am, { flair: 2, thermos: 1, plan: 1 }); assert.deepEqual(vieux({ postit: 2 }).am, { plan: 2 });
  const N = vieux({ postit: 3, badge: 1 }); assert.deepEqual(N.am, { badge: 1, plan: 2, postit: 1 }); assert.equal(N.kr, 12); assert.deepEqual(S.migrer(N).am, N.am);
  N.kr = 9999; assert.ok(S.acheter(N, 'badge'), 'une amélioration déjà commencée continue sans son prérequis');
});

test('cabas plein : toutes les cases prises, pas une de moins', () => {
  const s = { w: 2, h: 2, objets: [{ id: 'tapis', rot: 0, x: 0, y: 0 }, { id: 'mugg', rot: 0, x: 0, y: 1 }] }; assert.ok(!S.plein(s)); s.objets.push({ id: 'krayon', rot: 0, x: 1, y: 1 }); assert.ok(S.plein(s));
});

test('salles neuves : jamais deux vides d\'affilée ; panneaux justes, environ un sur trois', () => {
  let neuves = 0, pans = 0;
  for (let k = 0; k < 300; k++) {
    const N = S.nouvelle(), R = S.commencer(N, 1 + k % 6); let vide = 0;
    for (let i = 0; i < 30; i++) {
      R.pas = 9; const P = Object.values(S.portes(R)).filter(Boolean), q = S.panneau(R);
      if (q) { const p = S.portes(R)[q], c = S.cible(R), avant = S.routes(R)[c].c; assert.ok(p, 'panneau vers un mur'); const copie = JSON.parse(JSON.stringify(R)); S.aller(N, copie, p.dir); assert.ok(copie.E.ici === c || S.routes(copie)[c].c < avant, 'le panneau rapproche toujours'); }
      const ev = S.aller(N, R, P[i % P.length].dir); if (!ev.neuve) continue; neuves++; if (S.salle(R).pan) pans++;
      const n = S.salle(R).objets.length; assert.ok(n || !vide, 'deux salles neuves vides'); vide = !n;
    }
  }
  assert.ok(pans / neuves > .26 && pans / neuves < .42, 'panneaux : ' + pans / neuves);
});

test('cabas : poser dessus remplace, échange ou fusionne, sans jamais rien perdre', () => {
  const N = progres({ cabas: 4 }), R = S.commencer(N, 1), sol = S.salle(R).objets; sol.length = 0;
  const mis = (id, x, y, val, rot) => { const o = { id, rot: rot || 0, val }; sol.push(o); assert.ok(S.poser(R, o, x, y)); return o; };
  const mug = mis('mugg', 0, 0, 7), tapis = mis('tapis', 1, 0, 11), cray = { id: 'krayon', rot: 0, val: 3 }; sol.push(cray);
  let p = S.prevoir(R, cray, 0, 0); assert.equal(p.t, 'remplace'); assert.deepEqual(p.partent, [mug]); S.remplacer(R, cray, 0, 0, p); assert.ok(sol.includes(mug) && R.sac.objets.includes(cray));
  p = S.prevoir(R, tapis, 0, 0); assert.deepEqual(p.partent, []); assert.equal(p.bougent[0].p, cray); S.remplacer(R, tapis, 0, 0, p); assert.equal(tapis.x, 0); assert.ok(R.sac.objets.includes(cray));
  assert.equal(S.prevoir(R, tapis, 3, 0).t, 'non'); assert.equal(S.prevoir(R, mug, 3, 3).t, 'ok');
  // le creux d'un L reste libre
  const L = mis('buro_angle', 0, 1, 110), dans = { id: 'notiss', rot: 1, val: 45 }; sol.push(dans); assert.equal(S.prevoir(R, dans, 1, 1).t, 'ok'); assert.ok(R.sac.objets.includes(L));
  // fusion : le plus cher + la moitié du moins cher, l'état du plus cher, et ça s'enchaîne
  const a = { id: 'mugg', rot: 0, val: 20, q: 'or' }; sol.push(a); S.ranger(R, mug); const ou = [mug.x, mug.y]; p = S.prevoir(R, a, ...ou); assert.equal(p.t, 'fusion');
  let g = S.fusionner(N, R, a, p.avec); assert.equal(g, a); assert.ok(g.val >= 24 && g.val <= 27); assert.equal(g.f, 1); assert.deepEqual([g.x, g.y], ou); assert.ok(!R.sac.objets.includes(mug) && !sol.includes(mug));
  const b = { id: 'mugg', rot: 0, val: 6 }; sol.push(b); g = S.fusionner(N, R, b, g); assert.equal(g.f, 2); assert.equal(g.q, 'or');
  assert.ok(!S.fusionnables({ id: 'bouji' }, { id: 'bouji' }) && !S.fusionnables({ id: 'boulet' }, { id: 'boulet' }) && !S.fusionnables(a, cray));
  const c = {}; R.sac.objets.forEach(o => S.cases(o).forEach(k => { assert.ok(!c[k], 'chevauchement'); c[k] = 1; }));
});
