# Crogame — consignes pour Claude

Les jeux de l'utilisateur, séparés de `My-Tools` le 26/12/2026 pour pouvoir prêter le téléphone aux enfants sans montrer les outils.
**Aucun lien vers My-Tools ici**, ni dans le hub ni dans un jeu.

Ce fichier donne les règles communes et le sommaire. Le détail de chaque jeu est dans sa fiche (`docs/`) :
**lire la fiche du jeu avant d'y toucher, et la tenir à jour** quand son fonctionnement change.

## Référentiel commun
Lire `PROJECT_GUIDELINES.md` du dépôt `croquy/Ref_coding` avant de coder (et `charte/README.md` pour toute interface).
On y trouve aussi les règles qui valent pour tous les projets de l'utilisateur (mobile Android, emoji, dictée vocale…).
Ce CLAUDE.md l'emporte en cas de désaccord. Le mode appli mobile est décrit là-bas (§ 9), avec `snippets/mobile-app-mode.js`.

## Économie de tokens (règle de l'utilisateur, 2027-01-02)
Consommer le moins de tokens possible : le moins de tests visuels possible, et regroupés au maximum (toutes les vues sur une seule planche, à la fin,
au lieu d'une capture par changement). Préférer les tests qui répondent en une ligne et des sorties de commandes courtes.
Cette règle l'emporte sur toute consigne plus ancienne qui demande des vérifications visuelles plus fréquentes.

## Sommaire

| Jeu | Page | Fiche |
|---|---|---|
| Hub (jeux rangés par catégorie, liste `JEUX` dans la page, tuiles 3 par ligne) | `index.html` | — |
| Le Sable de Minuit (jeu incrémental) | `jeux/sable-de-minuit.html` + `.js` | `docs/sable-de-minuit.md`, feuille de route `docs/sable-de-minuit-a-venir.md` |
| Sable chill (puzzle de blocs) | `jeux/sable.html` | `docs/sable-chill.md` |
| Le Bar de Minuit | `jeux/bar-de-minuit.html` | `docs/bar-de-minuit.md` |
| Brick Workshop (nettoyer des briques, construire des maquettes) | `jeux/brick-workshop.html` | `docs/brick-workshop.md` |
| Roche to Gem (idle + physique : roches, broyeur, robots, gemmes) | `jeux/roche-to-gem.html` + `.js` | `docs/roche-to-gem.md`, idées de niveaux `docs/roche-to-gem-niveaux.md`, à faire `docs/roche-to-gem-a-faire.md` |
| Bus Jam (prototype : puzzle de parking, bus-animaux) | `jeux/bus-jam.html` + `.js` | `docs/bus-jam.md` |
| Timbres cachés (prototype : objets cachés, on plonge de timbre en timbre) | `jeux/timbres-caches.html` + `.js` | `docs/timbres-caches.md` |
| La Bille de Minuit (prototype : circuits à bille, dominos, atelier libre) | `jeux/bille-de-minuit.html` + `.js` | `docs/bille-de-minuit.md` |
| Le Hub dort (prototype pour ordinateur : pièce 3D réaliste à fouiller) | `jeux/le-hub-dort.html` + dossier `jeux/le-hub-dort/` | `docs/le-hub-dort.md` |
| Circuit Néon (prototype 3D : circuit de billes, montagnes russes à dessiner ou pièces à enchaîner, mode horloge) | `jeux/circuit-neon.html` | `docs/circuit-neon.md` |
| Horloge TV de Circuit Néon (légère, sans WebGL, pas dans le hub) | `jeux/circuit-neon-tv.html` | `docs/circuit-neon.md` |
| SKÅN-DAL (prototype : roguelike d'exploration, cabas à ranger façon Tetris, magasin de meubles) | `jeux/skan-dal.html` + `.js` + `-donnees.js` | `docs/skan-dal.md` |
| Tuto : faire un jeu 3D réaliste dans le navigateur (à lire avant d'en commencer un) | — | `docs/tuto-jeu-3d-navigateur.md` |
| Idées de jeux à venir (feuille de route, ordre conseillé) | — | `docs/idees-jeux.md` |
| Images générées (Flux) : consignes, prompts, quota | `jeux/img/` | `docs/images-flux.md` |

Quand on crée ou change beaucoup un jeu sans fiche, lui en écrire une (`docs/<jeu>.md`) et l'ajouter ici. Un nouveau jeu s'ajoute aussi à la liste `JEUX` de `index.html`, dans sa catégorie.

## Publier
- L'utilisateur autorise le merge direct sur `main` : **publier sans attendre sa validation** (corrections, réglages, nettoyage,
  mécanismes communs…), **sauf pour une création ou une correction de niveau de Roche to Gem** (seulement ce jeu ; nouveau circuit compris) : d'abord lui montrer le schéma (pour une création) et une capture,
  attendre son accord, puis publier (décidé le 16/12/2026).
- Utiliser **`tools/publier.sh "Titre" [page] [patch|minor|major]`** : il monte la `VERSION` de la page (et les `?v=` de
  ses scripts), lance les tests, fait branche + pull request + fusion, attend le déploiement et vérifie la page en ligne.
  Mode d'emploi en tête du script. Mettre l'attribution de la session dans `PUBLIER_PIED`.
- Versions : chaque jeu a `const VERSION = 'x.y.z'` (patch = correction ou réglage, minor = nouveauté, major = refonte).
- **Une seule session de travail à la fois sur le dépôt.** Si une autre session publie en parallèle, toujours repartir du
  `main` à jour juste avant de publier (le script le fait) ; ne jamais forcer un push.
  Ne jamais recopier des fichiers d'une branche sur `main` (`git checkout <branche> -- …`) sans avoir d'abord fusionné `origin/main` dans cette
  branche : le 23/12/2026, ça a écrasé Sable chill 1.3.0, publié entre-temps par une autre session. Contrôle : `git diff origin/main --stat` ne doit montrer que ses propres changements.
- Site servi par GitHub Pages depuis `main` (pas Firebase). Chemins relatifs (le site vit sous `/crogame/`).
  Un déploiement Pages peut planter côté GitHub (délai dépassé) : relancer le workflow.

## Mobile d'abord (Android)
- Appareil de l'utilisateur : **Samsung Galaxy S23 Ultra**, navigateur **Brave**, souvent l'appli installée (PWA). Pas d'iPhone.
- Écran de référence pour les tests : environ **384 × 740 px CSS** (Playwright : `devices['Pixel 7']`).
- Brave peut être en mode « site pour ordinateur » (page rendue sur ~980 px puis réduite) : chaque page compense avec un
  `zoom` sur `body` quand `pointer:coarse` et `innerWidth > 1.4 × screen.width` (voir `pwa.js`).
- **Piège déjà rencontré plusieurs fois (dernier : Brick Workshop 1.0.1)** : avec ce zoom, une hauteur en `100vh`/`100dvh`
  est multipliée par le zoom et le bas de la page sort de l'écran. Caler la hauteur sur `innerHeight / zoom`
  (voir `fitHeight()` de `jeux/brick-workshop.html`). Tester chaque page dans ce mode avant de publier : Playwright
  `viewport 980 × 2040`, `screen 384 × 800`, `hasTouch: true` (en plus de `devices['Pixel 7']`).
- Les jeux se comportent comme une **appli mobile** : tout tient dans l'écran, sans défilement de page.
- Pas de voile bleu au toucher sur Android : `-webkit-tap-highlight-color: transparent` dans chaque page (vécu : Brick
  Workshop, l'atelier se couvrait d'un voile bleu pendant qu'on frottait, pris pour une pause).
- **Sons et vibrations toujours réglables** : tout jeu qui fait du bruit ou vibre (`navigator.vibrate`) a un interrupteur son et un interrupteur
  vibration dans ses réglages (mémorisés en `localStorage`). L'utilisateur joue sans son ni vibration. Aujourd'hui Roche to Gem, La Bille de Minuit et Le Hub dort ont un son (réglage présent).
- Pas de zoom au double tap (viewport `maximum-scale=1, user-scalable=no` + `touch-action: manipulation`
  + garde-fou en JS dans les jeux, car Brave peut forcer le zoom : `Jeu.antiZoom()`).
- **Briques communes des jeux : `jeux/jeu-mobile.js`** (copie du snippet `snippets/jeu-mobile.js` de `Ref_coding` : le corriger là-bas
  d'abord, puis recopier). `Jeu.antiZoom(sauf)`, `Jeu.hauteurUtile()` / `largeurUtile()` (zoom compris), `Jeu.reglage(clé, défaut)`
  et `Jeu.reglagesSonVibration(préfixe)` (réglages mémorisés), `Jeu.vibre(motif)` (respecte le réglage), `Jeu.alea(graine)`,
  et l'économie d'énergie : `Jeu.cadence()` (60 images/s, 30 en éco), `Jeu.boutonEco(bouton)`, `Jeu.nettete()`, `Jeu.eco()`.
  **Tout jeu avec une boucle d'animation passe par `Jeu.cadence()`** (sinon il dessine 120 fois par seconde sur le S23 Ultra) et a le bouton
  « Économie d'énergie » s'il a des réglages. Le réglage est commun à tous les jeux (clé `jeuEco`).
  Tout nouveau jeu le charge (`<script src="jeu-mobile.js"></script>` avant son code) au lieu de recopier ces bouts.

## Organisation du dépôt
- Racine : le hub et le socle commun (`index.html`, `crogame.webmanifest`, `pwa.js`, `icons.js`, `sw.js`, `icons/`, `fonts/`, `tools/`).
- `jeux/` : une page par jeu, avec ses images (`img/`), bibliothèques (`lib/`) et tests (`tests/`).
- `docs/` : fiches des jeux, feuilles de route, consignes d'images.
- `tools/` : `publier.sh`, `build-icons.js` (génère `icons.js`), `fichier-seul.js` (met un jeu dans un seul fichier HTML à ouvrir directement), et les scripts d'images, mode d'emploi en tête de chacun :
  Roche to Gem (`build-roche-to-gem-planche.py`, `-icones.py`, `-variantes.py`, qui lisent le dépôt privé `croquy/assets-packs`),
  Sable chill (`build-sable-motifs.py`, `build-sable-tableaux.py`) et Timbres cachés (`build-timbres-caches.py`). `le-hub-dort-blender/` : scripts Blender du Hub dort.
- Découper une planche d'images sur fond blanc (planches générées par l'utilisateur) en sprites détourés : snippet
  `snippets/decoupe-planche.py` de `Ref_coding` (PNG séparés + `sprites.json` + atlas). Les sprites découpés vont dans
  `croquy/assets-packs`, dossier `croquy-generes/`.
- Une page dans un sous-dossier vise le socle avec `../`.
- Historique git des jeux avant le 26/12/2026 : dans `croquy/My-Tools`. Les anciennes adresses `/My-Tools/jeux/…` n'existent plus (pas de renvoi).
- Tests rapides (logique, sauvegarde, formules, menus) : `node --test jeux/tests/*.test.js`, lancés par `publier.sh` à chaque publication.
- Tests physiques de Roche to Gem (simulation des niveaux, lents) : `node --test jeux/tests/physique/*.test.js`, **pas** lancés à la
  publication (décidé le 16/12/2026). Les lancer à la main seulement quand on touche à la physique (moteur, collisions, vitesses,
  machines), en filtrant les niveaux concernés (`--test-name-pattern`), et quand on crée un niveau. Un simple réglage ou un libellé : rien.
- Outils de mise au point des niveaux de Roche to Gem : `jeux/tests/outils/` (mode d'emploi en tête de chacun, jamais lancés à la publication) :
  `simuler.js 12` (roches coincées, débit, champignon), `placement.js` (boutons et chiffres de fond), `captures.js 12` (écran en jeu).
  Les réutiliser et les compléter au lieu de réécrire des scripts jetables.
- Robot d'équilibrage du Sable de Minuit : `jeux/tests/sim/robot.js`.

## Règles communes des pages
- Toute page garde `viewport-fit=cover` dans sa balise viewport (sinon l'appli installée affiche des bandes sur Android).
- Icônes : une seule bibliothèque, `icons.js` (Phosphor regular, MIT : trait seul, intérieur transparent, jamais duotone), chargée avec `<script src="../icons.js"></script>` ;
  `<i data-ic="arrow-clockwise"></i>` (ou `MT.icon('lock')` en JS, puis `MT.fillIcons()` après avoir ajouté du HTML).
  Jamais de caractère texte (↻, ✕…) ni d'emoji à la place d'une icône. Icône manquante : l'ajouter dans
  `tools/build-icons.js` et relancer le script (`icons.js` est généré). Les pictos propres à un jeu restent dans le jeu.
- Pas d'emoji décoratifs dans les textes (« ça fait années MSN »). On garde ceux qui servent d'icône (🪙 pièces, 🔒 bloqué).
- Mises à jour : `sw.js` revalide toujours auprès du serveur (`cache: 'no-cache'`) ; `pwa.js` fournit `MT.refresh()`
  (bouton ↻ des jeux), `MT.hub()` (bouton maison) et recharge la page au retour après 15 min d'absence ou un changement de jour (il appelle
  `save`/`saveState` de la page avant). Un script local d'un jeu se charge avec `?v=<VERSION>`.
- Les jeux ont un bouton maison (`MT.hub()`, retour au hub, décidé le 26/12/2026) et un bouton ↻. Chaque jeu est une appli installable à part : manifeste
  `jeux/<jeu>.webmanifest` (id, nom, start_url, scope = la page) et icônes `icons/<jeu>-*.png`. Le hub est une appli aussi (`crogame.webmanifest`) ; son `scope` couvre
  tout le site, donc les jeux ouverts depuis lui restent en plein écran.
- **Même domaine que My-Tools** (`croquy.github.io`) : `localStorage` et caches sont partagés entre les deux sites. C'est ce qui a gardé les parties
  au déménagement. Ne jamais renommer une clé de sauvegarde, ne jamais vider `localStorage` en entier, et `sw.js` n'efface que les caches `crogame-*`.
- Progression des jeux en `localStorage` uniquement ; une mise à jour convertit les vieilles sauvegardes, sans jamais effacer.
