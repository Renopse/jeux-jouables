/* Moteur de Boucle Infinie : règles pures, état JSON clonable. Navigateur + Node. */
(function(r,f){if(typeof module=='object')module.exports=f(require('./cards.js'));else r.ENGINE=f(r.CARDS);})(this,function(CARDS){
const VERSION='0.9.1';
const R={LOOPS:1,HAND:[5,6],GIFT:1,GDRAW:0,LIMIT:8,DRAW:2,CAP:160}; // réglages
const N=CARDS.length,U=-1; // U = carte inconnue (utilisée par la recherche des bots)
const IX={};CARDS.forEach((c,i)=>{IX[c.id]=i;});
const cv=CARDS.map(c=>{const k=c.cost||{};return c.cv!=null?c.cv:(k.d||0)+(k.s||0)+(k.b||0)+(k.x||0)+(k.cd||k.cb||k.hm!=null||k.co?1:0);});
const pts=c=>CARDS[c]&&CARDS[c].pts||1,score=(S,k)=>S.p[k].b.reduce((n,c)=>n+(c>=0||c===U?pts(c):0),0); // cartes en jeu
const deckN=S=>S.sim?(S.left==null?99:S.left):S.deck.length;
const ADJ=[...Array(9)].map((_,i)=>{const r=i/3|0,c=i%3,o=[];if(r)o.push(i-3);if(r<2)o.push(i+3);if(c)o.push(i-1);if(c<2)o.push(i+1);return o;});
const usesThat=CARDS.map(c=>(c.do||[]).some(s=>s.that)),needX=CARDS.map(c=>(c.do||[]).some(s=>s.that||s.diff));
const byE={};CARDS.forEach((c,i)=>{if(c.w)c.w.e.forEach(e=>(byE[e]=byE[e]||[]).push(i));});
function rnd(S){let t=S.rng=(S.rng+0x6D2B79F5)|0;t=Math.imul(t^t>>>15,1|t);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
function shuffle(S,a){for(let i=a.length-1;i>0;i--){const j=rnd(S)*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;}
function newGame(seed,opts){
  const S={v:VERSION,rng:seed|0,deck:[],d:[],p:[{b:Array(9).fill(-2),h:[]},{b:Array(9).fill(-2),h:[]}],cur:0,turn:1,fin:null,ph:'main',pend:[],fx:null,hold:null,hist:[],trace:[],pl:[],win:null,loop:0,log:[],sim:0};
  S.deck=shuffle(S,[...Array(N).keys()].filter(i=>!CARDS[i].off));
  for(let k=0;k<2;k++)for(let i=0;i<R.HAND[k];i++)S.p[k].h.push(S.deck.pop());
  return S;
}
function clone(S){return{...S,deck:S.deck.slice(),d:S.d.slice(),p:[{b:S.p[0].b.slice(),h:S.p[0].h.slice()},{b:S.p[1].b.slice(),h:S.p[1].h.slice()}],pend:S.pend.slice(),fx:S.fx?{...S.fx,acc:S.fx.acc.slice()}:null,hold:S.hold?{...S.hold,paid:S.hold.paid.slice()}:null,hist:S.hist.slice(),trace:S.trace.slice(),pl:S.pl.slice(),log:S.sim?S.log:S.log.slice()};}
const log=(S,o)=>{if(!S.sim)S.log.push({t:S.turn,...o,at:o.p,p:o.react?o.p:S.cur});};
function rm(a,x){const i=a.indexOf(x);if(i<0)return false;a.splice(i,1);return true;}
function takeTop(S){ // la pioche ne se reforme jamais
  if(S.sim){if(S.left===0)return null;if(S.left>0)S.left--;return U;}
  return S.deck.length?S.deck.pop():null;
}
const under=(S,c)=>{S.deck.unshift(c);if(S.left!=null)S.left++;}; // sous la pioche
/* Garde (ward) : l'adversaire ne peut ni viser ni remplacer les cartes voisines (ward:2 : ni celle-ci) */
const warded=(b,p)=>b[p]>=0&&CARDS[b[p]].ward===2||ADJ[p].some(q=>b[q]>=0&&CARDS[b[q]].ward);
const oppB=S=>{const b=S.p[1-S.cur].b;return b.filter((c,p)=>c>=0&&!warded(b,p));};
/* un événement : liste de cartes concernées + cases (sur mon plateau, -1 sinon).
   « Chaque fois que vous défaussez une carte » compte CHAQUE carte : une action sur 2 cartes déclenche 2 fois.
   Exception : « chaque fois que vous piochez » (sans « une carte ») compte une fois par pioche. */
function emit(S,e,cards,cells,x){
  const me=S.p[S.cur],L=byE[e];if(!L)return;
  for(const i of L){
    const w=CARDS[i].w,pos=me.b.indexOf(i);
    if(w.opp||(!w.self&&pos<0))continue;
    if(w.free&&!(x&&x.free))continue;
    if(w.paid&&(x&&x.free))continue;
    if(w.from&&(!x||x.from!==w.from))continue;
    const n=e==='draw'&&w.e.length===1?1:cards.length;
    for(let k=0;k<n;k++){
      const c=cards[k],p=cells.length?cells[k]:-1;
      if(w.self&&(c!==i||(cells.length&&p<0)))continue; // une carte adverse ne réagit pas à mes actions
      if(w.e.includes('sac')&&w.e.includes('bounce')&&!w.self&&!w.both&&p<0)continue; // « quitte votre plateau »
      if(w.own&&p<0)continue;
      if(w.other&&c===i)continue;
      if(w.adj&&!(p>=0&&ADJ[pos].includes(p)))continue;
      if(w.zone!=null&&!(p>=0&&(p/3|0)===w.zone))continue;
      if(w.tz!=null&&!(p>=0&&(p/3|0)===w.tz&&(x.fromCells[k]/3|0)!==w.tz))continue;
      S.pend.push({c:i,k:'w',x:needX[i]?[c]:null});
    }
  }
  if(!S.sim)S.log[S.log.length-1]&&(S.log[S.log.length-1].e=e);
  react(S,e,e==='draw'?1:cards.length,x);
}
/* « chaque fois qu'un joueur » (w.both) et « chaque fois que l'adversaire » (w.opp) : pendant le tour adverse, l'effet se résout aussitôt, sans rien déclencher */
function react(S,e,times,x){
  const o=1-S.cur,op=S.p[o];
  for(const i of byE[e]){const w=CARDS[i].w;if(!(w.both||w.opp)||!op.b.includes(i)||(w.free&&!(x&&x.free)))continue;
    for(let t=0;t<times;t++)for(const s of CARDS[i].do){const got=[];
      if(s.o==='oppDiscard'){const h=S.p[S.cur].h;for(let k=0;k<s.n&&h.length;k++){const j=S.sim?Math.max(0,h.indexOf(U)):rnd(S)*h.length|0,c=h.splice(j,1)[0];S.d.push(c);got.push(c);}
        if(got.length)log(S,{k:'oppDiscard',cs:got,by:i,p:o,react:1});continue;}for(let k=0;k<s.n;k++){const c=takeTop(S);if(c==null)break;if(s.o==='mill'&&c>=0&&CARDS[c].keep){op.h.push(c);log(S,{k:'keep',c,p:o,react:1});continue;}got.push(c);(s.o==='draw'?op.h:S.d).push(c);}
      if(got.length)log(S,{k:s.o,cs:got,by:i,p:o,react:1});}}
}
const stepsOf=p=>p.k==='a'?CARDS[p.c].arr:CARDS[p.c].do;
const actsOther=CARDS.map(c=>(c.arr||c.do||[]).some(s=>s.o==='act'));
const canAct=c=>c>=0&&!actsOther[c]&&((CARDS[c].arr)||(CARDS[c].do&&!usesThat[c])); // une carte qui active ne peut pas être activée
/* cibles d'une étape ; renvoie liste de cartes (ou null si l'étape est automatique) */
function targets(S,f,s){
  const me=S.p[S.cur],op=S.p[1-S.cur],pos=me.b.indexOf(f.c);
  const onB=()=>{const r=[];for(let p=0;p<9;p++){const c=me.b[p];if(c<-1||c===-1)continue;
    if(s.self&&c!==f.c)continue;if(s.other&&c===f.c)continue;if(s.adj&&(pos<0||!ADJ[pos].includes(p)))continue;
    if(s.zone!=null&&(p/3|0)!==s.zone)continue;if(s.max!=null&&cv[c]>s.max)continue;if(s.diff&&f.x&&f.x.includes(c))continue;r.push(c);}return r;};
  const flt=a=>{const r=[];for(const c of a){if(r.includes(c))continue;if(s.that&&!(f.x&&f.x.includes(c)))continue;if(s.diff&&c>=0&&f.x&&f.x.includes(c))continue;if(s.max!=null&&(c<0||cv[c]>s.max))continue;r.push(c);}return r;};
  switch(s.o){
    case'discard':return[...new Set(me.h)];
    case'move':return s.any?onB().concat(oppB(S)):onB();
    case'tuck':return[...new Set(S.d)];
    case'take':return oppB(S).filter(c=>(s.max==null||cv[c]<=s.max)&&freeCells(S,c).length);
    case'sac':case'bounce':return onB();
    case'act':return onB().concat(s.orOpp?oppB(S):[]).filter(c=>canAct(c)&&c!==f.c);
    case'recover':return flt(S.d);
    case'play':return flt(s.from==='d'?S.d:me.h).filter(c=>c>=0&&!(S.ban&&S.ban.includes(c))&&freeCells(S,c).length);
    case'swap':return pos<0?[]:oppB(S);
    case'oppBounce':case'oppMove':case'oppSac':return oppB(S).filter(c=>s.max==null||cv[c]<=s.max);
  }
  return null;
}
function cellsFor(S,c){const z=CARDS[c].zone,r=[];for(let p=0;p<9;p++)if(!z||z.includes(p/3|0))r.push(p);return r;}
const freeCells=(S,c)=>cellsFor(S,c).filter(p=>S.p[S.cur].b[p]===-2); // jouer gratuitement : case vide seulement
function payNeed(c){const k=CARDS[c].cost||{};return[...Array(k.d||0).fill('d'),...Array(k.s||0).fill('s'),...Array(k.b||0).fill('b'),...Array(k.x||0).fill('x')];}
function canPlay(S,c){if(c<0)return false;const me=S.p[S.cur],k=CARDS[c].cost||{},nb=me.b.filter(x=>x>=0).length;
  return me.h.length-1>=(k.d||0)&&nb>=(k.s||0)+(k.b||0)&&S.d.length>=Math.max(k.x||0,k.cd||0)&&nb>=(k.cb||0)&&(k.hm==null||me.h.length-1<=k.hm)&&(!k.co||S.p[1-S.cur].b.filter(x=>x>=0).length>=k.co);}
function legal(S){
  if(S.win!=null)return[];
  const me=S.p[S.cur];
  if(S.ph==='main'){const r=[];for(const c of me.h)if(canPlay(S,c))r.push({a:'play',c});r.unshift({a:'draw'});return r;} // on peut toujours piocher
  if(S.ph==='rip')return[...rips(S),{a:'norip'}];
  if(S.ph==='limit')return[...new Set(me.h)].map(c=>({a:'pick',c}));
  if(S.hold){
    if(S.hold.paid.length<S.hold.need.length){const t=S.hold.need[S.hold.paid.length];
      return(t==='d'?[...new Set(me.h)]:t==='x'?S.d.slice():me.b.filter(c=>c>=0)).map(c=>({a:'pick',c}));}
    {const z=cellsFor(S,S.hold.c),ob=S.p[1-S.cur].b;return z.concat(R.GIFT?z.filter(p=>ob[p]>=0&&!warded(ob,p)).map(p=>p+9):[]).map(p=>({a:'cell',p}));} // 9-17 : prendre la place d'une carte adverse
  }
  if(S.fx){
    const f=S.fx,s=stepsOf(f)[f.i];
    if(f.t!=null){ // carte choisie, reste la case
      if(s.o==='play'||s.o==='take')return freeCells(S,f.t).map(p=>({a:'cell',p}));
      const B=me.b.includes(f.t)&&s.o!=='oppMove'?me.b:S.p[1-S.cur].b,p=B.indexOf(f.t);return ADJ[p].map(p=>({a:'cell',p}));
    }
    const r=targets(S,f,s).map(c=>({a:'pick',c}));
    if(!f.acc.length&&f.i===0||!r.length)r.push({a:'skip'}); // facultatif, mais un effet commencé se termine
    return r;
  }
  const r=[],seen=new Set();S.pend.forEach((p,i)=>{const k=p.c+p.k+(p.x||'');if(seen.has(k))return;seen.add(k);r.push({a:'res',i});});
  r.push({a:'end'});return r;
}
function place(S,c,p,x){ // pose la carte (déjà retirée de sa zone)
  if(p>8){const op=S.p[1-S.cur],q=p-9,old=op.b[q];op.b[q]=-2;S.d.push(old);log(S,{k:'gift',c,p:q,over:old});emit(S,'sac',[old],[-1],{});op.b[q]=c;emit(S,'play',[c],[-1],x);const g=[];for(let i=0;i<R.GDRAW;i++){const t=takeTop(S);if(t!=null){S.p[S.cur].h.push(t);g.push(t);}}if(g.length){log(S,{k:'draw',cs:g,gift:1});emit(S,'draw',g,[],{});}return;}
  const me=S.p[S.cur],old=me.b[p];S.pl.push(c);
  if(old>=0){me.b[p]=-2;S.d.push(old);log(S,{k:'cover',c:old,p});emit(S,'sac',[old],[p],{});}
  me.b[p]=c;log(S,{k:'place',c,p,free:x.free,from:x.from,by:x.by});
  if(CARDS[c].arr)S.pend.push({c,k:'a',x:null});
  emit(S,'play',[c],[p],x);
}
function advance(S){ // exécute les étapes automatiques jusqu'à une décision
  for(;;){
    const f=S.fx;if(!f){S.ph='chain';if(!S.pend.length)endTurn(S);return;}
    const L=stepsOf(f);if(f.i>=L.length){S.fx=null;continue;}
    const s=L[f.i],me=S.p[S.cur],op=S.p[1-S.cur];
    if(s.if==='behind'&&score(S,1-S.cur)<=score(S,S.cur)){f.i++;continue;}
    if(s.o==='draw'||s.o==='mill'){const got=[];let kept=0;for(let i=0,n=s.per?score(S,S.cur):s.n;i<n;i++){const c=takeTop(S);if(c==null)break;if(s.o==='mill'&&c>=0&&CARDS[c].keep){me.h.push(c);kept=1;log(S,{k:'keep',c});continue;}got.push(c);(s.o==='draw'?me.h:S.d).push(c);}
      if(!got.length){if(kept)f.i++;else S.fx=null;continue;}log(S,{k:s.o,cs:got,by:f.c});emit(S,s.o==='draw'?'draw':'discard',got,[],{});f.i++;continue;}
    if(s.o==='oppDiscard'){const g=[];for(let i=0;i<s.n&&op.h.length;i++){const j=S.sim?0:rnd(S)*op.h.length|0;const c=op.h.splice(j,1)[0];S.d.push(c);g.push(c);}log(S,{k:'oppDiscard',cs:g,by:f.c});f.i++;continue;}
    const T=targets(S,f,s);
    if(!T||!T.length||(s.o==='discard'&&!f.acc.length&&me.h.length<s.n)){log(S,{k:'fizzle',by:f.c,o:s.o});S.fx=null;continue;}
    S.ph='fx';return;
  }
}
function endTurn(S){
  S.pend=[];S.ban=null;S.fx=null;S.hold=null;S.hist=[];S.trace=[];S.pl=[];S.loop=0;
  if(S.p[S.cur].h.length>R.LIMIT&&!S.sim){S.ph='limit';return;}
  /* pioche vide à la fin d'un tour : l'autre joueur joue un dernier tour, puis on compte les cartes en jeu */
  if(S.fin===S.cur||S.turn>=R.CAP)return finish(S);
  if(S.fin==null&&!deckN(S)){S.fin=1-S.cur;log(S,{k:'fin'});}
  S.cur=1-S.cur;S.turn++;S.ph='main';
}
function finish(S){const a=score(S,0),b=score(S,1),d=a-b||S.p[0].h.length-S.p[1].h.length;S.win=d>0?0:d<0?1:-1;S.how='count';S.score=[a,b];S.ph='over';log(S,{k:'count',sc:[a,b],hs:[S.p[0].h.length,S.p[1].h.length]});}
const mkey=p=>p.c+p.k+(p.x&&needX[p.c]?p.x.join('.'):'');
function superset(a,b){const m={};for(const x of a)m[x]=(m[x]||0)+1;for(const x of b)if(!m[x]--)return false;return true;}
/* chaque carte jouée depuis le passage précédent doit être revenue dans la même zone (plateau, main ou défausse) */
function back(S,h){const me=S.p[S.cur];for(let i=h.pl;i<S.pl.length;i++){const c=S.pl[i];if(h.hs.includes(c)!==me.h.includes(c)||h.ds.includes(c)!==S.d.includes(c))return false;}return true;}
/* boucle : même plateau, même effet sur le point d'être résolu, mêmes effets en attente (au moins), au moins autant de cartes en main et dans la défausse commune */
function checkLoop(S,p){
  const me=S.p[S.cur],key=mkey(p)+'|'+S.p[0].b.join()+'|'+S.p[1].b.join(),pk=S.pend.map(mkey);
  let n=0,from=null;
  for(let i=S.hist.length-1;i>=0;i--){const h=S.hist[i];if(h.key!==key||h.n+1<=n||h.h>me.h.length||h.d>S.d.length||!superset(pk,h.pk)||!back(S,h))continue;n=h.n+1;from=h;}
  S.hist.push({key,h:me.h.length,d:S.d.length,pk,n,at:S.trace.length,hs:me.h.slice(),ds:S.d.slice(),pl:S.pl.length});
  if(n){S.loop=Math.max(S.loop,n);S.cycle=S.trace.slice(from.at);log(S,{k:'loop',n,cs:S.cycle.slice()});
    if(!S.sim&&rips(S).length){S.ph='rip';return true;} // l'adversaire peut riposter depuis sa main
    if(n>=(S.sim?1:R.LOOPS)){S.win=S.cur;S.how='loop';S.ph='over';return true;}}
  return false;
}
/* riposte : quand l'adversaire boucle, défausser une carte « Riposte » de sa main pour toucher une carte de son plateau */
function rips(S){const r=[];for(const c of S.p[1-S.cur].h)if(c>=0&&CARDS[c].rip)for(const t of S.p[S.cur].b)if(t>=0)r.push({a:'rip',c,t});return r;}
/* effets en attente qui, résolus maintenant, bouclent la boucle */
const closing=S=>S.ph!=='chain'||S.win!=null||!S.hist.length?[]:S.pend.filter(p=>{const T=clone(S);T.sim=1;return checkLoop(T,p);}).map(p=>p.c);
const actor=S=>S.ph==='rip'?1-S.cur:S.cur; // qui doit décider
function apply(S,m){
  if(S.ph==='rip'){
    if(m.a==='norip'){S.win=S.cur;S.how='loop';S.ph='over';return S;}
    const a=S.p[S.cur],o=S.p[1-S.cur],p=a.b.indexOf(m.t),k=CARDS[m.c].rip;rm(o.h,m.c);S.d.push(m.c);a.b[p]=-2;(k==='sac'?S.d:a.h).push(m.t);
    log(S,{k:'rip',c:m.c,t:m.t,o:k,p:1-S.cur,react:1});S.hist=[];S.trace=[];S.pl=[];S.loop=0;S.cycle=null;S.pend=S.pend.filter(q=>q.c!==m.t);S.ban=[...(S.ban||[]),m.t];S.ph='chain';if(!S.pend.length)endTurn(S);return S; // les effets en attente de la carte touchée sont annulés et elle ne peut plus être jouée ce tour-ci
  }
  const me=S.p[S.cur],op=S.p[1-S.cur];
  if(S.ph==='main'){
    if(m.a==='draw'){const g=[];for(let i=0;i<R.DRAW;i++){const c=takeTop(S);if(c!=null){me.h.push(c);g.push(c);}}if(g.length){log(S,{k:'draw',cs:g});emit(S,'draw',g,[],{});}else log(S,{k:'pass'});S.ph='chain';if(!S.pend.length)endTurn(S);return S;}
    rm(me.h,m.c);S.hold={c:m.c,need:payNeed(m.c),paid:[]};S.ph='hold';log(S,{k:'play',c:m.c});return S;
  }
  if(S.ph==='limit'){rm(me.h,m.c);S.d.push(m.c);log(S,{k:'limit',c:m.c});if(me.h.length<=R.LIMIT)endTurn(S);return S;}
  if(S.hold){const H=S.hold;
    if(H.paid.length<H.need.length){const t=H.need[H.paid.length];H.paid.push(m.c);
      if(t==='d'){rm(me.h,m.c);S.d.push(m.c);}
      else if(t==='x'){rm(S.d,m.c);under(S,m.c);}
      else{const p=me.b.indexOf(m.c);me.b[p]=-2;if(t==='s')S.d.push(m.c);else me.h.push(m.c);H.cells=(H.cells||[]).concat(p);}
      if(H.paid.length===H.need.length){const g=k=>H.paid.filter((_,i)=>H.need[i]===k),d=g('d'),s=g('s'),b=g('b');
        log(S,{k:'pay',cs:H.paid.slice(),need:H.need});
        if(d.length)emit(S,'discard',d,[],{});if(s.length)emit(S,'sac',s,H.cells,{});if(b.length)emit(S,'bounce',b,H.cells,{});}
      return S;}
    S.hold=null;place(S,H.c,m.p,{from:'h',free:0});S.ph='chain';if(!S.pend.length)endTurn(S);return S;
  }
  if(S.fx){
    const f=S.fx,s=stepsOf(f)[f.i];
    if(m.a==='skip'){log(S,{k:'skip',by:f.c});S.fx=null;advance(S);return S;}
    if(f.t!=null){const c=f.t;f.t=null;
      if(s.o==='take'){const p=op.b.indexOf(c);op.b[p]=-2;me.b[m.p]=c;log(S,{k:'take',c,p:m.p,by:f.c});}
      else if(s.o==='play'){rm(s.from==='d'?S.d:me.h,c);place(S,c,m.p,{from:s.from,free:1,by:f.c});}
      else{const opp=!me.b.includes(c),B=opp?op.b:me.b,p=B.indexOf(c),o=B[m.p];B[m.p]=c;B[p]=o;const cs=o>=0?[c,o]:[c],ce=o>=0?[m.p,p]:[m.p],fc=o>=0?[p,m.p]:[p];
        log(S,{k:'move',cs,from:p,to:m.p,opp,by:f.c});emit(S,'move',cs,opp?ce.map(()=>-1):ce,{fromCells:opp?ce.map(()=>-1):fc});}
      f.i++;advance(S);return S;}
    const c=m.c;
    switch(s.o){
      case'discard':rm(me.h,c);S.d.push(c);f.acc.push(c);if(f.acc.length<s.n)return S;log(S,{k:'discard',cs:f.acc.slice(),by:f.c});emit(S,'discard',f.acc.slice(),[],{});f.acc=[];break;
      case'tuck':rm(S.d,c);under(S,c);f.acc.push(c);if(f.acc.length<s.n&&S.d.length)return S;log(S,{k:'tuck',cs:f.acc.slice(),by:f.c});f.acc=[];break;
      case'move':case'play':case'oppMove':case'take':f.t=c;return S;
      case'sac':{const p=me.b.indexOf(c);me.b[p]=-2;S.d.push(c);log(S,{k:'sac',c,p,by:f.c});emit(S,'sac',[c],[p],{});break;}
      case'bounce':{const p=me.b.indexOf(c);me.b[p]=-2;me.h.push(c);log(S,{k:'bounce',c,p,by:f.c});emit(S,'bounce',[c],[p],{});break;}
      case'recover':rm(S.d,c);me.h.push(c);log(S,{k:'recover',c,by:f.c});emit(S,'recover',[c],[],{});break;
      case'act':{const C=CARDS[c];log(S,{k:'act',c,by:f.c});S.pend.push({c,k:C.arr?'a':'w',x:null});break;}
      case'swap':{const p=me.b.indexOf(f.c),q=op.b.indexOf(c);me.b[p]=c;op.b[q]=f.c;log(S,{k:'swap',c,p,q,by:f.c});break;}
      case'oppSac':{const p=op.b.indexOf(c);op.b[p]=-2;S.d.push(c);log(S,{k:'sac',c,p,opp:1,by:f.c});emit(S,'sac',[c],[-1],{});break;}
      case'oppBounce':{const p=op.b.indexOf(c);op.b[p]=-2;op.h.push(c);log(S,{k:'bounce',c,p,opp:1,by:f.c});emit(S,'bounce',[c],[-1],{});break;}
    }
    f.i++;advance(S);return S;
  }
  // chaîne
  if(m.a==='end'){endTurn(S);return S;}
  const p=S.pend[m.i];
  if(checkLoop(S,p))return S;
  S.pend.splice(m.i,1);S.trace.push(p.c);S.fx={c:p.c,k:p.k,x:p.x,i:0,t:null,acc:[]};S.ph='fx';log(S,{k:'res',c:p.c});advance(S);return S;
}
return{VERSION,R,N,U,IX,cv,score,deckN,warded,actor,closing,ADJ,CARDS,newGame,clone,legal,apply,rnd,targets,stepsOf,canPlay,usesThat,canAct,cellsFor};
});
