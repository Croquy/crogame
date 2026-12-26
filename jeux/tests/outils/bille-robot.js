/* La Bille de Minuit : joue dans la vraie page, au doigt (glisser-déposer compris), et compare la physique du navigateur à celle de Node.
 *   node jeux/tests/outils/bille-robot.js [dossier des captures]      ORDI=1 : mode « site pour ordinateur » de Brave
 * Il faut Playwright et Chromium. S'arrête à la première erreur. */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const B = require('../../bille-de-minuit.js'), racine = path.join(__dirname, '../../..'), dos = process.argv[2], ordi = !!process.env.ORDI, nom = ordi ? 'ordi-' : 'tel-';
const srv = http.createServer((q, r) => fs.readFile(path.join(racine, decodeURIComponent(q.url.split('?')[0])), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/json', '.woff2': 'font/woff2' }[path.extname(q.url.split('?')[0])] || 'text/plain' }); r.end(d); }));
srv.listen(0, async () => {
  const nav = await chromium.launch(); let code = 0;
  try {
    const ctx = await nav.newContext({ viewport: ordi ? { width: 980, height: 2040 } : { width: 384, height: 740 }, screen: { width: 384, height: 800 }, isMobile: !ordi, hasTouch: true, deviceScaleFactor: ordi ? 1 : 2, serviceWorkers: 'block' });
    const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p), err = []; p.on('pageerror', e => err.push(e.message));
    const photo = async n => { if (dos) await p.screenshot({ path: path.join(dos, nom + n + '.png') }); }, attends = ms => p.waitForTimeout(ms);
    const centre = async s => { const b = await p.locator(s).boundingBox(); assert.ok(b, s + ' invisible'); return [b.x + b.width / 2, b.y + b.height / 2]; };
    const touche = async s => { const [x, y] = typeof s === 'string' ? await centre(s) : s; await p.touchscreen.tap(x, y); await attends(60); };
    const ev = (type, pt) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [{ x: pt[0], y: pt[1], id: 1 }] : [] });
    const glisse = async (a, b) => { await ev('touchStart', a); for (let i = 1; i <= 10; i++) { await ev('touchMove', [a[0] + (b[0] - a[0]) * i / 10, a[1] + (b[1] - a[1]) * i / 10]); await attends(12); } await ev('touchEnd'); await attends(60); };
    // Position à l'écran du trou (x, y), et du doigt pour y poser une pièce neuve (elle flotte au-dessus du doigt).
    const ecran = (x, y) => p.evaluate(([x, y]) => { const r = cv.getBoundingClientRect(), k = r.width / V.l; return [r.left + (V.x + Bille.px(x) * V.e) * k, r.top + (Bille.px(y) - V.cam) * V.e * k, 46 * k, V.e * k]; }, [x, y]);
    const pose = async (t, x, y) => { const [X, Y, dy, e] = await ecran(x, y); await glisse(await centre(`#palette [data-t=${t}]`), [X + (t === 'rampe' ? 60 * e : 0), Y + dy]); };
    const pieces = () => p.evaluate(() => J.poses);
    await p.goto(`http://localhost:${srv.address().port}/jeux/bille-de-minuit.html`); await attends(400); await photo('menu');
    const tient = async q => { const d = await p.evaluate(() => { const l = [...document.querySelectorAll('.bas:not([hidden]) button')].map(b => b.getBoundingClientRect()).filter(r => r.width); return { sh: document.scrollingElement.scrollHeight, ih: innerHeight, sw: document.scrollingElement.scrollWidth, iw: innerWidth, bas: Math.max(0, ...l.map(r => r.bottom)), droite: Math.max(0, ...l.map(r => r.right)) }; }); assert.ok(d.sh <= d.ih + 1 && d.sw <= d.iw + 1 && d.bas <= d.ih && d.droite <= d.iw, q + ' déborde ' + JSON.stringify(d)); };
    await tient('menu');

    // Tuto 1 : la bille tombe à côté, puis rampe posée au doigt, ses bouts tirés jusqu'à la solution, gagné.
    await touche('#l-tuto .carte:nth-child(1)'); await tient('tuto'); await touche('#b-lance'); await attends(3600); assert.ok(!(await p.evaluate(() => !!m)), 'devrait être fini'); await photo('rate');
    await pose('rampe', 4, 7); assert.deepStrictEqual((await pieces()).map(q => [q.x, q.y, q.x2, q.y2]), [[4, 7, 7, 8]]);
    await glisse((await ecran(4, 7)).slice(0, 2), (await ecran(4, 8)).slice(0, 2)); await glisse((await ecran(7, 8)).slice(0, 2), (await ecran(8, 6)).slice(0, 2)); await photo('tuto1');
    assert.deepStrictEqual((await pieces()).map(q => [q.x, q.y, q.x2, q.y2]), [[4, 8, 8, 6]]);
    await touche('#b-lance'); await attends(1500); await photo('tuto1-joue'); await attends(3500); assert.ok(await p.evaluate(() => S.tuto[0] && !$('voile').hidden), 'tuto 1 pas gagné'); await photo('gagne');
    // Tutos 2 à 5 : solution posée au doigt pour ceux sans rotation, sinon par l'indice.
    for (let n = 1; n < 5; n++) {
      await touche('#f-corps .phare'); assert.strictEqual(await p.evaluate(() => J.n), n);
      for (const q of B.TUTO[n].manque) { if (q.t === 'rampe') { await p.evaluate(q => { memo(); J.poses.push(q); change(); }, q); continue; } await touche('#b-indice'); if (n === 3) await photo('indice'); await pose(q.t, q.x, q.y); for (let i = 0; i < (q.r || 0); i++) await touche('#o-tour'); }
      await touche('#b-lance'); await attends(2100); await photo('tuto' + (n + 1)); await p.waitForFunction(() => !$('voile').hidden, null, { timeout: 7000 }).catch(async () => { await photo('echec'); throw new Error('tuto ' + (n + 1) + ' pas gagné ' + JSON.stringify(await pieces())); });
    }
    // Atelier, grand tableau : toutes les pièces, annuler, retirer en glissant dehors, défilement.
    await touche('#f-corps .phare'); await touche('#f-corps button:nth-child(2)'); await tient('atelier'); assert.strictEqual(await p.evaluate(() => J.H), 28);
    await touche('#palette [data-t=moulin]'); assert.strictEqual((await pieces()).length, 3, 'toucher pose la pièce'); await touche('#b-annule'); assert.strictEqual((await pieces()).length, 2);
    for (const [t, x, y] of [['dominos', 3, 6], ['tige', 8, 3], ['cloche', 7, 9], ['bascule', 6, 11], ['moulin', 2, 10]]) await pose(t, x, y);
    assert.strictEqual((await pieces()).length, 7, 'pièces posées'); await photo('atelier');
    const [mx, my] = await ecran(2, 10), [, dehors] = await centre('#b-lance'); await glisse([mx, my], [mx, dehors]); assert.strictEqual((await pieces()).length, 6, 'retirée en la glissant dehors');
    const av = (await pieces()).length; await pose('bascule', 3, 6); assert.strictEqual((await pieces()).length, av, 'pose refusée sur des dominos');
    const [vx, vy] = await ecran(5, 8.5); await glisse([vx, vy], [vx, vy - 250 * (ordi ? 2.5 : 1)]); assert.ok(await p.evaluate(() => V.cam > 200), 'le tableau défile');
    // Un vrai grand circuit : gagné, dans la collection, conservé après rechargement, même empreinte que Node.
    const C = { H: 28, pieces: DEMO }; await p.evaluate(c => { J.poses = c.pieces; change(); }, C); await touche('#b-lance'); await attends(2500); await photo('grand');
    await p.waitForFunction(() => !m, null, { timeout: 30000 }); assert.ok(await p.evaluate(() => J.c.ok), 'grand circuit gagné');
    const emp = await p.evaluate(c => { const d = Bille.deroule(c); return Bille.empreinte(d.m); }, C); assert.strictEqual(emp, B.empreinte(B.deroule(C).m), 'navigateur et Node');
    await touche('#b-menu'); await photo('collection'); await p.reload(); await attends(400); assert.strictEqual(await p.locator('#l-circuits .carte').count(), 6);
    await touche('#l-circuits .carte:nth-child(6)'); assert.ok(await p.evaluate(() => J.mode === 'voir' && !!m)); await tient('voir'); await attends(1500); await photo('voir');
    await touche('#v-apres'); assert.strictEqual(await p.evaluate(() => J.cle), 't0'); await touche('#v-modif'); assert.strictEqual(await p.evaluate(() => S.circuits.length), 2);
    await touche('#b-plus'); await p.locator('#f-corps input').fill('Mon essai'); await photo('fiche'); await touche('#f-x'); assert.strictEqual(await p.locator('#titre').textContent(), 'Mon essai');
    await touche('#b-plus'); await touche('#f-corps .rose'); await touche('#f-corps .rose'); assert.strictEqual(await p.evaluate(() => S.circuits.length), 1); await touche('#b-regl'); await photo('reglages');
    assert.deepStrictEqual(err, []); console.log('OK ' + nom);
  } catch (e) { console.error('ÉCHEC ' + nom, e.message, e.stack.split('\n').find(l => l.includes('bille-robot'))); code = 1; }
  await nav.close(); srv.close(); process.exit(code);
});
const r = (x, y, x2, y2) => ({ t: 'rampe', x, y, x2, y2 }), o = (t, x, y, tour) => ({ t, x, y, r: tour || 0 });
const DEMO = [o('bille', 8, 0), r(5, 4, 9, 2), o('cloche', 5, 3), o('dominos', 3, 7), o('dominos', 6, 7), o('relais', 8, 7), r(5, 11, 9, 9), o('moulin', 2, 14), o('entonnoir', 4, 18), o('trampo', 4, 24, 1), o('seau', 8, 26)];
if (process.env.TRAJET) { B.deroule({ H: 28, pieces: DEMO }, true).trace.forEach(t => console.log(t.filter((_, j) => j % 10 === 0).map(p => (p[0] / 40 - .5).toFixed(1) + ',' + (p[1] / 40 - .5).toFixed(1)).join(' '))); }
