// Diagnostic : que voit la carte graphique, où en est le jeu, et quoi faire si l'image disparaît.
const $ = (q) => document.querySelector(q), KEY = 'hub-coin-image', RUN = 'hub-coin-essai';
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* navigation privée */ } };
// taille maximale des images, en pixels : grandes surfaces, leur relief, petits objets
export const TIERS = [{ nom: 'minimal', big: 1024, relief: 512, small: 256, aniso: 2 }, { nom: 'prudent', big: 2048, relief: 1024, small: 512, aniso: 4 }, { nom: 'fin', big: 4096, relief: 2048, small: 1024, aniso: 8 }];
export const D = { sans: [], suivi: [], panneau: '', v: window.HUB_VERSION || '?', gpu: '?', soft: false, texMo: 0, tex: 0, fps: 0, q: '', size: '', draws: 0, tris: 0, px: '', stage: 'démarrage', log: [] };
const t0 = performance.now(), sec = () => ((performance.now() - t0) / 1000).toFixed(1) + ' s';
export const note = (m) => { D.log.push(`${sec()} ${m}`); if (D.log.length > 25) D.log.splice(8, 1); };
// 0.1.2 : la vraie cause des plantages (la poussière) est corrigée, on oublie une fois les réglages abaissés par erreur
if (get('hub-coin-remis') !== '1') { for (const k of [KEY, RUN, 'hub-coin-sans', 'hub-coin-suivi']) put(k, null); put('hub-coin-remis', '1'); }
const CHARGE = /chargement|matières/; // la mémoire n'est suspecte que pendant le chargement
export let tier = Math.max(0, Math.min(2, parseInt(new URLSearchParams(location.search).get('t') ?? get(KEY) ?? 1) || 0));
export const setTier = (n) => put(KEY, String(Math.max(0, Math.min(2, n))));
// si la page a planté net la dernière fois, sans même prévenir, on repart un cran plus bas
if (CHARGE.test(get(RUN) || '') && tier > 0) { note(`plantage la fois d'avant (${get(RUN)}), images réduites`); tier--; setTier(tier); } put(RUN, null);
let stable = 0; addEventListener('pagehide', () => put(RUN, null));
export function stage(s) { D.stage = s; note(s); clearTimeout(stable); put(RUN, s); stable = setTimeout(() => { if (s === 'en jeu' || s === 'accueil') put(RUN, null); }, 8000); }
export function gpuInfo(gl) { const x = gl.getExtension('WEBGL_debug_renderer_info'); D.gpu = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); D.soft = /swiftshader|llvmpipe|basic render|software/i.test(D.gpu); D.maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE); if (D.soft) note('pas de carte graphique utilisée'); }
export function watch(canvas, onLost) { canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); note(`IMAGE PERDUE pendant « ${D.stage} »${e.statusMessage ? ' : ' + e.statusMessage : ''}`); clearTimeout(stable); put(RUN, null); if (onLost(e.statusMessage)) return; if (tier > 0 && CHARGE.test(D.stage)) setTier(tier - 1); panel('lost'); }); canvas.addEventListener('webglcontextrestored', () => note('la carte graphique est revenue')); }
addEventListener('error', (e) => note('erreur : ' + e.message)); addEventListener('unhandledrejection', (e) => note('erreur : ' + (e.reason?.message || e.reason)));
export const report = () => [`Le Hub dort, version ${D.v}`, `Carte graphique : ${D.gpu}`, `Étape : ${D.stage}`, `Détail des images : ${TIERS[tier].nom}, ${D.tex} images, environ ${Math.round(D.texMo)} Mo`, `Qualité : ${D.q || '?'}, ${D.size || '?'}, ${D.fps} images/s, ${D.draws} dessins, ${D.tris} triangles`, `Écran : ${innerWidth} x ${innerHeight}, zoom ${devicePixelRatio}`, `Mémoire du PC : ${navigator.deviceMemory ? navigator.deviceMemory + ' Go ou plus' : 'inconnue'}, texture max ${D.maxTex}`, `Couleurs test : ${D.px || 'aucune'}`, `Navigateur : ${navigator.userAgent}`, ...(D.sans?.length ? ['Éteint : ' + D.sans.join(', ')] : []), ...(D.suivi?.length ? ['Essai guidé :', ...D.suivi.map((l) => '  ' + l)] : []), 'Journal :', ...D.log.map((l) => '  ' + l)].join('\n');
export function panel(why, quoi) {
  const card = D.gpu.replace(/^ANGLE \(([^,]*), ?/, '').replace(/ Direct3D.*| \(0x.*|\)$/g, '') || D.gpu;
  const T = { lost: ['La carte graphique a lâché l\'image', `Le navigateur utilise : ${card}. ${CHARGE.test(D.stage) ? 'Au prochain lancement, les images seront plus légères.' : 'Au prochain lancement, la poussière sera éteinte.'} Tes trouvailles sont gardées. Copie le diagnostic et colle-le dans la conversation, puis relance.`],
    nogl: ['La 3D ne démarre pas', 'Le navigateur refuse la 3D. Vérifie que l\'accélération matérielle est activée dans ses réglages, puis copie le diagnostic et colle-le dans la conversation.'],
    load: ['Le chargement a raté', 'Relance la page. Si ça recommence, copie le diagnostic et colle-le dans la conversation.'],
    essaiSuite: ['Coupable trouvé : ' + quoi, 'Clique sur « Continuer » : le test reprend sans cet élément, pour vérifier que le reste tient. Si le navigateur demande de recharger la page, accepte.'],
    essaiFin: ['Test terminé', 'Copie le résultat et colle-le dans la conversation. « Jouer » lance le jeu sans les éléments qui ont planté.'],
    ask: ['Diagnostic', `Le navigateur utilise : ${card}. ${D.soft ? 'Ce n\'est pas une vraie carte graphique : active l\'accélération matérielle dans les réglages du navigateur.' : 'Copie ce texte et colle-le dans la conversation.'}`] }[why];
  $('#dt').textContent = T[0]; $('#dp').textContent = T[1]; $('#dx').value = report(); $('#dr').textContent = why === 'essaiSuite' ? 'Continuer' : why === 'essaiFin' ? 'Jouer' : 'Relancer'; $('#dt2').hidden = why.startsWith('essai'); D.panneau = why; $('#df').style.display = why === 'ask' ? '' : 'none'; $('#dc').textContent = 'Copier le diagnostic'; $('#diag').classList.add('on'); $('#dc').focus();
}
$('#dc').onclick = async () => { const x = $('#dx'); let ok = false; try { await navigator.clipboard.writeText(x.value); ok = true; } catch { x.focus(); x.select(); try { ok = document.execCommand('copy'); } catch { /* sélection à la main */ } } $('#dc').textContent = ok ? 'Copié' : 'Sélectionné : fais Ctrl + C'; };
$('#dr').onclick = () => { if (D.panneau === 'essaiFin') location.href = location.pathname; else location.reload(); }; $('#dt2').onclick = () => { try { localStorage.removeItem('hub-coin-suivi'); } catch { /* rien */ } location.href = location.pathname + '?essai'; }; $('#df').onclick = () => $('#diag').classList.remove('on');
