// OUTWIT : Battle of the Gods — données des cartes (source : tableur « Liste des cartes Outwit »)
// Symboles de lien : o = orange (arrondi), v = violet (triangle), j = jaune (chevron)
window.OUTWIT_VERSION = 'v1.4';

window.CLANS = [
  { k: 'nordique', n: 'Nordique', lk: 'nord', lt: 'Si vous avez perdu le combat précédent : −5 au total de Force adverse', col: '#9fb4c7' },
  { k: 'grecque', n: 'Grecque', lk: 'f1', lt: '+1 Force', col: '#5aa9e6' },
  { k: 'egyptienne', n: 'Égyptienne', lk: 'd1', lt: '+1 dégât', col: '#f2b632' },
  { k: 'slave', n: 'Slave', lk: 'm1', lt: '−1 Adv. : l’adversaire inflige 1 dégât de moins', col: '#e8c547' },
  { k: 'mesopotamienne', n: 'Mésopotamienne', lk: 'meso', lt: 'Si pas de lien : −1 PV', col: '#2ec4b6' },
  { k: 'chinoise', n: 'Chinoise', lk: 'add1', lt: 'Vous pouvez ajouter 1 orbe après la révélation', col: '#e63946' },
  { k: 'inca', n: 'Inca', lk: 'orb2', lt: 'Si vous gagnez le combat : regagnez 2 orbes', col: '#e9a23b' },
  { k: 'yoruba', n: 'Yoruba', lk: 'yor', lt: 'Si vous avez perdu le combat précédent : annule le pouvoir adverse', col: '#d62828' },
  { k: 'japonaise', n: 'Japonaise', lk: 'pw', lt: 'Si vous gagnez le combat : échangez 1 orbe contre 1 orbe de puissance', col: '#ff5a36' },
  { k: 'celte', n: 'Celte', lk: 'bonus1', lt: '+1 orbe gratuit à votre mise', col: '#6ab04c' }
];

