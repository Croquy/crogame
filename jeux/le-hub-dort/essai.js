// Essai guidé (?essai) : allume les éléments de l'image un par un et note celui qui fait lâcher la carte graphique.
// Vécu le 26/12/2026 (RTX 3060 Ti, Direct3D 11) : la première image s'affichait, puis tout était perdu 0,2 s après.
import { D, note, panel } from './diag.js';
const $ = (q) => document.querySelector(q), CLE = 'hub-coin-sans', SUIVI = 'hub-coin-suivi';
const lis = (k) => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } }, ecris = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* navigation privée */ } };
export const ESSAI = new URLSearchParams(location.search).has('essai');
export const SANS = new Set(lis(CLE)); // éléments éteints parce qu'ils ont fait planter
// L'ordre compte : du plus simple au plus suspect. « Ombre redessinée » et « poussière » n'étaient pas dans la première image.
export const ETAPES = [['vide', 'image vide'], ['dehors', 'vue dehors'], ['piece', 'murs, sol et établi'], ['objets', 'meubles et objets'], ['tiroirs', 'tiroirs'], ['plantes', 'plantes'], ['vitre', 'vitres'], ['ombre', 'soleil avec ombre'], ['rayons', 'rayons de soleil'], ['halo', 'halo lumineux'], ['lisse', 'bords lissés'], ['redessin', 'ombre redessinée'], ['poussiere', 'poussière'], ['tout', 'tout ensemble, 6 secondes']];
let etape = null, fini = false;
if (ESSAI) { D.suivi = lis(SUIVI); if (!D.suivi.length) { SANS.clear(); ecris(CLE, []); } }
const garde = (l) => { D.suivi.push(l); ecris(SUIVI, D.suivi); };
export function perdu(msg) { // appelé quand l'image est perdue
  if (!ESSAI) { if (D.stage === 'accueil' || D.stage === 'en jeu') { SANS.add('poussiere'); ecris(CLE, [...SANS]); } return false; } // filet : l'effet déjà fautif reste éteint au prochain lancement
  if (!etape || fini) return false; fini = true; garde(`PERDUE sur « ${etape[1]} »${msg ? ' (' + msg + ')' : ''}`); if (etape[0] !== 'vide' && etape[0] !== 'tout') { SANS.add(etape[0]); ecris(CLE, [...SANS]); } else garde('arrêt : pas un élément isolé');
  $('#essai').hidden = true; panel(etape[0] === 'vide' || etape[0] === 'tout' || SANS.size > 3 ? 'essaiFin' : 'essaiSuite', etape[1]); return true; }
export const efface = () => { ecris(SUIVI, []); };
export async function lance({ allume, image, gl }) {
  $('#start').classList.add('off'); const el = $('#essai'); el.hidden = false; const px = new Uint8Array(4), actif = new Set(), err = [];
  for (const [i, e] of ETAPES.entries()) {
    if (SANS.has(e[0])) { note(`${e[1]} : sauté`); continue; } etape = e; el.textContent = `Essai ${i + 1} sur ${ETAPES.length} : ${e[1]}`; D.stage = 'essai : ' + e[1]; note('essai : ' + e[1]);
    if (e[0] !== 'tout') actif.add(e[0]); allume(actif); const t0 = performance.now(), duree = e[0] === 'tout' ? 6000 : 1300; let n = 0, pire = 0, premier = 0;
    while (performance.now() - t0 < duree || n < 3) { await new Promise(requestAnimationFrame); if (fini) return; const a = performance.now(); image(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); // lire un pixel force la carte à finir : le coupable est bien l'étape en cours
      if (gl.isContextLost()) { await new Promise((r) => setTimeout(r, 1500)); if (!fini) perdu('sans annonce'); return; } const d = performance.now() - a; n++ ? pire = Math.max(pire, d) : premier = d; }
    const g = gl.getError(); if (g) err.push(e[1] + ' ' + g); garde(`ok « ${e[1]} » : ${n} images, première ${premier.toFixed(0)} ms, pire ${pire.toFixed(0)} ms${g ? ', erreur ' + g : ''}`);
  }
  fini = true; el.hidden = true; panel('essaiFin', '');
}
