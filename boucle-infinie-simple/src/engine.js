/* Moteur de Boucle Infinie, version simple : règles pures, état JSON clonable. Navigateur + Node. */
(function(r,f){if(typeof module=='object')module.exports=f(require('./cards.js'));else r.ENGINE=f(r.CARDS);})(this,function(CARDS){
const VERSION='simple 0.2';
const R={HAND:[4,5],LIMIT:8,DRAW:3,ATK:2,CAP:160}; // ATK : cartes à défausser pour l'action « attaquer »
const N=CARDS.length,U=-1; // U = carte inconnue (recherche des bots)
const IX={};CARDS.forEach((c,i)=>{IX[c.id]=i;});
const ADJ=[...Array(9)].map((_,i)=>{const r=i/3|0,c=i%3,o=[];if(r)o.push(i-3);if(r<2)o.push(i+3);if(c)o.push(i-1);if(c<2)o.push(i+1);return o;});
const score=(S,k)=>S.p[k].b.reduce((n,c)=>n+(c!==-2?1:0),0),deckN=S=>S.sim?(S.left==null?99:S.left):S.deck.length;
function rnd(S){let t=S.rng=(S.rng+0x6D2B79F5)|0;t=Math.imul(t^t>>>15,1|t);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
function shuffle(S,a){for(let i=a.length-1;i>0;i--){const j=rnd(S)*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;}
function newGame(seed){
  const S={v:VERSION,rng:seed|0,deck:[],d:[],p:[{b:Array(9).fill(-2),h:[]},{b:Array(9).fill(-2),h:[]}],cur:0,turn:1,fin:null,ph:'main',pend:[],fx:null,hold:null,atk:null,hist:[],trace:[],win:null,log:[],sim:0};
  S.deck=shuffle(S,[...Array(N).keys()]);
  for(let k=0;k<2;k++)for(let i=0;i<R.HAND[k];i++)S.p[k].h.push(S.deck.pop());
  return S;}
const clone=S=>({...S,deck:S.deck.slice(),d:S.d.slice(),p:S.p.map(q=>({b:q.b.slice(),h:q.h.slice()})),pend:S.pend.slice(),fx:S.fx?{...S.fx}:null,hist:S.hist.slice(),trace:S.trace.slice(),log:S.sim?S.log:S.log.slice()});
const log=(S,o)=>{if(!S.sim)S.log.push({t:S.turn,p:S.cur,...o});};
const rm=(a,x)=>{const i=a.indexOf(x);if(i<0)return false;a.splice(i,1);return true;};
const top=S=>{if(S.sim){if(S.left===0)return null;if(S.left>0)S.left--;return U;}return S.deck.length?S.deck.pop():null;};
const AUTO={draw:1,kill:1,back:1}; // sans choix : se résolvent aussitôt
const empty=b=>{const r=[];for(let p=0;p<9;p++)if(b[p]===-2)r.push(p);return r;};
function drawN(S,k,n,by){const g=[];for(let i=0;i<n;i++){const c=top(S);if(c==null)break;S.p[k].h.push(c);g.push(c);}
  if(!g.length)return;log(S,{k:'draw',cs:g,by,p:k,react:k!==S.cur?1:0});if(k===S.cur&&by==null)emit(S,'draw');} // seule l'ACTION de piocher déclenche : aucune boucle ne peut dépendre de la pioche
/* un événement de mon tour : mes cartes réagissent ; cards = cartes concernées */
function emit(S,e,cards){
  const me=S.p[S.cur];
  for(const i of me.b.slice()){if(i<0)continue;const w=CARDS[i].w;if(!w||w.opp||w.e!==e||(w.self&&!cards.includes(i)))continue;trigger(S,i);}
}
function trigger(S,i){const s=CARDS[i].do;if(!AUTO[s.o]){S.pend.push(i);return;}
  if(s.o==='draw')drawN(S,S.cur,s.n,i);
  else if(s.o==='kill'){const q=S.p[S.cur].b.indexOf(i),c=q<0?-2:S.p[1-S.cur].b[q];if(c!==-2)destroy(S,c,i);}}
/* une carte adverse est détruite : l'adversaire réagit d'abord, puis moi */
function destroy(S,c,by){const o=1-S.cur,op=S.p[o],q=op.b.indexOf(c);op.b[q]=-2;
  const back=c>=0&&CARDS[c].do.o==='back';(back?op.h:S.d).push(c);log(S,{k:'kill',c,at:q,by,back:back?1:0});
  for(const i of op.b.concat(c))if(i>=0&&CARDS[i].w&&CARDS[i].w.opp&&CARDS[i].w.e==='kill'&&CARDS[i].do.o==='draw')drawN(S,o,CARDS[i].do.n,i);
  emit(S,'kill');}
function place(S,c,p,by){S.p[S.cur].b[p]=c;log(S,{k:'place',c,at:p,by,free:by!=null?1:0});
  if(by!=null)for(const i of S.p[1-S.cur].b)if(i>=0&&CARDS[i].w&&CARDS[i].w.opp&&CARDS[i].w.e==='free')drawN(S,1-S.cur,CARDS[i].do.n,i);
  if(c>=0&&!CARDS[c].w)trigger(S,c);
  emit(S,'play',[c]);}
function targets(S,i){const s=CARDS[i].do,me=S.p[S.cur];
  if(s.o==='move')return score(S,S.cur)?me.b.filter(c=>c!==-2):[];
  if(s.o==='bounce')return me.b.filter(c=>c!==-2&&!(s.other&&c===i));
  if(!empty(me.b).length)return[];
  return[...new Set((s.o==='playd'?S.d:me.h).filter(c=>c>=0))];}
const ready=(S,i)=>S.p[S.cur].b.includes(i)&&targets(S,i).length>0; // l'effet d'une carte qui a quitté le jeu est perdu
function legal(S){
  if(S.win!=null)return[];const me=S.p[S.cur],op=S.p[1-S.cur];
  if(S.ph==='main'){const r=[{a:'draw'}],ok=empty(me.b).length,at=op.b.some(c=>c!==-2);for(const c of me.h){if(ok&&c>=0)r.push({a:'play',c});if(at&&me.h.length>=R.ATK)r.push({a:'atk',c});}return r;}
  if(S.ph==='atkpay')return[...new Set(me.h)].map(c=>({a:'pick',c}));
  if(S.ph==='atk')return op.b.filter(c=>c!==-2).map(c=>({a:'pick',c}));
  if(S.ph==='limit')return[...new Set(me.h)].map(c=>({a:'pick',c}));
  if(S.hold!=null)return empty(me.b).map(p=>({a:'cell',p}));
  if(S.fx){if(S.fx.t==null)return targets(S,S.fx.c).map(c=>({a:'pick',c})).concat({a:'skip'});
    return(CARDS[S.fx.c].do.o==='move'?ADJ[me.b.indexOf(S.fx.t)]:empty(me.b)).map(p=>({a:'cell',p}));}
  const r=[],seen={};S.pend.forEach((c,i)=>{if(seen[c]||!ready(S,c))return;seen[c]=1;r.push({a:'res',i});});r.push({a:'end'});return r;}
const has=(a,b)=>{const m={};for(const x of a)m[x]=(m[x]||0)+1;for(const x of b)if(!m[x]--)return false;return true;}; // a contient b
/* boucle : un effet déjà résolu ce tour-ci se présente de nouveau, avec les mêmes cartes en jeu et au moins les mêmes en main */
function loopAt(S){const me=S.p[S.cur];
  for(const h of S.hist){if(!S.pend.includes(h.c)||!has(S.pend,h.pk)||h.b!==me.b.filter(c=>c!==-2).sort((a,b)=>a-b).join()||h.o!==S.p[1-S.cur].b.filter(c=>c!==-2).length||!has(me.h,h.h)||!has(S.d,h.d))continue;return h;}return null;}
function settle(S){ // après chaque action : boucle ? encore un effet possible ? sinon fin du tour
  S.fx=null;S.hold=null;S.ph='chain';S.pend=S.pend.filter(i=>S.p[S.cur].b.includes(i));const h=loopAt(S);
  if(h){S.cycle=S.trace.slice(h.at);S.win=S.cur;S.how='loop';S.ph='over';log(S,{k:'loop',cs:S.cycle.slice()});return S;}
  if(!S.pend.some(i=>ready(S,i)))endTurn(S);return S;}
function endTurn(S){S.pend=[];S.fx=null;S.hold=null;S.hist=[];S.trace=[];
  if(S.p[S.cur].h.length>R.LIMIT&&!S.sim){S.ph='limit';return;}
  if(S.fin===S.cur||S.turn>=R.CAP)return finish(S);
  if(S.fin==null&&!deckN(S)){S.fin=1-S.cur;log(S,{k:'fin'});}
  S.cur=1-S.cur;S.turn++;S.ph='main';}
function finish(S){const a=score(S,0),b=score(S,1),d=a-b||S.p[0].h.length-S.p[1].h.length;S.win=d>0?0:d<0?1:-1;S.how='count';S.score=[a,b];S.ph='over';log(S,{k:'count',sc:[a,b]});}
function apply(S,m){const me=S.p[S.cur];
  if(S.ph==='main'){
    if(m.a==='draw'){if(deckN(S))drawN(S,S.cur,R.DRAW);else log(S,{k:'pass'});return settle(S);}
    rm(me.h,m.c);if(m.a==='atk'){S.d.push(m.c);S.atk=[m.c];S.ph=R.ATK>1?'atkpay':'atk';return S;}
    S.hold=m.c;S.ph='hold';return S;}
  if(S.ph==='atkpay'){rm(me.h,m.c);S.d.push(m.c);S.atk=S.atk.concat(m.c);if(S.atk.length>=R.ATK)S.ph='atk';return S;}
  if(S.ph==='atk'){log(S,{k:'atk',cs:S.atk,o:m.c});S.atk=null;destroy(S,m.c);return settle(S);}
  if(S.ph==='limit'){rm(me.h,m.c);S.d.push(m.c);log(S,{k:'limit',c:m.c});if(me.h.length<=R.LIMIT)endTurn(S);return S;}
  if(S.hold!=null){const c=S.hold;S.hold=null;place(S,c,m.p);return settle(S);}
  if(S.fx){const f=S.fx,o=CARDS[f.c].do.o;
    if(m.a==='skip')return settle(S);
    if(f.t==null){
      if(o==='bounce'){me.b[me.b.indexOf(m.c)]=-2;me.h.push(m.c);log(S,{k:'bounce',c:m.c,by:f.c});emit(S,'bounce',[m.c]);return settle(S);}
      f.t=m.c;return S;}
    if(o==='move'){const p=me.b.indexOf(f.t),q=me.b[m.p];me.b[m.p]=f.t;me.b[p]=q;const cs=q!==-2?[f.t,q]:[f.t];log(S,{k:'move',cs,by:f.c});emit(S,'move',cs);return settle(S);}
    rm(o==='playd'?S.d:me.h,f.t);place(S,f.t,m.p,f.c);return settle(S);}
  if(m.a==='end'){endTurn(S);return S;}
  const c=S.pend[m.i];S.hist.push({c,pk:S.pend.slice(),b:me.b.filter(x=>x!==-2).sort((a,b)=>a-b).join(),o:S.p[1-S.cur].b.filter(x=>x!==-2).length,h:me.h.slice(),d:S.d.slice(),at:S.trace.length});
  S.pend.splice(m.i,1);S.trace.push(c);S.fx={c,t:null};S.ph='fx';log(S,{k:'res',c});return S;}
return{VERSION,R,N,U,IX,ADJ,CARDS,newGame,clone,legal,apply,score,deckN,targets,ready,empty};
});
