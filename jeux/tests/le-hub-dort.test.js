// Le Hub dort : les données de la scène, les textes et les fichiers vont ensemble.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const D = path.join(__dirname, '../le-hub-dort'), lit = f => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')), S = lit('data/scene.json'), N = lit('data/neuf/scene.json'), R = lit('data/reserve/scene.json'), RN = lit('data/reserve/neuf/scene.json'), Z = lit('data/sas/scene.json');
const charge = () => import('../le-hub-dort/items.js');
// pieces.js demande three, absent de node : on lui donne juste de quoi poser ses points et ses boîtes
const pieces = () => import('data:text/javascript;base64,' + Buffer.from(fs.readFileSync(path.join(D, 'pieces.js'), 'utf8').replace(/import .* from 'three';/, 'const THREE = { Vector3: class { constructor(x, y, z) { Object.assign(this, { x, y, z }); } }, Box3: class { constructor(min, max) { Object.assign(this, { min, max }); } } };')).toString('base64'));
test('chaque objet de la scène a son texte, et chaque texte son objet', async () => {
  const { ITEMS } = await charge(), { pieceDe } = await charge(), de = (T, k = 'item') => [...new Set(T.meshes.filter(m => m.kind === k).map(m => m.item))].sort();
  assert.deepStrictEqual(de(S), Object.keys(ITEMS).filter(i => pieceDe(i) === 'atelier').sort()); assert.deepStrictEqual(de(R), Object.keys(ITEMS).filter(i => pieceDe(i) === 'reserve').sort());
  assert.deepStrictEqual(de(R, 'demonte'), Object.keys((await pieces()).PIECES.reserve.demonte).sort());
  for (const [i, [nom, texte, sorte, place]] of Object.entries(ITEMS)) { assert.ok(nom && texte, i); assert.ok(['outil', 'objet', 'mat', 'note', 'fait'].includes(sorte), i); if (sorte !== 'note' && sorte !== 'fait') assert.ok(place, i); }
});
test('dans n’importe quel ordre, tout peut être fabriqué et réparé', async () => {
  const { ITEMS, MATIERES, RECETTES } = await charge(), { PIECES } = await pieces();
  for (const r of RECETTES) { for (const o of r.outils) assert.strictEqual(ITEMS[o][2], 'outil', o); for (const m in r.mat) assert.ok(MATIERES[m], m); }
  let g = 7; const h = n => { g = (g * 1103515245 + 12345) & 0x7fffffff; return (g >> 8) % n; };
  for (let essai = 0; essai < 3000; essai++) {
    const s = {}, fait = new Set(), casse = new Set(), D = Object.assign({}, ...Object.values(PIECES).map(p => p.demonte || {})), reste = Object.values(PIECES).map(p => ({ ...p.besoin })); for (const i of Object.values(ITEMS)) if (i[2] === 'mat') s[i[3]] = (s[i[3]] || 0) + 1;
    for (;;) { const L = [];
      for (const x in D) if (!casse.has(x) && (!D[x][1] || fait.has(D[x][1])) && (!D[x][3] || casse.has(D[x][3]))) L.push(() => { casse.add(x); for (const m in D[x][2]) s[m] = (s[m] || 0) + D[x][2][m]; });
      for (const r of RECETTES) if (!fait.has(r.id) && Object.keys(r.mat).every(m => s[m] >= r.mat[m])) L.push(() => { fait.add(r.id); for (const m in r.mat) s[m] -= r.mat[m]; });
      for (const b of reste) for (const m in b) if (b[m] > 0 && s[m] > 0) L.push(() => { const n = Math.min(b[m], s[m]); b[m] -= n; s[m] -= n; });
      if (!L.length) break; L[h(L.length)](); }
    assert.ok(reste.every(b => Object.values(b).every(n => n === 0)), 'réparation bloquée ' + JSON.stringify([reste, s, [...fait]])); assert.strictEqual(fait.size, RECETTES.length);
  }
});
test('chaque outil a une place dans les deux pièces, à la même adresse', async () => {
  const { ITEMS } = await charge();
  for (const i in ITEMS) { if (!['outil', 'objet'].includes(ITEMS[i][2])) continue; const a = S.meshes.find(m => m.item === i), b = N.meshes.find(m => m.item === i); assert.ok(b, i); assert.strictEqual(a.drawer, b.drawer, i); a.center.forEach((x, k) => assert.ok(Math.abs(x - b.center[k]) < 1e-3, i)); assert.ok(a.start && a.light === 2, i); }
});
test('chaque tiroir a une façade, et chaque objet rangé a son tiroir', () => {
  const t = S.drawers.map(d => d.id); assert.strictEqual(t.length, 10);
  for (const i of t) assert.ok(S.meshes.some(m => m.kind === 'drawer' && m.drawer === i), i);
  for (const m of S.meshes) if (m.kind === 'item' && m.drawer) assert.ok(t.includes(m.drawer), m.name);
});
test('les images et la lumière demandées existent', () => {
  for (const [T, dir, vitre] of [[S, 'data/', 'vitre'], [N, 'data/neuf/', 'vitre_neuf'], [R, 'data/reserve/', 'vitre'], [RN, 'data/reserve/neuf/', 'vitre'], [Z, 'data/sas/', 'vitre']]) {
  assert.ok(fs.existsSync(path.join(D, 'tex', vitre + '.webp')));
  for (const m of T.meshes) if (m.tex && m.kind !== 'glass' && !m.glass) for (const k of ['C', 'N']) assert.ok(fs.existsSync(path.join(D, 'tex', `${m.tex}_${k}.webp`)), m.tex);
  for (const n of T.lightmaps) assert.ok(T.pack[`${dir}lm_${n}.hdr`], n);
  const fin = Math.max(...Object.values(T.pack).map(e => e[1] + e[2])); assert.strictEqual(fs.statSync(path.join(D, dir, 'lumiere.bin')).size, fin); }
});
test('chaque objet a son emplacement dans le sac, et chaque son demandé existe', async () => {
  const { ITEMS } = await charge(), sac = fs.readFileSync(path.join(D, 'sac.js'), 'utf8'), son = fs.readFileSync(path.join(D, 'son.js'), 'utf8');
  for (const i in ITEMS) { const cle = ITEMS[i][2] === 'mat' ? ITEMS[i][3] : i; assert.match(sac, new RegExp(`\\b${cle}: \\[`), cle); }
  for (const n of son.match(/const SEULS = \[([^\]]+)/)[1].match(/\w+(?=')/g)) assert.ok(fs.existsSync(path.join(D, 'son', n + '.ogg')), n);
});
test('la réserve : chaque ouvrant a sa façade, chaque objet caché son ouvrant, et la porte existe des deux côtés', () => {
  for (const T of [R, RN]) { const t = T.drawers.map(d => d.id); assert.ok(t.length >= 10); for (const i of t) assert.ok(T.meshes.some(m => m.kind === 'ouvre' && m.id === i), i); for (const m of T.meshes) if (m.kind === 'item' && m.start.dr) assert.ok(t.includes(m.start.dr), m.name); assert.ok(T.meshes.some(m => m.kind === 'battant' && m.porte === 2)); }
  for (const T of [S, N]) assert.ok(T.meshes.some(m => m.kind === 'battant' && m.porte === 1)); for (const n of [1, 2]) assert.ok(Z.meshes.some(m => m.kind === 'battant' && m.porte === n));
});
test('le code de partie se relit, et un code abîmé est refusé', async () => {
  const { emballe, deballe } = await import('../le-hub-dort/partie.js'), s = { 'hub-coin-1': '["scie","note"]', 'hub-coin-suite': '{"range":["scie"],"mot":"é"}', hubDortSon: '1' };
  const c = emballe(k => s[k] ?? null); assert.deepStrictEqual(deballe('  ' + c.slice(0, 30) + '\n' + c.slice(30)), s); for (const x of [c.slice(0, -2), c.replace('HUB1', 'HUB2'), '', 'bonjour']) assert.strictEqual(deballe(x), null);
});
