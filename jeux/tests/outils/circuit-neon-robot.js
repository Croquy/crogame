/* Robot de Circuit Néon : joue au doigt (ou à la souris) dans la vraie page et vérifie édition, suivi, sauvegarde. Jamais lancé à la publication.
 *   python3 -m http.server 8123 &                                      (à la racine du dépôt)
 *   node jeux/tests/outils/circuit-neon-robot.js [dossier de captures]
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
  const p = await ctx.newPage(); p.on('pageerror', e => erreurs.push(e.stack)); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text())) erreurs.push(m.text()); });
  const pret = () => p.waitForFunction(() => window.essai, null, { timeout: 60000 });
  await p.goto('http://localhost:8123/jeux/circuit-neon.html?test'); await pret(); await p.waitForTimeout(500);
  const cdp = await ctx.newCDPSession(p);
  const zoom = await p.evaluate(() => { const r = document.getElementById('vue').getBoundingClientRect(); return r.width / document.getElementById('vue').clientWidth; });
  const vers = q => q.map(v => v * zoom);
  const doigt = (type, x, y) => tactile ? cdp.send('Input.dispatchTouchEvent', { type: { bas: 'touchStart', va: 'touchMove', haut: 'touchEnd' }[type], touchPoints: type === 'haut' ? [] : [{ x, y }] }) : type === 'bas' ? p.mouse.move(x, y).then(() => p.mouse.down()) : type === 'va' ? p.mouse.move(x, y) : p.mouse.up();
  const tire = async (a, dx, dy) => { const [x, y] = vers(a); await doigt('bas', x, y); for (let i = 1; i <= 8; i++) await doigt('va', x + dx * i / 8, y + dy * i / 8); await doigt('haut', x + dx, y + dy); await p.waitForTimeout(400); };
  const bouton = async id => { const b = await p.locator('#' + id).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; await doigt('bas', x, y); await doigt('haut', x, y); await p.waitForTimeout(350); };
  const lis = () => p.evaluate(() => ({ c: JSON.parse(JSON.stringify(essai.circuit)), sel: essai.sel, mode: essai.jeu.mode, cam: essai.camera.position.toArray(), b: { ...essai.jeu.b }, recul: essai.jeu.recul }));
  const passe = s => p.evaluate(s => { for (let i = 0; i < s * 60; i++) essai.image(1 / 60); essai.dessine(); }, s);
  const photo = async n => { if (SORTIE) await p.screenshot({ path: `${SORTIE}/${MODE}-${n}.png` }); };
  // un point bien dégagé des autres et des boutons
  const cible = () => p.evaluate(() => { const l = essai.circuit.points.map(q => essai.projette(...q)), r = document.getElementById('vue'); let m = 0, md = -1;
    const bas = document.querySelector('.bas').offsetTop + (document.getElementById('aide').offsetTop || document.getElementById('outils').offsetTop);
    l.forEach((a, i) => { if (a[1] > Math.min(bas, r.clientHeight - 60) - 20 || a[1] < 70 || a[0] < 60 || a[0] > r.clientWidth - 60) return; const d = Math.min(...l.filter((_, j) => j !== i).map(b => Math.hypot(a[0] - b[0], a[1] - b[1]))); if (d > md) { md = d; m = i; } }); return { i: m, p: l[m] }; });

  // tout tient dans l'écran
  const pos = await p.evaluate(() => ({ defile: document.documentElement.scrollHeight - innerHeight, bas: document.querySelector('.gros').getBoundingClientRect().bottom - innerHeight }));
  assert.ok(pos.defile <= 0 && pos.bas <= 0, 'débordement ' + JSON.stringify(pos));
  const a = await lis(); await photo('edition');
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
  // lancer, suivre
  await bouton('b-mode'); assert.strictEqual((await lis()).mode, 'suivi'); await passe(5); const s = await p.evaluate(() => ({ d: essai.jeu.b.d, k: document.getElementById('kmh').textContent, v: essai.jeu.b.v, q: essai.projette(...essai.piste.lis(essai.piste.pos, essai.piste.depart + essai.jeu.b.d, [])), w: document.getElementById('vue').clientWidth, h: document.getElementById('vue').clientHeight }));
  assert.ok(s.d > 15 && Math.abs(+s.k - s.v * 3.6) < 4, JSON.stringify(s)); assert.ok(s.q[0] > 0 && s.q[0] < s.w && s.q[1] > 0 && s.q[1] < s.h, 'bille hors champ ' + s.q); await photo('suivi');
  await passe(60); assert.ok((await lis()).b.d > 400, 'le circuit de départ ne boucle pas');
  // circuit aléatoire pendant le suivi : la bille repart
  await bouton('b-hasard'); const h = await lis(); assert.notDeepStrictEqual(h.c, a.c); assert.strictEqual(h.mode, 'suivi'); assert.ok(h.b.d < 30);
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
