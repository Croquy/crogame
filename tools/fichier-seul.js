#!/usr/bin/env node
/* Met une page de jeu dans un seul fichier HTML, à ouvrir directement sur un ordinateur (double-clic).
 *   node tools/fichier-seul.js jeux/circuit-neon.html sortie.html
 * Les scripts et polices du dépôt sont recopiés dans le fichier. pwa.js, le manifeste et les icônes d'appli sont retirés (ils n'ont de sens que
 * sur le site). Les bibliothèques par CDN restent des adresses : il faut une connexion. Les images et modules du dépôt ne sont pas gérés. */
const fs = require('fs'), path = require('path');
const [, , page, sortie] = process.argv;
if (!sortie) { console.error('Usage : node tools/fichier-seul.js jeux/<jeu>.html sortie.html'); process.exit(1); }
const lit = (f, enc) => fs.readFileSync(path.join(path.dirname(page), f.split('?')[0]), enc);
const html = fs.readFileSync(page, 'utf8')
  .replace(/<script src="(?!https?:)([^"]+)"><\/script>\n?/g, (_, f) => /(^|\/)pwa\.js/.test(f) ? '' : '<script>\n' + lit(f, 'utf8').replace(/<\/script/g, '<\\/script') + '</script>\n')
  .replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?/g, '')
  .replace(/url\((?!data:|https?:)([^)"']+\.woff2)\)/g, (_, f) => 'url(data:font/woff2;base64,' + lit(f).toString('base64') + ')');
fs.writeFileSync(sortie, html); console.log(sortie + ' : ' + Math.round(html.length / 1024) + ' Ko');
