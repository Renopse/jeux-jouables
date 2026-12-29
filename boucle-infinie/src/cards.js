/* Cartes de Boucle Infinie. Le texte français est GÉNÉRÉ depuis ces données (text.js) : on ne peut pas désynchroniser texte et règles.
 pan  : G Grèce, E Égypte, M Mexica, N Nord, J Japon, C Celtes, P Primordial
 La défausse est COMMUNE aux deux joueurs.
 cost : {d:n défausser n de sa main, s:n sacrifier n cartes, b:n remonter n cartes, x:n n cartes de la défausse sous la pioche, cd:n avoir n+ cartes en défausse, cb:n avoir n+ cartes sur le plateau}
 zone : lignes autorisées [0 Ciel,1 Terre,2 Enfers]
 arr  : étapes à l'arrivée ; w : {e:[événements], self, other, adj, from:'d'|'h', free, tz:zone d'arrivée, opp} ; do : étapes
 « other » = autre que la carte qui porte l'effet ; « diff » = autre que la carte qui a déclenché l'effet.
 étape: {o:op, n, other, diff, adj, self, zone, max(coût), that, from, opp}  ops: draw mill discard move sac recover bounce play act oppDiscard oppBounce oppMove oppSac swap (échange la carte qui porte l'effet avec une carte adverse)
 ops v0.9 : tuck (n cartes de la défausse sous la pioche), take (prendre une carte adverse sur une case vide) ; if:'behind' : étape faite seulement si l'adversaire a plus de cartes en jeu
 rip:'sac'|'bounce' : Riposte, jouée de la main quand l'adversaire boucle
 statiques : ward (l'adversaire ne peut ni viser ni remplacer les cartes voisines), pts:n (compte pour n cartes à la fin) ; w.opp : « chaque fois que l'adversaire »
 keep : défaussée de la pioche, la carte va en main ; per : autant de fois que de cartes en jeu
 w.own : seulement une carte de votre plateau
 any : aussi chez l'adversaire (déplacer) ; orOpp : aussi une carte adverse (activer) ; w.both : « chaque fois qu'un joueur » ; br : panthéon relié (carte pont)
 coûts de condition : hm au plus n autres cartes en main, co l'adversaire a n+ cartes sur son plateau */
