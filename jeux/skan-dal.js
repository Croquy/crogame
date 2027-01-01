// SKÅN-DAL : les règles, sans affichage (testé par Node, jeux/tests/skan-dal.test.js). Données : skan-dal-donnees.js.
// N = la progression (KR, améliorations, paquets de blagues) ; R = la visite en cours. Tout est du JSON : on l'enregistre tel quel.
(function () {
  const D = typeof module !== 'undefined' ? require('./skan-dal-donnees.js') : window.SkanDonnees;
  const AFF = typeof module !== 'undefined' ? require('./skan-dal-affiches.js') : window.SkanAffiches;
  const DIRS = { N: [0, -1], S: [0, 1], O: [-1, 0], E: [1, 0] };
  const TOUR = ['N', 'E', 'S', 'O'];                           // sens des aiguilles d'une montre
  const S = { D, DIRS, hasard: Math.random };
  S.cote = (face, q) => TOUR[(TOUR.indexOf(face) + q + 4) % 4];   // q : -1 gauche, 0 devant, 1 droite, 2 dos
  const de = a => a[Math.floor(S.hasard() * a.length)];
  function melange(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(S.hasard() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* ---------- Progression ---------- */
  S.nouvelle = () => ({ v: 1, kr: 0, am: {}, paquets: {}, arbre: 2, visites: 0, gagne: 0, record: 0, total: 0, temps: 0, vus: {} });
  // Arbre du 01/01/2027 : l'ancien Post-it portait aussi la carte. 1 → Plan 1, 2 → Plan 2, 3 → Plan 2 et Post-it. Rien n'est perdu.
  S.migrer = s => { const N = Object.assign(S.nouvelle(), s); if (s.arbre !== 2) { const p = (s.am || {}).postit || 0; N.am = Object.assign({}, s.am); delete N.am.postit; if (p) N.am.plan = Math.min(p, 2); if (p > 2) N.am.postit = 1; N.arbre = 2; } return N; };
  S.niveau = (N, id) => N.am[id] || 0;
  S.pasDepart = N => D.depart.pas + S.niveau(N, 'semelles');
  S.tailleSac = N => { const n = S.niveau(N, 'cabas'); return n ? D.ameliorations.cabas.val[n - 1] : D.depart.sac; };
  S.departs = N => [1].concat(D.ameliorations.badge.val.slice(0, S.niveau(N, 'badge')));
  S.prixAm = (N, id) => D.ameliorations[id].prix[S.niveau(N, id)];            // undefined : niveau maximal
  S.verrou = (N, id) => { const r = D.ameliorations[id].requiert; return r && !S.niveau(N, id) && S.niveau(N, r[0]) < r[1] ? r : null; };
  S.achetable = (N, id) => { const p = S.prixAm(N, id); return p !== undefined && !S.verrou(N, id) && N.kr >= p; };
  S.acheter = (N, id) => { if (!S.achetable(N, id)) return false; N.kr -= S.prixAm(N, id); N.am[id] = S.niveau(N, id) + 1; return true; };

  /* ---------- Blagues : un paquet mélangé par rayon, vidé avant d'être remélangé, d'une visite à l'autre ---------- */
  function pioche(N, cle, liste) {
    let p = N.paquets[cle];
    if (!p || !p.length || p.some(i => i >= liste.length)) { const der = N.dernier && N.dernier[cle]; p = melange(liste.map((_, i) => i)); if (p.length > 1 && p[p.length - 1] === der) p.unshift(p.pop()); N.paquets[cle] = p; }
    const i = p.pop(); (N.dernier = N.dernier || {})[cle] = i; return liste[i];
  }

  /* ---------- Formes et cabas ---------- */
  S.tourner = f => f[0].map((_, i) => f.map(l => l[i]).reverse());
  S.taille = f => f.reduce((n, l) => n + l.reduce((a, b) => a + b, 0), 0);
  S.forme = o => { let f = D.objets[o.id].forme; for (let i = 0; i < (o.rot || 0); i++) f = S.tourner(f); return f; };
  S.cases = o => { const c = []; S.forme(o).forEach((l, y) => l.forEach((v, x) => { if (v) c.push([o.x + x, o.y + y]); })); return c; };
  function occupe(sac, sauf) { const m = {}; sac.objets.forEach(o => { if (o !== sauf) S.cases(o).forEach(([x, y]) => { m[x + ',' + y] = o; }); }); return m; }
  // `o` tient-il en (x, y) avec sa rotation actuelle ? (lui-même ne se gêne pas)
  S.tient = (sac, o, x, y) => { const m = occupe(sac, o); return S.cases(Object.assign({}, o, { x, y })).every(([a, b]) => a >= 0 && b >= 0 && a < sac.w && b < sac.h && !m[a + ',' + b]); };
  // Première place libre, en gardant si possible le sens choisi.
  S.place = (sac, o) => {
    for (let r = 0; r < 4; r++) { const t = Object.assign({}, o, { rot: ((o.rot || 0) + r) % 4 }); for (let y = 0; y < sac.h; y++) for (let x = 0; x < sac.w; x++) if (S.tient(sac, t, x, y) && S.tient({ w: sac.w, h: sac.h, objets: sac.objets.filter(p => p !== o) }, t, x, y)) return { x, y, rot: t.rot }; }
    return null;
  };
  S.rentreraJamais = (sac, o) => !S.place({ w: sac.w, h: sac.h, objets: [] }, o);
  S.plein = sac => sac.objets.reduce((n, o) => n + S.cases(o).length, 0) >= sac.w * sac.h;
  S.dansSac = (R, id) => R.sac.objets.some(o => o.id === id);

  /* ---------- Prix ---------- */
  const mult = o => { const q = D.qualites[o.q || 'normal']; return q.gros && S.taille(D.objets[o.id].forme) >= 4 ? q.gros : q.mult; };
  S.prixBase = o => (o.val || Math.round(D.objets[o.id].prix * mult(o))) + (o.plus || 0);
  // Jamais deux objets au même prix (règle d'Élise : « sinon pourquoi choisir ? »). Le prix est fixé quand on découvre l'objet, puis ne bouge plus.
  // Comparé au cabas et à toutes les salles déjà vues de l'étage, sur le prix affiché (sans la boîte de vis, qui dépend du rangement).
  S.affiche = (N, o) => S.revente(N, { w: 0, h: 0, objets: [] }, o).prix;
  const connus = R => R.sac.objets.concat(...R.E.salles.filter(s => s.vue).map(s => s.objets)).filter(o => o.id !== 'bouji');
  const libre = (N, R, o) => { const p = S.affiche(N, o); return !connus(R).some(a => a !== o && S.affiche(N, a) === p); };
  S.tarifer = (N, R, o) => {
    if (o.val || o.id === 'bouji') return;
    const v = Math.max(1, Math.round(D.objets[o.id].prix * mult(o) * (1 + (S.hasard() * 2 - 1) * D.ecart)));
    for (let d = 0; d < 400; d++) { o.val = v + (d % 2 ? (d + 1) / 2 : -d / 2); if (o.val >= 1 && libre(N, R, o)) return; }
  };
  // Prix de revente d'un objet et ce qui le fait monter.
  S.revente = (N, sac, o) => {
    const n = S.taille(D.objets[o.id].forme), dans = sac.objets.includes(o); let p = S.prixBase(o); const bonus = [];
    if (dans && n >= D.objets.boit_vis.effet.min) {
      const m = occupe(sac, o);
      if (S.cases(o).some(([x, y]) => Object.values(DIRS).some(([a, b]) => { const v = m[(x + a) + ',' + (y + b)]; return v && v.id === 'boit_vis'; }))) { p *= 2; bonus.push('vis'); }
    }
    if (S.niveau(N, 'annonce') && n >= D.ameliorations.annonce.min) { p *= 2; bonus.push('annonce'); }
    return { prix: Math.round(p * (1 + D.ameliorations.carton.pas * S.niveau(N, 'carton'))), bonus };
  };
  S.valeurSac = (N, sac) => sac.objets.reduce((t, o) => t + S.revente(N, sac, o).prix, 0);

  /* ---------- Étages ---------- */
  function qualite() { let r = S.hasard() * 100; for (const k in D.qualites) { r -= D.qualites[k].poids; if (r < 0) return k; } return 'normal'; }
  const objet = id => { const o = { id, rot: 0 }; if (D.objets[id].q !== 0) { const q = qualite(); if (q !== 'normal') o.q = q; } return o; };
  const dist = (n, a, b) => Math.abs(a % n - b % n) + Math.abs(Math.floor(a / n) - Math.floor(b / n));
  S.dist = dist;
  S.genererEtage = (N, num) => {
    const e = D.etages[num - 1], n = e.n, tout = Array.from({ length: n * n }, (_, i) => i), bord = tout.filter(i => i % n === 0 || i % n === n - 1 || i < n || i >= n * (n - 1));
    const entree = de(bord), sortie = de(tout.filter(i => dist(n, i, entree) >= n));
    let bouji = -1;
    if (num === 5) { let c = tout.filter(i => dist(n, i, entree) >= 5 && dist(n, i, sortie) >= 3); if (!c.length) c = tout.filter(i => dist(n, i, entree) >= 5 && i !== sortie); bouji = de(c); }
    let sacObj = []; const tire = () => { if (!sacObj.length) sacObj = melange(e.objets); return objet(sacObj.pop()); };
    const salles = tout.map(i => {
      const s = { t: 'normal', objets: [] };
      if (i === entree) { s.t = 'entree'; return s; }
      if (i === sortie) { s.t = num === 6 ? 'caisses' : 'escalier'; return s; }
      if (i === bouji) { s.t = 'bouji'; s.objets.push({ id: 'bouji', rot: 0 }); return s; }
      const r = S.hasard();
      if (r < e.piege) s.t = 'piege'; else if (r < e.piege + e.cafe) s.t = 'cafe';
      else if (S.hasard() < D.partObjets) { s.objets.push(tire()); if (S.hasard() < D.partDouble + D.ameliorations.oeil.pas * S.niveau(N, 'oeil')) s.objets.push(tire()); }
      return s;
    });
    return { num, n, salles, entree, sortie, bouji, ici: entree };
  };
  // À la première visite d'une salle : son texte, et un cadrage du décor au hasard.
  function decouvre(N, R, i) {
    const E = R.E, s = E.salles[i], b = D.etages[E.num - 1].biome;
    s.vue = 1; s.cadre = Math.floor(S.hasard() * 101); s.miroir = S.hasard() < .5 ? 1 : 0; let t;
    if (s.t === 'piege') t = pioche(N, 'p' + b, D.pieges[b] || D.pieges.enfants);
    else if (s.t === 'cafe') t = pioche(N, 'cafe', D.cafes);
    else if (s.t === 'caisses') t = D.speciales[S.dansSac(R, 'bouji') ? 'caisses' : 'caissesFermees'];
    else if (D.speciales[s.t]) t = D.speciales[s.t];
    else t = S.hasard() < .3 ? pioche(N, 'partout', D.salles.partout) : pioche(N, b, D.salles[b]);
    s.titre = t[0]; s.txt = t[1]; 
    // Jamais deux salles neuves vides d'affilée, cafétérias et pièges compris (Élise : « 6 pièces sans objet »).
    if (!s.objets.length && R.vide) s.objets.push(objet(de(D.etages[E.num - 1].objets)));
    R.vide = s.objets.length ? 0 : 1;
    // Panneau suspendu vers le but. Pas dans une salle qui a déjà un dessin : il passe à la suivante.
    R.sansPan = (R.sansPan || 0) + 1;
    if (!AFF[s.titre] && i !== E.sortie && (R.sansPan > D.panneau.max || S.hasard() < D.panneau.part)) { s.pan = 1; R.sansPan = 0; }
    s.objets.forEach(o => S.tarifer(N, R, o)); return t;
  }

  /* ---------- Visite ---------- */
  // Il y a toujours un petit objet (2 cases au plus, rien à manger) dans la toute première salle : on comprend le ramassage tout de suite.
  const objetDepart = num => objet(de(D.etages[num - 1].objets.filter(id => S.taille(D.objets[id].forme) <= 2 && (D.objets[id].effet || {}).type !== 'manger')));
  S.commencer = (N, etage) => {
    const [w, h] = S.tailleSac(N), R = { depart: etage, pas: S.pasDepart(N), max: S.pasDepart(N), sac: { w, h, objets: [] }, flair: S.niveau(N, 'flair'), suit: 0, thermos: S.niveau(N, 'thermos'), lampe: S.niveau(N, 'lampe'), noir: 0, salles: 0, t: 0 };
    N.visites++; N.record = Math.max(N.record, etage); S.arriver(N, R, etage); const o = objetDepart(etage); S.salle(R).objets.push(o); R.vide = 0; S.tarifer(N, R, o); return R;
  };
  // À l'entrée, on a le dos au mur extérieur.
  S.arriver = (N, R, num) => { const E = R.E = S.genererEtage(N, num); E.face = de(TOUR.filter(d => S.voisine(E, E.ici, S.cote(d, 2)) < 0)); R.suit = 0; decouvre(N, R, E.ici); };
  S.salle = R => R.E.salles[R.E.ici];
  S.voisine = (E, i, d) => { const [a, b] = DIRS[d], x = i % E.n + a, y = Math.floor(i / E.n) + b; return x < 0 || y < 0 || x >= E.n || y >= E.n ? -1 : y * E.n + x; };
  // Dernier Pas dépensé : la lampe en donne un ultime, dans le noir.
  function noirTotal(R, ev) { if (R.pas <= 0) { R.pas = 0; if (R.lampe) { R.lampe = 0; R.noir = 1; R.pas = 1; ev.lampe = 1; } } }
  // Règle d'Élise : la porte par où l'on arrive est dans le dos, on ne la reprend pas. Trois portes au plus : { g, f, d } → { dir, i, vue } ou null (mur).
  S.portes = R => { const p = {}; [['g', -1], ['f', 0], ['d', 1]].forEach(([k, q]) => { const dir = S.cote(R.E.face, q), i = S.voisine(R.E, R.E.ici, dir); p[k] = i < 0 ? null : { dir, i, vue: !!R.E.salles[i].vue }; }); return p; };
  // Ouvre une porte. null : impossible. Sinon ce qui s'est passé : { neuve, perte, gain, esquive, lampe }
  S.aller = (N, R, d) => {
    const j = S.voisine(R.E, R.E.ici, d); if (j < 0 || d === S.cote(R.E.face, 2)) return null;
    const s = R.E.salles[j], ev = {};
    if (s.vue) { R.E.ici = j; R.E.face = d; return ev; }
    if (R.pas <= 0) return null;
    R.pas--; R.salles++; R.E.ici = j; R.E.face = d; ev.neuve = 1; const t = decouvre(N, R, j);
    if (s.t === 'cafe') { ev.gain = t[2]; R.pas += t[2]; }
    if (s.t === 'piege') {
      const n = S.niveau(N, 'slalom');
      if (n && S.hasard() < D.ameliorations.slalom.val[n - 1]) { ev.esquive = 1; s.evite = 1; }
      else { ev.perte = Math.min(R.pas, t[2] + (S.dansSac(R, 'radio_magasin') ? D.objets.radio_magasin.effet.val : 0)); R.pas -= ev.perte; s.perte = ev.perte; }
    }
    noirTotal(R, ev); return ev;
  };
  S.ferme = R => R.pas <= 0;                                  // plus de nouvelle porte ; on peut encore ranger, repasser par des salles déjà vues ou descendre
  S.peutDescendre = R => S.salle(R).t === 'escalier';
  S.descendre = (N, R) => {
    if (!S.peutDescendre(R)) return false;
    R.sac.objets.forEach(o => { const e = D.objets[o.id].effet; if (e && e.type === 'pousse') { o.plus = (o.plus || 0) + e.val; while (!libre(N, R, o)) o.plus++; } });
    R.pas += D.escalator; S.arriver(N, R, R.E.num + 1); N.record = Math.max(N.record, R.E.num); return true;
  };
  S.peutSortir = R => S.salle(R).t === 'caisses' && S.dansSac(R, 'bouji');
  S.boireThermos = R => { if (!R.thermos) return false; R.thermos--; R.pas += D.ameliorations.thermos.val; return true; };

  /* ---------- Flair : les flèches au sol ---------- */
  S.cible = R => R.E.num === 5 && !S.dansSac(R, 'bouji') ? R.E.salles.findIndex(s => s.objets.some(o => o.id === 'bouji')) : R.E.sortie;
  S.flairer = R => { if (!R.flair || R.suit || S.cible(R) === R.E.ici) return false; R.flair--; R.suit = 1; return true; };
  // Pour chaque salle : Pas nécessaires et première porte à prendre, sans jamais faire demi-tour (une salle déjà vue est gratuite).
  S.routes = R => {
    const E = R.E, vu = {}, res = E.salles.map(() => null), file = [{ i: E.ici, f: E.face, c: 0, dir: null }];
    while (file.length) {
      let m = 0; for (let k = 1; k < file.length; k++) if (file[k].c < file[m].c) m = k;
      const e = file.splice(m, 1)[0], cle = e.i + e.f; if (vu[cle]) continue; vu[cle] = 1;
      if (!res[e.i]) res[e.i] = { c: e.c, dir: e.dir };
      for (const q of [0, -1, 1]) { const d = S.cote(e.f, q), j = S.voisine(E, e.i, d); if (j >= 0 && !vu[j + d]) file.push({ i: j, f: d, c: e.c + (E.salles[j].vue ? .01 : 1), dir: e.dir || d }); }
    }
    return res;
  };
  S.fleche = R => { const c = S.cible(R); return c < 0 || c === R.E.ici ? null : S.routes(R)[c].dir; };

  // Ce que montre le panneau de la salle : la flèche à suivre vers le but, recalculée selon le sens d'arrivée (il ne ment jamais). null : pas de panneau.
  S.panneau = R => { const P = S.portes(R), d = S.salle(R).pan ? S.fleche(R) : null; return d ? Object.keys(P).find(k => P[k] && P[k].dir === d) : null; };
  // Le but visible depuis la salle : 'bouji', 'escalier' ou 'caisses' si la flèche y mène directement, sinon ''.
  S.aCote = (R, i) => R.E.salles[i].objets.some(o => o.id === 'bouji') ? 'bouji' : i === R.E.sortie ? (R.E.num === 6 ? 'caisses' : 'escalier') : '';

  /* ---------- Objets : entre le sol de la salle et le cabas ---------- */
  function sortDe(R, o) { for (const l of [S.salle(R).objets, R.sac.objets]) { const i = l.indexOf(o); if (i >= 0) { l.splice(i, 1); return; } } }
  S.poser = (R, o, x, y) => {
    if (!S.tient(R.sac, o, x, y)) return false;
    if (!R.sac.objets.includes(o)) o.n = R.pris = (R.pris || 0) + 1;      // ordre d'acquisition, pour la liste du cabas
    sortDe(R, o); o.x = x; o.y = y; R.sac.objets.push(o);
    if (o.id === 'bouji') R.suit = 0;                          // la flèche menait à la bougie : elle a fini son travail
    return true;
  };
  S.ranger = (R, o) => { const p = S.place(R.sac, o); if (!p) return false; o.rot = p.rot; return S.poser(R, o, p.x, p.y); };
  S.jeter = (R, o) => { sortDe(R, o); delete o.x; delete o.y; S.salle(R).objets.push(o); if (o.id === 'bouji') R.suit = 0; };
  /* Fusion (idée d'Élise) : deux objets identiques n'en font plus qu'un, « +1 », qui garde l'état du plus cher. Ni la BOUJÏ ni la nourriture ; les effets ne se cumulent pas. */
  S.fusionnables = (a, b) => a !== b && a.id === b.id && a.id !== 'bouji' && (D.objets[a.id].effet || {}).type !== 'manger';
  S.jumeau = (R, o) => R.sac.objets.filter(p => S.fusionnables(o, p)).sort((a, b) => S.prixBase(b) - S.prixBase(a))[0];
  S.valeurFusion = (a, b) => { const x = S.prixBase(a), y = S.prixBase(b); return Math.round(Math.max(x, y) + Math.min(x, y) * D.fusion); };
  S.fusionner = (N, R, o, cible) => {                          // `cible` est dans le cabas ; l'objet obtenu prend sa place. Le rend.
    const g = S.prixBase(o) > S.prixBase(cible) ? o : cible, p = g === o ? cible : o, v = S.valeurFusion(o, cible), { x, y, rot } = cible;
    const n = Math.max(o.n || 0, cible.n || 0); sortDe(R, o); sortDe(R, cible);
    g.val = v - (g.plus || 0); g.f = (g.f || 0) + (p.f || 0) + 1; g.x = x; g.y = y; g.rot = rot; g.n = n; R.sac.objets.push(g); while (!libre(N, R, g)) g.val++;
    return g;
  };
  /* Ce qui se passerait en lâchant `o` en (x, y) : ok, fusion (avec), remplace (partent par terre, bougent ailleurs dans le cabas) ou non (ça dépasse).
     Un objet qui arrive du sol prend la place des autres ; un objet déjà dans le cabas échange d'abord sa place avec eux. */
  S.prevoir = (R, o, x, y) => {
    const sac = R.sac, c = S.cases(Object.assign({}, o, { x, y })); if (!c.every(([a, b]) => a >= 0 && b >= 0 && a < sac.w && b < sac.h)) return { t: 'non' };
    const m = occupe(sac, o), sous = new Map(); c.forEach(([a, b]) => { const p = m[a + ',' + b]; if (p) sous.set(p, (sous.get(p) || 0) + 1); });
    if (!sous.size) return { t: 'ok' };
    for (const [p, n] of sous) if (S.fusionnables(o, p) && n * 2 >= S.taille(D.objets[p.id].forme)) return { t: 'fusion', avec: p };
    const reste = { w: sac.w, h: sac.h, objets: sac.objets.filter(p => p !== o && !sous.has(p)).concat(Object.assign({}, o, { x, y })) }, partent = [], bougent = [], dedans = sac.objets.includes(o);
    [...sous.keys()].sort((a, b) => S.taille(D.objets[b.id].forme) - S.taille(D.objets[a.id].forme)).forEach(p => { const q = dedans && S.place(reste, p); if (q) { bougent.push({ p, q }); reste.objets.push(Object.assign({}, p, q)); } else partent.push(p); });
    return { t: 'remplace', partent, bougent };
  };
  S.remplacer = (R, o, x, y, r) => { r.partent.forEach(p => S.jeter(R, p)); r.bougent.forEach(({ p, q }) => Object.assign(p, q)); return S.poser(R, o, x, y); };
  S.manger = (R, o) => { const e = D.objets[o.id].effet; if (!e || e.type !== 'manger') return 0; sortDe(R, o); R.pas += e.val; return e.val; };

  /* ---------- Parking ---------- */
  S.terminer = (N, R, gagne) => {
    const lignes = R.sac.objets.map(o => Object.assign({ id: o.id, q: o.q, f: o.f }, S.revente(N, R.sac, o))), total = lignes.reduce((t, l) => t + l.prix, 0);
    N.kr += total; N.total += total; N.temps += R.t || 0; if (gagne) { N.gagne++; if (!N.premiere) N.premiere = { visites: N.visites, temps: Math.round(N.temps) }; }
    return { lignes, total, etage: R.E.num, salles: R.salles, gagne: !!gagne };
  };
  if (typeof window !== 'undefined') window.Skan = S;
  if (typeof module !== 'undefined') module.exports = S;
})();
