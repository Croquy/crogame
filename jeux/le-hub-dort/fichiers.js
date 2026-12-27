// Où le jeu prend ses fichiers. Sur crogame : un par un, à leur adresse. Dans l'archive itch.io : regroupés dans quelques gros
// fichiers de données, dont la liste est posée dans window.HUB_COFFRE : { fichier: [paquet, début, longueur, compressé] }.
const BASE = new URL('.', import.meta.url), COFFRE = window.HUB_COFFRE || {}, paquets = new Map();
async function recoit(u, avance) { const r = await fetch(new URL(u, BASE)); if (!r.ok) throw new Error(u + ' ' + r.status); const rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; avance?.(value.length); } const a = new Uint8Array(n); let o = 0; for (const p of parts) { a.set(p, o); o += p.length; } return a; }
export async function prends(u, avance) {
  const e = COFFRE[u]; if (!e) return recoit(u, avance);
  if (!paquets.has(e[0])) { const j = recoit(e[0], avance); paquets.set(e[0], j); j.catch(() => paquets.delete(e[0])); }
  const a = (await paquets.get(e[0])).slice(e[1], e[1] + e[2]); if (!e[3]) return a;
  return new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
}
export const enCoffre = (u) => u in COFFRE;
export const lisJson = async (u) => JSON.parse(new TextDecoder().decode(await prends(u)));
