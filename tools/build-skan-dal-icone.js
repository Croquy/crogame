// Icône de SKÅN-DAL : le cabas bleu qui déborde, de nuit (comme les autres icônes du hub). Utilise les dessins de jeux/img/skan-dal/.
// Usage : node tools/build-skan-dal-icone.js   (il faut Playwright) → icons/skan-dal-{180,192,512,mask-512}.png
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const im = n => 'data:image/webp;base64,' + fs.readFileSync(path.join(R, 'jeux/img/skan-dal', n + '.webp')).toString('base64');
const page = e => `<body style="margin:0;width:512px;height:512px;overflow:hidden;position:relative;background:radial-gradient(circle at 50% 42%,#3d4fa8,#1c1f5c 48%,#0d0a2a 85%)">
<style>img{position:absolute;filter:drop-shadow(0 6px 5px rgba(0,0,0,.45))}</style><div style="position:absolute;inset:0;transform:scale(${e})">
<img src="${im('lamp_champignon')}" style="height:255px;left:286px;top:22px;transform:rotate(13deg)">
<img src="${im('rekin')}" style="height:215px;left:20px;top:92px;transform:rotate(38deg)">
<img src="${im('bouji')}" style="height:205px;left:186px;top:72px;filter:drop-shadow(0 0 26px #ffd24a)">
<svg viewBox="0 0 512 512" style="position:absolute;inset:0"><g stroke="#111" stroke-width="10" stroke-linejoin="round" stroke-linecap="round">
<path d="M58 236H454L424 470Q422 484 408 484H104Q90 484 88 470Z" fill="#0b66b8"/><path d="M58 236H454L450 268H62Z" fill="#2c86d6"/>
<path d="M150 268 164 484H196L186 268ZM362 268 348 484H316L326 268Z" fill="#ffdb00"/>
<path d="M168 262C160 372 352 372 344 262" fill="none" stroke-width="34"/><path d="M168 262C160 372 352 372 344 262" fill="none" stroke="#ffdb00" stroke-width="16"/></g></svg></div></body>`;
(async () => {
  const b = await chromium.launch();
  for (const [n, t, e] of [['180', 180, 1], ['192', 192, 1], ['512', 512, 1], ['mask-512', 512, .78]]) {
    const p = await b.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: t / 512 }); await p.setContent(page(e)); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(R, 'icons', `skan-dal-${n}.png`) }); await p.close();
  }
  await b.close();
})();
