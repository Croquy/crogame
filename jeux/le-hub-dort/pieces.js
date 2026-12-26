// Les pièces du bâtiment. Une seule est chargée à la fois ; le sas entre deux portes cache le changement.
// Repère commun à tout le bâtiment, en mètres : x vers la droite, z vers le fond. Blocs : [x0, z0, x1, z1].
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), B = (a, b, c, d, e, f) => new THREE.Box3(V(a, b, c), V(d, e, f));
export const PIECES = {
  atelier: {
    dir: 'data/', neuf: 'data/neuf/', nom: 'L’atelier', soleil: true, porte: 1, sol: 'floor',
    env: { min: V(-2.3, 0, -2.2), max: V(2.3, 3.05, 2.2), probe: V(.1, 1.45, .25), win: V(.175, 1.95, -2.35), sky: V(-.2, 3.3, .32) },
    zone: [-2.05, -1.95, 2.05, 1.93], partis: [4, 6],
    blocs: [[-1.10, -2.2, 1.34, -1.42], [-2.3, -.82, -1.66, .12], [.10, -1.36, .46, -1.0], [1.60, .82, 2.3, 1.68], [1.60, -.92, 2.3, -.32], [1.72, -1.32, 2.3, -1.0], [-2.3, -2.2, -1.85, -1.75], [-2.3, .17, -1.40, 2.2]],
    points: [{ meuble: 'etabli', box: B(-1.1, .84, -2.15, 1.34, .915, -1.40) }, { meuble: 'lit', box: B(-2.27, .1, .18, -1.41, .72, 2.15) }, { meuble: 'coffret', box: B(-2.3, 1.2, .94, -1.86, 1.82, 1.5) }],
    besoin: { bois: 3, metal: 3, verre: 3, platre: 1, peinture: 1 },
  },
  reserve: {
    dir: 'data/reserve/', neuf: 'data/reserve/neuf/', nom: 'La réserve', soleil: false, porte: 2, sol: 'sol2',
    env: { min: V(-3, 0, 4.1), max: V(3, 3.05, 9.3), probe: V(0, 1.45, 6.7), win: V(0, 2.5, 5.8), sky: V(0, 2.5, 7.75) },
    zone: [-2.76, 4.34, 2.76, 9.06], partis: [],
    blocs: [[-3, 6.2, -2.05, 8.2], [-1.85, 8.7, -.66, 9.3], [2.36, 5.72, 3, 7.62], [2.18, 4.33, 3, 5.61], [2.12, 7.61, 2.8, 9.3], [-3, 4.3, -2.5, 4.7]],
    points: [{ meuble: 'coffret', box: B(.81, 1.2, 4.1, 1.36, 1.8, 4.55) }, { meuble: 'bloquee', box: B(.77, 0, 9.18, 1.73, 2.08, 9.3) }],
    besoin: { metal: 4, bois: 4, cable: 5, verre: 1, platre: 1 },
    // ce qui se démonte : nom, outil fabriqué nécessaire ('' : à la main), ce qu'on récupère, et ce qui est posé dessus
    demonte: {
      chaise: ['Chaise cassée', '', { metal: 1 }], chaise2: ['Chaise bancale', '', { bois: 1 }], tele: ['Téléviseur mort', '', { cable: 2, verre: 1 }], poubelle: ['Poubelle percée', '', { metal: 2 }], gravats: ['Tas de gravats', '', { platre: 1 }],
      caisse1: ['Grosse caisse', 'pied', { bois: 2, metal: 1 }, 'caisse2'], caisse2: ['Caisse clouée', 'pied', { bois: 2 }], biblio: ['Bibliothèque vermoulue', 'pied', { bois: 3 }], table: ['Table fendue', 'pied', { bois: 2 }], fut: ['Fût vide', 'pied', { metal: 2 }], echelle: ['Escabeau cassé', 'pied', { bois: 2 }],
      groupe: ['Groupe électrogène grillé', 'pince', { cable: 3, metal: 2 }],
    },
  },
};
export const AUTRE = { atelier: 'reserve', reserve: 'atelier' };
// Le sas : deux portes, un couloir court. p : pivot (x, z) du battant ; pris : place du battant ouvert
export const PORTES = { 1: { piece: 'atelier', p: [-.5, 2.115], angle: 1.70, box: B(-.48, 0, 2.08, .48, 2.08, 2.26), pris: [-.66, 1.12, -.44, 2.1] }, 2: { piece: 'reserve', p: [.5, 4.185], angle: 1.70, box: B(-.48, 0, 4.04, .48, 2.08, 4.22), pris: [.44, 4.2, .66, 5.18] } };
export const SAS = { zone: [-.6, 2.76, .6, 3.54], seuil: { 1: [-.26, 1.9, .26, 2.8], 2: [-.26, 3.5, .26, 4.4] }, env: { min: V(-.85, 0, 2.2), max: V(.85, 2.5, 4.1), probe: V(0, 1.45, 3.15), win: V(0, 2.25, 3.1), sky: V(0, 2.25, 3.2) } };
