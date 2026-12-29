/* Fabrique des énigmes depuis le recensement : une boucle connue, une pièce en main, des fausses pistes. node puzzles.js [nb] */
const E=require('./engine.js'),AI=require('./ai.js'),fs=require('fs');const BOOK=JSON.parse(fs.readFileSync(__dirname+'/book.json'));
const C=E.CARDS,want=+process.argv[2]||24;let sd=11;const rng=()=>{sd=sd*16807%2147483647;return sd/2147483647;},sh=a=>{for(let i=a.length-1;i>0;i--){const j=rng()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
const solo=c=>!(C[c].arr||[]).some(s=>/^opp|take|swap/.test(s.o))&&!C[c].ward&&!C[c].pts&&!(C[c].cost||{}).co&&!(C[c].w&&C[c].w.opp)&&!(C[c].do||[]).some(s=>s.orOpp); // rien qui vise l'adversaire
function mk(p){const S=E.newGame(1);S.p[0]={b:p.b.slice(),h:p.h.slice()};S.p[1]={b:Array(9).fill(-2),h:[]};S.d=p.d.slice();S.deck=[...Array(E.N).keys()].filter(c=>![...p.b,...p.h,...p.d].includes(c));return S;}
const wins=(p,bud)=>{const S=mk(p);const r=AI.solve(S,bud||3000,26,rng);if(!r)return null;let T=AI.toSim(S);for(const m of r.path)T=E.apply(T,m);return{cyc:[...new Set(T.cycle)],len:r.path.length,first:r.path[0]};};
const LAY=[[4,1,3,5,7],[1,4,7,3,5],[7,4,6,3,5],[4,7,1,5,3],[6,7,4,3,8]];
// soluble pour de vrai, quelle que soit la pioche
AI.setBook(BOOK);const real=p=>{let ok=0;for(let t=0;t<6;t++){const S=mk(p);sh(S.deck);const m={};let k=0;while(S.win==null&&S.turn<2&&k++<200)E.apply(S,AI.choose(S,2,m,rng));if(S.win===0)ok++;}return ok>=5;};
const pick=[],use={},t0=Date.now(),order=sh(BOOK.filter(k=>k.every(solo)));
for(const K of order){
  if(pick.length>=want||Date.now()-t0>240000)break;if(K.some(c=>(use[c]||0)>=Math.ceil(want/6)))continue;let ok=null;
  for(let t=0;t<14&&!ok;t++){
    const lay=LAY[t%5],hold=K[t%K.length],rest=sh([...Array(E.N).keys()].filter(c=>!K.includes(c)&&solo(c)));
    const b=Array(9).fill(-2),used=[];let bad=false;
    for(const c of K.concat(rest[0])){if(c===hold)continue;const p=lay.concat([0,2,8,6]).find(q=>!used.includes(q)&&(!C[c].zone||C[c].zone.includes(q/3|0)));if(p==null){bad=true;break;}used.push(p);b[p]=c;}
    if(bad)continue;const need=((C[hold].cost||{}).d||0);
    const p={b,h:sh([hold,...rest.slice(1,3+need)]),d:t%2?rest.slice(6,9):rest.slice(6,7)};
    const r=wins(p);if(!r||r.cyc.length<Math.min(3,K.length)||r.len<5||!real(p))continue;ok={id:r.cyc.map(c=>C[c].id).sort().join('+'),...p,cyc:r.cyc,n:r.cyc.length,len:r.len};}
  if(!ok||pick.some(p=>p.id===ok.id))continue;ok.cyc.forEach(c=>use[c]=(use[c]||0)+1);pick.push(ok);}
pick.sort((a,b)=>a.n-b.n||a.len-b.len);
{const x=E.IX,p={b:[-2,x.athena,-2,-2,x.fujin,-2,-2,-2,-2],h:[x.jorogumo,x.pythie],d:[]},r=wins(p,20000);if(r){pick.unshift({id:'intro',...p,cyc:r.cyc,n:r.cyc.length,len:r.len,intro:1});pick.length=Math.min(pick.length,want);}else console.log('intro impossible');}
fs.writeFileSync('puzzles.json',JSON.stringify(pick));console.log(pick.length,'énigmes en',((Date.now()-t0)/1000).toFixed(0),'s ;',pick.map(p=>p.n+':'+p.id).join('  '));
