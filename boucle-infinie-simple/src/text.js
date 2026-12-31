/* Génère le texte français d'une carte depuis ses données. */
(function(r,f){if(typeof module=='object')module.exports=f();else r.TEXT=f();})(this,function(){
const WHEN={play:'Quand vous jouez une carte',draw:'Quand votre action est de piocher',move:'Quand vous déplacez une carte',bounce:'Quand vous remontez une carte',kill:'Quand vous détruisez une carte'};
const num=['zéro','une','deux','trois'];
function step(s){switch(s.o){
  case'draw':return `piochez ${num[s.n]} carte${s.n>1?'s':''}`;
  case'kill':return 'détruisez la carte adverse en face';
  case'killc':return 'détruisez la carte adverse de votre choix';
  case'move':return 'déplacez une carte';
  case'bounce':return s.other?'remontez une autre carte':'remontez une carte';
  case'play':return 'jouez gratuitement une carte de votre main';
  case'playd':return 'jouez gratuitement une carte de la défausse';
  case'back':return 'remontez-la en main';}return '?';}
function when(c){const w=c.w;if(!w)return 'Arrivée';
  if(w.opp)return w.self?'Quand l’adversaire détruit cette carte':w.e==='kill'?'Quand l’adversaire détruit une de vos cartes':'Quand l’adversaire joue gratuitement une carte';
  return w.self?'Quand vous déplacez cette carte':WHEN[w.e];}
const text=c=>`${when(c)}${c.w?', ':' : '}${step(c.do)}${c.w&&c.do.o==='kill'?(/^[AEIOUYHÉ]/.test(c.n)?' d’':' de ')+c.n:''}.`;
return {step,when,text,parts:c=>[{t:text(c)}],full:c=>`${c.n} [rang ${c.r}${c.r>1?`, coût : défausser ${num[c.r-1]} carte${c.r>2?'s':''}`:', sans coût'}]. ${text(c)}`};
});
