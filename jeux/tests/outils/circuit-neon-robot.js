/* Robot de Circuit Néon : joue au doigt (ou à la souris) dans la vraie page et vérifie édition, suivi, sauvegarde. Jamais lancé à la publication.
 *   python3 -m http.server 8123 &                                      (à la racine du dépôt)
 *   node jeux/tests/outils/circuit-neon-robot.js [dossier de captures]
 *   GENRE=pieces (par défaut) | libre (montagnes russes, points de contrôle) | horloge
 *   MODE=tel (par défaut) | ordi (mode « site pour ordinateur » de Brave) | pc (souris)
 *   THREE=dossier du paquet three@0.188.0 : sert ces fichiers à la place du CDN (machine sans accès direct). */
const { chromium, devices } = require('playwright'), fs = require('fs'), assert = require('assert');
const MODE = process.env.MODE || 'tel', SORTIE = process.argv[2], tactile = MODE !== 'pc';
const ECRANS = { tel: { ...devices['Pixel 7'], viewport: { width: 384, height: 740 }, deviceScaleFactor: 2 }, ordi: { ...devices['Pixel 7'], isMobile: false, viewport: { width: 980, height: 2040 }, screen: { width: 384, height: 800 }, deviceScaleFactor: 1 },
  pc: { viewport: { width: 1280, height: 760 } } };
