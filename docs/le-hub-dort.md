# Le Hub dort (prototype)

Page : `jeux/le-hub-dort.html` · code, images et lumière : `jeux/le-hub-dort/` · scripts Blender : `tools/le-hub-dort-blender/` · appli : `jeux/le-hub-dort.webmanifest`.
Lancé le 26/12/2026. Un bâtiment abandonné, réaliste, à fouiller et à réparer pièce par pièce, à la première personne. Depuis la 0.5.0 : l'atelier (pièce centrale) et la réserve (dans le noir), reliés par un sas.

**Sur ordinateur seulement** (clavier et souris). Au téléphone, la page le dit et ne télécharge rien.

## Le jeu
- Boucle (demandée par l'utilisateur) : fouiller, **ranger** outils et objets à leur place, **fabriquer des outils** à l'établi, **démonter** meubles et débris, **donner le matériel** à la boîte à disjoncteurs de la pièce, lancer la réparation d'un clic, dormir (le lit est dans l'atelier), découvrir la pièce remise en état. Pas de jet d'eau.
- Atelier : 10 tiroirs, 35 choses à trouver (9 outils, 10 objets, 11 matériaux, 5 papiers). Réserve : 10 tiroirs et portes, 10 choses à trouver (7 matériaux, 3 papiers), 12 choses à démonter. Objets et recettes dans `items.js`, pièces, besoins et choses démontables dans `pieces.js`.
- Ranger : une silhouette claire attend chaque chose (panneau au mur, dessus de l'établi, tiroirs étiquetés). E quand on l'a dans le sac. Un tiroir n'accepte rien tant qu'il contient encore ce qu'on n'a pas ramassé. Rien de punitif.
- Un outil **rangé** sert aux fabrications de l'établi : le pied-de-biche (caisses, meubles, fûts) et la grande pince (machines à câbles). Les chaises, la télé, la poubelle et les gravats se démontent à la main. On maintient la touche, l'objet tombe en vrais morceaux.
- **Rien ne peut bloquer la partie** : un test joue 3 000 parties dans un ordre au hasard et vérifie qu'on peut toujours tout réparer. Le refaire passer dès qu'un besoin, une recette ou une trouvaille change.
- Stock = trouvé + démonté − donné aux boîtiers − dépensé à l'établi, toujours recalculé. Sauvegarde `hub-coin-suite` : `range`, `fab`, `donne`, `demonte`, `lance`/`neuf` (atelier), `reserve` {lance, neuf}. Avant la 0.5.0, l'établi fabriquait quatre lots pour la pièce : ils comptent comme donnés (`ANCIENS`).
- À la réparation, ce qui n'a pas été trouvé arrive dans le sac : on peut finir de ranger dans la pièce neuve.
- Les tiroirs disent seulement « Ouvrir », jamais ce qu'ils contiennent.
- Écran épuré : point de visée, bulle d'action, petits logos du sac et de la lampe, bouton Menu. L'objectif ne s'affiche que quelques secondes quand il change, et quand le sac est ouvert.
- **Menu** (bouton ou Échap) : qualité, détail des images, son, images par seconde (masquées par défaut), économie d'énergie, diagnostic, recharger, recommencer, retour aux jeux (choix de l'utilisateur : pas de bouton maison à l'écran dans ce jeu), touches modifiables, version.
- Touches stockées par position (`KeyW`…), affichées selon le vrai clavier (AZERTY compris). Aucun raccourci pour les réglages.
- Notes en écriture manuscrite : deux mains, M et G (dernier champ dans `items.js`).
- **L'utilisateur découvre l'histoire en jouant** : ne jamais lui citer les papiers, leurs cachettes ni l'histoire. L'histoire vient d'ILUSINE ; ne pas trancher pourquoi le Hub s'est endormi ni ce qu'il y avait avant.
- Style : réaliste, usé, soleil franc. Pas d'orange, pas de néon, pas de look jouet.

## Technique
- **Une seule pièce en mémoire à la fois**, plus le sas (`data/sas/`), toujours chargé : il garde aussi les modèles des choses que le sac doit savoir montrer partout. On entre dans le sas, la porte se referme, l'autre pièce remplace la première, l'autre porte s'ouvre. Les fichiers de la pièce voisine sont téléchargés d'avance pendant qu'on joue.
- **Ajouter une pièce** : une entrée dans `PIECES` (dossiers, limites, blocs, boîtier, besoins, démontables), ses données dans `data/<pièce>/` et `data/<pièce>/neuf/`, une porte dans `PORTES`. Aujourd'hui un seul sas entre deux pièces : `AUTRE`, `SAS` et `zones()` sont à généraliser pour la troisième.
- La réserve n'a pas de soleil : lampe torche avec ombres et une petite lumière de rebond là où elle frappe (`rebond`). Allumer ou éteindre une lumière change les matières : c'est préparé dans le sas, jamais pendant le jeu.
- **Ombre des choses démontables** : la lumière du décor est calculée sans elles, elles n'ont que leur propre lumière. Rien ne reste donc au sol quand elles disparaissent.
- Réserve et sas dans Blender : `r_build.py`, `r_uv.py`, `r_notes.py`, puis `r_bake.py tex`, `r_noir.py`, `r_bake.py lum`, `r_export.py tex`. Vérifier le **sens des faces** avant de cuire : un mur à l'envers sort noir et invisible dans le jeu.
- Test : `hub-dort-robot.mjs` joue la partie entière avec de vraies touches (deux pièces, sas, démontage, deux réparations, nuit).
- Three.js 0.188. Rebonds de lumière calculés d'avance dans Blender ; un seul soleil en direct, dont l'ombre n'est redessinée que si quelque chose bouge.
- `game.js` (jeu), `materials.js` (matières et lumière cuite), `post.js` (rayons, halo, couleurs), `diag.js` (niveaux d'image, diagnostic), `items.js` (objets, textes, recettes).
- **Deux états de la même pièce** : `data/` (abîmée) et `data/neuf/` (remise en état), chacun avec sa scène et sa lumière. Mêmes meubles et mêmes UV ; images `n_*` pour l'état neuf. `load(neuf)` vide l'un avant de charger l'autre, pendant le noir de la nuit.
- Chaque objet a deux lumières par sommet : à sa place de départ et à sa place rangée (`pose()`).
- Téléchargement : environ 55 Mo, puis environ 42 Mo pendant la nuit. Images redimensionnées au chargement selon le niveau : minimal, prudent (par défaut, environ 370 Mo de mémoire vidéo), fin (environ 900 Mo).
- **Son** (`son.js`, coupé par défaut, réglage dans le menu) : uniquement des enregistrements CC0 (`son/*.ogg`, 0,9 Mo, chargés si le son est allumé). Un lit de vent de 70 s raccordé en fondu, et des bruits isolés (oiseaux, gouttes, craquements) à délais irréguliers. Ne pas revenir au bruit généré en boucle : « vieille télé qui coupe » (retour du 26/12/2026). Préparation : `tools/le-hub-dort-blender/sons.py`. Aucune vibration.
- **Sac** (`sac.js`) : vraie scène 3D à part, dessinée à la place de la pièce : toile dépliée, vrais objets à leur emplacement fixe (`PLACES`), matériel en tas avec un nombre, objet survolé soulevé et entouré, clic pour lire une note. Un nouvel objet a besoin d'une ligne dans `PLACES`. Toile et sac : `sac.py`, `data/sac.bin`. Si un jour il y a trop d'objets : grille classique (choix de l'utilisateur).

## Pièges
- **Écran blanc (vécu le 26/12/2026, RTX 3060 Ti, Chrome, Direct3D 11)** : le navigateur perd l'image 0,2 s après la première image, réussie. Alléger les images (900 à 370 Mo) n'a pas suffi : ce n'était pas la mémoire. L'essai guidé, lancé sur ce PC, a désigné la poussière : des GL_POINTS dont le shader de sommets lisait la carte d'ombre. Refaite en 0.1.2 avec des carrés simples et l'ombre lue dans le shader de couleur, comme les rayons, qui passaient. Ne pas remettre de GL_POINTS ni de lecture d'ombre dans un shader de sommets. En cas de nouvelle perte en jeu, la poussière reste éteinte au lancement suivant.
- **Essai guidé** : `le-hub-dort.html?essai` (`essai.js`) allume les éléments un par un et note celui qui fait tout perdre ; il reste éteint ensuite (`hub-coin-sans`). Le relancer efface la liste.
- Les `.blend` (85 Mo) ne sont pas dans le dépôt. Les scripts sont là pour référence. Ordre : `fetch`, `build`, `fix`, `btex`, `bake1*` (images abîmées), `bake_neuf` (images neuves), `prep2`, `scene2` (écrit `scene_a` et `scene_b`), puis pour `SC=a` et `SC=b` : `lbake` (A, B, rest), `pano`, `lmout`, `export`, et enfin `vitre`, `final tex`.

## Sauvegarde
**Emporter ma partie** (`partie.js`, dans le menu) : donne un code à coller à une autre adresse du jeu, pour y retrouver sa partie. Un code abîmé est refusé, et la partie en cours n'est pas touchée.
`localStorage` : `hub-coin-1` (tout ce qui a été ramassé), `hub-coin-suite` (rangé, fabriqué, réparation lancée, pièce neuve), `hub-coin-touches`, `hubDortQualite`, `hubDortFps`, `hub-coin-image` (niveau d'image), `hub-coin-essai` (repère de plantage), `hub-coin-sans` et `hub-coin-suivi` (essai guidé), `hubDortSon`.

## Licences
Objets et matières : Poly Haven, CC0. Three.js : MIT. Liste complète dans `jeux/le-hub-dort/LICENCES.md`.

## Tests
- `jeux/tests/le-hub-dort.test.js` (à la publication) : textes, recettes faisables, places identiques dans les deux pièces, fichiers présents.
- `jeux/tests/outils/hub-dort-robot.mjs` : joue toute la boucle avec de vraies touches, jusqu'au réveil (environ 6 minutes). `hub-dort-perte.mjs` : simule la perte d'image. `hub-dort-essai.mjs` : vérifie l'essai guidé. Tous demandent un serveur local à la racine du dépôt, port 8124 (`python3 -m http.server 8124`).