// [id, clan, nom, Force, Dégâts, gauche, droite, pouvoir, texte du pouvoir]
window.CARDS = [
  ['fenrir', 0, 'Fenrir', 5, 1, 'o', 'j', 'fenrir', 'Si vous gagnez le combat : tous les joueurs misent 2 orbes au prochain tour'],
  ['thor', 0, 'Thor', 7, 2, 'v', 'o', 'thor', 'Si vous perdez le combat : l’adversaire subit quand même 2 dégâts'],
  ['odin', 0, 'Odin', 3, 3, 'o', 'v', 'odin', 'Si vous avez gagné le combat précédent : l’adversaire révèle sa mise avant vous'],
  ['freyja', 0, 'Freyja', 2, 3, 'j', 'o', 'freyja', 'Si vous perdez le combat : l’adversaire subit 1 dégât'],
  ['loki', 0, 'Loki', 4, 2, 'v', 'v', 'loki', 'Carte jouée en défense : annule le pouvoir adverse'],
  ['meduse', 1, 'Méduse', 4, 2, 'j', 'v', 'meduse', 'Si vous misez 4 orbes ou plus : +2 PV'],
  ['athena', 1, 'Athéna', 2, 3, 'v', 'o', 'minus1', '−1 Adv. : l’adversaire inflige 1 dégât de moins s’il gagne'],
  ['zeus', 1, 'Zeus', 3, 2, 'j', 'o', 'zeus', 'Si votre Force est de 14 ou plus : +2 dégâts'],
  ['heracles', 1, 'Héraclès', 3, 2, 'v', 'j', 'heracles', 'Si vous misez exactement 3 orbes : +2 Force'],
  ['hades', 1, 'Hadès', 3, 1, 'o', 'j', 'regain2', 'Si vous perdez le combat : regagnez 2 orbes'],
  ['anubis', 2, 'Anubis', 2, 3, 'v', 'o', 'anubis', 'Carte jouée en attaque : −6 au total de Force adverse'],
  ['bastet', 2, 'Bastet', 2, 4, 'j', 'v', 'bastet', 'Si vous avez gagné le combat précédent : +1 Force'],
  ['isis', 2, 'Isis', 5, 0, 'o', 'o', 'isis', 'Si vous gagnez le combat : +3 PV'],
  ['ra', 2, 'Râ', 3, 1, 'o', 'j', 'cancelLink', 'Annule le lien adverse'],
  ['seth', 2, 'Seth', 5, 5, 'v', 'j', 'seth', 'Seth a −1 Force et −1 dégât par orbe misé par l’adversaire'],
  ['svarog', 3, 'Svarog', 5, 2, 'j', 'v', 'shield', 'Bouclier : votre Force ne peut pas être modifiée'],
  ['morana', 3, 'Morana', 3, 1, 'v', 'v', 'morana', 'Carte jouée en attaque : annule le pouvoir adverse'],
  ['domovoy', 3, 'Domovoy', 1, 1, 'o', 'o', 'minus1', '−1 Adv. : l’adversaire inflige 1 dégât de moins'],
  ['veles', 3, 'Veles', 4, 1, 'o', 'j', 'veles', 'Si vous avez perdu le combat précédent : + Force égale à la Force de la carte adverse'],
  ['perun', 3, 'Perun', 2, 1, 'j', 'v', 'perun', 'Force 3 et dégâts 3 pour les 2 cartes du combat'],
  ['ereshkigal', 4, 'Ereshkigal', 5, 2, 'v', 'o', null, 'Aucun pouvoir'],
  ['gilgamesh', 4, 'Gilgamesh', 6, 2, 'o', 'j', 'shield', 'Bouclier : votre Force ne peut pas être modifiée'],
  ['ea', 4, 'Ea (Enki)', 3, 2, 'j', 'j', 'adjust', 'Après avoir révélé votre mise, vous pouvez faire ±1 orbe'],
  ['ishtar', 4, 'Ishtar', 2, 2, 'j', 'o', null, 'Aucun pouvoir'],
  ['enlil', 4, 'Enlil', 3, 2, 'o', 'v', 'enlil', 'Annule le pouvoir adverse'],
  ['change', 5, 'Chang’e', 3, 3, 'o', 'j', 'change', 'Si vous avez misé plus que l’adversaire : annule le pouvoir adverse'],
  ['guanyu', 5, 'Guan Yu', 4, 1, 'j', 'o', 'guanyu', 'Si vous avez misé moins que l’adversaire : +1 Force'],
  ['yu', 5, 'Yu the Great', 4, 2, 'o', 'v', 'shield', 'Bouclier : votre Force ne peut pas être modifiée'],
  ['nuwa', 5, 'Nuwa', 3, 2, 'j', 'v', 'nuwa', 'Si vous avez misé autant que l’adversaire : +2 dégâts'],
  ['sunwukong', 5, 'Sun Wukong', 5, 1, 'v', 'o', 'regain2', 'Si vous perdez le combat : regagnez 2 orbes'],
  ['mamaquilla', 6, 'Mama Quilla', 4, 2, 'j', 'o', 'mamaquilla', 'Carte jouée en attaque : +6 au total de Force'],
  ['pachamama', 6, 'Pachamama', 3, 3, 'v', 'j', 'pachamama', 'Si vous perdez le combat : +2 PV'],
  ['manco', 6, 'Manco Cápac', 6, 1, 'o', 'v', 'shield', 'Bouclier : votre Force ne peut pas être modifiée'],
  ['inti', 6, 'Inti', 2, 4, 'j', 'j', 'inti', 'Carte jouée en attaque : −1 Force adverse'],
  ['supay', 6, 'Supay', 4, 1, 'v', 'v', 'supay', 'Copie le lien adverse'],
  ['ogun', 7, 'Ogun', 3, 2, 'j', 'o', 'ogun', 'S’il vous reste moins de 5 PV : +3 Force'],
  ['oshun', 7, 'Oshun', 5, 2, 'v', 'j', 'cancelLink', 'Annule le lien adverse'],
  ['eshu', 7, 'Eshu', 5, 1, 'o', 'v', 'eshu', 'Si vous perdez le combat : +3 Force à votre prochain tour'],
  ['shango', 7, 'Shango', 0, 3, 'j', 'j', 'shango', '+2 Force par lien réalisé par vous dans la partie'],
  ['obatala', 7, 'Obatala', 5, 1, 'o', 'v', 'obatala', 'Si vous gagnez le combat : toutes les cartes ont 3 dégâts au prochain tour'],
  ['susanoo', 8, 'Susanoo', 5, 2, 'j', 'j', 'susanoo', 'Si la Force adverse est de 20 ou plus : volez 1 orbe'],
  ['amaterasu', 8, 'Amaterasu', 3, 1, 'v', 'o', 'minus1', '−1 Adv. : l’adversaire inflige 1 dégât de moins'],
  ['kitsune', 8, 'Kitsune', 2, 3, 'v', 'o', 'kitsune', 'Volez 1 orbe de la mise adverse et jouez-le de votre côté'],
  ['izanami', 8, 'Izanami', 3, 3, 'v', 'j', 'izanami', 'Si vous gagnez le combat : +1 PV et −1 PV adverse'],
  ['raijin', 8, 'Raijin', 5, 1, 'o', 'j', 'raijin', 'Si vous perdez le combat : récupérez votre mise'],
  ['taranis', 9, 'Taranis', 3, 2, 'j', 'v', 'taranis', '+1 PV'],
  ['morrigan', 9, 'Morrigan', 2, 2, 'o', 'v', 'morrigan', 'Si vous misez 2 orbes : +2 orbes gratuits à votre mise'],
  ['cernunnos', 9, 'Cernunnos', 4, 1, 'j', 'o', 'cernunnos', 'Si votre mise est impaire : annule le pouvoir adverse'],
  ['dagda', 9, 'Dagda', 3, 2, 'v', 'o', 'dagda', 'Si votre mise est paire : +2 dégâts'],
  ['brigid', 9, 'Brigid', 3, 1, 'v', 'j', 'adjust', 'Après avoir révélé votre mise, vous pouvez faire ±1 orbe']
].map(([id, clan, n, f, d, L, R, pw, pt]) => ({ id, clan, n, f, d, L, R, pw, pt }));

