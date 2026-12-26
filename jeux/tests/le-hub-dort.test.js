// Le Hub dort : les données de la scène, les textes et les fichiers vont ensemble.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const D = path.join(__dirname, '../le-hub-dort'), S = JSON.parse(fs.readFileSync(path.join(D, 'data/scene.json'), 'utf8'));
test('chaque objet à trouver a son nom et son texte', () => {
  const src = fs.readFileSync(path.join(D, 'items.js'), 'utf8'), ids = [...new Set(S.meshes.filter(m => m.kind === 'item').map(m => m.item))];
  assert.strictEqual(ids.length, 18);
  for (const i of ids) assert.match(src, new RegExp(`^  ${i}: \\['[^']+', '.+'\\],$`, 'm'), i);
});
test('chaque tiroir a une façade, et chaque objet rangé a son tiroir', () => {
  const t = S.drawers.map(d => d.id); assert.strictEqual(t.length, 10);
  for (const i of t) assert.ok(S.meshes.some(m => m.kind === 'drawer' && m.drawer === i), i);
  for (const m of S.meshes) if (m.kind === 'item' && m.drawer) assert.ok(t.includes(m.drawer), m.name);
});
test('les images et la lumière demandées existent', () => {
  for (const m of S.meshes) if (m.tex && m.kind !== 'glass' && !m.glass) for (const k of ['C', 'N']) assert.ok(fs.existsSync(path.join(D, 'tex', `${m.tex}_${k}.webp`)), m.tex);
  for (const n of S.lightmaps) assert.ok(S.pack[`data/lm_${n}.hdr`], n);
  const fin = Math.max(...Object.values(S.pack).map(e => e[1] + e[2])); assert.strictEqual(fs.statSync(path.join(D, 'data/lumiere.bin')).size, fin);
});
