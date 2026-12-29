/* Génère le texte français d'une carte depuis ses données. */
(function(r,f){if(typeof module=='object')module.exports=f();else r.TEXT=f();})(this,function(){
const Z=['au Ciel','sur Terre','aux Enfers'];
const num=['zéro','une','deux','trois','quatre','cinq','six','sept','huit','neuf'];
const S=n=>n>1?'s':'';
const cards=(n)=>`${num[n]} carte${S(n)}`;
const maxT=m=>m==null?'':m===0?' sans coût':` de coût ${m} ou moins`;
function tgt(s){ // cible sur son plateau
  if(s.self)return CUR.w&&CUR.w.self||CUR.arr?'cette carte':CUR.n.replace(/^L(e|a|es) /,(m,x)=>'l'+x+' ');
  let t=s.adj?'une carte voisine':s.other?'une autre carte':s.diff?DIF():'une carte';
  if(s.zone!=null)t+=' située '+Z[s.zone];
  return t+maxT(s.max);
}
function step(s,card){if(card)CUR=card;
  switch(s.o){
    case'draw':return `piochez ${cards(s.n)}`;
    case'mill':if(s.per)return 'défaussez de la pioche autant de cartes que vous en avez en jeu';return `défaussez ${s.n>1?`les ${num[s.n]} premières cartes`:'la première carte'} de la pioche`;
    case'discard':return `défaussez ${cards(s.n)} de votre main`;
    case'move':return `déplacez ${tgt(s)}${s.any?' de n’importe quel plateau':''}`;
    case'sac':return `sacrifiez ${tgt(s)}`;
    case'recover':return s.that?'récupérez-la':`récupérez ${s.diff?DIF():'une carte'}${maxT(s.max)}`;
    case'bounce':return `remontez ${tgt(s)}`;
    case'play':return s.that?'jouez-la gratuitement':s.diff?`jouez gratuitement ${s.from=='d'?'de la défausse':'de votre main'} ${DIF()}${maxT(s.max)}`:`jouez gratuitement une carte${maxT(s.max)} ${s.from=='d'?'de la défausse':'de votre main'}`;
    case'act':return `activez ${tgt(s)}${s.orOpp?' ou une carte adverse':''}`;
    case'oppDiscard':return `${CUR.w?'il':'l’adversaire'} défausse ${cards(s.n)} de sa main au hasard`;
    case'tuck':return `remettez ${cards(s.n)} de la défausse sous la pioche`;
    case'take':return `prenez une carte adverse${maxT(s.max)} et posez-la sur une case vide de votre plateau`;
    case'oppBounce':return 'remontez une carte adverse dans la main de son propriétaire';
    case'oppMove':return 'déplacez une carte adverse';
    case'swap':return 'échangez cette carte avec une carte adverse';
    case'oppSac':return `sacrifiez une carte adverse${maxT(s.max)}`;
  }
  return '?'+s.o;
}
let CUR={n:''};
const DIF=()=>'une autre carte que celle '+({discard:'défaussée',play:'jouée',bounce:'remontée',recover:'récupérée',move:'déplacée',sac:'sacrifiée'}[CUR.w&&CUR.w.e[0]]||'qui a réagi');
const steps=a=>a.map((s)=>(s.if==='behind'?'si l’adversaire a plus de cartes en jeu que vous, ':'')+step(s)).join(', puis ');
const PV={draw:'piochez',discard:'défaussez',move:'déplacez',sac:'sacrifiez',recover:'récupérez',bounce:'remontez',play:'jouez'};
const P3={draw:'pioche',discard:'défausse',move:'déplace',sac:'sacrifie',recover:'récupère',bounce:'remonte',play:'joue'};
function trig(w){
  const hub={'sac,bounce':w.both?'une carte quitte un plateau':w.self?'cette carte quitte votre plateau':'une carte quitte votre plateau','discard,sac':'une carte rejoint la défausse','draw,recover,bounce':'une carte rejoint votre main'}[w.e.join()];
  if(hub)return `Chaque fois qu’${hub}`.replace('qu’cette','que cette');
  const vs=w.e.map(e=>PV[e]);
  const v=vs.length>1?vs.slice(0,-1).join(', ')+' ou '+vs[vs.length-1]:vs[0];
  let o='';
  if(w.e[0]=='draw'&&w.e.length==1)o='';
  else if(w.self)o=' cette carte';
  else if(w.adj)o=w.e[0]=='move'?' une carte à côté de celle-ci':' une carte voisine';
  else o=w.other?' une autre carte':' une carte';
  if(w.own)o+=' de votre plateau';
  if(w.free)o+=' gratuitement';
  if(w.from=='d')o+=' depuis la défausse';
  if(w.from=='h')o+=' depuis votre main';
  if(w.tz!=null)o+=['  vers le Ciel',' vers la Terre',' vers les Enfers'][w.tz].replace('  ',' ');
  if(w.both)return `Chaque fois qu’un joueur ${P3[w.e[0]]}${o}`;
  if(w.opp)return `Chaque fois que l’adversaire ${P3[w.e[0]]}${o}`;
  return `Chaque fois que vous ${v}${o}`;
}
const cap=s=>s[0].toUpperCase()+s.slice(1);
function parts(c){CUR=c;const r=[];
  if(c.zone)r.push({k:'z',t:`Se place ${c.zone.map(z=>Z[z]).join(' ou ')}.`});
  if(c.rip)r.push({k:'r',t:`Riposte : quand l’adversaire crée une boucle, défaussez cette carte de votre main pour ${c.rip==='sac'?'sacrifier':'remonter'} une de ses cartes en jeu.`});
  if(c.ward)r.push({k:'s',t:`L’adversaire ne peut ni viser ni remplacer ${c.ward===2?'cette carte, ni ':''}vos cartes voisines de celle-ci.`});
  if(c.pts)r.push({k:'s',t:'À la fin de la pioche, cette carte compte pour '+num[c.pts]+' cartes en jeu.'});
  if(c.keep)r.push({k:'s',t:'Quand vous la défaussez de la pioche, prenez-la en main.'});
  if(c.arr)r.push({k:'a',t:`Arrivée : ${steps(c.arr)}.`});
  if(c.w)r.push({k:'w',t:`${trig(c.w)}, ${steps(c.do)}.`});
  return r;}
function cost(c){const k=c.cost||{},r=[];
  if(k.d)r.push(`défausser ${cards(k.d)}`);if(k.s)r.push(`sacrifier ${cards(k.s)}`);if(k.b)r.push(`remonter ${cards(k.b)}`);
  if(k.x)r.push(`remettre ${cards(k.x)} de la défausse sous la pioche`);
  if(k.cd)r.push(`avoir au moins ${cards(k.cd)} dans la défausse`);if(k.cb)r.push(`avoir au moins ${cards(k.cb)} sur votre plateau`);
  if(k.hm!=null)r.push(k.hm?`avoir au plus ${num[k.hm]} autre${S(k.hm)} carte${S(k.hm)} en main`:'n’avoir aucune autre carte en main');if(k.co)r.push(`l’adversaire a au moins ${cards(k.co)} sur son plateau`);
  return r.length?cap(r.join(' et ')):'Gratuit';}
return {parts,cost,step,steps,trig,full:c=>`${c.n} [${cost(c)}] ${parts(c).map(p=>p.t).join(' ')}`};
});
