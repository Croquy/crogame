/* La Bille de Minuit : vérifie les circuits du tuto et compte les solutions.
 *   node jeux/tests/outils/bille-solutions.js [numéro]     solution de référence (trajet) de chaque circuit, sans rien poser, puis toutes les
 *                                                          positions gagnantes de chaque pièce manquante, les autres restant à leur place (~1 min)
 *   VITE=1 : seulement les trajets. */
const B = require('../../bille-de-minuit.js');
const un = +process.argv[2] || 0, trajet = t => t.filter((_, j) => j % 12 === 0).map(p => (p[0] / B.C - .5).toFixed(1) + ',' + (p[1] / B.C - .5).toFixed(1)).join(' ');
B.TUTO.forEach((T, n) => {
  if (un && un !== n + 1) return;
  const a = B.deroule(B.tuto(n), true), vide = B.deroule(B.tuto(n, []), true);
  console.log(`\n${n + 1}. ${T.nom} : solution ${a.gagne ? 'OK' : 'RATÉE'} en ${a.t.toFixed(1)} s ; sans rien : ${vide.gagne ? 'GAGNE (à corriger)' : 'perd'}`);
  a.trace.forEach((t, i) => console.log('   bille ' + i + ' : ' + trajet(t))); vide.trace.forEach((t, i) => console.log('   (vide) ' + i + ' : ' + trajet(t)));
  if (process.env.VITE) return;
  T.manque.forEach((p, i) => {
    const autres = T.manque.filter((_, j) => j !== i), sol = [], tours = B.PIECES[p.t].tours || 1; let essais = 0;
    const essaie = q => { if (!B.posable(q, T.fixe.concat(autres), T.H)) return; essais++; if (B.deroule(B.tuto(n, autres.concat(q))).gagne) sol.push(q); };
    for (let y = 0; y < T.H; y++) for (let x = 0; x < B.L; x++) for (let r = 0; r < tours; r++) {
      if (p.t !== 'rampe') { essaie({ t: p.t, x, y, r }); continue; }
      for (let y2 = 0; y2 < T.H; y2++) for (let x2 = x; x2 < B.L; x2++) if (x2 > x || y2 > y) essaie({ t: 'rampe', x, y, x2, y2 });
    }
    console.log(`   ${p.t} : ${sol.length} positions gagnantes sur ${essais} — ` + sol.slice(0, 12).map(q => q.x + ',' + q.y + (q.x2 !== undefined ? '>' + q.x2 + ',' + q.y2 : tours > 1 ? ' r' + q.r : '')).join('  '));
  });
});
