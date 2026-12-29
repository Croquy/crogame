# Sable chill (puzzle de blocs qui aspirent le sable)

Page : `jeux/sable.html` · appli installable : `jeux/sable-chill.webmanifest`.

- Un tableau de sable coloré ; on fait glisser des blocs qui aspirent le sable de leur couleur.
- Écran d'accueil, ouvert à chaque chargement (le bouton ↻ est dedans) : niveau du jour, calendrier (le mois précédent reste
  jouable les premiers jours), mode infini, création de niveau à partir d'une image, tous les niveaux par pages de 20.
- 5 ★ par niveau ; les bonus en font perdre (1 / 2 / 3) ; 4 ★ minimum pour débloquer le suivant (sauf calendrier et niveaux perso).
- Un nouveau type de bloc ou de mécanisme tous les 20 niveaux environ ; la notice les liste dans l'ordre d'apparition.
- **Moteur de niveaux refait le 28/12/2026 (2.0.0)**, à la demande d'Élise (« toujours pareil », « bande d'un de large autour du cadre », trop de spirales).
  L'ancien donnait à tous les tableaux détaillés et motifs le même cadre `{c:1, w:C-2}` : d'où la bande et l'impression de déjà-vu. Maintenant chaque numéro a trois
  choix faits d'avance, par tirage « sac » (`sac` : tout passe avant de revenir, et rien ne revient juste après) :
  1. le **contenu** (`SUITES`, `genreDe`, `tabDe`) : par dizaine, dès le 61, 6 tableaux détaillés, 2 petits dessins, 2 motifs ; avant, 3 / 5 / 2 ;
  2. la **disposition** (`PLANS1`, `PLANS3`, `planDe`) : des plateaux dessinés en texte, retournés de gauche à droite et souvent de haut en bas. `PLANS1` = un seul
     tableau, pour les vrais décors ; `PLANS3` = un à trois tableaux découpés (T, arche, escalier, sandwich, jumeaux…), pour les motifs ;
  3. les **blocs spéciaux** (`SORTES`, `systemes`) : 2 ou 3 sortes par niveau à forte dose (5 dans les difficiles), au lieu d'un peu de tout partout.
  Ajouter une disposition = une ligne dans `PLANS1` ou `PLANS3`. Règle (testée par `jeux/tests/sable-chill.test.js`) : entre un tableau et le bord ou un autre tableau,
  0 case ou au moins 2, jamais 1. Ensuite `decoupe` taille les bords du plateau (coins, encoches, trous), jamais contre un tableau.
- Sens du sable (`fl` : b, t, l, r) : le sable d'un tableau peut tomber, monter ou couler sur un côté. Un tableau en bas du plateau *doit* monter, sinon on ne peut
  pas l'atteindre une fois à moitié vide. Le moteur de sable (`formePic`, `spread`, `gravity`, `zones`) marche pour toute forme et tout sens ; `construct` a le même modèle en plus grossier.
- `peutBoire` : tout bloc doit pouvoir, seul sur le plateau, atteindre le fond d'un tableau ; sinon il perd des cases. Sans ça, une barre de 3 au-dessus d'un tableau
  central ne servait à rien et presque aucun niveau n'était faisable. Même contrôle pour les flèches et les ficelles.
- Courbe de difficulté (`LVR`, `pentoP`, `emptyF`) : blocs de 5 cases à partir du 51, formes miroir dès le 31, remplissage qui monte. Chaque disposition a 120 essais
  (`RELAX` allège peu à peu), puis on passe à la suivante. `gen0x` refuse les niveaux « faibles » au-delà du 50.
  Les niveaux du jour gardent un réglage moyen (`LVR` = 120).
- Parties d'essai (`PARTIES`, `construct(…, 1)`) : avant d'accepter un niveau, le générateur le joue 4 fois au hasard et jette ceux qui se coincent une seule fois.
  Avant, 15 niveaux sur 85 coinçaient le robot dans le vrai moteur. Environ 4 % des essais passent ; compter 2 s par niveau hors table sur ordinateur, plus sur téléphone.
- Voir la variété d'un coup d'œil : `node jeux/tests/outils/sable-chill-planche.js 200-217 planche.png`.
- Un niveau difficile (flamme) tous les 10 niveaux (`BOSS`) : dessin plus grand, plateau plus serré, plus de blocs spéciaux. Le réussir
  (4 ★ minimum, une seule fois par niveau) donne 1 crédit de création (`sc2-cred`, `sc2-boss`) ; importer une image en coûte 1.
