/* Recherche de boucles et bots. Le bot ne voit ni la pioche ni la main adverse (cartes U). */
(function(r,f){if(typeof module=='object')module.exports=f(require('./engine.js'));else r.AI=f(r.ENGINE);})(this,function(E){
const U=E.U,CARDS=E.CARDS;
function toSim(S){const T=E.clone(S);if(!S.sim)T.left=S.deck.length;T.sim=1;T.deck=[];T.log=[];T.p[1-S.cur].h=T.p[1-S.cur].h.map(()=>U);return T;}
const key=S=>{const m=S.p[S.cur];return m.b.join()+'|'+S.p[1-S.cur].b.join()+'|'+m.h.slice().sort((a,b)=>a-b).join()+'|'+S.d.slice().sort((a,b)=>a-b).join()+'|'+S.pend.slice().sort((a,b)=>a-b).join()+'|'+S.ph+(S.fx?S.fx.c+'t'+S.fx.t:'')+(S.hold??'')+'|'+S.hist.length%3;};
/* suite de coups menant à une boucle ce tour-ci, ou null */
function solve(S0,budget,maxD,rng){rng=rng||Math.random;const T=S0.sim?S0:toSim(S0),seen=new Map(),path=[];let nodes=0;
  function dfs(S,d){if(S.win!=null)return S.win===S0.cur&&S.how==='loop';if(d>=maxD||nodes>=budget||S.cur!==S0.cur||S.turn!==S0.turn)return false;
    const k=key(S),old=seen.get(k);if(old!=null&&old<=d)return false;seen.set(k,d);
    let L=E.legal(S).filter(m=>m.a!=='end'&&m.a!=='skip');if(S.ph==='chain')L.reverse();else if(S.ph!=='main')L=L.map(m=>[rng(),m]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
    for(const m of L){nodes++;path.push(m);if(dfs(E.apply(E.clone(S),m),d+1))return true;path.pop();if(nodes>=budget)return false;}return false;}
  return dfs(T,0)?{path:path.slice(),nodes}:null;}
let BOOK=[];const setBook=b=>{BOOK=b;};
/* menace : cartes en jeu de pl auxquelles il ne manque qu'UNE pièce pour boucler */
function menace(S,pl){const b=S.p[pl].b,out=new Set();out.full=false;for(const k of BOOK){const on=k.filter(c=>b.includes(c));if(on.length>=k.length-1)on.forEach(c=>out.add(c));if(on.length===k.length)out.full=true;}const r=[...out];r.full=out.full;return r;}
function potential(S,pl){const me=S.p[pl],w=new Float32Array(E.N).fill(1);for(const c of me.h)if(c>=0)w[c]=.35;for(const c of S.d)if(c>=0)w[c]=.9;for(const c of S.p[1-pl].b)if(c>=0)w[c]=1.5;for(const c of me.b)if(c>=0)w[c]=0;
  const best=[];for(const k of BOOK){let m=0;for(const c of k)m+=w[c];best.push(m);}best.sort((a,b)=>a-b);let v=0;for(let i=0;i<8&&i<best.length;i++)v+=Math.pow(.13,best[i])*Math.pow(.6,i);return v;}
const DEF={mine:22,his:24};
function evalS(S,pl,P){
  if(S.win!=null)return S.win===pl?1e6:S.win<0?-5:-1e6;
  const h=q=>1.1*Math.min(q.h.length,5)+.4*Math.max(0,Math.min(q.h.length,8)-5),a=E.score(S,pl),b=E.score(S,1-pl),dn=E.deckN(S);
  let v=h(S.p[pl])-.5*h(S.p[1-pl])+.9*a-.6*b+(a-b)*(S.fin!=null?6:.2+2.5*Math.pow(Math.max(0,1-dn/28),2));
  if(P)v+=P.mine*potential(S,pl)-P.his*potential(S,1-pl);return v;}
function pick1(S,pl,P,rng){const L=E.legal(S);if(L.length===1)return L[0];
  if(S.ph==='chain')return L[0];
  let best=L[0],bv=-1e9;for(const m of L){let T=E.apply(E.clone(S),m),v;
    if(m.a==='skip')v=evalS(S,pl,P)-.05;else if(T.fx&&T.fx.t!=null&&T.cur===pl){v=-1e9;for(const q of E.legal(T)){const X=E.apply(E.clone(T),q);v=Math.max(v,evalS(X,pl,P)+(X.cur===pl?X.pend.length*.4:0));}}
    else v=evalS(T,pl,P)+(T.cur===pl?T.pend.length*.4:0);
    v+=rng()*.05;if(v>bv){bv=v;best=m;}}return best;}
const greedy=(S,pl,P,rng,max)=>{let n=0;while(S.win==null&&S.cur===pl&&S.ph!=='main'&&n++<max)S=E.apply(E.clone(S),pick1(S,pl,P,rng));return S;};
const LV={0:{b:0,P:null,noise:3.2},1:{b:200,P:{mine:14,his:8},noise:2.6},2:{b:2500,P:DEF,noise:.15}};
/* payer : défausser la carte la moins utile aux boucles */
function cheap(S,pl,L){let b=L[0],bv=-1e9;for(const m of L){const T=E.clone(S),i=T.p[pl].h.indexOf(m.c);T.p[pl].h.splice(i,1);const v=potential(T,pl)*20-(m.c>=0?.15*CARDS[m.c].r:0);if(v>bv){bv=v;b=m;}}return b;}
const same=(a,b)=>a.a===b.a&&a.c===b.c&&a.p===b.p;
function choose(S,level,mem,rng){rng=rng||Math.random;mem=mem||{};const pl=S.cur,cfg=LV[level]||LV[2],L=E.legal(S);
  if(L.length===1)return L[0];
  if(S.ph==='limit'){let b=L[0],bv=-1e9;for(const m of L){const T=toSim(S),i=T.p[pl].h.indexOf(m.c);T.p[pl].h.splice(i,1);T.d.push(m.c);const v=potential(T,pl);if(v>bv){bv=v;b=m;}}return b;}
  if(mem.ct!==S.turn){mem.ct=S.turn;mem.cn=0;mem.plan=null;}if(++mem.cn>120)return L.find(m=>m.a==='end'||m.a==='skip')||L[0];
  if(mem.plan&&mem.plan.length){const m=mem.plan[0],q=m.a==='res'?L.find(x=>x.a==='res'&&S.pend[x.i]===m.c0):L.find(x=>same(x,m));if(q){mem.plan.shift();return q;}mem.plan=null;}
  if(cfg.b){const r=solve(S,S.ph==='main'?cfg.b*3:cfg.b,30,rng);if(r){let T=toSim(S);mem.plan=r.path.map(m=>{const o={...m};if(m.a==='res')o.c0=T.pend[m.i];T=E.apply(T,m);return o;});return choose(S,level,mem,rng);}}
  if(S.ph==='pay')return cheap(S,pl,L);
  const T=toSim(S);let best=L[0],bv=-1e9;
  for(const m of L){let X=E.apply(E.clone(T),m),v;while(X.ph==='pay')X=E.apply(X,cheap(X,pl,E.legal(X)));
    if(m.a==='end'||m.a==='skip')v=evalS(m.a==='end'?T:X,pl,cfg.P)+.01;
    else if(X.cur===pl&&(X.ph==='hold'||X.ph==='pay'||(X.fx&&X.fx.t!=null))){v=-1e9;for(const q of E.legal(X))v=Math.max(v,evalS(greedy(E.apply(E.clone(X),q),pl,cfg.P,rng,12),pl,cfg.P));}
    else v=evalS(greedy(X,pl,cfg.P,rng,12),pl,cfg.P);
    v+=rng()*(S.ph==='main'?cfg.noise:.05);if(v>bv){bv=v;best=m;}}
  return best;}
return{solve,choose,menace,potential,setBook,evalS,toSim,LV};
});
