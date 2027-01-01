// Joue des parties entières de SKÅN-DAL avec un joueur simulé, pour régler la durée et la difficulté. Jamais lancé à la publication.
//   node jeux/tests/outils/skan-dal-equilibre.js [parties=300] [escalator=valeur à essayer] [oubli=.5]
// Le joueur : explore plutôt loin de l'entrée, descend dès qu'il trouve l'escalator, garde le contenu de cabas qui vaut le plus,
// (avant le Plan de niveau 2, rien ne montre les salles vues : il prend alors une flèche au hasard une fois sur deux, réglage `oubli`),
// achète au moins cher avec quelques préférences. Il ne connaît pas le plan, mais suit les panneaux. Durées estimées : 7 s par salle, 9 s par objet, 35 s de parking.
const S = require('../../skan-dal.js'), D = S.D, NB = +process.argv[2] || 300; if (process.argv[3]) D.escalator = +process.argv[3];
if (process.env.SANS) D.ameliorations[process.env.SANS].prix = [];                // SANS=flair : partie sans cette amélioration, pour juger ce qu'elle vaut
const OUBLI = process.argv[4] === undefined ? .5 : +process.argv[4];
const ORDRE = { semelles: .8, cabas: .75, plan: .9, postit: 1.1, thermos: .9, flair: .9, badge: 1, carton: 1.1, oeil: 1.8, annonce: 1, slalom: 1.3, lampe: 1.4 };
let fus = 0;
function prend(N, R, o) {
  if (S.ranger(R, o)) return;
  const tous = R.sac.objets.concat([o]), val = a => a.id === 'bouji' ? 1e6 : S.revente(N, R.sac, a).prix; let mieux = null;
  const avant = S.valeurSac(N, R.sac) + (S.dansSac(R, 'bouji') ? 1e6 : 0);
  for (const f of [a => -val(a), a => -val(a) / S.taille(S.forme(a)), a => -S.taille(S.forme(a))]) {
    const sac = { w: R.sac.w, h: R.sac.h, objets: [] }; let v = 0;
    for (const a of tous.slice().sort((p, q) => f(p) - f(q))) { const b = Object.assign({}, a), p = S.place(sac, b); if (p) { Object.assign(b, p); sac.objets.push(b); } }
    v = S.valeurSac(N, sac) + (sac.objets.some(a => a.id === 'bouji') ? 1e6 : 0); if (!mieux || v > mieux.v) mieux = { v, sac };
  }
  // Fusion : avec un objet identique déjà dans le cabas, ou de deux objets du cabas pour faire de la place.
  const jum = S.jumeau(R, o), px = a => S.revente(N, R.sac, a).prix, vf = jum && !process.env.SANSFUSION ? avant + Math.min(px(o), px(jum)) * D.fusion : 0;
  if (vf > avant && vf >= mieux.v) { S.fusionner(N, R, o, jum); fus++; return; }
  if (!process.env.SANSFUSION) for (const a of R.sac.objets) { const b = S.jumeau(R, a); if (!b) continue; const bas = Math.min(px(a), px(b)), v = avant - bas * (1 - D.fusion) + px(o); if (v <= Math.max(avant, mieux.v)) continue; const essai = { w: R.sac.w, h: R.sac.h, objets: R.sac.objets.filter(c => c !== a) }; if (!S.place(essai, o)) continue; S.fusionner(N, R, a, b); S.ranger(R, o); fus++; return; }
  if (mieux.v > avant) { S.salle(R).objets.splice(S.salle(R).objets.indexOf(o), 1); R.sac.objets = mieux.sac.objets; }
}
function visite(N) {
  const R = S.commencer(N, Math.max(...S.departs(N))); let t = 35, caisses = false;
  for (let garde = 0; garde < 500; garde++) {
    const s = S.salle(R); for (const o of s.objets.slice()) { if (!o.vu) { o.vu = 1; t += 9; prend(N, R, o); } }
    if (S.peutSortir(R)) { caisses = true; break; }
    const E = R.E, veut = E.num === 5 && !S.dansSac(R, 'bouji');
    if (S.peutDescendre(R) && (!veut || R.pas <= 1 || (N.am.semelles || 0) < 7)) { S.descendre(N, R); t += 4; continue; }
    if (R.pas <= 1 && S.boireThermos(R)) continue;
    if (R.pas <= 0) { const m = R.sac.objets.find(o => S.manger(R, o)); if (m) continue; break; }
    if (R.flair && !R.suit && (E.num >= 5 || Math.max(...S.departs(N)) < 5)) S.flairer(R);
    let dir = R.suit ? S.fleche(R) : null;
    if (!dir) { const P = S.portes(R), k = S.panneau(R) || Object.keys(P).find(x => P[x] && S.aCote(R, P[x].i) && P[x].i === S.cible(R)); if (k && (P[k].vue || R.pas > 0)) dir = P[k].dir; }   // panneaux et dessins sur les flèches
    if (!dir && S.niveau(N, 'plan') < 2 && Math.random() < OUBLI) { const P = Object.values(S.portes(R)).filter(p => p && (p.vue || R.pas > 0)); if (P.length) dir = P[Math.floor(Math.random() * P.length)].dir; }
    if (!dir) {                                             // la salle inconnue la plus loin de l'entrée parmi les plus proches
      let m = -1e9; const ro = S.routes(R), retour = E.salles[E.sortie].vue && ro[E.sortie].c < 1;
      if (retour && !veut) dir = ro[E.sortie].dir;           // l'escalator est à portée en repassant par des salles vues
      else E.salles.forEach((x, i) => { if (x.vue || !ro[i] || ro[i].c >= 1.9) return; const v = S.dist(E.n, i, E.entree) + Math.random() * 2.5; if (v > m) { m = v; dir = ro[i].dir; } });
      if (!dir) break;
    }
    const e = S.aller(N, R, dir); t += e.neuve ? 7 : 1.5;
  }
  const et = R.E.num, b = S.terminer(N, R, caisses); for (let i = 0; i < 20; i++) { const ids = Object.keys(ORDRE).filter(id => S.achetable(N, id)).sort((a, c) => S.prixAm(N, a) * ORDRE[a] - S.prixAm(N, c) * ORDRE[c]); if (!ids.length) break; S.acheter(N, ids[0]); t += 4; }
  return { t, et, gagne: caisses, total: b.total };
}
const med = a => a.sort((x, y) => x - y)[a.length >> 1], runs = [], temps = [], atteint = {}, gains = {}, semelles = []; let jamais = 0;
for (let p = 0; p < NB; p++) {
  const N = S.nouvelle(); let T = 0, ok = false, maxi = 1;
  for (let r = 1; r <= 150; r++) { const v = visite(N); T += v.t; (gains[r] = gains[r] || []).push(v.total); while (maxi < v.et) (atteint[++maxi] = atteint[maxi] || []).push(r); if (v.gagne) { runs.push(r); temps.push(T / 60); semelles.push(N.am.semelles || 0); ok = true; break; } }
  if (!ok) jamais++;
}
const q = (a, p) => a.sort((x, y) => x - y)[Math.floor(a.length * p)];
console.log('escalator +' + D.escalator + ' | victoire : visite', q(runs, .1), med(runs), q(runs, .9), '| minutes', q(temps, .1).toFixed(0), med(temps).toFixed(0), q(temps, .9).toFixed(0), '| jamais', jamais, '| semelles', med(semelles), '| fusions par partie', (fus / NB).toFixed(1));
console.log('étage atteint à la visite :', Object.keys(atteint).map(e => e + ' → ' + med(atteint[e])).join(', '));
console.log('gain médian par visite :', [1, 3, 5, 8, 12, 16, 20, 25, 30, 35, 40].filter(r => gains[r] && gains[r].length > NB / 5).map(r => r + ':' + med(gains[r])).join('  '));