- `sc2-ver` : quand la courbe change, mettre une nouvelle valeur pour remettre la progression des niveaux à zéro une fois (le calendrier et les niveaux créés sont gardés).
- Couleurs : les petits dessins (abeille, soleil, herbe…) gardent leurs couleurs naturelles (`variant` ne fait que retourner l'image). Les palettes pastel des motifs
  abstraits sont dans `PAL` de `tools/build-sable-motifs.py`.
- Arc-en-ciel : ce n'est plus un bloc du générateur (supprimé du niveau 181) mais un bonus du joueur. Chaque niveau difficile réussi (≥ 4 ★,
  une fois par niveau) donne 1 création (`sc2-cred`) et 1 arc-en-ciel (`sc2-rb`). Le bouton à côté du compteur de bonus pose un bloc joker
  d'une case sur une case libre (`placeRb`, capacité = sable de départ / nombre de blocs). Aucune étoile perdue ; rendu si on recommence le niveau
  sans l'avoir fini ; désactivé en mode infini. Les anciens niveaux avec un bloc arc-en-ciel du générateur n'existent plus (le bloc `glu` reste dans le moteur).
- Niveaux « faibles » (sans garantie de finir) : plus d'essai en dernier recours. Après 360 essais ratés, `RELAX` passe à 3 et le générateur
  ne pose plus aucun bloc spécial (`SPc` renvoie faux), ce qui rend la solvabilité bien plus facile à trouver. Vécu : le niveau 175 (interne 174)
  se rabattait sur un niveau faible avec cadenas, clé et blocs mystère. Mesure : 0 niveau faible sur 47 niveaux entre 52 et 419.
- Tableaux détaillés (`jeux/sable-tableaux.js` + `jeux/img/sable/*.webp`, fabriqués par `tools/build-sable-tableaux.py`) : l'image affichée garde
  toutes ses nuances, mais chaque grain appartient à une « famille » (5 au plus), et c'est elle que le bloc aspire. La carte des familles
  est volontairement simple (grosses zones) : trop fine, le générateur ne trouve plus de niveau faisable. 65 images. Ajouter une image : `docs/images-flux.md`,
  puis relancer le script avec les nouvelles seulement (les anciennes sont gardées). Sur ces niveaux le sable est plus fin (`GS` = 32 grains par case au lieu de 14 ; `GK` = facteur sur le nombre de grains),
  et `gs` contient la vraie couleur de chaque grain (≥ `HI`) au lieu d'un numéro de nuance. Image introuvable : couleurs unies.
