# SKÅN-DAL (prototype)

Page : `jeux/skan-dal.html` (affichage) · règles : `jeux/skan-dal.js` (sans affichage, testé par Node) · données : `jeux/skan-dal-donnees.js` (étages, objets, salles, améliorations) · appli : `jeux/skan-dal.webmanifest`.
Lancé le 01/01/2027 d'après le document de conception d'Élise. Roguelike d'exploration et de rangement : trouver la BOUJÏ à l'étage 5 d'un magasin de meubles sans fin, puis passer les caisses de l'étage 6.

## Règles
- On avance avec des flèches (les portes du document ont été retirées, Élise n'aimait pas). Une salle neuve coûte 1 Pas, une salle déjà vue rien. **La salle d'où l'on vient est dans le dos, on n'y retourne jamais directement** (décidé par Élise) : trois flèches au plus (gauche, tout droit, droite), relatives au sens
  de la marche (`E.face`). À l'entrée, le dos est au mur extérieur. La carte garde le nord en haut, la flèche montre le regard.
- Les Pas ne se rechargent pas d'un étage à l'autre (`escalator: 0`). Cafétéria +2, BOULÈT +2, HØT-DOG +3, thermos +3.
- À 0 Pas : plus de salle neuve, mais on peut finir de ranger, repasser par des salles vues, descendre, manger. S'il ne reste rien à faire, les néons s'éteignent tout seuls. Tout le cabas est vendu, quelle que soit la fin.
- Cabas de 2×2 à 4×4, rotation par quart de tour. Ce qui reste par terre est perdu en changeant d'étage.
- Qualités (Expo, Vis Manquantes, Dorée), BOÎT-DE-VIS (×2 sur un meuble de 4 cases ou plus qui la touche par un côté, une seule fois par meuble), PLÄNT (+15 KR par étage), RÄDIO (+1 Pas par piège).
- « Comme Neuf » double les 4 cases et plus. Une charge de flair tient jusqu'au but en cours (escalator, BOUJÏ ou caisses) : trois charges = exactement le rush final.

## Choix faits à la reprise du document
- Les deux JSON étaient abîmés (formes et prix effacés) : formes reprises du catalogue en texte, prix du document. En cas de versions contradictoires, c'est le JSON qui l'emporte (RÄDIO 80 KR, PLÄNT 20 KR).
- Vrais noms de produits évités (dépôt public) : KAZIÉ-GÉANT et BOBBY remplacent les deux noms du document.
- Blagues : 35 salles dans le document, environ 110 ici, pour éviter les répétitions. Chaque rayon est un paquet mélangé, vidé avant d'être remélangé, et mémorisé d'une visite à l'autre (`N.paquets`).
- Décor : un seul par étage, mais recadré et parfois retourné au hasard dans chaque salle (`cadre`, `miroir`).

## Équilibrage
`node jeux/tests/outils/skan-dal-equilibre.js 300 [escalator]` joue 300 parties complètes (moins d'une minute). Au 01/01/2027 : victoire à la 28e visite (25 à 31), environ 1 h 30 ; étage 3 vers la 9e visite, étage 5 vers la 22e.
Ce joueur simulé range bien son cabas et ne traîne pas : un vrai joueur sera sans doute un peu plus long. Pour raccourcir, monter `escalator` (Pas rendus à chaque étage) : +1 donne 24 visites, +2 en donne 20.

## Affichage
- Flèches : jaune avec le prix = salle neuve, bleu pâle « Vu » = déjà visitée et gratuite, verte = celle du flair (les autres pâlissent), grise = plus de Pas. Double contour, ombre et léger mouvement, car le décor de l'étage 1 a déjà des flèches jaunes au sol.
- D'après la maquette « Cartoon Catalogue » d'Élise. Palette bleu, jaune, traits noirs : voulue pour ce jeu, à la place de la charte.
- Toucher un objet ou le mini cabas ouvre le cabas en plein écran : glisser pour ranger, toucher une deuxième fois (ou « Tourner », ou R) pour tourner, glisser sur « Par terre » pour jeter. « Prendre » trouve une place tout seul.
- Le zoom du mode « site pour ordinateur » est compensé dans le glisser-déposer par `ech()`.
- Bruitages, musique et vibration : trois réglages séparés, coupés par défaut.

## Images (`jeux/img/skan-dal/`)
Planches et décors fournis par Élise. `tools/build-skan-dal.py` (mode d'emploi en tête) : `objets`, `fonds` (la planche des 6), et `fond <nom> <image>` pour remplacer un seul décor. Les décors d'étage sont agrandis avec Real-ESRGAN.
`<objet>-sac.webp` : version redressée pour les objets longs. Icône : `tools/build-skan-dal-icone.js`.

## Sons (`jeux/son/skan-dal/`)
- 20 petits fichiers Opus, tous CC0, pris sur OpenGameArt : `202-more-sound-effects` (OwlishMedia), `100-cc0-sfx` et `100-cc0-sfx-2` (rubberduck), `door-open-door-close-set` (qubodup), `purchasing-sound-effect` (Spring Spring).
  Liens, découpe et niveaux dans `tools/build-skan-dal-sons.sh`. Choisis sur mesures (durée, hauteur), pas à l'oreille.
- Chaque objet a une matière (`son` dans les données : bois, metal, tissu, plastique, vaisselle, papier, manger). Bips, annonce et victoire : notes de synthèse.
- Chargés au premier toucher, seulement si les bruitages sont activés. 
- Musique de fond (essai du 01/01/2027, Élise hésitait entre les deux) : `musique-rayons.ogg` = « Lofi hip hop » d'omfgdude (CC0), `musique-parking.ogg` = « House In a Forest » de HorrorPen
  (**CC-BY 3.0, crédit obligatoire** : il est dans les réglages, ne pas l'enlever). `ambiance()` choisit le morceau ; pour n'en garder qu'un, changer la ligne `veut`. Silence à l'extinction des feux, et pendant que la RÄDIO-SKÅN joue.
  « Lofi hip hop » n'était pas une boucle : raccord calé sur la mesure, voir le script.

## Sauvegarde
`localStorage`, clé `skanDal` : `{ N, R }` (progression, visite en cours ou null). Réglages : `skanDalSon` (bruitages), `skanDalMusique`, `skanDalVibration`.

## Tests
- `jeux/tests/skan-dal.test.js` (lancé à la publication).
- `jeux/tests/outils/skan-dal-robot.js [visites]` : joue dans la vraie page, `ORDI=1` pour le mode ordinateur de Brave.

## Si le prototype plaît
Événements dans les salles vides, objets à effet supplémentaires, suite après la première victoire.
