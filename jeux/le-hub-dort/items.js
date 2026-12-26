// Ce qu'on trouve dans la pièce : nom, petite phrase, famille, place. Textes provisoires.
// Familles : outil (à ranger, sert à fabriquer), objet (à ranger), mat (matériel dépensé à l'établi), note (à lire).
// Le dernier champ d'une note dit quelle écriture (M ou G).
// Un objet de la scène absent de cette liste n'apparaît pas.
export const ITEMS = {
  cle_molette: ['Clé à molette', 'La mâchoire coince un peu. Elle a dû ouvrir tout ce qui, ici, refusait de s’ouvrir.', 'outil', 'tiroir CLÉS'],
  tournevis: ['Tournevis', 'Le manche a pris la forme d’une main. Pas la tienne, pas encore.', 'outil', 'panneau à outils'],
  cle_plate: ['Clé plate', 'Une seule taille. Évidemment, jamais la bonne.', 'outil', 'panneau à outils'],
  scie: ['Scie à métaux', 'Il lui manque quelques dents. Elle mord encore.', 'outil', 'panneau à outils'],
  marteau: ['Marteau', 'L’outil qu’on prend quand on a fini de réfléchir.', 'outil', 'panneau à outils'],
  ruban: ['Ruban adhésif', 'La réparation universelle, en rouleau.', 'outil', 'panneau à outils'],
  pinces: ['Pinces', 'Les poignées ont été refaites au moins deux fois.', 'outil', 'tiroir PINCES'],
  burette: ['Burette d’huile', 'Il en reste un fond. Les gonds vont être contents.', 'outil', 'dessus de l’établi'],
  rabot: ['Rabot', 'La lame coupe toujours. Le plateau de l’établi s’en souvient.', 'outil', 'dessus de l’établi'],
  metre: ['Mètre ruban', 'Il se rembobine encore d’un coup sec. Attention aux doigts.', 'objet', 'tiroir MESURE'],
  ampoule: ['Ampoule', 'Le filament est intact. Quelqu’un l’avait mise de côté.', 'objet', 'tiroir LAMPES'],
  multimetre: ['Multimètre', 'L’aiguille frémit quand tu le prends. Il reste du courant quelque part.', 'objet', 'tiroir APPAREILS'],
  thermos: ['Thermos', 'Vide. L’odeur de café, elle, est restée.', 'objet', 'tiroir VEILLE 12'],
  carnet: ['Carnet de veille', 'Des pages de relevés, puis une seule phrase :\n« Le Hub dort. On referme doucement. »', 'objet', 'tiroir VEILLE 12'],
  montre: ['Montre à gousset', 'Arrêtée, mais pas cassée. Ce n’est pas la même chose.', 'objet', 'tiroir PERSO'],
  briquet: ['Briquet', 'Des initiales grattées, illisibles. À garder.', 'objet', 'tiroir PERSO'],
  carte: ['Carte électronique', 'Presque propre. De quoi réveiller une petite machine.', 'objet', 'tiroir CARTES'],
  lampe: ['Lampe de veille', 'Lourde, solide, rassurante. Il lui manque une pile.', 'objet', 'tiroir LAMPES'],
  baladeur: ['Baladeur', 'La cassette est encore dedans. Face B.', 'objet', 'tiroir SONS'],
  note: ['Papier plié', '« Si tu lis ça, commence par la fenêtre.\nLe reste suivra. »', 'note', '', 'M'],
  note2: ['Mot sous enveloppe', '« G.,\nce n’est pas en panne, c’est endormi. Ça se répare autrement :\nplus doucement, et sans jurer. Je sais que je t’en demande beaucoup.\nM. »', 'note', '', 'M'],
  note3: ['Liste de chantier', '« À faire : la fenêtre, les murs, les tiroirs.\nÀ ne pas faire : m’attacher à cet endroit.\nTrop tard pour la deuxième ligne. G. »', 'note', '', 'G'],
  note4: ['Feuille de relevés', '« Brume : beaucoup. Îles en vue : zéro.\nJ’ai essuyé mes lunettes et recommencé. Toujours zéro.\nElles ne sont pas parties. Elles attendent qu’on se souvienne d’elles. M. »', 'note', '', 'M'],
  note5: ['Note de service', '« Le chat a dormi sur les plans. Les plans sont donc au chat.\nQui veut réparer la pièce s’adresse à lui.\nIl répond le matin, s’il fait beau. G. »', 'note', '', 'G'],
  bois1: ['Planche', 'Un peu grise, mais saine. Un coup de rabot et ça repart.', 'mat', 'bois'],
  bois2: ['Planche', 'Quelqu’un a marché dessus longtemps. Elle n’a pas bronché.', 'mat', 'bois'],
  bois3: ['Planche', 'La plus longue des trois. Forcément au fond de la pièce.', 'mat', 'bois'],
  metal1: ['Chute de tôle', 'Coupante sur un bord. Tu apprends vite lequel.', 'mat', 'metal'],
  metal2: ['Chute de tôle', 'Pliée, pas fichue.', 'mat', 'metal'],
  metal3: ['Chute de tôle', 'De quoi redresser deux façades de tiroir.', 'mat', 'metal'],
  verre1: ['Carreau de verre', 'Entier. Dans cette pièce, c’est un petit miracle.', 'mat', 'verre'],
  verre2: ['Carreau de verre', 'À porter à deux mains. Vraiment.', 'mat', 'verre'],
  verre3: ['Carreau de verre', 'Coupé à la bonne taille. Quelqu’un avait commencé la réparation.', 'mat', 'verre'],
  platre: ['Sac d’enduit', 'Encore sec. Ton dos s’en souviendra.', 'mat', 'platre'],
  peinture: ['Pot de peinture', 'Bleu-vert, comme le bas des murs. Il en reste assez.', 'mat', 'peinture'],
  // ---- la réserve
  note6: ['Bon de sortie', '« Sorti de la réserve : une échelle, deux ampoules, ma patience.\nRendu : l’échelle. G. »', 'note', '', 'G'],
  note7: ['Étiquette au crayon', '« Ne jette rien. Une chose cassée, c’est une chose qui attend.\nJ’ai rangé les pièces qui attendent dans le tiroir du haut. M. »', 'note', '', 'M'],
  note8: ['Page arrachée', '« Compté les îles sur la carte, puis par la lucarne.\nLa carte en a plus. Je préfère croire la carte. M. »', 'note', '', 'M'],
  metal4: ['Chute de tôle', 'Rangée là par quelqu’un qui jetait peu.', 'mat', 'metal'],
  metal5: ['Chute de tôle', 'Glissée au fond d’un tiroir. Comme si on allait la voler.', 'mat', 'metal'],
  metal6: ['Chute de tôle', 'Froide, plate, utile. Tout ce qu’on lui demande.', 'mat', 'metal'],
  bois4: ['Planche', 'Tombée d’une étagère. L’étagère s’en remettra.', 'mat', 'bois'],
  bois5: ['Planche', 'Bien sèche. Le noir conserve.', 'mat', 'bois'],
  cable1: ['Rouleau de câble', 'Enroulé avec soin. Le dernier geste de quelqu’un.', 'mat', 'cable'],
  cable2: ['Rouleau de câble', 'Gaine intacte. Il a encore du chemin à faire.', 'mat', 'cable'],
  // ---- fabriqués à l'établi
  pied: ['Pied-de-biche', 'Pour convaincre ce qui est cloué.', 'fait', ''],
  pince: ['Grande pince', 'Elle coupe les câbles et les discussions.', 'fait', ''],
};
// Ce qui se trouve dans la réserve ; tout le reste est dans l'atelier.
export const RESERVE = new Set(['note6', 'note7', 'note8', 'metal4', 'metal5', 'metal6', 'bois4', 'bois5', 'cable1', 'cable2']);
export const pieceDe = (id) => ITEMS[id][2] === 'fait' ? '' : RESERVE.has(id) ? 'reserve' : 'atelier';
export const MATIERES = { bois: 'planche', metal: 'chute de tôle', verre: 'carreau de verre', platre: 'sac d’enduit', peinture: 'pot de peinture', cable: 'rouleau de câble' };
// À l'établi : les outils qu'on fabrique, avec quel matériel et quels outils (rangés à leur place).
export const RECETTES = [
  { id: 'pied', nom: 'Pied-de-biche', quoi: 'Pour démonter les caisses, les meubles et les fûts.', mat: { metal: 2 }, outils: ['marteau', 'cle_plate'] },
  { id: 'pince', nom: 'Grande pince', quoi: 'Pour démonter les machines pleines de câbles.', mat: { metal: 2, bois: 1 }, outils: ['scie', 'pinces', 'burette'] },
];
// Jusqu'à la 0.4.0, l'établi fabriquait ces quatre lots pour la première pièce : le matériel compte maintenant comme donné au boîtier.
export const ANCIENS = { vitres: { verre: 3 }, bois: { bois: 3 }, toles: { metal: 3 }, murs: { platre: 1, peinture: 1 } };