window.CARD = Object.fromEntries(window.CARDS.map(c => [c.id, c]));
// Cartes dont l'image affiche « ? » à la place de la Force et des dégâts
window.UNKNOWN_STATS = ['ea', 'ereshkigal', 'ishtar', 'enlil'];

// Pouvoirs bonus draftés entre les manches (onglet « Liste de pouvoirs bonus » du tableur)
// t : texte du tableur · d : comment la version en ligne l'applique · v : valeur pour l'IA
window.BONUS = [
  { k: 'deux_orbes', n: 'Deux orbes', cat: 'Ressources', t: '2 orbes', d: '+2 orbes au début de chaque manche.', v: 5 },
  { k: 'orbe_rouge', n: 'Orbe rouge', cat: 'Ressources', t: '1 orbe rouge', d: '+1 orbe de puissance au début de chaque manche.', v: 5 },
  { k: 'abondance', n: 'Abondance', cat: 'Ressources', t: 'Chaque joueur gagne 4 orbes', d: 'Les deux joueurs commencent chaque manche avec 4 orbes de plus.', v: 2 },
  { k: 'reserve', n: 'Réserve', cat: 'Ressources', t: 'Tu commences avec 12 PV au lieu de 10.', d: '12 PV au début de chaque manche.', v: 6 },
  { k: 'interets', n: 'Intérêts', cat: 'Ressources', t: 'Chaque combat gagné te rapporte 1 orbe.', d: 'Chaque combat gagné rapporte 1 orbe.', v: 5 },
  { k: 'econome', n: 'Économe', cat: 'Ressources', t: 'Quand tu mises 0 orbe, tu récupères 1 orbe rouge.', d: 'Si vous misez 0 orbe, vous gagnez 1 orbe de puissance.', v: 4 },
  { k: 'departage', n: 'Départage', cat: 'Combat', t: 'Gagne toutes les égalités', d: 'En cas d’égalité de Force, vous gagnez le combat.', v: 5 },
  { k: 'premiere_frappe', n: 'Première frappe', cat: 'Combat', t: '+5 Force à ta première attaque de la manche.', d: '+5 Force à votre première attaque de chaque manche.', v: 4 },
  { k: 'riposte', n: 'Riposte', cat: 'Combat', t: 'Quand tu perds en défense, tu infliges 1 dégât.', d: 'Quand vous perdez un combat en défense, l’attaquant subit 1 dégât.', v: 4 },
  { k: 'dernier_souffle', n: 'Dernier souffle', cat: 'Combat', t: 'Sous 4 PV, toutes tes cartes ont +1 Force.', d: 'Sous 4 PV, vos cartes ont +1 Force.', v: 2 },
  { k: 'liens_renforces', n: 'Liens renforcés', cat: 'Liens', t: 'Les pouvoirs link sont doublés', d: 'Les effets chiffrés de vos liens sont doublés (Force, dégâts, orbes).', v: 4 },
  { k: 'ermite', n: 'Ermite', cat: 'Liens', t: 'Chaque fois que tu ne fais pas de lien, tu gagnes 1 PV.', d: 'Chaque combat où votre carte ne fait pas de lien : +1 PV.', v: 5 },
  { k: 'epuration', n: 'Épuration', cat: 'Deck', t: 'Retire une carte de ton deck.', d: 'Choisissez une carte : elle quitte votre deck pour le reste du match.', v: 3 },
  { k: 'disette', n: 'Disette', cat: 'Deck', t: 'Ton adversaire pioche une carte de moins.', d: 'Votre adversaire commence chaque manche avec 3 cartes en main au lieu de 4.', v: 4 },
  { k: 'second', n: 'Second', cat: 'Déroulement', t: 'Vous êtes tout le temps deuxième', d: 'Vous misez toujours après avoir vu la mise adverse.', v: 7 },
  { k: 'prolongation', n: 'Prolongation', cat: 'Déroulement', t: 'La manche se joue en un tour de plus.', d: 'Les manches suivantes durent 6 tours au lieu de 5.', v: 2 },
];