(async () => {
  const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await nav.newContext(ECRANS[MODE]), erreurs = [];
  if (process.env.THREE) await ctx.route('https://cdn.jsdelivr.net/npm/three@0.188.0/**', r => r.fulfill({ body: fs.readFileSync(process.env.THREE + '/' + r.request().url().split('three@0.188.0/')[1]), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }));
  const p = await ctx.newPage(); p.on('pageerror', e => erreurs.push(e.stack)); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|Ignored attempt to cancel a touchend/.test(m.text())) erreurs.push(m.text()); });
  await ctx.addInitScript(g => { if (!localStorage.getItem('circuitNeonGenre')) localStorage.setItem('circuitNeonGenre', g); }, process.env.GENRE === 'horloge' ? 'libre' : process.env.GENRE || 'pieces');
  const pret = () => p.waitForFunction(() => window.essai, null, { timeout: 60000 });
  await p.goto('http://localhost:8123/jeux/circuit-neon.html?test'); await pret(); await p.waitForTimeout(500);
  const cdp = await ctx.newCDPSession(p);
  const zoom = await p.evaluate(() => { const r = document.getElementById('vue').getBoundingClientRect(); return r.width / document.getElementById('vue').clientWidth; });
  const vers = q => q.map(v => v * zoom);
  const doigt = (type, x, y) => tactile ? cdp.send('Input.dispatchTouchEvent', { type: { bas: 'touchStart', va: 'touchMove', haut: 'touchEnd' }[type], touchPoints: type === 'haut' ? [] : [{ x, y }] }) : type === 'bas' ? p.mouse.move(x, y).then(() => p.mouse.down()) : type === 'va' ? p.mouse.move(x, y) : p.mouse.up();
  const tire = async (a, dx, dy) => { const [x, y] = vers(a); await doigt('bas', x, y); for (let i = 1; i <= 8; i++) await doigt('va', x + dx * i / 8, y + dy * i / 8); await doigt('haut', x + dx, y + dy); await p.waitForTimeout(400); };
  // en mode horloge les boutons s'effacent : le premier toucher les réveille
  const bouton = async id => { if (await p.evaluate(() => document.getElementById('ecran').classList.contains('repos'))) { await doigt('bas', ...vers([30, 300])); await doigt('haut', ...vers([30, 300])); await p.waitForFunction(() => !document.getElementById('ecran').classList.contains('repos')); await p.waitForTimeout(400); }
    const b = await p.locator('#' + id).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; await doigt('bas', x, y); await doigt('haut', x, y); await p.waitForTimeout(350); };
  const lis = () => p.evaluate(() => ({ c: JSON.parse(JSON.stringify(essai.circuit)), sel: essai.sel, mode: essai.jeu.mode, cam: essai.camera.position.toArray(), b: { ...essai.jeu.b }, recul: essai.jeu.recul }));
  const passe = s => p.evaluate(s => { for (let i = 0; i < s * 60; i++) essai.image(1 / 60); essai.dessine(); }, s);
  const photo = async n => { if (SORTIE) await p.screenshot({ path: `${SORTIE}/${MODE}-${n}.png` }); };
  // un point bien dégagé des autres et des boutons
  const cible = () => p.evaluate(() => { const l = essai.circuit.points.map(q => essai.projette(...q)), r = document.getElementById('vue'); let m = 0, md = -1;
    const bas = document.querySelector('.bas').offsetTop + (document.getElementById('aide').offsetTop || document.getElementById('outils').offsetTop);
    l.forEach((a, i) => { if (a[1] > Math.min(bas, r.clientHeight - 60) - 20 || a[1] < 70 || a[0] < 60 || a[0] > r.clientWidth - 60) return; const d = Math.min(...l.filter((_, j) => j !== i).map(b => Math.hypot(a[0] - b[0], a[1] - b[1]))); if (d > md) { md = d; m = i; } }); return { i: m, p: l[m] }; });

  async function pieces(a) {
    const piece = async n => { const q = await p.locator(`[data-piece="${n}"]`).boundingBox(), x = q.x + q.width / 2, y = q.y + q.height / 2; await doigt('bas', x, y); await doigt('haut', x, y); await p.waitForTimeout(250); }, liste = async () => (await lis()).c.pieces, attend = () => p.waitForFunction(() => !essai.retour);
    const ecart = (u, v) => Math.hypot(...u.cam.map((q, i) => q - v.cam[i])), libre = async () => { const e = await p.evaluate(() => { const v = document.getElementById('vue'); return [v.clientWidth * .72, 135]; }); return e; };
    await attend();
    // ajouter au bout, annuler, supprimer la dernière
    await piece('looping'); assert.deepStrictEqual(await liste(), [...a.c.pieces, 'looping']); await attend(); await bouton('b-annulep'); assert.deepStrictEqual(await liste(), a.c.pieces); await attend();
    await bouton('b-supprp'); assert.deepStrictEqual(await liste(), a.c.pieces.slice(0, -1)); await bouton('b-annulep'); await attend();
    // tout le circuit est visible, à côté des boutons
    const vus = await p.evaluate(() => { const l = []; for (let i = 0; i < essai.piste.N; i += 6) l.push(essai.projette(...essai.piste.lis(essai.piste.pos, i * essai.piste.ds, []))); const v = document.getElementById('vue'), g = document.getElementById('palette'); return { g: Math.min(...l.map(q => q[0])) - (g.offsetWidth < 220 ? g.offsetLeft + g.offsetWidth : 0), d: v.clientWidth - Math.max(...l.map(q => q[0])), h: Math.min(...l.map(q => q[1])) - 50, b: document.getElementById('bas').offsetTop - Math.max(...l.map(q => q[1])) }; });
    assert.ok(Object.values(vus).every(q => q > 0), 'circuit caché : ' + JSON.stringify(vus));
    // toucher la spirale du circuit : elle se choisit, se retourne, et la pièce suivante va juste après
    const n = a.c.pieces.indexOf('spirale-d'), q = vers(await p.evaluate(n => { const P = essai.piste; let m, md = -1; for (let s = P.s[n] + 3; s < P.s[n + 1] - 3; s += 1) { const c = essai.projette(...P.lis(P.pos, s, [])); let d = 1e9; for (let i = 0; i < P.N; i += 3) if (P.pieceEn(i * P.ds) !== n) { const e = essai.projette(...P.lis(P.pos, i * P.ds, [])); d = Math.min(d, Math.hypot(e[0] - c[0], e[1] - c[1])); } if (d > md) { md = d; m = c; } } return m; }, n));
    await doigt('bas', ...q); await doigt('haut', ...q); await p.waitForTimeout(300); assert.deepStrictEqual((await lis()).sel, { quoi: 'piece', i: n }); await photo('choix');
    await bouton('b-retourne'); assert.strictEqual((await liste())[n], 'spirale-g'); await attend(); await piece('tube'); assert.strictEqual((await liste())[n + 1], 'tube'); assert.strictEqual((await liste()).length, a.c.pieces.length + 1); await attend();
    await bouton('b-annulep'); await bouton('b-annulep'); assert.deepStrictEqual(await liste(), a.c.pieces); await attend();
    // tourner la vue : clic droit, clic molette, clic gauche dans le vide, ou un doigt
    for (const button of tactile ? ['doigt'] : ['right', 'middle', 'left']) {
      const u = await lis(), [x, y] = vers(await libre()); if (tactile) await tire(await libre(), -70 * zoom, 20 * zoom); else { await p.mouse.move(x, y); await p.mouse.down({ button }); await p.mouse.move(x - 90, y + 20, { steps: 5 }); await p.mouse.up({ button }); await p.waitForTimeout(500); }
      const v = await lis(); assert.ok(ecart(u, v) > 2, button + ' ne tourne pas la vue'); assert.deepStrictEqual(v.c, a.c);
    }
    // suivre, tourner autour de la bille, arriver au portail et repartir
    await bouton('b-mode'); assert.strictEqual((await lis()).mode, 'suivi'); await passe(2); const [x, y] = vers(await libre());
    if (tactile) { await doigt('bas', x, y); await doigt('va', x - 60 * zoom, y); await doigt('va', x - 120 * zoom, y); } else { await p.mouse.move(x, y); await p.mouse.down({ button: 'right' }); await p.mouse.move(x - 120, y, { steps: 4 }); }
    assert.ok(Math.abs(await p.evaluate(() => essai.autour.lacet)) > .3, 'ne tourne pas autour de la bille'); if (tactile) await doigt('haut', x - 120 * zoom, y); else await p.mouse.up({ button: 'right' }); await photo('autour');
    let max = 0, repart = false, av = 0; for (let i = 0; i < 60 && !repart; i++) { await p.evaluate(() => { for (let k = 0; k < 30; k++) essai.image(1 / 60); }); const d = (await lis()).b.d; if (d < av) repart = true; else max = av = d; } assert.ok(repart && max > (await p.evaluate(() => essai.piste.L)) - 12, 'arrivée au portail : ' + max); assert.ok(Math.abs(await p.evaluate(() => essai.autour.lacet)) < .05);
    // aléatoire, puis un looping sans élan : la bille cale et le jeu choisit la pièce d'avant
    await bouton('b-hasard'); assert.notDeepStrictEqual(await liste(), a.c.pieces); await photo('hasard'); await bouton('b-mode'); await p.evaluate(() => { localStorage.setItem('circuitNeonPieces', '{"pieces":["droite","looping","droite"]}'); window.save = () => {}; });
    await p.reload(); await pret(); await p.waitForTimeout(300); await bouton('b-mode'); await passe(5); assert.ok((await lis()).recul); await bouton('b-mode'); assert.deepStrictEqual((await lis()).sel, { quoi: 'piece', i: 0 }); await attend(); await photo('conseil');
    await piece('booster'); assert.deepStrictEqual(await liste(), ['droite', 'booster', 'looping', 'droite']); assert.strictEqual(await p.evaluate(() => Circuit.essaie(essai.piste, 1)), -1);
    // dessin libre et retour : chacun garde son circuit
    await bouton('g-libre'); assert.strictEqual(await p.evaluate(() => essai.genre), 'libre'); assert.ok((await lis()).c.points); await bouton('g-pieces'); assert.deepStrictEqual(await liste(), ['droite', 'booster', 'looping', 'droite']);
    // boucle fermée et tout effacer
    await bouton('b-reglages'); await bouton('b-vide'); assert.deepStrictEqual(await liste(), ['droite']); await bouton('b-supprp'); for (const n of ['virage-g', 'virage-g', 'droite', 'virage-g', 'virage-g']) await piece(n); assert.strictEqual(await p.evaluate(() => essai.piste.ouverte), false); await attend(); await photo('boucle');
    await bouton('b-mode'); await passe(4); assert.strictEqual((await lis()).mode, 'suivi'); await p.reload(); await pret(); assert.strictEqual((await liste()).length, 6);
  }

  // mode horloge : départ au changement de minute, même après une veille ; nouveau circuit, zoom, puis retour au circuit d'avant
  async function horloge(a) {
    const etat = () => p.evaluate(() => { const L = essai.piste.L, d = ((essai.jeu.b.d % L) + L) % L; return { genre: essai.genre, heure: document.getElementById('heure').textContent, vraie: new Date(Date.now()).toTimeString().slice(0, 5), d, L, s: Date.now() % 60000 / 1000, points: JSON.stringify(essai.circuit.points), dist: Math.hypot(...essai.camera.position.toArray().map((q, i) => q - essai.piste.lis(essai.piste.pos, essai.piste.depart + essai.jeu.b.d, [])[i])) }; });
    const cale = s => p.evaluate(s => { const v = Date.now; window.vraiNow = window.vraiNow || v.bind(Date); window.dec = (window.dec || 0) + ((s * 1000 - Date.now() % 60000) % 60000 + 60000) % 60000; Date.now = () => vraiNow() + window.dec; }, s);
    await cale(50); await bouton('b-horloge'); await passe(.5); let e = await etat(); assert.strictEqual(e.genre, 'horloge'); assert.strictEqual(e.heure, e.vraie); assert.ok(e.L > 500, 'circuit trop court ' + e.L);
    await cale(58.5); await passe(.2); e = await etat(); const h0 = e.heure; assert.ok(e.d > e.L * .85, 'pas en fin de tour : ' + e.d + '/' + e.L);
    await p.waitForFunction(h => document.getElementById('heure').textContent !== h, h0, { timeout: 15000, polling: 50 }); e = await etat(); assert.strictEqual(e.heure, e.vraie); assert.ok(e.d < e.L * .15, 'pas au départ au changement de minute : ' + e.d); assert.ok(e.s < 5, 'heure changée à ' + e.s + ' s'); await photo('horloge');
    await p.evaluate(() => { window.dec += 437 * 60000; }); await passe(.2); e = await etat(); assert.strictEqual(e.heure, e.vraie, 'après une veille');
    // anneaux : la bille est dedans à :10, :20… :50
    for (const s of [10, 20, 30, 40, 50]) { await cale(s); const q = await p.evaluate(s => { essai.image(1 / 60); const { g } = essai.secondes10[s / 10 - 1], P = essai.piste, b = P.lis(P.pos, P.depart + essai.jeu.b.d, []); return { vu: g.visible, caches: essai.secondes10.every(q => q.g.userData.allume || q.n.material.opacity === 0), allumes: essai.secondes10.filter(q => q.g.userData.allume).length, roses: essai.boosters.every(q => q.userData.hex === 0xff4fb4), d: Math.hypot(b[0] - g.position.x, b[1] - g.position.y, b[2] - g.position.z), v: essai.jeu.b.v, s: Date.now() % 60000 / 1000 }; }, s); assert.strictEqual(q.allumes, s / 10, 'anneaux allumés à ' + s); assert.ok(q.roses); assert.ok(q.caches, 'chiffre visible avant le passage'); assert.ok(q.vu && q.d < 1 + q.v * 1.3 * (q.s - s), 'anneau de ' + s + ' : ' + JSON.stringify(q)); }
    await cale(1); await passe(.05); assert.ok(await p.evaluate(() => essai.secondes10.every(q => !q.g.userData.allume)), 'éteints à la nouvelle minute');
    // à la dizaine de minutes, un autre circuit se met en place tout seul ; aux autres minutes, non. Rien ne s'accumule en mémoire
    { const saute = m => p.evaluate(m => { const t = Date.now(); window.dec += (Math.floor(t / 60000 / 10) * 10 + m) * 60000 - t + 80; }, m), pts = async () => (await etat()).points, memoire = () => p.evaluate(() => { essai.dessine(); return essai.rendu.info.memory.geometries; });
      // pas encore prêt à la dizaine : posé au passage suivant
      await saute(13); await passe(.1); await p.waitForFunction(() => essai.reserve, null, { timeout: 30000 }); await saute(4); await passe(.1); await p.waitForFunction(() => essai.reserve, null, { timeout: 30000 }); const c0 = await pts(); await saute(5); await passe(.1); assert.ok(await pts() === c0, 'changé hors dizaine'); let g0;
      for (let i = 0; i < 4; i++) { const c = await pts(); await p.waitForFunction(() => essai.reserve, null, { timeout: 30000 }); await saute(10); await passe(.1); assert.ok(await pts() !== c, 'pas changé à la dizaine'); e = await etat(); assert.strictEqual(e.heure, e.vraie); assert.ok(e.d < e.L * .2, 'pas au départ'); if (!i) g0 = await memoire(); }
      assert.ok(await memoire() <= g0 + 1, 'géométries qui s\'accumulent : ' + g0 + ' puis ' + await memoire()); }
    await passe(3); const d1 = (await etat()).dist; if (!tactile) { await p.mouse.move(700, 300); for (let i = 0; i < 5; i++) await p.mouse.wheel(0, 200); } else { const [x, y] = vers([190, 300]), t = (type, k) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: k ? [{ x: x - k, y, id: 0 }, { x: x + k, y, id: 1 }] : [] }); await t('touchStart', 90); for (let k = 80; k >= 40; k -= 10) await t('touchMove', k); await t('touchEnd'); }
    await passe(3); const d2 = (await etat()).dist; assert.ok(d2 > d1 * 1.2, 'le zoom ne recule pas : ' + d1 + ' / ' + d2);
    const avant = (await etat()).points; await hasard(); await passe(.2); e = await etat(); assert.notStrictEqual(e.points, avant); assert.strictEqual(e.genre, 'horloge'); assert.strictEqual(e.heure, e.vraie);
    await p.reload(); await pret(); await p.waitForTimeout(500); assert.strictEqual((await etat()).points, e.points, 'circuit de l\'horloge gardé'); assert.strictEqual((await etat()).genre, 'horloge'); await fixe();
    await bouton('b-mode'); await passe(1); const b = await lis(); assert.strictEqual(b.mode, 'edition'); assert.ok(await p.evaluate(() => essai.secondes10.every(q => !q.g.visible && !q.n.visible))); assert.deepStrictEqual(b.c, a.c, 'circuit d\'avant rendu');
  }

  const hasard = async () => { const v = await p.evaluate(() => JSON.stringify(essai.circuit)); await bouton('b-hasard'); await p.waitForFunction(v => JSON.stringify(essai.circuit) !== v, v, { timeout: 30000 }); };
  // caméra fixe : tout le circuit à l'écran, sous l'heure ; rien ne bouge tout seul, on tourne et on dézoome soi-même
  async function fixe() {
    const vue = () => p.evaluate(() => { essai.camera.updateMatrixWorld(); const P = essai.piste, v = document.getElementById('vue'), l = []; for (let i = 0; i < P.N; i += 6) l.push(essai.projette(...P.lis(P.pos, i * P.ds, []))); const x = l.map(q => q ? q[0] : -1e4), y = l.map(q => q ? q[1] : -1e4), h = document.getElementById('horloge');
      return { bords: [Math.min(...x), v.clientWidth - Math.max(...x), Math.min(...y) - (h.hidden ? 40 : h.offsetTop + h.offsetHeight), document.getElementById('bas').offsetTop - Math.max(...y)], cam: essai.camera.position.toArray(), d: essai.jeu.b.d }; });
    const ecart = (a, b) => Math.hypot(...a.cam.map((q, i) => q - b.cam[i]));
    await bouton('b-camera'); await passe(1.5); const a = await vue(); assert.ok(a.bords.every(q => q > 0), 'circuit coupé en caméra fixe : ' + a.bords); await photo('fixe');
    await passe(4); const b = await vue(); assert.ok(ecart(a, b) < .05, 'la caméra fixe bouge de ' + ecart(a, b)); assert.notStrictEqual(a.d, b.d);
    const vide = tactile ? [60, 200] : [1100, 250]; await tire(vide, 50 * zoom, 0); await passe(3); const c = await vue(); assert.ok(ecart(b, c) > 2, 'la vue fixe ne tourne pas à la main'); await passe(5); assert.ok(ecart(c, await vue()) < .05, 'la vue revient toute seule');
    await hasard(); await passe(1.5); const d = await vue(); assert.ok(d.bords.every(q => q > 0), 'nouveau circuit coupé : ' + d.bords);
    await bouton('b-camera'); await passe(3); const e = await p.evaluate(() => essai.camera.position.distanceTo({ x: essai.piste.lis(essai.piste.pos, essai.piste.depart + essai.jeu.b.d, [])[0], y: essai.piste.lis(essai.piste.pos, essai.piste.depart + essai.jeu.b.d, [])[1], z: essai.piste.lis(essai.piste.pos, essai.piste.depart + essai.jeu.b.d, [])[2] })); assert.ok(e < 60, 'ne resuit pas la bille : ' + e);
  }

  // tout tient dans l'écran
  const pos = await p.evaluate(() => ({ defile: document.documentElement.scrollHeight - innerHeight, bas: document.querySelector('.gros').getBoundingClientRect().bottom - innerHeight }));
  assert.ok(pos.defile <= 0 && pos.bas <= 0, 'débordement ' + JSON.stringify(pos));
  const a = await lis(); await photo('edition');
  if (process.env.GENRE === 'horloge') { await horloge(a); assert.deepStrictEqual(erreurs, []); console.log(MODE + ', horloge : tout est bon'); return nav.close(); }
  if ((process.env.GENRE || 'pieces') === 'pieces') { await pieces(a); assert.deepStrictEqual(erreurs, []); console.log(MODE + ', pièces : tout est bon'); return nav.close(); }
  // glisser un point à plat
  const v = await cible(); await tire(v.p, 40 * zoom, 0); let b = await lis();
  assert.ok(b.sel && b.sel.quoi === 'point' && b.sel.i === v.i, 'point sélectionné : ' + JSON.stringify(b.sel)); assert.strictEqual(b.c.points[v.i][1], a.c.points[v.i][1], 'hauteur inchangée');
  assert.notDeepStrictEqual(b.c.points[v.i], a.c.points[v.i], 'point déplacé'); assert.ok(Math.hypot(...b.cam.map((c, i) => c - a.cam[i])) < .01, 'la caméra a bougé');
  // le point suit bien le doigt
  const ou = await p.evaluate(i => essai.projette(...essai.circuit.points[i]), v.i); assert.ok(Math.hypot(ou[0] - v.p[0] - 40, ou[1] - v.p[1]) < 3, 'le point n\'est pas sous le doigt : ' + ou + ' / ' + v.p);
  // hauteur
  await tire(await p.evaluate(() => essai.poignee()), 0, -40 * zoom); let c = await lis(); assert.ok(c.c.points[v.i][1] > b.c.points[v.i][1] + .5, 'point monté'); assert.strictEqual(c.c.points[v.i][0], b.c.points[v.i][0]); await photo('point');
  // annuler deux fois : retour au début
  await bouton('b-annule'); await bouton('b-annule'); assert.deepStrictEqual((await lis()).c, a.c, 'annulation');
  // ajouter un point puis un booster, les supprimer
  await bouton('b-point'); c = await lis(); assert.strictEqual(c.c.points.length, a.c.points.length + 1); await bouton('b-suppr'); assert.strictEqual((await lis()).c.points.length, a.c.points.length);
  await bouton('b-annule'); await bouton('b-annule');
  // tourner la vue dans le vide
  const avant = await lis(), vide = await p.evaluate(() => { const l = []; for (let i = 0; i < essai.piste.N; i += 4) l.push(essai.projette(...essai.piste.lis(essai.piste.pos, i * essai.piste.ds, []))); const e = document.getElementById('vue'); let m, md = -1; for (let x = 40; x < e.clientWidth - 100; x += 20) for (let y = 80; y < e.clientHeight * .55; y += 20) { const d = Math.min(...l.map(q => Math.hypot(q[0] - x, q[1] - y))); if (d > md) { md = d; m = [x, y]; } } return m; });
  await tire(vide, 60 * zoom, 0); assert.ok(Math.hypot(...(await lis()).cam.map((q, i) => q - avant.cam[i])) > 1, 'la vue ne tourne pas'); assert.deepStrictEqual((await lis()).c, avant.c);
  // looping : l'ajouter, le choisir en le touchant, le supprimer
  { const c0 = (await lis()).c; await bouton('b-looping'); let l = await lis(); assert.strictEqual(l.c.loopings.length, 1); assert.strictEqual(l.sel.quoi, 'looping'); await passe(1.5); await photo('looping');
    await bouton('b-suppr'); assert.strictEqual((await lis()).c.loopings.length, 0); await bouton('b-annule'); await passe(1); const q = await p.evaluate(() => { const b = essai.piste.boucles[0]; return essai.projette(...essai.piste.lis(essai.piste.pos, (b.a + b.b) / 2, [])); }); await tire(q, 0, 0); l = await lis(); assert.strictEqual(l.sel && l.sel.quoi, 'looping', 'looping touché : ' + JSON.stringify(l.sel)); await bouton('b-suppr'); await bouton('b-annule'); await bouton('b-annule'); await bouton('b-annule'); assert.deepStrictEqual((await lis()).c, c0); await passe(1); }
  // lancer, suivre
  await bouton('b-mode'); assert.strictEqual((await lis()).mode, 'suivi'); await passe(5); const s = await p.evaluate(() => ({ d: essai.jeu.b.d, k: document.getElementById('kmh').textContent, v: essai.jeu.b.v, q: essai.projette(...essai.piste.lis(essai.piste.pos, essai.piste.depart + essai.jeu.b.d, [])), w: document.getElementById('vue').clientWidth, h: document.getElementById('vue').clientHeight }));
  assert.ok(s.d > 15 && Math.abs(+s.k - s.v * 3.6) < 4, JSON.stringify(s)); assert.ok(s.q[0] > 0 && s.q[0] < s.w && s.q[1] > 0 && s.q[1] < s.h, 'bille hors champ ' + s.q); await photo('suivi');
  await passe(60); assert.ok((await lis()).b.d > 400, 'le circuit de départ ne boucle pas');
  // circuit aléatoire pendant le suivi : la bille repart
  await bouton('b-hasard'); const h = await lis(); assert.notDeepStrictEqual(h.c, a.c); assert.strictEqual(h.mode, 'suivi'); assert.ok(h.b.d < 30);
  await fixe();
  await bouton('b-mode'); await passe(1.5); assert.strictEqual((await lis()).mode, 'edition');
  // sans booster : la bille cale, le jeu montre où en mettre un, et ça suffit à aller plus loin
  await p.evaluate(() => { const c = JSON.parse(JSON.stringify(essai.circuit)); c.boosters = []; localStorage.setItem('circuitNeon', JSON.stringify(c)); window.save = () => {}; }); await p.reload(); await pret(); await p.waitForTimeout(300);
  assert.strictEqual((await lis()).c.boosters.length, 0); await bouton('b-mode'); await passe(25); const cale = await lis(); assert.ok(cale.recul, 'devrait caler'); await photo('cale');
  await bouton('b-mode'); await passe(1.5); assert.strictEqual((await lis()).sel.quoi, 'rail'); await photo('conseil'); await bouton('b-booster'); assert.strictEqual((await lis()).c.boosters.length, 1);
  // glisser ce booster le long du rail
  const bq = () => p.evaluate(() => { const P = essai.piste, s = P.boosters[0], l = [P.lis(P.pos, s, []), P.lis(P.pos, s + 4, [])].map(q => essai.projette(...q)); return l; }), l = await bq(), av = (await lis()).c.boosters[0];
  await tire(l[0], (l[1][0] - l[0][0]) * zoom, (l[1][1] - l[0][1]) * zoom); assert.notStrictEqual((await lis()).c.boosters[0], av, 'booster déplacé'); await bouton('b-annule'); assert.strictEqual((await lis()).c.boosters[0], av);
  await bouton('b-mode'); await passe(25); assert.ok((await lis()).b.loin > cale.b.loin + 1, 'le booster conseillé n\'aide pas');
  // sauvegarde
  const fin = (await lis()).c; await p.reload(); await pret(); assert.deepStrictEqual((await lis()).c, fin, 'sauvegarde');
  assert.deepStrictEqual(erreurs, []); console.log(MODE + ' : tout est bon'); await nav.close();
})().catch(e => { console.error(MODE, e.message); process.exit(1); });
