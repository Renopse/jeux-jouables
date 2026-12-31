/* Boucle Infinie, version simple. Une carte = un RANG (1 à 3) + UN déclencheur + UN effet. Aucun coût. Le texte est généré par text.js.
 r : rang. f : famille (essai de contrainte RANG:3 seulement).
 w : déclencheur « quand vous… » : play (jouez une carte), draw (votre action est de piocher), move (déplacez), bounce (remontez), kill (détruisez)
     self : seulement cette carte ; opp : « quand l'adversaire… »
 sans w : effet d'arrivée.
 do : draw n | kill (la carte adverse en face) | killc (la carte adverse de son choix) | move | bounce (other : une autre carte) | play (de la main) | playd (de la défausse) | back (cette carte remonte)
 pan : panthéon, pour l'illustration seulement. */
(function(r,f){if(typeof module=='object')module.exports=f();else r.CARDS=f();})(this,function(){
const F={G:0,E:0,M:1,J:1,N:2,C:2,P:0};
const c=(r,id,n,pan,w,o,x)=>({id,n,pan,r,f:F[pan],w:w?{e:w,...(x&&x.w)}:null,do:{o,...(x&&x.d)}});
return [
// RANG 1 — les fondations
c(1,'sleipnir','Sleipnir','N','play','move'),
c(1,'quetzal','Quetzalcóatl','M','play','move'),
c(1,'hermes','Hermès','G','play','move'),
c(1,'seth','Seth','E',null,'move'),
c(1,'pythie','La Pythie','G',null,'draw',{d:{n:2}}),
c(1,'moires','Les Moires','P',null,'draw',{d:{n:2}}),
c(1,'brigid','Brigid','C',null,'bounce',{d:{other:1}}),
c(1,'fujin','Fūjin','J','move','draw',{w:{self:1},d:{n:1}}),
c(1,'huitzi','Huitzilopochtli','M','move','draw',{w:{self:1},d:{n:1}}),
c(2,'tezca','Tezcatlipoca','M','move','kill',{w:{self:1}}),
c(1,'cernunnos','Cernunnos','C','bounce','draw',{d:{n:1}}),
c(1,'tlalte','Tlaltecuhtli','M',null,'draw',{d:{n:2}}),
// RANG 2
c(2,'susanoo','Susanoo','J','move','bounce'),
c(2,'morrigan','La Morrígan','C','move','bounce'),
c(2,'selkie','La Selkie','C',null,'bounce',{d:{other:1}}),
c(2,'dana','Dana','C',null,'play'),
c(2,'valkyries','Les Valkyries','N',null,'play'),
c(2,'coatlicue','Coatlicue','M',null,'play'),
c(1,'orphee','Orphée','G',null,'move'),
c(1,'persephone','Perséphone','G',null,'draw',{d:{n:2}}),
c(2,'meduse','Méduse','G',null,'kill'),
c(2,'jormun','Jörmungand','N',null,'kill'),
c(3,'raijin','Raijin','J','play','kill'),
c(3,'athena','Athéna','G','move','killc',{w:{self:1}}),
c(2,'cerbere','Cerbère','G','kill','draw',{d:{n:2}}),
c(2,'ammout','Ammout','E','move','draw',{d:{n:1}}),
// RANG 3 — les sommets
c(3,'freyja','Freyja','N','bounce','play'),
c(3,'sisyphe','Sisyphe','G','bounce','draw',{d:{n:2}}),
c(3,'hel','Hel','N','bounce','play'),
c(3,'heimdall','Heimdall','N','bounce','kill'),
c(3,'manannan','Manannán','C','bounce','killc'),
c(3,'thor','Thor','N',null,'killc'),
c(3,'odin','Odin','N','kill','playd'),
c(3,'osiris','Osiris','E',null,'playd'),
c(3,'mictlan','Mictlantecuhtli','M',null,'playd'),
c(2,'apophis','Apophis','E',null,'draw',{d:{n:3}}),
];
});
