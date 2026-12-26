# Le Hub dort (prototype)

Page : `jeux/le-hub-dort.html` · code, images et lumière : `jeux/le-hub-dort/` · scripts Blender : `tools/le-hub-dort-blender/` · appli : `jeux/le-hub-dort.webmanifest`.
Lancé le 26/12/2026. Un coin d'atelier abandonné, réaliste, à fouiller à la première personne. But : voir si ce niveau d'image tient avant de construire tout un bâtiment à réparer pièce par pièce.

**Sur ordinateur seulement** (clavier et souris). Au téléphone, la page le dit et ne télécharge rien.

## Le jeu
- 10 tiroirs, 18 objets à ramasser. ZQSD ou flèches, souris, E ouvrir ou prendre, C se baisser, F lampe, I sac, G qualité, M son, P diagnostic, Échap rendre la souris.
- Prévu ensuite : atelier, réparation lancée d'un clic avec le matériel, nuit, puis pièce remise à neuf au réveil. Pas de jet d'eau.
- Style : réaliste, usé, soleil franc. Pas d'orange, pas de néon, pas de look jouet.

## Technique
- Three.js 0.188. Rebonds de lumière calculés d'avance dans Blender ; un seul soleil en direct, dont l'ombre n'est redessinée que si quelque chose bouge.
- `game.js` (jeu), `materials.js` (matières et lumière cuite), `post.js` (rayons, halo, couleurs), `diag.js` (niveaux d'image, diagnostic), `items.js` (objets et textes provisoires).
- Téléchargement : environ 52 Mo. Images redimensionnées au chargement selon le niveau : minimal, prudent (par défaut, environ 370 Mo de mémoire vidéo), fin (environ 900 Mo).
- Son fabriqué en code, coupé par défaut. Aucune vibration.

## Pièges
- **Écran blanc (vécu le 26/12/2026, sur PC)** : le navigateur avait perdu l'image. Cause probable, pas prouvée : 900 Mo d'images envoyés d'un coup. Depuis : niveau prudent, envoi une par une, message clair, diagnostic à copier, et un niveau plus léger au lancement suivant.
- Le `.blend` (85 Mo) n'est pas dans le dépôt. Les scripts sont là pour référence : ils s'enchaînent `fetch`, `build`, `fix`, les cuissons (`btex`, `bake1*`, `lbake`, `pano`), puis `export`, `tex`, `lmout`, `pack`.

## Sauvegarde
`localStorage` : `hub-coin-1` (objets ramassés), `hub-coin-image` (niveau d'image), `hub-coin-essai` (repère de plantage), `hubDortSon`.

## Licences
Objets et matières : Poly Haven, CC0. Three.js : MIT. Liste complète dans `jeux/le-hub-dort/LICENCES.md`.

## Tests
- `jeux/tests/le-hub-dort.test.js` (à la publication) : chaque objet a son texte, chaque fichier utile est là.
- `jeux/tests/outils/hub-dort-robot.mjs` : joue avec de vraies touches (tiroirs, objets, rechargement). `hub-dort-perte.mjs` : simule la perte d'image. Tous deux demandent un serveur local à la racine du dépôt, port 8124 (`python3 -m http.server 8124`).
