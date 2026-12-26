# Tuto : faire un jeu 3D réaliste, à la première personne, dans le navigateur

Écrit le 26/12/2026, après la première pièce du Hub dort (`docs/le-hub-dort.md`).
Exemple complet : `jeux/le-hub-dort.html`, `jeux/le-hub-dort/`, `tools/le-hub-dort-blender/`.

La méthode de travail (étapes 1, 6 et 7) doit beaucoup à la recette **Zombie Siege Game** d'AgentPlugins
(licence MIT, <https://agentplugins.pro/skills/zombie-siege-game/>), reformulée ici et adaptée.

## En une phrase
On n'écrit pas un moteur : **Blender fabrique la pièce et calcule la lumière à l'avance, le navigateur n'a plus qu'à l'afficher**,
et un robot vérifie que le jeu se finit avant qu'un humain y touche.

## Les outils (tous gratuits)
| Outil | Rôle |
|---|---|
| Three.js | affiche la 3D dans le navigateur |
| Blender, piloté par des scripts Python | construit la pièce et calcule la lumière |
| Poly Haven (CC0) | photos de matières, objets 3D, ciels |
| Playwright + Chrome | captures, tests, robot joueur |
| GitHub Pages | héberge le jeu, avec un lien |

Licences : ne prendre que ce dont on a lu la licence. CC0 de préférence. Tout noter dans un fichier (`LICENCES.md`),
au moment où on le prend. Les packs « gratuits » d'une boutique ne sont pas forcément autorisés sur le web.

## 1. Décrire le jeu avant de coder
- Une page : le lieu, l'heure, la lumière, ce qu'on fait en boucle, comment ça finit.
- Chaque phrase doit pouvoir **se vérifier** (une capture, une action, un test). « Belle ambiance » ne se vérifie pas ;
  « le soleil entre par la fenêtre et touche l'établi » si.
- Des références d'image (« comme ce jeu-là ») et des contre-exemples (« pas comme celui-là »). Ça évite des allers-retours.

## 2. Faire UN coin au niveau final, avant tout le reste
4 mètres sur 4, une fenêtre, un meuble, quelques objets. Si ce coin n'est pas beau, un bâtiment entier ne le sera pas.
C'est la leçon la plus chère du projet : un premier essai « jouable » fait de formes simples codées à la main, avec la
lumière calculée en direct, a été jugé ni joli ni fluide. On l'a refait avec les étapes 3 et 4.

## 3. Construire la pièce dans Blender, par script
- Un script construit murs, meubles, tiroirs (`build.py`). Relançable à volonté, donc facile à corriger.
- Arrondir légèrement les arêtes (biseau) : une arête parfaitement vive fait « jouet ».
- Matières à partir de vraies photos, avec usure, taches et poussière mélangées par calcul (`nodes.py`).
  Des aplats de couleur lisses font « plastique ».
- Les objets : modèles Poly Haven (`fetch.py` les télécharge).
- Choisir la palette tôt (ici : aucun orange, rouille en bruns sombres).

## 4. Calculer la lumière à l'avance (le secret du réalisme)
La lumière qui rebondit sur les murs coûte trop cher en direct. Blender la calcule une fois et on la range dans des
images (les « lightmaps »).
- Cuire à part la part du **ciel** et les rebonds du **soleil** (`lbake.py`), puis **débruiter** (`lmout.py`).
- Pour les petits objets : la lumière est stockée par point du modèle, pas en image.
- Un objet qui bouge (tiroir, objet rangé) a **deux éclairages** : un par position.
- Un panorama de la pièce (`pano.py`) sert aux reflets sur le métal et le verre.
- En jeu, il reste **un seul soleil en direct**, et son ombre n'est redessinée que quand quelque chose bouge.
- Une petite retouche dans la matière fait réagir le relief à la lumière cuite (`materials.js`).
- Ensuite seulement : rayons de soleil, halo, correction des couleurs (`post.js`).

## 5. Le jeu lui-même
- Caméra à hauteur d'yeux, souris capturée, marche avec collisions, un point de visée, **une seule touche d'action**.
- La liste des objets, des textes et des recettes dans **un fichier de données** à part (`items.js`) : on change le
  contenu sans toucher au moteur.
- La boucle doit donner un sens aux gestes : trouver, ranger, fabriquer, voir le résultat.
  La place d'un objet n'est jamais l'endroit où on l'a trouvé.
- Ne pas annoncer le contenu d'un tiroir avant de l'ouvrir.
- Écran épuré. Tout le reste dans un menu : qualité, son, touches modifiables (et affichées selon le vrai clavier,
  AZERTY compris), images par seconde, diagnostic, version.
- Sauvegarde dans le navigateur, et penser aux vieilles sauvegardes à chaque mise à jour.
- Son : de vrais enregistrements libres. Un bruit fabriqué en boucle sonne « vieille télé ». Coupé par défaut.

## 6. Vérifier avant de montrer
- **Vues fixes** : toujours les mêmes points de vue en capture, avant et après chaque changement, côte à côte.
  Regarder les images d'un œil sévère et noter les trois pires défauts de chacune.
- **Robot joueur** : il joue toute la partie avec de vraies touches, jusqu'à la fin (`jeux/tests/outils/hub-dort-robot.mjs`).
- **Petits tests** à chaque publication : textes présents, recettes faisables, fichiers là (`jeux/tests/le-hub-dort.test.js`).
- **Vitesse** : mesurer sur une machine au repos. Un Chrome sans écran peut donner des chiffres faux.

## 7. Montrer à un humain
Les captures ne disent ni si c'est amusant, ni si le son agace, ni si ça tourne sur son PC. Donner le lien, poser deux
ou trois questions précises, corriger, recommencer. Regrouper les retours dans une version complète.

## Pièges vécus
| Symptôme | Cause et remède |
|---|---|
| Écran blanc 0,2 s après le début, sur un PC puissant sous Windows | Une poussière en points dont le shader de sommets lisait l'ombre. Pas de `GL_POINTS` ni d'ombre lue dans un shader de sommets. Alléger les images n'avait rien changé. |
| Impossible de savoir ce qui plante chez quelqu'un | Un mode « essai guidé » qui allume les éléments un par un et note le coupable (`essai.js`). |
| Images trop lourdes en mémoire | Plusieurs niveaux de détail, réduits au chargement ; « prudent » par défaut. |
| Exactement 30 images par seconde | Souvent une limite volontaire (économie d'énergie), pas de la lenteur. |
| Des objets déjà « à leur place » après une mise à jour | Une vieille sauvegarde. Tester une partie neuve **et** une partie commencée avec la version d'avant. |
| Écran noir ou tout blanc après un effet | Un calcul qui donne un nombre impossible, que le halo étale sur toute l'image. |

## Démarrer un nouveau jeu avec Claude
> Lis `docs/tuto-jeu-3d-navigateur.md`. Je veux un jeu : [lieu, lumière, ce qu'on fait, comment ça finit].
> Références : […]. Pas comme : […]. Commence par un seul coin au niveau final et montre-le-moi avant d'aller plus loin.

## Ce que ce tuto ne couvre pas
- Jouer au téléphone (le Hub dort est pour ordinateur).
- Un grand bâtiment à plusieurs pièces : pas encore essayé.
- Les scripts Blender du Hub dort sont faits pour cette pièce-là : ils servent d'exemple, pas de logiciel prêt à l'emploi.
  Ordre de passage et détails : `docs/le-hub-dort.md`.
