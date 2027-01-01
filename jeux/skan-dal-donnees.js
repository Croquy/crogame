// SKÅN-DAL : toutes les données (étages, objets, salles, améliorations). Aucun calcul ici, voir skan-dal.js. Fiche : docs/skan-dal.md.
(function () {
  const O = 1;
  const D = {
    depart: { pas: 3, sac: [2, 2] },
    // Pas rendus en arrivant à un étage plus bas : 0, comme dans le document d'Élise. À monter si le jeu est trop long (voir la fiche, Équilibrage).
    escalator: 0,
    etages: [
      { nom: 'Le Showroom', fond: 'showroom', biome: 'showroom', n: 4, piege: 0, cafe: .15, objets: ['krayon', 'klealen', 'mugg', 'tapis', 'lattabl'] },
      { nom: 'Cuisine et Salle de Bain', fond: 'cuisine', biome: 'cuisine', n: 4, piege: .05, cafe: .15, objets: ['passwar', 'spatul', 'poubel', 'rideau_douch', 'evier_inox', 'boit_vis'] },
      { nom: 'Zone Enfants', fond: 'enfants', biome: 'enfants', n: 5, piege: .15, cafe: .15, objets: ['boulet', 'rekin', 'lamp_champignon', 'kofr_joue', 'lit_bebe', 'plant_plastik'] },
      { nom: 'Bureau et Rangement', fond: 'bureau', biome: 'bureau', n: 5, piege: .20, cafe: .10, objets: ['notiss', 'fauteuil_roulant', 'etager', 'buro_angle', 'armoir_kazie', 'radio_magasin'] },
      { nom: 'L\'Entrepôt Géant', fond: 'entrepot', biome: 'entrepot', n: 6, piege: .25, cafe: .10, objets: ['palet_bois', 'frigo', 'kanape_lit', 'kuisin_kit', 'boit_vis'] },
      { nom: 'Les Caisses', fond: 'caisses', biome: 'caisses', n: 6, piege: .25, cafe: .05, objets: ['panier_rouge', 'barre_suivant', 'hot_dog', 'caisse_enreg'] }
    ],
    ecart: .12,            // chaque exemplaire vaut son prix à 12 % près, et jamais le même prix qu'un autre (S.tarifer)
    partObjets: .7,        // part des salles ordinaires qui contiennent un objet (environ 60 % de toutes les salles)
    panneau: { part: .2, max: 3 },   // part des salles neuves avec un panneau vers l'escalator, et jamais plus de 3 d'affilée sans : environ une sur trois
    fusion: .5,            // fusion de deux objets identiques : le prix du plus cher + cette part du moins cher
    partDouble: .1,        // chance d'en trouver un deuxième, avant l'Œil de Brocanteur
    qualites: {
      normal: { poids: 60, mult: 1, nom: '', blague: '' },
      expo: { poids: 20, mult: .6, nom: 'Modèle d\'Expo', blague: 'Un enfant a dessiné dessus au feutre indélébile.' },
      incomplet: { poids: 15, mult: .35, gros: .5, nom: 'Vis Manquantes', blague: 'Il manque 3 vis sur 4. Bonne chance.' },
      or: { poids: 5, mult: 2.5, nom: 'Édition Dorée', blague: 'Signée de la main du grand designer Sven Svensson.' }
    },
    // abime = nom et blague de l'état « incomplet » quand l'objet n'a pas de vis ; expo = blague du Modèle d'Expo si le coup de feutre ne lui va pas.
    // gros = multiplicateur pour les objets de 4 cases ou plus : un grand meuble abîmé garde un intérêt malgré la place qu'il prend.
    // q:0 = pas d'étiquette de qualité ; son = bruit quand on le range (jeux/son/skan-dal/) ; sac:1 = image redressée à part pour le cabas (<id>-sac.webp)
    objets: {
      krayon: { nom: 'KRAYON', prix: 3, son: 'bois', forme: [[O]], abime: ['Sans Mine', 'Plus de mine du tout. Techniquement, c\'est un bâton.'], expo: 'Des milliers de clients ont écrit « test » avec.', txt: 'Volé dans un distributeur en carton. Mine déjà cassée.' },
      klealen: { nom: 'KLÉALÈN', prix: 5, son: 'metal', forme: [[O]], abime: ['Angles Arrondis', 'Elle tourne dans le vide. Comme vous.'], expo: 'Elle était attachée au présentoir. Vous avez aussi la chaînette.', txt: 'Morceau de métal tordu. Indispensable pour monter 4000 trucs.' },
      mugg: { nom: 'MUGG', prix: 7, son: 'vaisselle', forme: [[O]], abime: ['Bord Ébréché', 'Il manque un éclat. Quelqu\'un l\'a sans doute avalé.'], txt: 'Tasse blanche avec une anse trop petite pour un doigt humain.' },
      tapis: { nom: 'TAPÏS', prix: 11, son: 'tissu', forme: [[O, O]], sac: 1, abime: ['Troué', 'Il compte maintenant plus de trous que de poils.'], expo: '12 000 paires de chaussures l\'ont essayé avant vous.', txt: 'Tissé à partir de poils de synthétique recyclés.' },
      lattabl: { nom: 'LATTABL', prix: 18, son: 'bois', forme: [[O, O], [O, O]], abime: ['Pied Manquant', 'Elle tient debout, à condition que vous la teniez aussi.'], txt: 'Table basse en carton alvéolé. Ne pas poser de verre plein dessus.' },
      passwar: { nom: 'PASSWÄR', prix: 12, son: 'metal', forme: [[O]], abime: ['Trou de Trop', 'Un gros, au milieu. Même les melons passent.'], expo: 'Un enfant l\'a porté comme casque tout un samedi.', txt: 'Plein de petits trous, mais laisse quand même passer les pâtes.' },
      spatul: { nom: 'SPATÜL', prix: 15, son: 'plastique', forme: [[O], [O]], sac: 1, abime: ['Déjà Fondue', 'Elle a pris la forme de la poêle d\'essai.'], expo: 'A servi d\'épée à deux enfants. L\'un d\'eux a gagné.', txt: 'Fond dès qu\'elle touche une poêle chaude.' },
      poubel: { nom: 'POUBÈL', prix: 24, son: 'metal', forme: [[O, O], [O, O]], abime: ['Sans Fond', 'On jette, ça ressort. Pratique pour relire ses factures.'], expo: 'Des clients s\'en sont servis. Pour de vrai.', txt: 'Corbeille en filet métallique. Tout ce qui est liquide passe à travers.' },
      rideau_douch: { nom: 'RIDEAU-DOUCH', prix: 28, son: 'tissu', forme: [[O], [O], [O]], sac: 1, abime: ['Anneaux Perdus', 'Il en reste deux sur douze. Il pend comme un reproche.'], expo: 'Trois enfants se sont cachés derrière. On en a retrouvé deux.', txt: 'Colle aux mollets dès que vous allumez l\'eau chaude.' },
      evier_inox: { nom: 'ÉVIÉR-INØX', prix: 38, son: 'metal', forme: [[O, 0], [O, O]], abime: ['Sans Bonde', 'Il se vide plus vite qu\'il ne se remplit.'], expo: 'Quelqu\'un s\'est lavé les mains dedans. Sans eau, sans regret.', txt: 'Fait un bruit de gong assourdissant à chaque goutte d\'eau.' },
      boulet: { nom: 'BOULÈT', prix: 13, son: 'manger', forme: [[O]], q: 0, effet: { type: 'manger', val: 2, label: 'Manger (+2 Pas)' }, txt: 'Boulette de viande tiède à la sauce mystère. Consommable.' },
      rekin: { nom: 'REKÏN', prix: 42, son: 'tissu', forme: [[O, O, O]], sac: 1, abime: ['Décousu', 'Il perd sa mousse par l\'aileron. Ça explique son moral.'], expo: 'Câliné par 4 000 enfants. Il colle un peu.', txt: 'Peluche de squale dépressif. Star des réseaux sociaux.' },
      lamp_champignon: { nom: 'LÄMP-BIZAR', prix: 52, son: 'vaisselle', forme: [[0, O, 0], [O, O, O]], abime: ['Sans Fil', '« Sans fil », dit l\'étiquette. Il a été arraché.'], expo: 'Un enfant l\'a coiffée d\'une chaussette. Elle est restée.', txt: 'Éclaire uniquement le plafond. Ampoule non fournie.' },
      kofr_joue: { nom: 'KOFR-À-JOUÉ', prix: 48, son: 'bois', forme: [[O, O], [O, O]], txt: 'Couvercle conçu pour pincer les doigts avec précision.' },
      lit_bebe: { nom: 'LÏT-BÉBÉ', prix: 75, son: 'bois', forme: [[O, O, O], [O, O, O]], abime: ['Barreau Manquant', 'Il en reste 71. Bébé a déjà trouvé le passage.'], txt: '72 barreaux à visser un par un à la main.' },
      notiss: { nom: 'NOTISS', prix: 45, son: 'papier', forme: [[O], [O]], abime: ['Page 7 Manquante', 'C\'est celle où ils ont l\'air heureux.'], expo: 'Un enfant a dessiné des cheveux aux bonshommes.', txt: 'Parchemin sacré montrant deux bonshommes chauves en détresse.' },
      fauteuil_roulant: { nom: 'FAUTEUIL-KUIK', prix: 68, son: 'metal', forme: [[O, O], [O, O]], abime: ['Roulette Perdue', 'Il ne tourne plus qu\'à gauche.'], expo: 'A fini troisième de la course de chaises du samedi.', txt: 'Grince à chaque mouvement. Les roulettes bloquent sur le parquet.' },
      etager: { nom: 'ÉTAGÈR', prix: 85, son: 'bois', forme: [[O, O, O, O]], sac: 1, abime: ['Sans Taquets', 'Sans eux, c\'est juste une planche. Avec, aussi.'], txt: 'Planche blanche de 2 mètres. Cauchemar des coffres de Twingo.' },
      buro_angle: { nom: 'BÜRO-ANGL', prix: 110, son: 'bois', forme: [[O, 0, 0], [O, 0, 0], [O, O, O]], txt: 'Prend la moitié de la pièce pour poser un ordinateur portable.' },
      armoir_kazie: { nom: 'KAZIÉ-GÉANT', prix: 135, son: 'bois', forme: [[O, O, O], [O, O, O]], txt: '16 cases carrées parfaitement inutiles pour ranger des livres.' },
      palet_bois: { nom: 'PALÈT-BOIS', prix: 95, son: 'bois', forme: [[O, O], [O, O]], abime: ['Planche Manquante', 'Les échardes, elles, sont toutes là.'], expo: 'Personne ne sait pourquoi elle était exposée.', txt: 'Livrée avec 45 échardes gratuites.' },
      frigo: { nom: 'FRIGØ', prix: 180, son: 'metal', forme: [[O, O], [O, O], [O, O]], abime: ['Joint Abîmé', 'Il refroidit surtout la cuisine.'], expo: 'Il contient encore la tomate en plastique.', txt: 'Fait plus de bruit qu\'un avion au décollage la nuit.' },
      kanape_lit: { nom: 'KANAPÉ-LIT', prix: 320, son: 'tissu', forme: [[O, O, O], [O, O, O], [O, O, O]], abime: ['Ressort Sorti', 'Un seul. Il vous trouvera.'], expo: 'Un mannequin y a laissé sa forme.', txt: 'Pèse 180 kg. Rentre par magie dans votre sac cabas.' },
      kuisin_kit: { nom: 'KÜISIN-EN-KIT', prix: 240, son: 'bois', forme: [[O, O, O], [0, O, 0], [0, O, 0]], txt: 'Livrée en 14 cartons numérotés de A à Z (le carton M manque).' },
      bouji: { nom: 'BOUJÏ', prix: 0, son: 'vaisselle', forme: [[O], [O]], q: 0, effet: { type: 'quete' }, txt: 'Senteur « Vanille Chimique ». L\'objet de votre quête. Foncez aux caisses !' },
      panier_rouge: { nom: 'PANIER-ROUG', prix: 60, son: 'plastique', forme: [[O, O]], q: 0, txt: 'Volé à la supérette d\'en face. Roulette cassée.' },
      barre_suivant: { nom: 'BARR-KLIENT', prix: 90, son: 'plastique', forme: [[O, O, O]], q: 0, sac: 1, txt: 'Séparateur « Client Suivant ». L\'arme ultime des caisses.' },
      hot_dog: { nom: 'HØT-DOG-1€', prix: 22, son: 'manger', forme: [[O]], q: 0, effet: { type: 'manger', val: 3, label: 'Dévorer (+3 Pas)' }, txt: 'Saucisse tiède dans un pain mou. Redonne une énergie folle.' },
      caisse_enreg: { nom: 'BIP-KAISS', prix: 290, son: 'metal', forme: [[O, O], [O, O]], q: 0, txt: 'Répète « Article inconnu en zone d\'emballage » en boucle.' },
      boit_vis: { nom: 'BOÎT-DE-VIS', prix: 16, son: 'metal', forme: [[O]], q: 0, effet: { type: 'vis', min: 4 }, txt: 'Collée à un gros meuble (4 cases ou plus) dans le cabas, elle double son prix.' },
      plant_plastik: { nom: 'PLÄNT-PLASTIK', prix: 20, son: 'plastique', forme: [[O], [O]], q: 0, effet: { type: 'pousse', val: 15 }, txt: 'Prend 15 KR à chaque changement d\'étage. Elle « pousse ».' },
      radio_magasin: { nom: 'RÄDIO-SKÅN', prix: 80, son: 'plastique', forme: [[O, O]], q: 0, effet: { type: 'radio', val: 1 }, txt: 'Musique d\'ascenseur en boucle. Chaque piège coûte 1 Pas de plus.' }
    },
    // Salles : [titre, texte] ; pièges et cafétérias : [titre, texte, pas]
    salles: {
      partout: [
        ['Haut-Parleur Grésillant', 'Le petit Kévin attend ses parents à l\'accueil. Encore.'],
        ['Vendeur en Gilet Jaune', 'Vous croisez un employé. Dès que vos regards se croisent, il disparaît derrière une armoire.'],
        ['Plan du Magasin', 'Une pastille rouge indique « VOUS ÊTES ICI ». Quelqu\'un a rajouté au feutre : « POUR TOUJOURS ».'],
        ['Mur de Coussins', 'Tous les coussins ont été frappés au milieu par des clients pour faire le pli en V.'],
        ['Zone Sans Réseau', 'Votre téléphone affiche « Aucun service ». Vous êtes officiellement coupé du monde extérieur.'],
        ['Haut-Parleur Grésillant', 'Le petit Kévin a retrouvé ses parents. Il demande à rester.'],
        ['Haut-Parleur Grésillant', 'Le propriétaire de la Twingo bleue est prié d\'accepter que ça ne rentrera pas.'],
        ['Distributeur de Crayons', 'Il est vide. Une caméra vous regarde. Elle sait.'],
        ['Mètre en Papier', 'Vous mesurez un meuble. Il fait exactement deux centimètres de trop, comme tous les autres.'],
        ['Carrefour de Flèches', 'Quatre flèches au sol, toutes pointées vers vous. C\'est gentil, mais ça n\'aide pas.'],
        ['Couple en Crise', '« Je t\'avais dit de prendre les mesures. » Vous avancez sans respirer.'],
        ['Client Fossile', 'Un homme barbu attend près d\'un présentoir. Son ticket de parking date de 2011.'],
        ['Borne Interactive', 'Vous cherchez « sortie ». La borne répond : « Essayez avec : canapé ».'],
        ['Chariot Abandonné', 'Il contient 200 bougies, une plante et un bébé. Ah non, c\'est un coussin.'],
        ['Issue de Secours', 'La porte est peinte sur le mur. Belle finition, cela dit.'],
        ['Employé du Mois', 'Le cadre est vide. La plaque indique « En cours de montage ».']
      ],
      showroom: [
        ['Salon Témoin #14', 'Une famille de mannequins sans visage vous fixe. L\'un d\'eux semble juger vos chaussures.'],
        ['Appartement 18 m² Optimisé', 'Tout est pliable ici : le lit, la table, et probablement votre colonne vertébrale.'],
        ['Rayon Canapés', 'Un couple se dispute à voix basse pour savoir si le gris souris va avec le beige taupe.'],
        ['Mur de Cadres Photos', 'Tous les cadres contiennent la photo d\'une famille suédoise trop heureuse qui mange des fraises.'],
        ['Raccourci Suspect', 'Une flèche jaune peinte au sol pointe directement vers un mur en placo. Le stagiaire a encore frappé.'],
        ['Coin Luminaires', '300 lampes allumées en même temps. Il fait 42°C dans ce rayon.'],
        ['Salon Témoin #15', 'Identique au 14, sauf que les mannequins se sont rapprochés.'],
        ['Fausse Bibliothèque', 'Les livres sont en carton. Vous en lisez un quand même. La fin est plate.'],
        ['Télé en Plastique', 'Un homme regarde la télé factice depuis vingt minutes. « Chut, c\'est le meilleur moment. »'],
        ['Fauteuil d\'Essai', 'Un bras mécanique appuie dessus 50 000 fois par jour. Vous ressentez une certaine solidarité.'],
        ['Faux Balcon', 'La vue sur la mer est un poster. Vous restez un moment, par principe.'],
        ['Rayon Rideaux', 'Des pieds dépassent sous un rideau. Ils portent des chaussons à 2,99 €.'],
        ['Table Dressée pour Six', 'Six assiettes, six verres, zéro invité. Une ambiance de réveillon chez votre tante.'],
        ['Salon Témoin #16', 'Le canapé est encore chaud. Les mannequins regardent ailleurs, l\'air de rien.']
      ],
      cuisine: [
        ['Cuisine Modèle DRÖM', 'Vous ouvrez un tiroir témoin. Il n\'y a pas de fond, juste un autre rayon identique derrière.'],
        ['Rayon Robinets', 'Des dizaines de mitigeurs chromés. Aucun n\'est relié à l\'eau, pourtant vous entendez un goutte-à-goutte.'],
        ['Salle de Bain Témoin', 'Un panneau indique : « Merci de ne pas utiliser les toilettes d\'exposition ». Trop tard pour quelqu\'un.'],
        ['Mur de Boîtes Hermétiques', 'Une montagne de boîtes sans couvercles. Les couvercles sont dans une autre dimension.'],
        ['Îlot Central', 'Il est si central que tout le monde tourne autour depuis ce matin.'],
        ['Four Témoin', 'Un poulet en plastique y tourne depuis 2016. Il est presque cuit.'],
        ['Conseillère Cuisine', '« Il vous faudra un plan en 3D, un rendez-vous et un crédit sur 25 ans. » Vous vouliez une louche.'],
        ['Tiroirs à Fermeture Douce', 'Vous les ouvrez et les refermez tous. Personne n\'a jamais su résister.'],
        ['Rayon Éponges', 'Elles sont jaunes, humides et sans explication.'],
        ['Douche à l\'Italienne', 'L\'Italie n\'a pas été consultée.'],
        ['Miroir Grossissant', 'Vous découvrez un pore. Il vous découvre aussi.'],
        ['Range-Couverts', 'Il a onze compartiments. L\'humanité ne possède que trois sortes de couverts.'],
        ['Frigo Témoin', 'À l\'intérieur, une tomate en plastique avec des traces de dents.']
      ],
      enfants: [
        ['Forêt de Peluches', 'Des centaines de requins en peluche vous regardent avec leurs petits yeux ronds.'],
        ['Chambre d\'Ado Suédoise', 'Il y a un bureau, un lit mezzanine, et une guitare en carton.'],
        ['Tunnel en Tissu', 'Vous devez ramper à quatre pattes pour traverser ce rayon. Votre dignité en prend un coup.'],
        ['Table de Coloriage', 'Un enfant a dessiné le plan du magasin. Il n\'y a pas de sortie dessus non plus.'],
        ['Lit en Forme de Voiture', 'Il est garé en double file.'],
        ['Cabane en Feutrine', 'Une petite voix demande le mot de passe. Ce n\'était pas « pardon madame ».'],
        ['Rayon Doudous', 'Une peluche est tombée. Vous la remettez en place et vous vous excusez.'],
        ['Chaise Haute', 'Montée à l\'envers par un adulte, puis à l\'endroit par son fils de quatre ans.'],
        ['Mur de Veilleuses', 'Une licorne clignote en morse. Elle dit « aidez-moi » ou « 19,99 ».'],
        ['Circuit de Train', 'Le train n\'a que deux arrêts : « Départ » et « Départ ».'],
        ['Garderie', 'Trois enfants jouent calmement. Le quatrième tient les clés de l\'animatrice.'],
        ['Tapis de Jeu', 'Une ville dessinée au sol, avec un petit magasin bleu. Vous préférez ne pas regarder à l\'intérieur.']
      ],
      bureau: [
        ['Open-Space Fantôme', 'Des rangées de bureaux vides avec des faux ordinateurs en plastique.'],
        ['Labyrinthe d\'Étagères', 'Toutes les bibliothèques s\'appellent BOBBY. Vous commencez à croire que vous vous appelez BOBBY.'],
        ['Stand Service Après-Vente', 'Un distributeur de tickets affiche : « Numéro actuel : 004. Votre numéro : 982 ».'],
        ['Salle de Réunion Témoin', 'Un mannequin présente un graphique qui descend. Les autres mannequins applaudissent.'],
        ['Rayon Classeurs', 'Classés par couleur, puis par taille, puis par regret.'],
        ['Bureau Assis-Debout', 'Il monte, il descend, il monte. Un client le regarde depuis mardi.'],
        ['Corbeille à Papier', 'Elle contient douze lettres de démission et un plan d\'évasion assez prometteur.'],
        ['Lampe d\'Architecte', 'Vendue sans architecte.'],
        ['Armoire à Clés', 'Elle est fermée à clé.'],
        ['Mur de Caisses en Carton', 'À monter soi-même. Même le carton.'],
        ['Télétravail Témoin', 'Chemise en haut, pyjama en bas. Le mannequin a tout compris.'],
        ['Tableau Blanc', 'Jour 47 : nous avons mangé la plante. C\'était du plastique.']
      ],
      entrepot: [
        ['Allée 42, Racks Géants', 'Les étagères métalliques montent si haut qu\'il neige au sommet.'],
        ['Zone Libre-Service', 'Des cartons marron à perte de vue. Tous pèsent 80 kg et n\'ont aucune poignée.'],
        ['Le Coin des Bonnes Affaires', 'Un cimetière de pieds de tables tordus et de planches rayées à -5 %.'],
        ['Allée 43', 'L\'article que vous cherchez est allée 17. L\'allée 17 est dans un autre magasin.'],
        ['Carton 1 sur 3', 'Les cartons 2 et 3 sont en rupture jusqu\'au printemps.'],
        ['Campement de Clients', 'Un feu de palettes, trois tentes, un chef. Ils vous proposent d\'échanger des vis.'],
        ['Écho', 'Vous criez « Il y a quelqu\'un ? ». L\'écho répond « En réserve ».'],
        ['Transpalette Endormi', 'Il ronfle. Vous passez sur la pointe des pieds.'],
        ['Allée 42 bis', 'Un pigeon niche ici depuis l\'ouverture. Il a la carte de fidélité.'],
        ['Notice Géante', 'Étape 1 : trouver un ami. La notice ne plaisante pas.'],
        ['Rayon des Retours', 'Un canapé rendu pour le motif « a vu des choses ».'],
        ['Échelle de 12 Mètres', 'Une chaussure est posée sur le dernier barreau. Une seule.']
      ],
      caisses: [
        ['File d\'Attente Infinie', '20 caisses fermées, une seule caisse automatique ouverte avec un voyant rouge qui clignote.'],
        ['Bistro de Sortie', 'Une affiche géante vante des glaces à 0,50 € avec une machine en panne depuis 2019.'],
        ['Bac des Derniers Regrets', 'Des piles, des bougies, des pinces à sachets. Votre main part toute seule.'],
        ['Caisse Moins de 10 Articles', 'Un client compte à voix haute devant la caissière : « Neuf, neuf, neuf et neuf. »'],
        ['Épicerie Suédoise', 'Vous lisez une étiquette à voix haute. Un saumon se retourne.'],
        ['Carte de Fidélité', '« Vous l\'avez ? » Non. « Vous la voulez ? » Non. « Je vous la fais. »'],
        ['Portique Antivol', 'Il sonne quand on sort, quand on entre et quand on doute.'],
        ['Rangée de Chariots', 'Tous emboîtés depuis si longtemps qu\'ils ont fondé une famille.'],
        ['Consigne', 'Un casier contient la patience d\'un client. Il n\'est jamais revenu la chercher.'],
        ['Emballage Cadeau', 'Un rouleau de ruban, zéro ciseaux. C\'est un test.'],
        ['Presque Dehors', 'Vous voyez la lumière du jour. C\'est une affiche pour une lampe.']
      ]
    },
    pieges: {
      cuisine: [
        ['Avalanche de Poêles', 'Vous effleurez une pile de casseroles. Le vacarme résonne dans tout le bâtiment.', 1],
        ['Douche Témoin', 'Elle n\'est pas censée être raccordée. Elle l\'est.', 1]
      ],
      enfants: [
        ['La Piscine à Balles', 'Vous glissez dans la fosse en plastique. Vous perdez du temps à chercher votre chaussure gauche.', 1],
        ['Embouteillage de Poussettes', 'Trois poussettes doubles bloquent l\'allée. Il faut négocier le passage.', 1],
        ['Brique au Sol', 'Petite, pointue, et pile sous votre pied nu. Pourquoi étiez-vous pieds nus ?', 1]
      ],
      bureau: [
        ['Chaise à Roulettes Fougueuse', 'Vous vous asseyez deux secondes et partez en dérapage incontrôlé dans le rayon.', 1],
        ['Réunion Surprise', 'On vous prend pour un collègue. Vous êtes maintenant chef de projet.', 1],
        ['Destructeur de Documents', 'Il a attrapé votre lacet. Il ne lâche rien.', 1]
      ],
      entrepot: [
        ['Chariot Élévateur en Furie', 'Un employé en gilet fluo klaxonne et vous force à faire un énorme détour.', 2],
        ['Caddie à Roue Carrée', 'Votre caddie tire violemment à gauche et percute une palette.', 1],
        ['Film Plastique', 'Vous voilà emballé avec trois cartons. On vous étiquette « fragile ».', 1]
      ],
      caisses: [
        ['Code-Barres Illisible', 'Un client devant vous essaie de scanner un meuble de 3 mètres sans étiquette.', 1],
        ['Questionnaire de Satisfaction', '« Plutôt satisfait, très satisfait ou libre ? » Il y a 48 questions.', 1],
        ['Ticket Coincé', 'La machine imprime le ticket du client précédent. Il mesure onze mètres.', 1]
      ]
    },
    cafes: [
      ['Cafétéria Nordique', 'L\'odeur de boulettes et de confiture d\'airelles vous redonne foi en l\'humanité.', 2],
      ['Distributeur de Café Gratuit', 'Vous buvez un jus de chaussette tiède mais caféiné.', 2],
      ['Stand de Dégustation', 'Un biscuit au gingembre, puis un deuxième avec un faux accent pour ne pas être reconnu.', 2],
      ['Matelas d\'Essai', 'Vous vous allongez « juste pour voir ». Vous avez très bien vu.', 2]
    ],
    speciales: {
      escalier: ['L\'Escalator', 'Il ne fait que descendre. Comme le moral des clients.'],
      bouji: ['Le Rayon Bougies', 'Un rayon de lumière, un chœur d\'enfants suédois. Elle est là. 1,99 €.'],
      caisses: ['Les Caisses Automatiques', 'Une borne clignote. Derrière elle, de l\'air. Du vrai, sans copeaux.'],
      caissesFermees: ['Les Caisses Automatiques', '« Passage réservé aux clients munis d\'une bougie. » La vôtre est restée à l\'étage 5.']
    },
    fermeture: 'Le magasin SKÅN-DAL est fermé. Veuillez abandonner vos rêves et rejoindre le parking.',
    victoire: 'BIP. « Article inconnu en zone d\'emballage. » Vous forcez le passage avec votre bougie à 1,99 €.',
    // Améliorations du parking. requiert : [id, niveau]
    // Découpage voulu par Élise (01/01/2027) : chaque colonne se débloque de haut en bas.
    branches: [
      { nom: 'Sportif', couleur: '#0058a3', ids: ['semelles', 'slalom', 'badge'] },
      { nom: 'Dénicheur', couleur: '#c79a00', ids: ['postit', 'oeil', 'flair'] },
      { nom: 'Négociateur', couleur: '#2e7d32', ids: ['cabas', 'carton', 'annonce'] },
      { nom: 'Outils', couleur: '#d32f2f', ids: ['plan', 'lampe', 'thermos'] }
    ],
    ameliorations: {
      semelles: { nom: 'Semelles en Mousse', court: 'Semelles', ic: 'sneaker', prix: [10, 20, 35, 60, 100, 160, 250, 380, 550, 800, 1100, 1500], txt: '+1 Pas au départ par niveau.', blague: 'Conçues pour survivre au béton ciré des allées.' },
      cabas: { nom: 'Sac Cabas Bleu Renforcé', court: 'Cabas', ic: 'tote', prix: [25, 90, 280, 750], val: [[3, 2], [3, 3], [4, 3], [4, 4]], txt: 'Agrandit la grille du cabas.', blague: 'Garanti indéchirable jusqu\'à 4 tonnes de bois aggloméré.' },
      thermos: { nom: 'Thermos de Café Nordique', court: 'Thermos', ic: 'coffee', requiert: ['lampe', 1], prix: [300], val: 3, txt: 'Un bouton, une fois par visite, pour regagner 3 Pas.', blague: 'Un goût de pneu brûlé qui réveille instantanément.' },
      postit: { nom: 'Bloc de Post-it Jaunes', court: 'Post-it', ic: 'note', prix: [20], txt: 'Un post-it se colle sur la flèche quand il reste un objet dans la salle d\'à côté. Et sur le plan, si vous l\'avez.', blague: 'Tu laisses une trace collante derrière toi.' },
      plan: { nom: 'Plan Plié en Huit', court: 'Plan', ic: 'map-trifold', prix: [15, 40], txt: 'Une mini-carte de l\'étage. D\'abord votre position, puis les salles déjà vues, avec « Vu » sur les flèches.', blague: 'Impossible à replier. Tu le portes ouvert.' },
      flair: { nom: 'Flair du Client Habitué', court: 'Flair', ic: 'compass', requiert: ['oeil', 1], prix: [50, 180, 500], txt: 'Une charge par niveau et par visite : une flèche verte mène à l\'escalator, à la BOUJÏ ou aux caisses.', blague: 'Tu sais enfin lire les flèches peintes au sol.' },
      badge: { nom: 'Badge d\'Ascenseur de Service', court: 'Ascenseur', ic: 'elevator', requiert: ['slalom', 1], prix: [220, 850], val: [3, 5], txt: 'Commencer directement à l\'étage 3, puis à l\'étage 5.', blague: 'Réservé au personnel et aux clients désespérés.' },
      carton: { nom: 'Fausse Remise', court: 'Remise', ic: 'tag', requiert: ['cabas', 1], prix: [15, 40, 90, 180, 320, 550, 900, 1400], pas: .15, txt: '+15 % à la revente par niveau.', blague: 'Tu gonfles le prix, puis tu le barres. Les gens adorent.' },
      oeil: { nom: 'Œil de Brocanteur', court: 'Œil', ic: 'eye', requiert: ['postit', 1], prix: [45, 130, 350, 800], pas: .15, txt: '+15 % de chance par niveau de trouver 2 objets dans une salle.', blague: 'Tu fouilles même sous les coussins des canapés d\'expo.' },
      annonce: { nom: 'Annonce « Comme Neuf »', court: 'Annonce', ic: 'seal-check', requiert: ['carton', 4], prix: [400], min: 4, txt: 'Double le prix des meubles de 4 cases ou plus.', blague: 'Tu jures sur l\'honneur que la notice est à l\'intérieur.' },
      slalom: { nom: 'Slalom Anti-Poussettes', court: 'Slalom', ic: 'baby-carriage', requiert: ['semelles', 5], prix: [60, 200, 500], val: [.33, .66, 1], txt: 'Chance d\'éviter les pièges : 33 %, 66 %, puis 100 %.', blague: 'Une agilité développée un samedi après-midi pluvieux.' },
      lampe: { nom: 'Lampe Torche Porte-Clés', court: 'Lampe', ic: 'flashlight', requiert: ['plan', 1], prix: [120], txt: 'À 0 Pas, quand tout s\'éteint, un ultime Pas dans le noir.', blague: 'La pile clignote, mais ça suffit pour franchir les caisses.' }
    }
  };
  if (typeof window !== 'undefined') window.SkanDonnees = D;
  if (typeof module !== 'undefined') module.exports = D;
})();
