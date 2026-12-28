# Circuit Néon (prototype)

Page : `jeux/circuit-neon.html` (tout le jeu dans un seul fichier, demandé par l'utilisatrice) · appli : `jeux/circuit-neon.webmanifest`.
Lancé le 26/12/2026. Jeu à part de La Bille de Minuit (2D) : ici on dessine un circuit en 3D fait de deux tiges chromées, puis on suit la bille. Le nom est provisoire.

## Le jeu
- Deux façons de construire, au choix en haut de l'écran d'édition, chacune garde son circuit. L'utilisatrice trouve les montagnes russes « trop belles » (26/12/2026) : **ne pas les remplacer**, le créateur vient en plus.
- **Créateur** (pièces, demandé par l'utilisatrice le 26/12/2026) : toucher une pièce de la palette l'ajoute au bout, ou juste après la pièce choisie (toucher le rail pour en choisir une).
  Retourner (gauche/droite, montée/descente), Supprimer, Annuler. 11 pièces : tout droit, gauche, droite, descente, montée, bosse, looping, spirale G et D, tube, booster.
  Circuit ouvert : la bille entre dans le portail rose et ressort au portail violet. Si le bout rejoint le départ, le circuit se ferme tout seul et la bille tourne.
  Des pièces qui se rentrent dedans deviennent rouges (la bille passe quand même).
- **Montagnes russes** (`libre` dans le code) : la première version, points de contrôle d'une `CatmullRomCurve3` fermée. Glisser un point à plat, la flèche règle sa hauteur ; toucher le rail pour ajouter un point ou un booster.
- **Vue** : clic droit, clic molette ou clic gauche dans le vide la tournent, molette zoome, Maj + glisser déplace. Au doigt : un doigt tourne, deux zooment. Pendant que la bille roule, les mêmes gestes
  tournent autour d'elle (la vue se remet derrière après 2,5 s). La molette ou le pincement règle la distance à la bille, gardée d'une fois sur l'autre.
- **Caméra fixe** (bouton pendant que la bille roule, demandé par l'utilisatrice le 26/12/2026) : cadre tout le circuit, sous l'heure en mode horloge, puis ne bouge plus toute seule. On tourne et on zoome
  comme en édition. Le dézoom maximal suit la taille du circuit (`zoomMax()`, `orbite.maxDistance`), et la bille grossit vue de loin. Choix gardé (`circuitNeonFixe`).
- **Mode horloge** : l'heure réelle du téléphone. Un tour = une minute pile, passage au départ au changement de minute, avec « +1 ». La position est calculée d'après l'heure du système
  (`horaire()` : la vitesse naturelle, étirée ou serrée pour faire 60 s), donc aucune dérive, même après une veille. Seulement de grands circuits tirés par le jeu (`hasardLong()`, tour naturel de 48 à 72 s),
  pas ceux du créateur (décidé par l'utilisatrice) ; « Circuit aléatoire » en tire un autre. Les boutons s'effacent après 5 s sans toucher. « Mode édition » rend le circuit d'avant.
  Aux dizaines de minutes (:00, :10…), un autre circuit au hasard se met en place tout seul au passage du départ (demandé par l'utilisatrice le 26/12/2026) : `tourneCircuit()`.
  Un anneau cyan avec son chiffre à :10, :20… :50, éteint et sans chiffre, puis allumé quand la bille passe, jusqu'à la minute suivante (demandé par l'utilisatrice), placé d'après le temps de passage (`placeSecondes10()`) ; le portail de départ fait le :00. Les boosters y sont plus petits et tous roses. L'écran n'est pas gardé allumé : proposé, refusé.
- **Suivi** : si la bille cale, un message le dit, et le retour en édition choisit l'endroit où mettre un booster. Dans un looping, la caméra le regarde de côté.
- **Circuit aléatoire** : remplace le circuit (annulable). Toujours faisable, vérifié par simulation. En pièces : au moins 2 loopings, un tube et une spirale. En montagnes russes : 1 ou 2 loopings.
  L'utilisatrice trouvait que les premiers faisaient tous « une mega boucle » (26/12/2026) : garder des tracés variés.
- Pas de son ni de vibration.

## Horloge TV (`jeux/circuit-neon-tv.html`)
Page à part, l'horloge seule, caméra fixe (demandée par l'utilisatrice le 27/12/2026 : sa première version, une copie du jeu, ramait sur sa télé et était mal centrée).
- **Pas de WebGL ni de Three.js.** `prepare()` projette le circuit à plat depuis l'angle qui remplit le mieux l'écran, `dessine()` le peint une fois dans une image ; ensuite seule une petite toile (bille + traînée) bouge.
- La logique (`Circuit`) est lue dans `circuit-neon.html` au démarrage : une seule source. Changer `horaire`, `piste`, `hasardLong` ou `courbe` là-bas change aussi la TV.
- Démarre sur un des circuits embarqués (`PRETS`), puis en invente d'autres d'avance dans un Worker (au bout de 90 s, repli sur `PRETS`). Nouveau circuit aux dizaines de minutes ; OK de la télécommande, Entrée ou clic : tout de suite.
- Marge de 5 % (télés qui rognent les bords), jamais plus de 1920 px, une image sur deux si la télé peine. N'écrit rien dans `localStorage`.
- Limites : la bille passe toujours devant les rails. Syntaxe prudente (pas de `?.`, `inset`, `clamp()`) pour les vieux navigateurs de télé.
- `?test` donne `window.essai`. Tests : `jeux/tests/circuit-neon-tv.test.js`.

## Pièces (`PIECES`, `assemble()`)
- Chaque pièce donne position ET normale dans son repère, sur une grille (`CASE` 4, `ETAGE` 3) : une boucle peut se refermer exactement. Ajouter une pièce : une ligne dans `PIECES`, une dans `PALETTE`.
- Entrée et sortie à plat, sauf deux pentes ou deux virages identiques à la suite (pas de palier).
- Looping : la normale vise le centre du cercle, donc les tiges ne se tordent pas. Il faut environ 10,2 d'élan en bas : deux descentes ou un booster avant. La bille n'en tombe pas : sans élan, elle redescend.

## Loopings des montagnes russes et circuits au hasard
- Un looping est enregistré comme un booster : `loopings: [[u, rayon]…]`. `tresse()` glisse le cercle dans la courbe et impose la normale vers son centre (pas de torsion). Le toucher le choisit.
- `dessine()` : un tracé à plat d'une famille de `FAMILLES` (enroulé, nœud, pétales, balade), puis spirales (grands circuits), loopings au creux des descentes, collines ; les rails qui se croisent sont écartés en
  hauteur, `valable()` vérifie. `GENRES` règle les tailles (`petit` : montagnes russes, `grand` : horloge, 3 loopings au moins et une spirale).
- Dans un looping au hasard, la bille passe toujours assez vite pour coller au rail toute seule (v² > gravité × rayon) ; en horloge le rythme est de 0,83 à 1,13 fois le naturel, donc elle n'a pas l'air de flotter.
- Un grand circuit se trouve en 0,1 à 2 s sur ordinateur : un ouvrier (`Worker`) en prépare un d'avance. C'est pour lui que `Circuit.courbe` refait la courbe de Three.js.
- `PREMIERES` : le circuit de départ, celui que l'utilisatrice a aimé. Ne pas le changer.

## Physique (bloc `<script id="logique">`, sans DOM ni Three.js, lu tel quel par les tests)
- La bille est **collée à la courbe** : une seule dimension, la distance parcourue. Pente, frottements, boosters. Elle ne peut pas dérailler, même trop vite dans un virage.
- Gravité × 5/7 (boule pleine qui roule). Pas fixe de 1/240 s. Le booster pousse toujours vers l'avant, sur ± `ZONE`.
- Repère du rail : la normale suit la courbe avec un rappel vers le haut, penchée dans les virages. Pas de repère de Frenet (il se retourne). Un looping dessiné point par point
  se tord : utiliser le bouton Looping.
- Boosters enregistrés en `u` (numéro du segment + fraction), pas en distance : ils restent à leur place quand on modifie le circuit.

## Rendu
- Three.js 0.188.0 par CDN (importmap, version figée). `sw.js` le garde en cache, donc le jeu marche hors connexion **après une première ouverture en ligne**. Changer de version : importmap, et le robot.
- Métal à 0.9 : sans carte d'environnement il sort noir. Elle est fabriquée au démarrage (nébuleuse + panneaux de néon invisibles en jeu).
- Bloom à seuil 0.95 : seules les couleurs plus fortes que le blanc (`couleur(hex, force > 1)`) brillent. Une lumière de bille trop forte transforme les tiges en tache blanche.
- Netteté : descend d'un cran toute seule si plus de la moitié des images dépassent 24 ms. Bloom à demi-taille sur écran tactile et en économie d'énergie.
- La traînée se pose tous les 0,2 le long du rail, pas une fois par image (sinon elle fait des angles à 30 images/s).

## Pièges
- L'horloge peut tourner des heures : tout ce que `construit()` crée doit être libéré ou partagé (un disque par booster fuyait, corrigé en 0.6.0). Le robot compte les géométries.
- `pwa.js` pose le zoom du mode ordinateur au `DOMContentLoaded`, donc **après** le module : la page se recale à ce moment-là.
- Téléphone à l'horizontale : `pwa.js` le prend pour le mode ordinateur et grossit tout. L'appli installée est donc bloquée en portrait, comme les autres jeux.
- Les écouteurs du doigt sont posés avant `OrbitControls`, pour pouvoir le couper quand on attrape un point.

- **« Le navigateur refuse la 3D » (vécu le 26/12/2026, PC de l'utilisatrice)** : pas un bug du jeu, get.webgl.org ne marchait pas non plus, accélération pourtant cochée, mais le jeu marchait en navigation privée (Brave) : extension soupçonnée, pas prouvée. Le jeu fait
  trois essais (`high-performance`, `default`, `low-power`), puis `echecWebGL()` dit quoi faire et recopie le message du navigateur. Une image perdue en cours de jeu a aussi son écran.

- Au doigt, le clic qui suit l'ouverture des Réglages tombait sur le voile et les refermait : le voile écoute `pointerdown`.

## Sauvegarde
`localStorage` : `circuitNeonPieces` (`{ pieces: ['droite', 'looping'…] }`), `circuitNeon` (montagnes russes : `{ points: [[x, y, z]…], boosters: [u…], loopings: [[u, rayon]…] }`, sans `loopings` avant la 0.5.0), `circuitNeonHorloge` (le grand circuit), `circuitNeonGenre` (`pieces`, `libre` ou `horloge`), `circuitNeonAvant` (genre à rendre en quittant l'horloge), `circuitNeonZoom`, `circuitNeonFixe`. Relues par
`nettoiePieces()` et `nettoie()`. Ne jamais renommer une pièce : son nom est dans les sauvegardes.

## Fichier seul
`node tools/fichier-seul.js jeux/circuit-neon.html sortie.html` : la même chose, à ouvrir d'un double-clic (connexion nécessaire pour Three.js).

## Tests
- `jeux/tests/circuit-neon.test.js` (à la publication) : pente, boosters, 40 circuits au hasard, repère, ajout et retrait de points, sauvegardes, horaire d'un tour, loopings, familles de tracés, grands circuits.
- `jeux/tests/outils/circuit-neon-robot.js` : joue au doigt et à la souris dans la vraie page (`MODE=tel`, `ordi`, `pc` ; `GENRE=pieces`, `libre` ou `horloge`).
