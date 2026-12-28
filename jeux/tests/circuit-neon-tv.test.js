/* Horloge TV de Circuit Néon : circuits embarqués et préparation du dessin à plat. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const lis = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), tv = lis('circuit-neon-tv.html');
const Circuit = new Function(lis('circuit-neon.html').split('<script id="logique">')[1].split('</script>')[0] + '\nreturn Circuit;')();
const { PRETS, prepare } = new Function(tv.slice(tv.indexOf('const PRETS'), tv.indexOf('</script>', tv.indexOf('const PRETS'))) + '\nreturn { PRETS, prepare };')();
test('les circuits embarqués sont valables et se préparent sans trou', () => {
  assert.ok(PRETS.length >= 3);
  for (const c of PRETS) {
    assert.ok(Circuit.valable(Circuit.piste(Circuit.courbe(c.points), c.points.length, c.loopings)));
    const d = prepare(Circuit, c, 1.8), n = d.chemin.length / 3 - 1, [x0, y0, x1, y1] = d.cadre;
    assert.strictEqual(d.anneaux.length, 5); assert.ok(d.rails.every(Number.isFinite) && d.chemin.every(Number.isFinite));
    assert.ok(Math.hypot(d.chemin[0] - d.chemin[n * 3], d.chemin[1] - d.chemin[n * 3 + 1]) < .5, 'le tour se referme');
    for (let i = 0; i <= n; i++) assert.ok(d.chemin[i * 3] > x0 && d.chemin[i * 3] < x1 && d.chemin[i * 3 + 1] > y0 && d.chemin[i * 3 + 1] < y1, 'la bille reste dans le cadre');
  }
});
