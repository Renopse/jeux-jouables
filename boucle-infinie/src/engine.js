/* Moteur de Boucle Infinie : règles pures, état JSON clonable. Navigateur + Node. */
(function(r,f){if(typeof module=='object')module.exports=f(require('./cards.js'));else r.ENGINE=f(r.CARDS);})(this,function(CARDS){
const VERSION='0.6';
const R={LOOPS:1,HAND:[4,5],GIFT:1,GDRAW:0,LIMIT:8,DRAW:2,CAP:120}; // réglages
const N=CARDS.length,U=-1; // U = carte inconnue (utilisée par la recherche des bots)
const IX={};CARDS.forEach((c,i)=>{IX[c.id]=i;});
const cv=CARDS.map(c=>{const k=c.cost||{};return c.cv!=null?c.cv:(k.d||0)+(k.s||0)+(k.b||0)+(k.x||0)+(k.cd||k.cb||k.hm!=null||k.co?1:0);});
const ADJ=[...Array(9)].map((_,i)=>{const r=i/3|0,c=i%3,o=[];if(r)o.push(i-3);if(r<2)o.push(i+3);if(c)o.push(i-1);if(c<2)o.push(i+1);return o;});
const usesThat=CARDS.map(c=>(c.do||[]).some(s=>s.that));
const byE={};CARDS.forEach((c,i)=>{if(c.w)c.w.e.forEach(e=>(byE[e]=byE[e]||[]).push(i));});
function rnd(S){let t=S.rng=(S.rng+0x6D2B79F5)|0;t=Math.imul(t^t>>>15,1|t);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
function shuffle(S,a){for(let i=a.length-1;i>0;i--){const j=rnd(S)*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;}
function newGame(seed,opts){
  const S={v:VERSION,rng:seed|0,deck:[],p:[{b:Array(9).fill(-2),h:[],d:[]},{b:Array(9).fill(-2),h:[],d:[]}],cur:0,turn:1,ph:'main',pend:[],fx:null,hold:null,hist:[],trace:[],pl:[],win:null,loop:0,log:[],sim:0};
  S.deck=shuffle(S,[...Array(N).keys()].filter(i=>!CARDS[i].off));
  for(let k=0;k<2;k++)for(let i=0;i<R.HAND[k];i++)S.p[k].h.push(S.deck.pop());
  return S;
}
function clone(S){return{...S,deck:S.deck.slice(),p:[{b:S.p[0].b.slice(),h:S.p[0].h.slice(),d:S.p[0].d.slice()},{b:S.p[1].b.slice(),h:S.p[1].h.slice(),d:S.p[1].d.slice()}],pend:S.pend.slice(),fx:S.fx?{...S.fx,acc:S.fx.acc.slice()}:null,hold:S.hold?{...S.hold,paid:S.hold.paid.slice()}:null,hist:S.hist.slice(),trace:S.trace.slice(),pl:S.pl.slice(),log:S.sim?S.log:S.log.slice()};}
const log=(S,o)=>{if(!S.sim)S.log.push({t:S.turn,...o,at:o.p,p:o.react?o.p:S.cur});};
function rm(a,x){const i=a.indexOf(x);if(i<0)return false;a.splice(i,1);return true;}
function takeTop(S){
  if(S.sim)return U;
  if(!S.deck.length){const all=S.p[0].d.concat(S.p[1].d);S.p[0].d=[];S.p[1].d=[];if(!all.length)return null;S.deck=shuffle(S,all);S.hist=S.hist.map(h=>({...h,d:0,od:0}));log(S,{k:'reshuffle'});}
  return S.deck.pop();
}
/* un événement : liste de cartes concernées + cases (sur mon plateau, -1 sinon) */
function emit(S,e,cards,cells,x){
  const me=S.p[S.cur],L=byE[e];if(!L)return;
  for(const i of L){
    const w=CARDS[i].w,pos=me.b.indexOf(i);
    if(w.opp)continue;
    if(w.self){const k=cards.indexOf(i);if(k<0||(cells.length&&cells[k]<0))continue;} // une carte adverse ne réagit pas à mes actions
    else if(pos<0)continue;
    if(w.e.includes('sac')&&w.e.includes('bounce')&&!w.self&&!w.both&&!cells.some(p=>p>=0))continue; // « quitte votre plateau »
    if(w.other&&!cards.some(c=>c!==i))continue;
    if(w.free&&!(x&&x.free))continue;
    if(w.paid&&(x&&x.free))continue;
    if(w.from&&(!x||x.from!==w.from))continue;
    if(w.adj&&!cells.some(p=>p>=0&&ADJ[pos].includes(p)))continue;
    if(w.zone!=null&&!cells.some(p=>p>=0&&(p/3|0)===w.zone))continue;
    if(w.tz!=null){const k=cards.indexOf(i);const ok=w.self?(cells[k]/3|0)===w.tz&&(x.fromCells[k]/3|0)!==w.tz:cells.some((p,q)=>p>=0&&(p/3|0)===w.tz&&(x.fromCells[q]/3|0)!==w.tz);if(!ok)continue;}
    S.pend.push({c:i,k:'w',x:usesThat[i]||CARDS[i].do.some(s=>s.diff)?(w.self?[i]:cards.slice()):null});
  }
  if(!S.sim)S.log[S.log.length-1]&&(S.log[S.log.length-1].e=e);
  react(S,e,x);
}
/* « chaque fois qu'un joueur » (w.both) : pendant le tour adverse, l'effet (pioche ou défausse de la pioche) se résout aussitôt, sans rien déclencher */
function react(S,e,x){
  const o=1-S.cur,op=S.p[o];
  for(const i of byE[e]){const w=CARDS[i].w;if(!w.both||!op.b.includes(i)||(w.free&&!(x&&x.free)))continue;
    for(const s of CARDS[i].do){const got=[];for(let k=0;k<s.n;k++){const c=takeTop(S);if(c==null)break;got.push(c);(s.o==='draw'?op.h:op.d).push(c);}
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
    case'move':return s.any?onB().concat(op.b.filter(c=>c>=0)):onB();
    case'sac':case'bounce':return onB();
    case'act':return onB().concat(s.orOpp?op.b.filter(c=>c>=0):[]).filter(c=>canAct(c)&&c!==f.c);
    case'recover':return flt(s.any?me.d.concat(op.d):me.d);
    case'play':return flt(s.from==='d'?(s.any?me.d.concat(op.d):me.d):me.h).filter(c=>c>=0&&freeCells(S,c).length);
    case'swap':return pos<0?[]:op.b.filter(c=>c>=0);
    case'oppBounce':case'oppMove':case'oppSac':return op.b.filter(c=>c>=0&&(s.max==null||cv[c]<=s.max));
  }
  return null;
}
function cellsFor(S,c){const z=CARDS[c].zone,r=[];for(let p=0;p<9;p++)if(!z||z.includes(p/3|0))r.push(p);return r;}
const freeCells=(S,c)=>cellsFor(S,c).filter(p=>S.p[S.cur].b[p]===-2); // jouer gratuitement : case vide seulement
function payNeed(c){const k=CARDS[c].cost||{};return[...Array(k.d||0).fill('d'),...Array(k.s||0).fill('s'),...Array(k.b||0).fill('b'),...Array(k.x||0).fill('x')];}
function canPlay(S,c){if(c<0)return false;const me=S.p[S.cur],k=CARDS[c].cost||{},nb=me.b.filter(x=>x>=0).length;
  return me.h.length-1>=(k.d||0)&&nb>=(k.s||0)+(k.b||0)&&me.d.length>=Math.max(k.x||0,k.cd||0)&&nb>=(k.cb||0)&&(k.hm==null||me.h.length-1<=k.hm)&&(!k.co||S.p[1-S.cur].b.filter(x=>x>=0).length>=k.co);}
function legal(S){
  if(S.win!=null)return[];
  const me=S.p[S.cur];
  if(S.ph==='main'){const r=[];for(const c of me.h)if(canPlay(S,c))r.push({a:'play',c});if(me.h.length<R.LIMIT||!r.length)r.unshift({a:'draw'});return r;}
  if(S.ph==='limit')return[...new Set(me.h)].map(c=>({a:'pick',c}));
  if(S.hold){
    if(S.hold.paid.length<S.hold.need.length){const t=S.hold.need[S.hold.paid.length];
      return(t==='d'?[...new Set(me.h)]:t==='x'?me.d.slice():me.b.filter(c=>c>=0)).map(c=>({a:'pick',c}));}
    {const z=cellsFor(S,S.hold.c),ob=S.p[1-S.cur].b;return z.concat(R.GIFT?z.filter(p=>ob[p]>=0).map(p=>p+9):[]).map(p=>({a:'cell',p}));} // 9-17 : recouvrir une carte adverse
  }
  if(S.fx){
    const f=S.fx,s=stepsOf(f)[f.i];
    if(f.t!=null){ // carte choisie, reste la case
      if(s.o==='play')return freeCells(S,f.t).map(p=>({a:'cell',p}));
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
  if(p>8){const op=S.p[1-S.cur],q=p-9,old=op.b[q];op.b[q]=-2;op.d.push(old);log(S,{k:'gift',c,p:q,over:old});emit(S,'sac',[old],[-1],{});op.b[q]=c;emit(S,'play',[c],[-1],x);const g=[];for(let i=0;i<R.GDRAW;i++){const t=takeTop(S);if(t!=null){S.p[S.cur].h.push(t);g.push(t);}}if(g.length){log(S,{k:'draw',cs:g,gift:1});emit(S,'draw',g,[],{});}return;}
  const me=S.p[S.cur],old=me.b[p];S.pl.push(c);
  if(old>=0){me.b[p]=-2;me.d.push(old);log(S,{k:'cover',c:old,p});emit(S,'sac',[old],[p],{});}
  me.b[p]=c;log(S,{k:'place',c,p,free:x.free,from:x.from});
  if(CARDS[c].arr)S.pend.push({c,k:'a',x:null});
  emit(S,'play',[c],[p],x);
}
function advance(S){ // exécute les étapes automatiques jusqu'à une décision
  for(;;){
    const f=S.fx;if(!f){S.ph='chain';if(!S.pend.length)endTurn(S);return;}
    const L=stepsOf(f);if(f.i>=L.length){S.fx=null;continue;}
    const s=L[f.i],me=S.p[S.cur],op=S.p[1-S.cur];
    if(s.o==='draw'||s.o==='mill'){const got=[];for(let i=0;i<s.n;i++){const c=takeTop(S);if(c==null)break;got.push(c);(s.o==='draw'?me.h:me.d).push(c);}
      if(!got.length){S.fx=null;continue;}log(S,{k:s.o,cs:got,by:f.c});emit(S,s.o==='draw'?'draw':'discard',got,[],{});f.i++;continue;}
    if(s.o==='oppDiscard'){const g=[];for(let i=0;i<s.n&&op.h.length;i++){const j=S.sim?0:rnd(S)*op.h.length|0;const c=op.h.splice(j,1)[0];op.d.push(c);g.push(c);}log(S,{k:'oppDiscard',cs:g,by:f.c});f.i++;continue;}
    const T=targets(S,f,s);
    if(!T||!T.length||(s.o==='discard'&&!f.acc.length&&me.h.length<s.n)){log(S,{k:'fizzle',by:f.c,o:s.o});S.fx=null;continue;}
    S.ph='fx';return;
  }
}
function endTurn(S){
  S.pend=[];S.fx=null;S.hold=null;S.hist=[];S.trace=[];S.pl=[];S.loop=0;
  if(S.p[S.cur].h.length>R.LIMIT&&!S.sim){S.ph='limit';return;}
  S.cur=1-S.cur;S.turn++;S.ph='main';if(S.turn>R.CAP)S.win=-1;
}
const mkey=p=>p.c+p.k+(p.x&&usesThat[p.c]?p.x.join('.'):'');
function superset(a,b){const m={};for(const x of a)m[x]=(m[x]||0)+1;for(const x of b)if(!m[x]--)return false;return true;}
/* chaque carte jouée depuis le passage précédent doit être revenue dans la même zone (plateau, main ou défausse) */
function back(S,h){const me=S.p[S.cur];for(let i=h.pl;i<S.pl.length;i++){const c=S.pl[i];if(h.hs.includes(c)!==me.h.includes(c)||h.ds.includes(c)!==me.d.includes(c))return false;}return true;}
/* boucle : même plateau, même effet sur le point d'être résolu, au moins autant de cartes en main et en défausse */
function checkLoop(S,p){
  const me=S.p[S.cur],key=mkey(p)+'|'+S.p[0].b.join()+'|'+S.p[1].b.join(),pk=S.pend.map(mkey);
  let n=0,from=null;
  for(let i=S.hist.length-1;i>=0;i--){const h=S.hist[i];if(h.key!==key||h.n+1<=n||h.h>me.h.length||h.d>me.d.length||h.od>S.p[1-S.cur].d.length||!superset(pk,h.pk)||!back(S,h))continue;n=h.n+1;from=h;}
  S.hist.push({key,h:me.h.length,d:me.d.length,od:S.p[1-S.cur].d.length,pk,n,at:S.trace.length,hs:me.h.slice(),ds:me.d.slice(),pl:S.pl.length});
  if(n){S.loop=Math.max(S.loop,n);S.cycle=S.trace.slice(from.at);log(S,{k:'loop',n,cs:S.cycle.slice()});
    if(n>=(S.sim?1:R.LOOPS)){S.win=S.cur;S.ph='over';return true;}}
  return false;
}
function apply(S,m){
  const me=S.p[S.cur],op=S.p[1-S.cur];
  if(S.ph==='main'){
    if(m.a==='draw'){const g=[];for(let i=0;i<R.DRAW;i++){const c=takeTop(S);if(c!=null){me.h.push(c);g.push(c);}}log(S,{k:'draw',cs:g});emit(S,'draw',g,[],{});S.ph='chain';if(!S.pend.length)endTurn(S);return S;}
    rm(me.h,m.c);S.hold={c:m.c,need:payNeed(m.c),paid:[]};S.ph='hold';log(S,{k:'play',c:m.c});return S;
  }
  if(S.ph==='limit'){rm(me.h,m.c);me.d.push(m.c);log(S,{k:'limit',c:m.c});if(me.h.length<=R.LIMIT)endTurn(S);return S;}
  if(S.hold){const H=S.hold;
    if(H.paid.length<H.need.length){const t=H.need[H.paid.length];H.paid.push(m.c);
      if(t==='d'){rm(me.h,m.c);me.d.push(m.c);}
      else if(t==='x'){rm(me.d,m.c);S.deck.unshift(m.c);}
      else{const p=me.b.indexOf(m.c);me.b[p]=-2;if(t==='s')me.d.push(m.c);else me.h.push(m.c);H.cells=(H.cells||[]).concat(p);}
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
      if(s.o==='play'){s.from==='d'?rm(me.d,c)||rm(op.d,c):rm(me.h,c);place(S,c,m.p,{from:s.from,free:1});}
      else{const opp=!me.b.includes(c),B=opp?op.b:me.b,p=B.indexOf(c),o=B[m.p];B[m.p]=c;B[p]=o;const cs=o>=0?[c,o]:[c],ce=o>=0?[m.p,p]:[m.p],fc=o>=0?[p,m.p]:[p];
        log(S,{k:'move',cs,from:p,to:m.p,opp,by:f.c});emit(S,'move',cs,opp?ce.map(()=>-1):ce,{fromCells:opp?ce.map(()=>-1):fc});}
      f.i++;advance(S);return S;}
    const c=m.c;
    switch(s.o){
      case'discard':rm(me.h,c);me.d.push(c);f.acc.push(c);if(f.acc.length<s.n)return S;log(S,{k:'discard',cs:f.acc.slice(),by:f.c});emit(S,'discard',f.acc.slice(),[],{});f.acc=[];break;
      case'move':case'play':case'oppMove':f.t=c;return S;
      case'sac':{const p=me.b.indexOf(c);me.b[p]=-2;me.d.push(c);log(S,{k:'sac',c,p,by:f.c});emit(S,'sac',[c],[p],{});break;}
      case'bounce':{const p=me.b.indexOf(c);me.b[p]=-2;me.h.push(c);log(S,{k:'bounce',c,p,by:f.c});emit(S,'bounce',[c],[p],{});break;}
      case'recover':{const mine=rm(me.d,c);if(!mine)rm(op.d,c);me.h.push(c);log(S,{k:'recover',c,by:f.c,steal:!mine});}emit(S,'recover',[c],[],{});break;
      case'act':{const C=CARDS[c];log(S,{k:'act',c,by:f.c});S.pend.push({c,k:C.arr?'a':'w',x:null});break;}
      case'swap':{const p=me.b.indexOf(f.c),q=op.b.indexOf(c);me.b[p]=c;op.b[q]=f.c;log(S,{k:'swap',c,p,q,by:f.c});break;}
      case'oppSac':{const p=op.b.indexOf(c);op.b[p]=-2;op.d.push(c);log(S,{k:'sac',c,p,opp:1,by:f.c});emit(S,'sac',[c],[-1],{});break;}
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
return{VERSION,R,N,U,IX,cv,ADJ,CARDS,newGame,clone,legal,apply,rnd,targets,stepsOf,canPlay,usesThat,canAct,cellsFor};
});