- Motifs calculés (`jeux/sable-motifs.js` + `jeux/img/sable/m*.webp`, fabriqués par `tools/build-sable-motifs.py`, sans génération d'image) : 41 motifs, avec relief
  et filets dorés. Les 28 du 28/12/2026 sont des scènes et des semis (villes, nuages, papillons, cristaux, feuillages, bulles, patchwork, vitraux, cœurs, dunes) ; il ne
  reste que quelques ronds et une seule spirale (`GARDES`). Ajouter ou changer un motif ou une image décale les suivants : refaire la table `SAUT`.
- Tuyau (`pipeSpots`, `releasePipe`, `drawPipe`) : une bouche dessinée dans la marge, à gauche ou à droite, à n'importe quelle hauteur ; elle ne
  prend aucune case. Elle montre la couleur du prochain bloc et le nombre restant. Le bloc sort dès que sa place contre le bord est libre et
  qu'il pourra bouger ensuite. Le générateur exige que cette place soit libre au départ (vécu : niveau 241, bouche condamnée par une ficelle).
- Blocs bicolores : si plus aucun bloc ne peut atteindre sa couleur, où qu'il aille, sauf un bicolore qui la veut en deuxième, il inverse son ordre
  tout seul (`swapSeq`). Vécu : niveaux 115 et 301, coincés avec 10 % de sable.
- Table des tirages (`SAUT`) : le bon essai de chaque niveau de 1 à 380, écrit dans la page, donc niveaux et vignettes calculés du premier coup.
  Au-delà, le téléphone cherche (en arrière-plan). Refaite à chaque changement du générateur : `SAUTS=1 ESSAIS=5 node jeux/tests/outils/sable-chill-robot.js 21,22…`
  joue les niveaux dans le vrai moteur et propose un autre tirage pour ceux qu'il ne finit pas (4 processus en parallèle, environ 25 min en tout).
- Drapeau « niveau bloqué » (`#sg`, `autreVersion`) : deux tapes et le niveau est remplacé par une autre version (même dessin, autres blocs), sans perte
  d'étoile. Les versions sont les essais 1000+, 2000+… ; le choix est gardé dans `sable-gen`, donc oublié si le générateur change. Rien n'est envoyé :
  le signalement reste dans le téléphone. Grâce à lui, plus besoin de rejouer tous les niveaux au robot à chaque réglage : quelques dizaines suffisent.
- **Niveaux changés = à refaire** (demandé le 23/12/2026) : un niveau dont le contenu change ne doit plus être marqué terminé. À chaque changement du générateur
  ou des images : comparer avant / après avec `jeux/tests/outils/sable-chill-generateur.js`, décrire les niveaux identiques dans `PAREIL`, mettre l'ancienne valeur de `REFAIRE` dans
  `AVANT` et lui en donner une nouvelle. Au premier lancement, les autres perdent coche et étoiles (`oublier`) ; ce qui était ouvert le reste (`sc2-ouvert`), l'accueil affiche
  « N à refaire ». Le calendrier n'est pas touché, et un niveau difficile refait ne redonne pas de création ni d'arc-en-ciel. Le drapeau fait pareil.
  Le même outil avec l'option `sans` refait la table `SAUT` en quelques minutes ; le robot ne joue ensuite qu'un échantillon.
- Fin de niveau bloquée : si les derniers grains sont hors de portée des blocs restants (ex. un L de 3 cases de haut ne passe pas
  un couloir d'une case), le niveau se termine tout seul, sans pénalité d'étoiles, quand il reste au plus 3 % du sable de départ (au moins 24)
  grains et que rien ne bouge depuis 7 s (anneau doré dès 60 grains restants). Le générateur ne modélise pas la physique du sable, d'où ce filet.
- **Petits dessins refaits en images (29/12/2026, 2.1.0)**, à la demande d'Élise (« les anciens dessins en un peu plus détaillé », avec une planche de décors peints en
  exemple). 83 images dans `TABLEAUX` avec `r:1` : `REFAITS` les range par nom, et `variant` prend l'image à la place du dessin calculé `DR(...)` qui porte
  **exactement** le même nom (niveaux, niveaux 1 à 6, calendrier). Elles ne comptent pas dans `TABS`, donc les tableaux déjà en place n'ont pas bougé. Les dessins `DR`
  restent dans le code : ils donnent la liste et servent si l'image manque dans `TABLEAUX`. Restent calculés : Vitraux jumeaux et Carreau violet (motifs).
- Icône refaite le 29/12/2026 (2.1.1) : un tableau qui s'effrite en sable dans deux blocs, fond violet nuit pour aller avec le hub (l'ancienne était « trop blanche, simpliste »).
  Fabriquée par `tools/build-sable-icone.js`. Pas de sablier : c'est l'icône du Sable de Minuit.
- Bord des tableaux : argent discret (`TH.bord`, un dégradé par thème). Le doré a été retiré le 29/12/2026 à la demande d'Élise (« ça dénote ») : ne pas le remettre.
- Dessins qui arrivent plus tard : `CANDY` (6 bonbons) dès le 151, `SPACE` (6 dessins d'espace) dès le 201, ajoutés au sac des petits dessins (`DP150`, `DP200`).
  Pour en ajouter : `DR(nom,[5 couleurs],(X,Y,x,y)=>indice)` dans la liste, avant `DPOOL`, puis son image (`["fichier","Nom",5,1]` dans `liste.json`, voir `docs/images-flux.md`).
- Les blocs ont une bouille (endormis tant qu'on ne les a pas touchés, repus, ennuyés…).
- Génération des niveaux dans un Worker, avec une file (le niveau ouvert passe devant les vignettes), un cache dans le
  `localStorage` (`sable-gen`, effacé tout seul quand le générateur change) et la préparation à l'avance du niveau
  suivant, du jour et du lendemain.
- Progression en `localStorage`.

## Images par seconde (23/12/2026)
1.3.1 : dessin limité à 60 images/s, 30 avec « Économie d'énergie » (bas de l'accueil, réglage commun aux jeux, `Jeu.cadence()`). Seul `draw()` est limité :
`update()` aspire le sable à chaque image, le limiter ralentirait l'aspiration.
