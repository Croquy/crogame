// Le Hub dort : les données de la scène, les textes et les fichiers vont ensemble.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const D = path.join(__dirname, '../le-hub-dort'), lit = f => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')), S = lit('data/scene.json'), N = lit('data/neuf/scene.json');
const charge = () => import('../le-hub-dort/items.js');
test('chaque objet de la scène a son texte, et chaque texte son objet', async () => {
  const { ITEMS } = await charge(), ids = new Set(S.meshes.filter(m => m.kind === 'item').map(m => m.item));
  assert.deepStrictEqual([...ids].sort(), Object.keys(ITEMS).sort());
  for (const [i, [nom, texte, sorte, place]] of Object.entries(ITEMS)) { assert.ok(nom && texte, i); assert.ok(['outil', 'objet', 'mat', 'note'].includes(sorte), i); if (sorte !== 'note') assert.ok(place, i); }
});
test('chaque recette est faisable avec ce qui se trouve dans la pièce', async () => {
  const { ITEMS, MATIERES, RECETTES } = await charge();
  for (const r of RECETTES) { for (const o of r.outils) assert.strictEqual(ITEMS[o][2], 'outil', o); for (const [m, n] of Object.entries(r.mat)) { assert.ok(MATIERES[m], m); assert.strictEqual(Object.values(ITEMS).filter(i => i[2] === 'mat' && i[3] === m).length, n, m); } }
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
  for (const [T, dir, vitre] of [[S, 'data/', 'vitre'], [N, 'data/neuf/', 'vitre_neuf']]) {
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
