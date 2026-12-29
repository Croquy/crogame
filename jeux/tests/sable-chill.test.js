// Règles du générateur de Sable chill (sans navigateur) : dispositions, variété, niveaux.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const J = path.join(__dirname, '..'), t = fs.readFileSync(path.join(J, 'sable.html'), 'utf8'), g = t.slice(t.indexOf('/*GEN*/') + 7, t.indexOf('/*GENEND*/')), self = {};
for (const f of ['sable-tableaux.js', 'sable-motifs.js']) new Function('self', fs.readFileSync(path.join(J, f), 'utf8'))(self);
const G = new Function('TABLEAUX', 'MOTIFS', 'performance', g + ';return{PLANS1,PLANS3,bandes,unMorceau,planDe,systemes,genreDe,tabDe,gen0x,BOSS,SAUT,DRAW,SEAS,CANDY,SPACE,REFAITS,dessinDe}')(self.TABLEAUX, self.MOTIFS, performance);
const tableaux = m => new Set(m.join('').replace(/[ .]/g, ''));

test('aucune disposition n’a de bande d’une case autour d’un tableau, ni de plateau coupé en deux', () => {
  for (const [tete, m] of [...G.PLANS1, ...G.PLANS3]) {
    assert.equal(new Set(m.map(l => l.length)).size, 1, m.join('\n')); assert.ok(m.length <= 13 && m[0].length <= 10, m.join('\n'));
    assert.ok(!G.bandes(m), m.join('\n')); assert.ok(G.unMorceau(m), m.join('\n'));
    assert.deepEqual([...tableaux(m)].sort(), [...tete.matchAll(/([PQO]):/g)].map(x => x[1]).sort());
  }
  assert.ok(G.PLANS1.every(([, m]) => tableaux(m).size === 1), 'les vrais décors ont un seul tableau');
});
test('deux niveaux qui se suivent n’ont ni la même image, ni la même disposition, et pas les mêmes blocs spéciaux', () => {
  for (let i = 60; i < 600; i++) {
    const a = G.tabDe(i), b = G.tabDe(i + 1); if (a && b) assert.notEqual(a.k, b.k, 'image ' + i);
    if ((G.genreDe(i) === 'M') === (G.genreDe(i + 1) === 'M')) assert.notEqual(G.planDe(i, 0).i, G.planDe(i + 1, 0).i, 'plan ' + i);
    if (i >= 160 && !G.BOSS(i) && !G.BOSS(i + 1)) assert.notDeepEqual([...G.systemes(i)].sort(), [...G.systemes(i + 1)].sort(), 'systèmes ' + i);
  }
});
test('un niveau sur cinq au plus est un motif abstrait', () => { let n = 0; for (let i = 100; i < 200; i++) if (G.genreDe(i) === 'M') n++; assert.ok(n <= 20); });
test('les niveaux fabriqués respectent les règles', () => {
  for (const li of [8, 25, 63, 101, 150, 199, 222, 260, 333]) {
    const lv = G.gen0x(li).lv, m = lv.m.map(l => l.replace(/[^PQO ]/g, '.'));
    assert.ok(!G.bandes(m.map(l => [...l])), li + '\n' + m.join('\n'));
    m.forEach((l, r) => [...l].forEach((c, x) => { if (c === ' ') for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) assert.ok(!'PQO'.includes(m[r + a]?.[x + b] || '.'), 'trou contre le tableau, niveau ' + li); }));
  }
});

test('chaque petit dessin a son image détaillée', () => {
  for (const d of [...G.DRAW, ...G.SEAS, ...G.CANDY, ...G.SPACE]) assert.ok(G.REFAITS.has(d.n), d.n);
  for (const t of G.REFAITS.values()) assert.ok(fs.existsSync(path.join(__dirname, '../img/sable', t.k + '.webp')), t.k);
});
