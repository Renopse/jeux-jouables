/* Cartes de Boucle Infinie. Le texte français est GÉNÉRÉ depuis ces données (text.js) : on ne peut pas désynchroniser texte et règles.
 Thème « La rue des revenants ». Les id viennent de l'ancien thème mythologique : ne pas les changer (book.json, énigmes, grimoires des joueurs). NE PAS changer l'ordre des cartes (énigmes par index).
 n : personnage qui fait l'effet ; fl : phrase « déclencheur, effet » ; pan : famille = verbe principal de l'effet (couleur du cadre, voir ART.PAN)
 La défausse est COMMUNE aux deux joueurs.
 cost : {d:n défausser n de sa main, s:n sacrifier n cartes, b:n remonter n cartes, x:n n cartes de la défausse sous la pioche, cd:n avoir n+ cartes en défausse, cb:n avoir n+ cartes sur le plateau}
 zone : lignes autorisées [0 Toits,1 Rue,2 Égouts]
 arr  : étapes à l'arrivée ; w : {e:[événements], self, other, adj, from:'d'|'h', free, tz:zone d'arrivée, opp} ; do : étapes
 « other » = autre que la carte qui porte l'effet ; « diff » = autre que la carte qui a déclenché l'effet.
 étape: {o:op, n, other, diff, adj, self, zone, max(coût), that, from, opp}  ops: draw mill discard move sac recover bounce play act oppDiscard oppBounce oppMove oppSac swap (échange la carte qui porte l'effet avec une carte adverse)
 any : aussi chez l'adversaire (déplacer) ; orOpp : aussi une carte adverse (activer) ; w.both : « chaque fois qu'un joueur »
 coûts de condition : hm au plus n autres cartes en main, co l'adversaire a n+ cartes sur son plateau */
