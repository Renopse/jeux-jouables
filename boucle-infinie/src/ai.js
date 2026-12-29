/* Recherche de boucles et bots. Le bot ne triche pas : les cartes qu'il piocherait sont inconnues (U). */
(function(r,f){if(typeof module=='object')module.exports=f(require('./engine.js'));else r.AI=f(r.ENGINE);})(this,function(E){
const U=E.U,CARDS=E.CARDS;
function toSim(S){const T=E.clone(S);if(!S.sim)T.left=S.deck.length;T.sim=1;T.deck=[];T.log=[];T.p[1-S.cur].h=T.p[1-S.cur].h.map(()=>U);return T;}
function skey(S,d){const m=S.p[S.cur];const f=S.fx;let h='',u=0;for(const c of m.h.slice().sort((a,b)=>a-b))if(c===U)u++;else h+=c+',';
  return (S.left<9?S.left:'')+'|'+S.p[0].b.join()+'|'+S.p[1].b.join()+'|'+h+Math.min(u,4)+'|'+S.d.filter(c=>c>=0).sort((a,b)=>a-b).join()+'|'+Math.min(3,S.d.length)+'|'+S.pend.map(p=>p.c+p.k+(p.x||'')).sort().join(';')+'|'+(f?f.c+f.k+f.i+'t'+f.t+'a'+f.acc.length+(f.x||''):'')+'|'+(S.hold?S.hold.c+'p'+S.hold.paid.length:'');}
/* cherche une suite de coups menant à une boucle ; renvoie la liste des coups ou null */
function solve(S0,budget,maxD,rng){
  const seen=new Map();let nodes=0;const path=[];rng=rng||Math.random;
  function dfs(S,d){
    if(S.win!=null)return S.win===S0.cur;
    if(d>=maxD||nodes>=budget||S.cur!==S0.cur||S.turn!==S0.turn)return false;
    const k=skey(S),old=seen.get(k);if(old!=null&&old<=d)return false;seen.set(k,d);
    let L=E.legal(S);
    if(S.ph==='chain'||S.ph==='fx'){L=L.filter(m=>m.a!=='end'&&m.a!=='skip');
      if(S.fx&&S.fx.t!=null){const s=E.stepsOf(S.fx)[S.fx.i];if(s.o==='play'){ // cases : vides d'abord, puis recouvrir
        const b=S.p[S.cur].b;L.sort((x,y)=>(b[x.p]>=0)-(b[y.p]>=0));}}
      else if(L.length>1&&L[0].c!=null&&L.some(m=>m.c===U)&&E.stepsOf(S.fx)[S.fx.i].o==='discard')L.sort((x,y)=>(y.c===U)-(x.c===U));
      else if(S.ph==='chain')L.reverse();
    }
    for(const m of L){nodes++;const T=E.apply(E.clone(S),m);path.push(m);if(dfs(T,d+1))return true;path.pop();if(nodes>=budget)return false;}
    return false;
  }
  const T=S0.sim?S0:toSim(S0);
  return dfs(T,0)?{path:path.slice(),nodes}:null;
}
let BOOK=null; // [[ids...], ...]
let byCard=null;
function setBook(b){BOOK=b;byCard=E.CARDS.map(()=>[]);b.forEach((s,i)=>s.forEach(c=>byCard[c].push(i)));}
const W=[0,1,.30,.075,.015,.003];
/* potentiel : distance aux boucles connues */
function potential(S,pl){
  const me=S.p[pl];if(!BOOK)return 0;
  const w=new Float32Array(E.N).fill(1);          // 1 = absente ; carte sur le plateau = 0
  const cost=c=>.38+.16*Math.min(E.cv[c],2);
  for(const c of me.b)if(c>=0)w[c]=0;for(const c of me.h)if(c>=0)w[c]=cost(c);for(const c of S.d)if(c>=0)w[c]=.8;
  for(const c of S.p[1-pl].b)if(c>=0)w[c]=1.6;
  let best=[];for(const s of BOOK){let m=0;for(const c of s)m+=w[c];best.push(m);}
  best.sort((a,b)=>a-b);
  let v=0;for(let i=0;i<8&&i<best.length;i++)v+=Math.pow(.12,best[i])*Math.pow(.6,i);
  return v;
}
/* menace : pl peut-il boucler à coup sûr à son prochain tour, rien qu'en piochant ? (informations publiques seulement) */
function threat(S,pl,budget){
  const T=E.clone(S);if(!S.sim)T.left=S.deck.length;T.fin=null;T.sim=1;T.log=[];T.deck=[];T.cur=pl;T.turn=1;T.ph='main';T.pend=[];T.fx=null;T.hold=null;T.hist=[];T.trace=[];T.pl=[];T.loop=0;T.win=null;
  T.p[0].h=T.p[0].h.map(()=>U);T.p[1].h=T.p[1].h.map(()=>U);const X=E.apply(T,{a:'draw'});if(X.cur!==pl||!X.pend.length)return null;
  const r=solve(X,budget||900,30);return r?[...new Set(r.path.map(m=>m.c).filter(c=>c>=0&&S.p[pl].b.includes(c)))]:null;}
const DEF={hc:5,h2:.5,bw:.9,ow:20};
function evalS(S,pl,lvl){
  if(S.win!=null)return S.win===pl?1e6:S.win<0?-5:-1e6;
  const me=S.p[pl],op=S.p[1-pl];const nb=me.b.filter(c=>c>=0).length;
  const P=lvl||DEF;const mat=q=>{const n=q.b.filter(c=>c>=0).length;const h=q.h.length;return 1.1*Math.min(h,P.hc)+P.h2*Math.max(0,Math.min(h,8)-P.hc)+P.bw*Math.min(n,7);};
  let v=mat(me)-.5*mat(op)+.06*Math.min(S.d.length,8);
  {const dn=E.deckN(S);v+=(E.score(S,pl)-E.score(S,1-pl))*(S.fin!=null?6:.2+2.5*Math.pow(Math.max(0,1-dn/45),2));} // course aux cartes en jeu
  if(lvl)v+=26*potential(S,pl)-P.ow*potential(S,1-pl);
  return v;
}
/* chaîne gloutonne en simulation pour évaluer un coup */
function greedy(S,pl,lvl,rng,max){
  let n=0;while(S.win==null&&S.cur===pl&&S.ph!=='main'&&n++<max){const m=pick1(S,pl,lvl,rng);S=E.apply(E.clone(S),m);}
  return S;
}
function pick1(S,pl,lvl,rng){
  const L=E.legal(S);if(L.length===1)return L[0];
  let best=null,bv=-1e9;
  if(S.ph==='chain'){const r=L.filter(m=>m.a==='res');return r.length?r[rng()*r.length|0]:L[0];}
  for(const m of L){
    let T=E.apply(E.clone(S),m),v;
    if(m.a==='skip')v=evalS(S,pl,lvl)-.05;
    else{ // coup en deux temps : choisir la meilleure case
      if(T.fx&&T.fx.t!=null&&T.cur===pl&&E.legal(T).length){let bb=-1e9;const cs=E.legal(T);for(const q of cs){const X=E.apply(E.clone(T),q);const vv=evalS(X,pl,lvl)+X.pend.length*.4;if(vv>bb)bb=vv;}v=bb;}
      else v=evalS(T,pl,lvl)+(T.cur===pl?T.pend.length*.4:0);
    }
    v+=rng()*.05;if(v>bv){bv=v;best=m;}
  }
  return best;
}
const LV={0:{b:0,lvl:0,noise:3},1:{b:120,lvl:{...DEF,ow:6},noise:3.5},2:{b:2500,lvl:DEF,noise:.15}};
/* plan en cours (boucle trouvée) mémorisé dans mem */
function choose(S,level,mem,rng){
  rng=rng||Math.random;mem=mem||{};const pl=S.cur,cfg=LV[level]||LV[2];
  const L=E.legal(S);
  if(L.length===1)return L[0];
  if(S.ph==='rip'){const w=t=>(S.cycle&&S.cycle.includes(t)?1000:0)+(byCard?byCard[t].length:0);return L.filter(m=>m.a==='rip').sort((a,b)=>w(b.t)-w(a.t))[0];} // casser la pièce la plus précieuse de la boucle
  if(S.ph==='limit'){let b=null,bv=-1e9;for(const m of L){const T=toSim(S);const i=T.p[pl].h.indexOf(m.c);T.p[pl].h.splice(i,1);T.d.push(m.c);const v=evalS(T,pl,DEF);if(v>bv){bv=v;b=m;}}return b;}
  // garde-fou : pas plus de 200 décisions par tour
  if(mem.ct!==S.turn){mem.ct=S.turn;mem.cn=0;}if(++mem.cn>200&&S.ph!=='main'){mem.plan=null;const q=L.find(m=>m.a==='end'||m.a==='skip');return q||L[0];}
  // suivre le plan
  if(mem.plan&&mem.plan.length){let m=mem.plan[0];
    if(m.c===U){const need=new Set(mem.plan.map(x=>x.c));const o=L.filter(x=>x.a==='pick'&&!need.has(x.c));m=(o[0]||L[0]);}
    const ok=L.find(x=>x.a===m.a&&(m.a==='res'?false:x.c===m.c&&x.p===m.p));
    if(ok&&S.ph!=='chain'){mem.plan.shift();return ok;}
    if(m.a==='res'&&m.c0!=null){const i=S.pend.findIndex(p=>p.c===m.c0);const q=L.find(x=>x.a==='res'&&S.pend[x.i].c===m.c0);if(q){mem.plan.shift();return q;}}
    mem.plan=null;
  }
  if(cfg.b){const r=solve(S,S.ph==='main'?cfg.b*3:cfg.b,34,rng);
    if(r){ // annoter les « res » par carte pour rejouer
      let T=toSim(S);mem.plan=r.path.map(m=>{const o={...m};if(m.a==='res')o.c0=T.pend[m.i].c;T=E.apply(T,m);return o;});
      // la boucle est rejouée : on cherche à nouveau quand le plan est épuisé
      return choose(S,level,mem,rng);}
  }
  if(S.turn!==mem.tt&&cfg.b){mem.tt=S.turn;mem.th=!!threat(S,1-pl);}
  const ob0=S.p[1-pl].b.join(),guard=X=>mem.th&&X.p[1-pl].b.join()!==ob0&&!threat(X,1-pl,500)?18:0;
  if(S.ph==='main'){
    let best=null,bv=-1e9;
    for(const m of L){
      let v;
      if(m.a==='draw'){const T=greedy(E.apply(toSim(S),m),pl,cfg.lvl,rng,14);v=evalS(T,pl,cfg.lvl);}
      else{let T=E.apply(toSim(S),m);while(T.hold&&T.hold.paid.length<T.hold.need.length)T=E.apply(T,pay(T,pl));
        const b=T.p[pl].b;let bb=-1e9;const cells=E.legal(T).filter(q=>q.p>8||b[q.p]<0||b.every(c=>c>=0));
        for(const q of (cells.length?cells:E.legal(T))){const X=greedy(E.apply(E.clone(T),q),pl,cfg.lvl,rng,14);const z=evalS(X,pl,cfg.lvl)+adjBonus(T,pl,m.c,q.p)+guard(X);if(z>bb){bb=z;}}v=bb;}
      v+=rng()*cfg.noise;if(v>bv){bv=v;best=m;}
    }
    return best;
  }
  if(S.hold){
    if(S.hold.paid.length<S.hold.need.length){const T=toSim(S);const m=pay(T,pl);return L.find(x=>x.c===m.c)||L[0];}
    let b=null,bv=-1e9;const T=toSim(S),B=T.p[pl].b;for(const q of L){if(q.p<9&&B[q.p]>=0&&B.some((c,i)=>c<-1&&L.some(z=>z.p===i)))continue;const X=greedy(E.apply(E.clone(T),q),pl,cfg.lvl,rng,14);const v=evalS(X,pl,cfg.lvl)+adjBonus(T,pl,S.hold.c,q.p)+guard(X)+rng()*.05;if(v>bv){bv=v;b=q;}}return b||L[0];
  }
  if(S.ph==='chain'){ // meilleure suite : résoudre un effet ou s'arrêter
    const T=toSim(S);let b=null,bv=-1e9;const base=evalS(T,pl,cfg.lvl);
    for(const m of L){let v=base;if(m.a==='res')v=evalS(greedy(E.apply(E.clone(T),m),pl,cfg.lvl,rng,14),pl,cfg.lvl);if(m.a==='end')v+=.01;if(v>bv){bv=v;b=m;}}
    mem.n=(mem.t===S.turn?mem.n:0)+1;mem.t=S.turn;if(mem.n>60)return L[L.length-1];return b;
  }
  const m=pick1(toSim(S),pl,cfg.lvl,rng);return L.find(x=>x.a===m.a&&x.c===m.c&&x.p===m.p)||L[L.length-1];
}
/* petites cartes à effet d'adjacence : préférer être entouré */
function adjBonus(S,pl,c,p){if(p>8)return 0;const b=S.p[pl].b;let v=0;for(const q of E.ADJ[p])if(b[q]>=0)v+=.12;const w=CARDS[c];if((w.w&&w.w.adj)||(w.do||w.arr||[]).some(s=>s.adj))v*=2.5;if(p===4)v+=.1;return v;}
function pay(T,pl){const L=E.legal(T);let b=L[0],bv=-1e9;for(const m of L){const X=E.apply(E.clone(T),m);const v=evalS(X,pl,DEF);if(v>bv){bv=v;b=m;}}return b;}
return{DEF,threat,solve,choose,potential,setBook,evalS,toSim,LV};
});
