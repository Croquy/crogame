# SKÅN-DAL (prototype)

Page : `jeux/skan-dal.html` (affichage) · règles : `jeux/skan-dal.js` (sans affichage, testé par Node) · données : `jeux/skan-dal-donnees.js` (étages, objets, salles, améliorations) · dessins des blagues : `jeux/skan-dal-affiches.js` · appli : `jeux/skan-dal.webmanifest`.
Lancé le 01/01/2027 d'après le document de conception d'Élise. Roguelike d'exploration et de rangement : trouver la BOUJÏ à l'étage 5 d'un magasin de meubles sans fin, puis passer les caisses de l'étage 6.

## Règles
- On avance avec des flèches (les portes du document ont été retirées, Élise n'aimait pas). Une salle neuve coûte 1 Pas, une salle déjà vue rien. **La salle d'où l'on vient est dans le dos, on n'y retourne jamais directement** (décidé par Élise) : trois flèches au plus (gauche, tout droit, droite), relatives au sens
  de la marche (`E.face`). À l'entrée, le dos est au mur extérieur. La carte garde le nord en haut, la flèche montre le regard.
- Les Pas ne se rechargent pas d'un étage à l'autre (`escalator: 0`). Cafétéria +2, BOULÈT +2, HØT-DOG +3, thermos +3.
- À 0 Pas : plus de salle neuve, mais on peut finir de ranger, repasser par des salles vues, descendre, manger. S'il ne reste rien à faire, les néons s'éteignent tout seuls. Tout le cabas est vendu, quelle que soit la fin.
- **Jamais deux objets au même prix** (Élise : « sinon pourquoi choisir ? ») : `S.tarifer` fixe le prix à la découverte, à 12 % près, et l'écarte de ceux du cabas et des salles vues de l'étage. Seule la boîte de vis peut recréer une égalité, puisqu'elle dépend du rangement.
- Un meuble abîmé de 4 cases ou plus vaut 50 % et non 35 % (`gros`), sinon il ne valait jamais sa place.
- La toute première salle d'une visite contient toujours un objet de 2 cases au plus, jamais à manger (`objetDepart`, demande d'Élise).
- « Finir la visite » (demande d'Élise) : à côté du compteur de Pas dès que toutes les cases sont prises, et toujours dans l'écran du cabas et les réglages. Confirmation, avec avertissement si la BOUJÏ serait perdue.
- Salles vides : jamais deux salles neuves d'affilée sans objet (`R.vide`). Au 01/01/2027 Élise en a vu six : pas un bug, mais seulement 45 à 55 % de salles garnies selon l'étage, plus les retours involontaires dans des salles déjà vidées (d'où le message « Déjà passé ici »).
- Trouver le chemin, gratuit dès le départ : un panneau bleu dans environ une salle neuve sur trois (jamais plus de 3 sans, `D.panneau`), calculé par `S.fleche` donc toujours juste et jamais vers le dos ; et le dessin du but sur la flèche quand il est juste à côté (`S.aCote`). But : escalator, BOUJÏ à l'étage 5, caisses à l'étage 6.
- Le Flair marche dans toutes les salles : sans lui la partie simulée dure 7 min de plus (`SANS=flair`).
- Poser un objet sur un autre (demandes d'Élise, 01/01/2027, `S.prevoir` puis `S.remplacer` ou `S.fusionner`) : il prend sa place. Venu du sol, il envoie l'autre par terre ; déjà dans le cabas, il échange sa place avec lui si possible. Une bulle dit avant de lâcher ce qui va se passer.
- Fusion : deux objets identiques n'en font plus qu'un, « +1 », « +2 »… Prix du plus cher + 50 % du moins cher (`D.fusion`), état du plus cher, effets non cumulés, ni BOUJÏ ni nourriture. Jamais automatique, car deux objets séparés valent plus : ça sert à gagner de la place.
- Cabas de 2×2 à 4×4, rotation par quart de tour. Ce qui reste par terre est perdu en changeant d'étage.
- Un état doit avoir du sens pour l'objet (Élise : « un mug a pas de vis ») : `abime` donne à chaque objet sans vis son nom et sa blague (Bord Ébréché, Décousu…), `expo` remplace la blague du feutre. Même prix pour tous.
- Qualités (Expo, Vis Manquantes, Dorée), BOÎT-DE-VIS (×2 sur un meuble de 4 cases ou plus qui la touche par un côté, une seule fois par meuble), PLÄNT (+15 KR par étage), RÄDIO (+1 Pas par piège).
- « Comme Neuf » double les 4 cases et plus. Une charge de flair tient jusqu'au but en cours (escalator, BOUJÏ ou caisses) : trois charges = exactement le rush final.

## Choix faits à la reprise du document
- Les deux JSON étaient abîmés (formes et prix effacés) : formes reprises du catalogue en texte, prix du document. En cas de versions contradictoires, c'est le JSON qui l'emporte (RÄDIO 80 KR, PLÄNT 20 KR).
- Vrais noms de produits évités (dépôt public) : KAZIÉ-GÉANT et BOBBY remplacent les deux noms du document.
- Blagues : 35 salles dans le document, environ 110 ici, pour éviter les répétitions. Chaque rayon est un paquet mélangé, vidé avant d'être remélangé, et mémorisé d'une visite à l'autre (`N.paquets`).
- Décor : un seul par étage, mais recadré et parfois retourné au hasard dans chaque salle (`cadre`, `miroir`).

## Équilibrage
`node jeux/tests/outils/skan-dal-equilibre.js 300 [escalator]` joue 300 parties complètes (moins d'une minute). Au 01/01/2027 : victoire à la 22e visite (20 à 25), environ 1 h 25 ; étage 3 vers la 8e visite, étage 5 vers la 18e. Sans les fusions (`SANSFUSION=1`) : 24 visites, 1 h 30.
Ce joueur simulé range bien son cabas et ne traîne pas : un vrai joueur sera sans doute un peu plus long. Pour raccourcir, monter `escalator` (Pas rendus à chaque étage) : +1 donne 24 visites, +2 en donne 20.

## Affichage
- Arbre en 4 branches, découpage d'Élise (01/01/2027) : Sportif (Semelles, Slalom à partir de Semelles 5, Ascenseur), Dénicheur (Post-it, Œil, Flair), Négociateur (Cabas, Remise, Annonce), Outils (Plan, Lampe 120 KR pour 1 Pas, Thermos 300 KR pour 3 Pas). Une amélioration déjà commencée continue même sans son prérequis ; `S.migrer` convertit les anciennes parties (`N.arbre`).
- « La minimap aide trop » (Élise) : Plan 1 = la grille et sa position, Plan 2 = les salles vues et « Vu » sur les flèches. Le Post-it, à part, colle le dessin de l'objet laissé sur la flèche qui y mène, et un point sur le plan.
- Avant le Plan de niveau 2, toutes les flèches sont jaunes et vides, même à 0 Pas : rien ne dit quelle salle est déjà vue (Élise : « c'est pas une amélioration de fin ça ? »). À partir du niveau 2 :
- Flèches : jaune avec le prix = salle neuve, bleu pâle « Vu » = déjà visitée et gratuite, verte = celle du flair (les autres pâlissent), grise = plus de Pas. Double contour, ombre et léger mouvement, car le décor de l'étage 1 a déjà des flèches jaunes au sol.
- La flèche « tout droit » est collée sous le compteur de Pas (demande d'Élise, 01/01/2027) : elle est dans `.hudh`, celles de côté dans `.vue`.
- **Une blague qui parle d'une chose à lire ou à voir doit la montrer** (Élise : « y'a pas de plan, faudrait un genre de plan gribouillé pour que la blague marche »). `jeux/skan-dal-affiches.js` : titre de la salle → dessin SVG,
  posé sous la flèche du milieu. Faits : Plan du Magasin, Tableau Blanc, Table de Coloriage, Stand Service Après-Vente, Employé du Mois, Issue de Secours (pour en retirer un, enlever son entrée). Idées suivantes : Borne Interactive, Carrefour de Flèches, Notice Géante, Faux Balcon, Salle de Réunion.
- Textes : une phrase par ligne (`lignes()`), et pas de guillemets autour d'un texte entier ; on les garde pour citer un morceau (demande d'Élise).
- Fenêtre peu haute (PC) : deux paliers en `@media(max-height)`, 640 et 560 px. Vérifié jusqu'à 430 px, où le plan devient tout petit.
- D'après la maquette « Cartoon Catalogue » d'Élise. Palette bleu, jaune, traits noirs : voulue pour ce jeu, à la place de la charte.
- Toucher un objet le range tout seul (en le tournant s'il le faut, sans déplacer les autres) ; le cabas ne s'ouvre que s'il n'y a plus de place (règle d'Élise, 01/01/2027). Une petite fiche (`carton()`) montre son nom, son état, son prix
  et sa blague pendant 4,5 s, sans bloquer. Un objet trop gros même pour un cabas vide n'ouvre rien, la fiche le dit.
- Couleur de valeur, la même partout (variables `--q-*` : étiquette au sol, grille, liste, fiche) : or vif = Dorée, bleu = normal, gris = Expo, rouge corail = abîmé, rose = BOUJÏ. La sélection est un contour blanc, jamais un changement de fond. Le prix réel est écrit sur chaque objet de la grille (demandes d'Élise).
- Une pièce est un seul tracé SVG (`contour`) : pas de couture entre les cases, et le creux d'un L ou d'un T laisse attraper ce qu'il y a dedans.
- Écran du cabas : sous la grille, la liste du contenu (dessin, nom, état, prix), le plus récent en haut (`o.n`), défilante ; la ligne touchée se déplie avec la blague et les boutons (demande d'Élise, à la place du grand cadre vide).
- Toucher le mini cabas l'ouvre en plein écran : glisser pour ranger, toucher une deuxième fois (ou « Tourner », ou R) pour tourner, glisser sur « Par terre » pour jeter. « Prendre » trouve une place tout seul.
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
`localStorage`, clé `skanDal` : `{ N, R }` (progression, visite en cours ou null). « Réinitialiser » (réglages, avec confirmation) ne remet à zéro que `skanDal`. Réglages : `skanDalSon` (bruitages), `skanDalMusique`, `skanDalVibration`.

## Tests
- `jeux/tests/skan-dal.test.js` (lancé à la publication).
- `jeux/tests/outils/skan-dal-robot.js [visites]` : joue dans la vraie page, `ORDI=1` pour le mode ordinateur de Brave.

## Si le prototype plaît
Événements dans les salles vides, objets à effet supplémentaires, suite après la première victoire.