(function(r,f){if(typeof module=='object')module.exports=f();else r.CARDS=f();})(this,function(){
const D=(n,x)=>({o:'draw',n,...x}),MILL=n=>({o:'mill',n}),DI=n=>({o:'discard',n}),MV=x=>({o:'move',...x}),SA=x=>({o:'sac',...x}),
RE=x=>({o:'recover',...x}),BO=x=>({o:'bounce',...x}),PL=(from,x)=>({o:'play',from,...x}),AC=x=>({o:'act',...x});
return [
{id:'athena',n:'L’Héritier',pan:'draw',fl:'Un enterrement, un héritage',cost:{d:1},w:{e:['discard']},do:[D(1)]},
{id:'hermes',n:'Le Poltergeist',pan:'move',fl:'Du nouveau dans la maison ? Les meubles bougent',cost:{},w:{e:['draw']},do:[MV({})]},
{id:'sisyphe',n:'Le Démarcheur',pan:'play',fl:'Mis à la porte, il re-sonne',cost:{},w:{e:['bounce'],self:1},do:[PL('h',{that:1})]},
{id:'pythie',n:'La Cartomancienne',pan:'draw',fl:'Elle tire deux cartes',cost:{},arr:[D(2)]},
{id:'orphee',n:'L’Éboueur',pan:'recover',fl:'Il fouille les poubelles',cost:{},arr:[RE({})]},
{id:'persephone',n:'Le Corbillard',pan:'play',fl:'Là où il passe, un petit mort se relève',cost:{d:1},w:{e:['move'],self:1},do:[PL('d',{max:1})]},
{id:'promethee',n:'Le Portier',pan:'draw',fl:'Une arrivée, un pourboire',cost:{d:2},w:{e:['play'],both:1,other:1},do:[D(1)]},
{id:'cerbere',n:'L’Alligator',pan:'sac',fl:'Attiré par les ordures, il croque un voisin',cost:{},zone:[2],w:{e:['discard']},do:[SA({other:1})]},
{id:'osiris',n:'La Nécromancienne',pan:'recover',fl:'Un mort ? Elle le ramène',cost:{d:1},w:{e:['sac']},do:[RE({that:1})]},
{id:'isis',n:'Le Savant fou',pan:'play',fl:'Sorti de terre, remis sur pied',cost:{x:2},w:{e:['recover']},do:[PL('h',{that:1})]},
{id:'anubis',n:'Le Fossoyeur',pan:'recover',fl:'Il enterre l’un, il déterre l’autre',cost:{cd:3},w:{e:['discard']},do:[RE({diff:1})]},
{id:'thot',n:'Le Brocanteur',pan:'draw',fl:'Un objet sort des poubelles, il fait une affaire',cost:{},w:{e:['recover'],both:1},do:[D(1)]},
{id:'horus',n:'Le Squatteur',pan:'recover',fl:'On s’installe sans payer, il se meuble aux poubelles',cost:{x:1},w:{e:['play'],free:1},do:[RE({})]},
{id:'bastet',n:'Le Chat errant',pan:'recover',fl:'Quelqu’un rentre, il rapporte sa trouvaille',cost:{},w:{e:['bounce']},do:[RE({})]},
{id:'khepri',n:'Le Balayeur',pan:'recover',fl:'Il avance, il ramasse',cost:{},w:{e:['move'],self:1},do:[RE({})]},
{id:'ammout',n:'Le Démon',pan:'sac',fl:'Il rend un mort, il prend un vivant',cost:{},w:{e:['recover']},do:[SA({other:1})]},
{id:'quetzal',n:'Le Traîneur de corps',pan:'move',fl:'Un mort ? Il déplace le corps',cost:{},w:{e:['sac']},do:[MV({})]},
{id:'tezca',n:'Le Vampire',pan:'sac',fl:'Un invité entre, il en saigne un autre',cost:{s:1},w:{e:['play'],other:1,from:'h'},do:[SA({diff:1})]},
{id:'huitzi',n:'La Faucheuse',pan:'draw',fl:'À chaque mort, une âme de plus',cost:{d:1},w:{e:['sac'],both:1},do:[D(1)]},
{id:'xipe',n:'La Momie',pan:'recover',fl:'Tuée, elle revient',cost:{},w:{e:['sac'],self:1},do:[RE({that:1})]},
{id:'mictlan',n:'Le Gardien de la crypte',pan:'play',fl:'Une place vide, un mort s’y installe',cost:{d:1},w:{e:['sac','bounce']},zone:[2],do:[PL('d',{})]},
{id:'coatlicue',n:'La Démoniste',pan:'sac',fl:'Un sacrifice, trois pouvoirs',cost:{},arr:[SA({other:1}),D(3)]},
{id:'tlaloc',n:'Le Démolisseur',pan:'discard',fl:'Un mur tombe, deux gravats',cost:{},w:{e:['sac']},do:[MILL(2)]},
{id:'xolotl',n:'Le Pompier',pan:'bounce',fl:'Ça brûle à côté, il évacue quelqu’un',cost:{},w:{e:['sac'],adj:1},do:[BO({})]},
{id:'odin',n:'Le Bricoleur',pan:'play',fl:'Avec ce qu’on jette, il fabrique un petit truc',cost:{s:1},w:{e:['discard']},do:[PL('d',{max:1})]},
{id:'loki',n:'Le Possédé',pan:'act',fl:'Un esprit s’en va, il entre dans un autre',cost:{d:1},w:{e:['bounce']},do:[AC({adj:1,orOpp:1})]},
{id:'thor',n:'Le Chasseur de vampires',pan:'sac',fl:'Trop de monstres en face ? Un de moins',cost:{co:2},arr:[{o:'oppSac'}]},
{id:'freyja',n:'Le Videur',pan:'play',fl:'Un sort, un autre entre',cost:{d:1},w:{e:['bounce']},do:[PL('h',{diff:1})]},
{id:'heimdall',n:'Le Contrôleur',pan:'draw',fl:'Un passage gratuit ? Amende',cost:{},w:{e:['play'],free:1,both:1},do:[D(1)]},
{id:'fenrir',n:'L’Hôte du manoir',pan:'play',fl:'Une invitation, un petit invité entre',cost:{b:1},w:{e:['draw']},do:[PL('h',{max:0})]},
{id:'sleipnir',n:'L’Agent de ville',pan:'move',fl:'Quelqu’un arrive ? Circulez',cost:{},w:{e:['play']},do:[MV({any:1})]},
{id:'hel',n:'Le Croque-mort',pan:'play',fl:'Une place se libère, un client s’y installe',cost:{d:1},zone:[2],w:{e:['sac']},do:[PL('h',{})]},
{id:'amaterasu',n:'La Sorcière au balai',pan:'play',fl:'On monte sur le toit, un petit monstre suit',cost:{d:1},w:{e:['move'],tz:0},do:[PL('h',{max:1})]},
{id:'susanoo',n:'Le Fantôme',pan:'bounce',fl:'Un meuble bouge, un invité s’enfuit',cost:{d:1},w:{e:['move']},do:[BO({other:1})]},
{id:'inari',n:'L’Ouvreuse',pan:'move',fl:'Un siège se libère, on se décale',cost:{},w:{e:['bounce']},do:[MV({any:1})]},
{id:'fujin',n:'Le Mangeur de bananes',pan:'move',fl:'Une peau jetée, quelqu’un glisse',cost:{},w:{e:['discard']},do:[MV({})]},
{id:'tengu',n:'Le Chien de la crypte',pan:'recover',fl:'On passe à côté, il rapporte un os',cost:{},w:{e:['move'],adj:1},do:[RE({})]},
{id:'tanuki',n:'L’Électricien',pan:'act',fl:'Un appareil récupéré, il rebranche le voisin',cost:{d:2},w:{e:['recover']},do:[AC({adj:1})]},
{id:'kitsune',n:'Le Rabatteur',pan:'play',fl:'On passe devant, il fait entrer un client',cost:{cb:3},w:{e:['move'],adj:1},do:[PL('h',{max:0})]},
{id:'jorogumo',n:'Le Pickpocket',pan:'discard',fl:'On passe trop près, on perd quelque chose',cost:{d:1},w:{e:['move'],adj:1},do:[DI(1)]},
{id:'morrigan',n:'Le Putois',pan:'bounce',fl:'On ouvre une poubelle, un voisin rentre chez lui',cost:{cd:2},w:{e:['discard']},do:[BO({other:1})]},
{id:'cernunnos',n:'Le Taxi',pan:'draw',fl:'On rentre chez soi, il encaisse la course',cost:{},w:{e:['bounce'],both:1},do:[D(1)]},
{id:'manannan',n:'Le Tête-en-l’air',pan:'discard',fl:'En rentrant, il perd ses affaires',cost:{},w:{e:['bounce']},do:[DI(1)]},
{id:'dagda',n:'Le Collectionneur',pan:'recover',fl:'Une nouveauté, il complète avec du vieux',cost:{d:1},w:{e:['draw']},do:[RE({})]},
{id:'brigid',n:'L’Exorciste',pan:'bounce',fl:'Un esprit renvoyé, un cachet',cost:{},arr:[BO({other:1}),D(1)]},
{id:'selkie',n:'La Veuve joyeuse',pan:'bounce',fl:'Le mari revient, l’amant file',cost:{},w:{e:['recover']},do:[BO({})]},
{id:'puca',n:'Le Sosie',pan:'move',fl:'Il prend la place de l’autre, et l’autre la sienne',cost:{b:1},arr:[{o:'swap'}]},
{id:'banshee',n:'La Banshee',pan:'discard',fl:'Un départ, un cri, un mort de plus',cost:{hm:3},w:{e:['sac','bounce'],both:1},do:[MILL(1)]},
{id:'ouroboros',n:'Le Marionnettiste',pan:'act',fl:'Il tire les ficelles du voisin',cost:{d:1},arr:[AC({adj:1})]},
{id:'moires',n:'Le Trieur',pan:'draw',fl:'Il en garde un, il en jette deux',cost:{},arr:[D(3),DI(2)]},
{id:'phenix',n:'Le Raton laveur',pan:'play',fl:'Jeté aux poubelles, il est ravi et revient',cost:{},w:{e:['discard'],self:1},do:[PL('d',{that:1})]},
{id:'chimere',n:'Le Cambrioleur',pan:'draw',fl:'Quelqu’un s’absente, il se sert',cost:{d:2},w:{e:['sac','bounce']},do:[D(1)]},
{id:'golem',n:'Le Coursier',pan:'move',fl:'Un colis en main, il repart',cost:{x:2},w:{e:['draw','recover','bounce']},do:[MV({self:1})]},
{id:'pandore',n:'Le Vide-grenier',pan:'play',fl:'Trois cartons à la benne, un petit trésor gardé',cost:{d:1},arr:[MILL(3),PL('d',{max:1})]},
];
});
