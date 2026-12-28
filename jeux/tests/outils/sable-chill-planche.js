/* Planche de Sable chill : une capture du plateau de chaque niveau demandé, côte à côte, pour juger la variété d'un coup d'œil.
   Usage : node jeux/tests/outils/sable-chill-planche.js 200,201,202 planche.png   (numéros affichés dans le jeu ; 200-219 marche aussi) */
const fs = require('fs'), http = require('http'), path = require('path'), { chromium } = require('playwright');
const RACINE = path.join(__dirname, '../../..'), [, , liste, sortie] = process.argv;
const N = liste.split(',').flatMap(s => { const [a, b] = s.split('-').map(Number); return b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a]; });
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]).slice(1), b;
    try { b = fs.readFileSync(path.join(RACINE, u)); } catch (e) { r.writeHead(404); return r.end(); }
    if (u === 'jeux/sable.html') b = b.toString().replace('load();requestAnimationFrame(loop);openMenu();', () => `load();requestAnimationFrame(loop);window.VOIR=async n=>{li=n-1;custom=null;const v=gen0x(li).lv;GC.set(li,v);const k=tabOf(v);if(k)await tabLoad(k);load();const now=performance.now();draw(now);return[cv.toDataURL(),v.n,SORTES.length&&systemes(li).join(' ')]};`);
    r.writeHead(200, { 'content-type': u.endsWith('.js') ? 'text/javascript' : u.endsWith('.webp') ? 'image/webp' : 'text/html' }); r.end(b); });
  await new Promise(r => srv.listen(0, r)); const nav = await chromium.launch(), cx = await nav.newContext({ viewport: { width: 384, height: 740 }, serviceWorkers: 'block' }), p = await cx.newPage();
  p.on('pageerror', e => console.log('ERREUR', e.message)); await p.route('**/gate.js*', r => r.fulfill({ contentType: 'text/javascript', body: '' }));
  await p.goto(`http://localhost:${srv.address().port}/jeux/sable.html`); await p.waitForTimeout(500);
  let h = ''; for (const n of N) { const [d, nom, sy] = await p.evaluate(n => VOIR(n), n); h += `<figure><img src="${d}"><figcaption>${n} · ${nom}<br>${sy}</figcaption></figure>`; }
  const q = await cx.newPage(); await q.setViewportSize({ width: 1500, height: 900 });
  await q.setContent(`<style>body{margin:0;background:#dfe3ea;display:flex;flex-wrap:wrap;gap:12px;padding:12px;font:14px sans-serif}figure{margin:0;width:237px;text-align:center}img{width:100%}</style>` + h);
  await q.screenshot({ path: sortie, fullPage: true }); await nav.close(); srv.close();
})();
