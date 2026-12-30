/* Boucle Infinie, version simple. Une carte = UN déclencheur + UN effet. Aucun coût. Le texte est généré par text.js.
 w : déclencheur « quand vous… » : play (jouez une carte), draw (votre action est de piocher), move (déplacez), bounce (remontez), kill (détruisez)
     self : seulement cette carte ; opp : « quand l'adversaire… »
 sans w : effet d'arrivée.
 do : draw n | kill (la carte adverse en face) | move | bounce (other : une autre carte) | play (de la main) | playd (de la défausse) | back (cette carte remonte)
 pan : panthéon, pour l'illustration seulement. */
(function(r,f){if(typeof module=='object')module.exports=f();else r.CARDS=f();})(this,function(){
const c=(id,n,pan,w,o,x)=>({id,n,pan,w:w?{e:w,...(x&&x.w)}:null,do:{o,...(x&&x.d)}});
return [
// LA ROUE — jouer → déplacer → remonter → jouer
c('sleipnir','Sleipnir','N','play','move'),
c('quetzal','Quetzalcóatl','M','play','move'),
c('fujin','Fūjin','J','play','move'),
c('hermes','Hermès','G','play','move'),
c('susanoo','Susanoo','J','move','bounce'),
c('morrigan','La Morrígan','C','move','bounce'),
c('selkie','La Selkie','C','move','bounce'),
c('inari','Inari','J','move','bounce'),
c('freyja','Freyja','N','bounce','play'),
c('sisyphe','Sisyphe','G','bounce','play'),
c('hel','Hel','N','bounce','play'),
c('manannan','Manannán','C','bounce','play'),
// ARRIVÉE
c('meduse','Méduse','G',null,'kill'),
c('thor','Thor','N',null,'kill'),
c('jormun','Jörmungand','N',null,'kill'),
c('tlalte','Tlaltecuhtli','M',null,'kill'),
c('ammout','Ammout','E',null,'kill'),
c('apophis','Apophis','E',null,'kill'),
c('pythie','La Pythie','G',null,'draw',{d:{n:2}}),
c('moires','Les Moires','P',null,'draw',{d:{n:2}}),
c('ebisu','Ebisu','J',null,'draw',{d:{n:2}}),
c('dana','Dana','C',null,'play'),
c('valkyries','Les Valkyries','N',null,'play'),
c('coatlicue','Coatlicue','M',null,'play'),
c('orphee','Orphée','G',null,'playd'),
c('osiris','Osiris','E',null,'playd'),
c('persephone','Perséphone','G',null,'playd'),
c('mictlan','Mictlantecuhtli','M',null,'playd'),
c('brigid','Brigid','C',null,'bounce',{d:{other:1}}),
c('xolotl','Xólotl','M',null,'bounce',{d:{other:1}}),
// RÉACTIONS
c('athena','Athéna','G',null,'move'),
c('promethee','Prométhée','G','draw','play'),
c('cernunnos','Cernunnos','C','bounce','draw',{d:{n:1}}),
c('seth','Seth','E',null,'move'),
c('tezca','Tezcatlipoca','M','move','kill',{w:{self:1}}),
c('cerbere','Cerbère','G','kill','draw',{d:{n:2}}),
c('odin','Odin','N','kill','playd'),
c('huitzi','Huitzilopochtli','M','move','kill',{w:{self:1}}),
c('heimdall','Heimdall','N',null,'draw',{d:{n:2}}),
c('phenix','Le Phénix','P','kill','back',{w:{opp:1,self:1}}),
];
});
