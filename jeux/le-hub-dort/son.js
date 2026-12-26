// Le Hub dort : l'ambiance et les bruits, tous enregistrés pour de vrai (LICENCES.md). Chargés seulement si le son est allumé.
const SEULS = ['craque0', 'craque1', 'craque2', 'craque3', 'goutte0', 'goutte1', 'goutte2', 'goutte3', 'goutte4', 'oiseau0', 'oiseau1', 'oiseau2', 'oiseau3', 'oiseau4',
  'ouvre', 'ferme', 'lampe', 'page', 'pose', 'prend', 'sac', 'tape', 'bois', 'pas0', 'pas1', 'pas2', 'pas3', 'pas4', 'vent'];
const hasard = (a, b) => a + Math.random() * (b - a);
export function creeSon(base, actif) {
  const pistes = {}; let ac, sortie, lance, vent, dernier = {}, neuf = false;
  const joue = (n, v = .5, o = {}) => {
    const b = pistes[n]; if (!b || !actif() || ac.state !== 'running' || document.hidden) return;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = o.vitesse ?? hasard(.95, 1.05); g.gain.value = v;
    let bout = s.connect(g); if (o.cote !== undefined) { const p = ac.createStereoPanner(); p.pan.value = o.cote; bout = bout.connect(p); }
    if (o.loin) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.loin; bout = bout.connect(f); }
    bout.connect(sortie); s.start(ac.currentTime + (o.dans || 0));
  };
  // au hasard dans une famille, jamais deux fois de suite le même
  const parmi = (f, n, v, o) => { let i; do i = Math.floor(Math.random() * n); while (i === dernier[f]); dernier[f] = i; joue(f + i, v, o); };
  // bruits isolés : le délai change à chaque fois, donc rien ne revient en rythme
  const sème = (mini, maxi, quoi) => { const tour = () => setTimeout(() => { quoi(); tour(); }, hasard(mini, maxi) * 1000); tour(); };
  async function demarre() {
    if (lance) return lance;
    return lance = (async () => {
      ac = new AudioContext(); sortie = ac.createGain(); sortie.gain.value = 1; sortie.connect(ac.destination);
      await Promise.all(SEULS.map(async (n) => { try { const r = await fetch(new URL(`son/${n}.ogg`, base)); if (r.ok) pistes[n] = await ac.decodeAudioData(await r.arrayBuffer()); } catch { /* un bruit de moins */ } }));
      if (pistes.vent) { const s = ac.createBufferSource(); vent = ac.createGain(); s.buffer = pistes.vent; s.loop = true; vent.gain.value = 0; s.connect(vent).connect(sortie); s.start(); ambiance(neuf); }
      sème(9, 26, () => parmi('oiseau', 5, hasard(.05, .13) * (neuf ? 1.3 : 1), { cote: hasard(-.8, .3), loin: neuf ? 5200 : 3800 }));
      sème(4, 15, () => { if (!neuf) parmi('goutte', 5, hasard(.05, .16), { cote: hasard(-.7, .7) }); });
      sème(22, 60, () => parmi('craque', 4, hasard(.05, .12) * (neuf ? .5 : 1), { cote: hasard(-.8, .8), loin: 1800, vitesse: hasard(.75, .95) }));
    })();
  }
  // pièce remise en état : fenêtre fermée, moins de vent, plus de gouttes
  function ambiance(n) { neuf = n; if (vent) vent.gain.setTargetAtTime(neuf ? .16 : .42, ac.currentTime, 1.5); }
  const nuit = (on) => { if (ac) sortie.gain.setTargetAtTime(on ? .4 : 1, ac.currentTime, .9); };
  return { joue, parmi, ambiance, nuit, pistes, demarre, get ac() { return ac; }, marche() { if (actif()) demarre().then(() => ac.resume()).catch(() => {}); else ac?.suspend(); } };
}
