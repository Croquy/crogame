# La Bille de Minuit (prototype)

Page : `jeux/bille-de-minuit.html` (affichage, gestes, sauvegarde) · physique, pièces et tuto : `jeux/bille-de-minuit.js` (sans DOM, testé par Node) · appli : `jeux/bille-de-minuit.webmanifest`.
Lancé le 26/12/2026. Idée de l'utilisatrice : un tableau à trous où on pose rampes, tiges et dominos pour faire descendre une bille en métal. Les circuits à compléter servent de tuto, puis atelier libre, et on peut revoir les circuits déjà faits.

## Le jeu
- **Apprendre** : 5 circuits où il manque des pièces (rampe, tige, dominos, trampoline, puis tout ensemble avec une cloche). Les pièces en place sont violettes et vissées. Bouton Indice. Rien n'est verrouillé.
- **Atelier libre** : petit tableau (10 × 14 trous, un écran) ou grand (10 × 28, l'image suit la bille). 10 pièces, plus le seau (toujours là, un seul). Tout s'enregistre à chaque geste.
- **Mes circuits** : circuits du tuto réussis et circuits de l'atelier. On les relance, on passe de l'un à l'autre, on modifie les siens ou on copie ceux du tuto.
- Gagné : au moins une bille dans le seau et toutes les cloches sonnées. Pas de minuteur. Après un raté, des pointillés montrent le trajet.
- Gestes : glisser depuis la palette (ou toucher : la pièce se pose au milieu), glisser pour déplacer, tirer les bouts d'une rampe, glisser hors du tableau pour retirer, glisser le fond pour défiler.

## Physique : toujours le même déroulé
- Matter.js à pas fixe (240 par seconde), pièces triées avant de construire le monde, identifiants remis à zéro, aucun hasard.
- **sin, cos, atan2… sont remplacés pendant la simulation** (`MAISON`, `exact`) : leurs derniers chiffres changent d'un navigateur à l'autre, et ça finissait par changer un rebond (vécu : Node et Chromium).
- **Les dominos ne sont pas des corps libres** : en corps libres ils s'arc-boutaient ou glissaient et la rangée s'arrêtait au 4e. Chacun pivote sur sa base ; Matter gère leurs chocs avec les billes, `dominos()` gère la chute et la transmission au voisin. Limite : un domino qui tombe traverse les pièces fixes.
- Bascule et moulin : masse inverse nulle et remis sur leur axe à chaque pas. Le trampoline renvoie toujours à la même vitesse (`REBOND`).
- La bille part 3 px à droite du trou (`DECALE`) : pile au-dessus d'une tige, elle tombe toujours à droite.
- **Changer un réglage de physique change tous les circuits enregistrés**, ceux de l'utilisatrice compris. Vérifier le tuto (tests) et le lui dire.

## Sauvegarde
`localStorage`, clé `billeDeMinuit` : `tuto` (pièces posées des circuits réussis), `essai` (tentatives en cours), `circuits`. Tout passe par `nettoie()` à la lecture ; une sauvegarde illisible est mise de côté dans `billeDeMinuitSecours`. Son : `billeDeMinuitSon`, coupé par défaut. Aucune vibration.

## Pièges
- Chromium avale parfois le `click` d'un toucher qui suit de près un glisser : « Lancer » ne réagissait pas juste après une pose. Les boutons de construction passent par `appui()` (doigt levé).

## Tests
- `jeux/tests/bille-de-minuit.test.js` (à la publication) : déroulé identique, tuto gagnable et jamais gagné d'avance, dominos, circuits au hasard, sauvegardes.
- `jeux/tests/outils/bille-solutions.js` : positions gagnantes de chaque pièce manquante, à lancer quand on touche au tuto ou à la physique.
- `jeux/tests/outils/bille-robot.js` : joue au doigt dans la vraie page et compare le navigateur à Node ; `ORDI=1` pour le mode ordinateur de Brave.

## Si le prototype plaît
Aimant (proposé, pas fait : risque de bille collée), circuits à compléter en plus, plus grands tableaux, partage d'un circuit. Le nom est provisoire.
