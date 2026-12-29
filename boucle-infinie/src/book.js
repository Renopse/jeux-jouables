/* Recense les boucles possibles : node book.js [taille max 2-4] [part i/n] */
// corps neutres : cartes sans effet ajoutées pour le recensement seulement
const RAW=require('./cards.js'),N=RAW.length;for(let i=0;i<5;i++)RAW.push({id:'_n'+i,n:'Neutre',pan:'-',cost:i<1?{}:{d:1},off:1});
const E=require('./engine.js'),AI=require('./ai.js'),fs=require('fs');const C=E.CARDS;
const evOf={draw:['draw'],mill:['discard'],discard:['discard'],move:['move'],sac:['sac'],recover:['recover'],bounce:['bounce'],play:['play','sac'],oppMove:['move'],oppSac:['sac'],oppBounce:['bounce']};
const out=C.map(c=>{const r=new Set();for(const s of (c.arr||[]).concat(c.do||[]))if(s.o==='act'){r.add('act');}else (evOf[s.o]||[]).forEach(e=>r.add(e));return r;});
const inn=C.map(c=>{const r=new Set();if(c.w)c.w.e.forEach(e=>r.add(e));if(c.arr)r.add('play');if(E.canAct(C.indexOf(c)))r.add('act');return r;});
const link=(a,b)=>{for(const e of out[a])if(inn[b].has(e))return true;return false;};
const nx=C.map((_,a)=>C.map((_,b)=>b).filter(b=>b!==a&&!C[a].off&&!C[b].off&&link(a,b)));
const B1=N,B2=N+1,B3=N+2; // une carte quelconque sur le plateau, une en main, une en défausse
const LAY=[[4,1,3,5],[1,4,7,3],[7,4,6,3],[4,7,1,5],[7,6,4,8],[6,7,4,3]];
let sd=1;const rng=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
function test(K,bud){
  for(const lay of LAY.slice(0,K.length>3?5:6))for(const src of K){
    const S=E.newGame(1);S.p[0].h=[-1,-1,-1,B2];S.d=[-1,-1,B3,N+4];S.p[1].h=[];S.p[1].b[4]=N+3;S.deck=[];S.sim=1;
    let ok=true;const used=[];
    const ord=K.slice().sort((a,b)=>(C[b].zone?1:0)-(C[a].zone?1:0));
    for(const c of ord){let p=lay.find(q=>!used.includes(q)&&(!C[c].zone||C[c].zone.includes(q/3|0)));if(p==null){ok=false;break;}used.push(p);S.p[0].b[p]=c;}
    if(!ok)continue;
    {const q=[...lay,0,2,8,6].find(q=>!used.includes(q));S.p[0].b[q]=B1;}
    const c=C[src];if(!c.arr&&(!c.do||c.w.opp))continue; // sans effet propre à son tour
    if(c.arr)S.pend=[{c:src,k:'a',x:null}];else if(E.usesThat[src])continue;else S.pend=[{c:src,k:'w',x:null}];
    S.ph='chain';
    const r=AI.solve(S,bud,26,rng);if(r)return true;
  }
  return false;
}
module.exports={test,link,nx,compute};
function compute(max,bud,part,parts){
  const found=[],has=new Set();const key=k=>k.slice().sort((a,b)=>a-b).join();
  const cand={2:new Set(),3:new Set(),4:new Set()};
  for(let a=0;a<N;a++)for(const b of nx[a]){if(nx[b].includes(a))cand[2].add(key([a,b]));if(max>2)for(const c of nx[b]){if(c===a)continue;if(nx[c].includes(a))cand[3].add(key([a,b,c]));}}
  for(let a=0;a<N;a++)for(let b=a+1;b<N;b++)if(!C[a].off&&!C[b].off)cand[2].add(key([a,b])); // toutes les paires
  // étoiles : deux cycles qui partagent une carte sont couverts par la recherche à 4
  if(max>3)for(let a=0;a<N;a++)for(const b of nx[a])if(b>a)for(const c of nx[b])if(c>a&&c!==b)for(const d of nx[c])if(d>a&&d!==b&&d!==c&&nx[d].includes(a))cand[4].add(key([a,b,c,d]));
  // boucles à carte satellite : un cycle plus une ou deux cartes déclenchées en marge (Tezcatlipoca qui fait de la place, etc.)
  const c2=[...cand[2]].filter(k=>{const[a,b]=k.split(',').map(Number);return nx[a].includes(b)&&nx[b].includes(a);}),c3=[...cand[3]];
  const sat=(k,to)=>{const K=k.split(',').map(Number);for(const a of K)for(const b of nx[a])if(!K.includes(b))to.add(key([...K,b]));};
  if(max>2)c2.forEach(k=>sat(k,cand[3]));if(max>3)[...cand[3]].forEach(k=>sat(k,cand[4]));
  const T=[];
  for(const sz of [2,3,4]){if(sz>max)break;let i=0;
    for(const k of cand[sz]){if(sz>2&&(i++%parts)!==part)continue;const K=k.split(',').map(Number);
      if(found.some(f=>f.length<sz&&f.every(x=>K.includes(x))))continue;
      if(test(K,sz===4?bud/2:bud))found.push(K);}
    T.push([sz,cand[sz].size,found.filter(f=>f.length===sz).length]);
    if(!parts||part===0)console.error('taille',sz,'candidats',cand[sz].size,'boucles',found.filter(f=>f.length===sz).length);
  }
  return found;
}
if(require.main===module){const max=+process.argv[2]||3,[i,n]=(process.argv[3]||'0/1').split('/').map(Number);const f=compute(max,1200,i,n);fs.writeFileSync(process.argv[4]||'book.json',JSON.stringify(f));
 const cnt=Array(N).fill(0);f.forEach(k=>k.forEach(c=>cnt[c]++));if(i===0){console.log('par carte:',cnt.map((n,i)=>[n,C[i].id]).sort((a,b)=>b[0]-a[0]).map(x=>x.join(' ')).join(', '));
 f.filter(k=>k.length<3).forEach(k=>console.log('2 cartes :',k.map(c=>C[c].n).join(' + ')));}}
