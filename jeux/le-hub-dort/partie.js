// Emporter sa partie ailleurs (autre adresse, autre ordinateur) : tout tient dans un code à copier.
const CLES = ['hub-coin-1', 'hub-coin-suite', 'hub-coin-touches', 'hubDortSon', 'hubDortFps', 'hubDortQualite'], TETE = 'HUB1-';
const somme = (t) => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h.toString(36); };
export function emballe(lit) { const o = {}; for (const k of CLES) { const v = lit(k); if (v !== null && v !== undefined) o[k] = v; } const t = btoa(unescape(encodeURIComponent(JSON.stringify(o)))); return TETE + somme(t) + '-' + t; }
// Rend { clé: valeur }, ou null si le code est abîmé ou n'en est pas un. Les espaces et retours à la ligne d'un collage ne gênent pas.
export function deballe(code) {
  try { const c = String(code).replace(/\s+/g, ''); if (!c.startsWith(TETE)) return null; const [s, t] = c.slice(TETE.length).split('-'); if (!t || somme(t) !== s) return null;
    const o = JSON.parse(decodeURIComponent(escape(atob(t)))), r = {}; for (const k of CLES) if (typeof o[k] === 'string') r[k] = o[k]; if (!Array.isArray(JSON.parse(r['hub-coin-1'] ?? 'null'))) return null; if (r['hub-coin-suite']) JSON.parse(r['hub-coin-suite']); return r; } catch { return null; }
}
export function remplace(o) { for (const k of CLES) { if (k in o) localStorage.setItem(k, o[k]); else if (k.startsWith('hub-coin')) localStorage.removeItem(k); } }