(function(r,f){if(typeof module=='object')module.exports=f();else r.CARDS=f();})(this,function(){
const D=(n,x)=>({o:'draw',n,...x}),MILL=n=>({o:'mill',n}),DI=n=>({o:'discard',n}),MV=x=>({o:'move',...x}),SA=x=>({o:'sac',...x}),
RE=x=>({o:'recover',...x}),BO=x=>({o:'bounce',...x}),PL=(from,x)=>({o:'play',from,...x}),AC=x=>({o:'act',...x});
return [
// GRÈCE — le fil du destin : piocher / défausser
{id:'athena',n:'Athéna',pan:'G',cost:{d:1},w:{e:['discard']},do:[D(1)]},
{id:'hermes',n:'Hermès',pan:'G',br:'J',cost:{},w:{e:['draw']},do:[MV({})]},
{id:'sisyphe',n:'Sisyphe',pan:'G',br:'C',cost:{},w:{e:['bounce'],self:1},do:[PL('h',{that:1})]},
{id:'pythie',n:'La Pythie',pan:'G',cost:{},arr:[D(2)]},
{id:'orphee',n:'Orphée',pan:'G',br:'E',cost:{},arr:[RE({})]},
{id:'persephone',n:'Perséphone',pan:'G',br:'J',cost:{d:1},w:{e:['move'],self:1},do:[PL('d',{max:1})]},
{id:'promethee',n:'Prométhée',pan:'G',br:'N',cost:{d:2},w:{e:['play'],both:1,other:1},do:[D(1)]},
{id:'cerbere',n:'Cerbère',pan:'G',br:'M',cost:{},zone:[2],w:{e:['discard']},do:[SA({other:1})]},
// ÉGYPTE — la mort n'est qu'un passage : récupérer
{id:'osiris',n:'Osiris',pan:'E',br:'M',cost:{d:1},w:{e:['sac']},do:[RE({that:1})]},
{id:'isis',n:'Isis',pan:'E',br:'N',cost:{x:2},w:{e:['recover']},do:[PL('h',{that:1})]},
{id:'anubis',n:'Anubis',pan:'E',cost:{cd:3},w:{e:['discard']},do:[RE({diff:1})]},
{id:'thot',n:'Thot',pan:'E',cost:{},w:{e:['recover'],both:1},do:[D(1)]},
{id:'horus',n:'Horus',pan:'E',br:'N',cost:{x:1},w:{e:['play'],free:1},do:[RE({})]},
{id:'bastet',n:'Bastet',pan:'E',br:'C',cost:{},w:{e:['bounce']},do:[RE({})]},
{id:'khepri',n:'Khépri',pan:'E',br:'J',cost:{},w:{e:['move'],self:1},do:[RE({})]},
{id:'ammout',n:'Ammout',pan:'E',br:'M',cost:{d:1},w:{e:['recover']},do:[SA({other:1})]},
// MEXICA — le sang nourrit le soleil : sacrifier
{id:'quetzal',n:'Quetzalcóatl',pan:'M',br:'J',cost:{},w:{e:['sac']},do:[MV({})]},
{id:'tezca',n:'Tezcatlipoca',pan:'M',cost:{s:1},w:{e:['play'],other:1,from:'h'},do:[SA({diff:1})]},
{id:'huitzi',n:'Huitzilopochtli',pan:'M',cost:{d:1},w:{e:['sac'],both:1},do:[D(1)]},
{id:'xipe',n:'Xipe Totec',pan:'M',cost:{},w:{e:['sac'],self:1},do:[RE({that:1})]},
{id:'mictlan',n:'Mictlantecuhtli',pan:'M',br:'C',cost:{d:1},w:{e:['sac','bounce']},zone:[2],do:[PL('d',{})]},
{id:'coatlicue',n:'Coatlicue',pan:'M',cost:{},arr:[SA({other:1}),D(3)]},
{id:'tlaloc',n:'Tláloc',pan:'M',cost:{},w:{e:['sac']},do:[MILL(2)]},
{id:'xolotl',n:'Xólotl',pan:'M',br:'C',cost:{},w:{e:['sac'],adj:1},do:[BO({})]},
// NORD — les neuf mondes communiquent : jouer gratuitement
{id:'odin',n:'Odin',pan:'N',cost:{s:1},w:{e:['discard']},do:[PL('d',{max:1})]},
{id:'loki',n:'Loki',pan:'N',cost:{d:1},w:{e:['bounce'],own:1},do:[AC({adj:1,orOpp:1})]},
{id:'thor',n:'Thor',pan:'N',cost:{co:2},arr:[{o:'oppSac'}]},
{id:'freyja',n:'Freyja',pan:'N',br:'C',cost:{d:1},w:{e:['bounce']},do:[PL('h',{diff:1})]},
{id:'heimdall',n:'Heimdall',pan:'N',cost:{},w:{e:['play'],free:1,both:1},do:[D(1)]},
{id:'fenrir',n:'Fenrir',pan:'N',cost:{b:1},w:{e:['draw']},do:[PL('h',{max:0})]},
{id:'sleipnir',n:'Sleipnir',pan:'N',br:'J',cost:{},w:{e:['play']},do:[MV({any:1})]},
{id:'hel',n:'Hel',pan:'N',br:'M',cost:{d:1},zone:[2],w:{e:['sac']},do:[PL('h',{})]},
// JAPON — le monde flottant : déplacer
{id:'amaterasu',n:'Amaterasu',pan:'J',cost:{d:1},w:{e:['move'],tz:0},do:[PL('h',{max:1})]},
{id:'susanoo',n:'Susanoo',pan:'J',br:'C',cost:{d:1},w:{e:['move']},do:[BO({other:1})]},
{id:'inari',n:'Inari',pan:'J',cost:{},w:{e:['bounce']},do:[MV({any:1})]},
{id:'fujin',n:'Fūjin',pan:'J',cost:{},w:{e:['discard']},do:[MV({})]},
{id:'tengu',n:'Le Tengu',pan:'J',br:'E',cost:{},w:{e:['move'],adj:1},do:[RE({})]},
{id:'tanuki',n:'Le Tanuki',pan:'J',cost:{d:2},w:{e:['recover']},do:[AC({adj:1})]},
{id:'kitsune',n:'Kitsune',pan:'J',br:'N',cost:{cb:3},w:{e:['move'],adj:1},do:[PL('h',{max:0})]},
{id:'jorogumo',n:'Jorōgumo',pan:'J',cost:{d:1},w:{e:['move'],adj:1},do:[DI(1)]},
// CELTES — les marées reprennent ce qu'elles donnent : remonter
{id:'morrigan',n:'La Morrígan',pan:'C',cost:{cd:2},w:{e:['discard']},do:[BO({other:1})]},
{id:'cernunnos',n:'Cernunnos',pan:'C',cost:{},w:{e:['bounce'],both:1},do:[D(1)]},
{id:'manannan',n:'Manannán',pan:'C',cost:{},w:{e:['bounce']},do:[DI(1)]},
{id:'dagda',n:'Le Dagda',pan:'C',br:'E',cost:{d:1},w:{e:['draw']},do:[RE({})]},
{id:'brigid',n:'Brigid',pan:'C',cost:{},arr:[BO({other:1}),D(1)]},
{id:'selkie',n:'La Selkie',pan:'C',br:'E',cost:{},w:{e:['recover']},do:[BO({})]},
{id:'puca',n:'Le Púca',pan:'C',cost:{b:1},arr:[{o:'swap'}]},
{id:'banshee',n:'La Banshee',pan:'C',br:'M',cost:{hm:3},w:{e:['sac','bounce'],both:1},do:[MILL(1)]},
// PRIMORDIAUX — hors de tout panthéon, pièces souples
{id:'ouroboros',n:'Ouroboros',pan:'P',cost:{d:1},arr:[AC({adj:1})]},
{id:'moires',n:'Les Moires',pan:'P',cost:{},arr:[D(3),DI(2)]},
{id:'phenix',n:'Le Phénix',pan:'P',cost:{},w:{e:['discard'],self:1},do:[PL('d',{that:1})]},
{id:'chimere',n:'La Chimère',pan:'P',cost:{d:2},w:{e:['sac','bounce']},do:[D(1)]},
{id:'golem',n:'Le Golem',pan:'P',cost:{x:2},w:{e:['draw','recover','bounce']},do:[MV({self:1})]},
{id:'pandore',n:'Pandore',pan:'P',cost:{d:1},arr:[MILL(3),PL('d',{max:1})]},
// v0.9 — toujours ajouter à la FIN : book.json, puzzles.json et les parties utilisent les numéros de cartes
{id:'meduse',n:'Méduse',pan:'G',cost:{d:2},arr:[{o:'oppSac'}],rip:'sac'},
{id:'atlas',n:'Atlas',pan:'G',cost:{d:1},pts:3,keep:1},
{id:'seth',n:'Seth',pan:'E',cost:{},arr:[{o:'oppDiscard',n:1}]},
{id:'maat',n:'Maât',pan:'E',cost:{},arr:[{o:'tuck',n:2},D(1)],rip:'bounce'},
{id:'tlalte',n:'Tlaltecuhtli',pan:'M',cost:{s:1},arr:[{o:'oppSac',max:1}]},
{id:'tonatiuh',n:'Tonatiuh',pan:'M',cost:{d:1},arr:[{o:'mill',per:1}]},
{id:'valkyries',n:'Les Valkyries',pan:'N',cost:{d:1},arr:[PL('d',{max:0}),PL('h',{max:0})]},
{id:'jormun',n:'Jörmungand',pan:'N',cost:{d:1},arr:[{o:'oppBounce'}],rip:'bounce'},
{id:'raijin',n:'Raijin',pan:'J',cost:{d:1},w:{e:['play'],free:1,opp:1},do:[{o:'oppDiscard',n:1}]},
{id:'ebisu',n:'Ebisu',pan:'J',cost:{},arr:[D(1),D(2,{if:'behind'})]},
{id:'changelin',n:'Le Changelin',pan:'C',cost:{d:2},arr:[{o:'take'}]},
{id:'dana',n:'Dana',pan:'C',cost:{},ward:1},
{id:'charybde',n:'Charybde',pan:'G',cost:{d:1},w:{e:['play'],other:1,from:'h'},do:[MILL(4)]},
{id:'apophis',n:'Apophis',pan:'E',cost:{s:1},arr:[MILL(9)]},
{id:'itzpa',n:'Itzpapalotl',pan:'M',cost:{d:1},arr:[{o:'oppSac',max:0},MILL(3)],rip:'sac'},
{id:'nidhogg',n:'Nídhögg',pan:'N',cost:{d:1},w:{e:['draw'],opp:1},do:[MILL(3)]},
{id:'komainu',n:'Les Komainu',pan:'J',cost:{d:1},ward:2,rip:'bounce'},
{id:'cerridwen',n:'Cerridwen',pan:'C',cost:{},arr:[{o:'tuck',n:4}],rip:'bounce'},
];
});
