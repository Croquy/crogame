// Joue à SKÅN-DAL dans la vraie page, en touchant l'écran au hasard (flèches, objets, cabas, achats). Jamais lancé à la publication.
//   node jeux/tests/outils/skan-dal-robot.js [visites=6]      ORDI=1 : mode « site pour ordinateur » de Brave. Il faut Playwright.
// Vérifie : aucune erreur, rien ne déborde, aucune visite qui se fige, la partie survit à un rechargement.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), racine = path.join(__dirname, '../../..');
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(racine, decodeURIComponent(q.url.split('?')[0])), (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp' }[path.extname(q.url.split('?')[0])] || 'application/octet-stream'); r.end(d); })).listen(0);
  const b = await chromium.launch(), c = await b.newContext(Object.assign({ hasTouch: true, serviceWorkers: 'block' }, process.env.ORDI ? { viewport: { width: 980, height: 2040 }, screen: { width: 384, height: 800 } } : { viewport: { width: 384, height: 740 }, screen: { width: 384, height: 800 }, isMobile: true })), p = await c.newPage(), err = [];
  p.on('pageerror', e => err.push(e.message)); p.on('response', r => { if (r.status() >= 400) err.push(r.status() + ' ' + r.url()); });
  await p.goto(`http://localhost:${srv.address().port}/jeux/skan-dal.html`); await p.waitForTimeout(400);
  const visites = +process.argv[2] || 6; let fini = 0, coups = 0, recharge = false;
  while (fini < visites && coups++ < 900) {
    const e = await p.evaluate(() => { const v = s => { const l = [...document.querySelectorAll(s)].filter(x => x.offsetParent && !x.disabled); return l.length; }; return { fen: v('#fen .btn'), sac: !$('sac').hidden, visite: !!R, pas: R && R.pas, n: N.visites, kr: N.kr, deborde: document.documentElement.scrollHeight > innerHeight + 1, obj: R && S.salle(R).objets.length }; });
    if (e.deborde) err.push('la page déborde');
    const tape = async (s, i) => { const l = p.locator(s); await l.nth(i || 0).tap({ timeout: 4000 }); await p.waitForTimeout(60); };
    if (e.fen) { await p.waitForTimeout(150); await tape('#fen .btn.j'); continue; }
    if (!e.visite) { fini++; await p.waitForTimeout(50); for (const id of ['semelles', 'cabas', 'plan', 'postit', 'carton', 'flair', 'lampe', 'thermos']) { const ok = await p.evaluate(id => { const k = S.achetable(N, id); if (k) { am = id; parking(); } return k; }, id); if (ok) await tape('#bAch'); } if (fini < visites) { await tape('#bEnt'); } continue; }
    if (e.n === 2 && !recharge) { recharge = true; const a = await p.evaluate(() => { save(); return JSON.stringify([R.pas, R.E.ici, R.sac]); }); await p.reload(); await p.waitForTimeout(400); const z = await p.evaluate(() => JSON.stringify([R.pas, R.E.ici, R.sac])); if (a !== z) err.push('visite perdue au rechargement'); continue; }
    if (e.sac) { if (Math.random() < .3) await tape('#bTou').catch(() => {}); if (await p.locator('#bRan').count()) await tape('#bRan'); if (await p.evaluate(() => !$('sac').hidden)) await tape('#bFer'); continue; }
    const fait = await p.evaluate(() => S.salle(R).vu2 || (S.salle(R).vu2 = 1, 0));
    if (e.obj && !fait) { await p.waitForTimeout(250); await tape('.obj'); continue; }
    if (await p.locator('.special').count()) { await tape('.special'); await p.waitForTimeout(250); continue; }
    if (e.pas <= 0) { if (await p.locator('.pas.zero').count()) await tape('.pas.zero').catch(() => {}); await p.waitForTimeout(300); continue; }
    const n = await p.locator('.dir').count(); await tape('.dir', Math.floor(Math.random() * n)); await p.waitForTimeout(260);
  }
  console.log(process.env.ORDI ? 'mode ordinateur' : 'téléphone', '|', fini, 'visites,', coups, 'gestes |', await p.evaluate(() => `KR ${N.kr}, total ${N.total}, record étage ${N.record}`), '|', err.length ? 'ERREURS : ' + [...new Set(err)].join(' ; ') : 'aucune erreur');
  await b.close(); srv.close(); if (err.length || fini < visites) process.exitCode = 1;
})();
