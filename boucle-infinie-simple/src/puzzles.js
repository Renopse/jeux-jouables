/* Fabrique des énigmes : node puzzles.js [nb] [graine]. Une seule carte à jouer gagne, et la solution ne pioche pas. */
const E=require('./engine.js'),AI=require('./ai.js'),fs=require('fs'),C=E.CARDS;AI.setBook(JSON.parse(fs.readFileSync(__dirname+'/book.json')));
const want=+process.argv[2]||12;let sd=+process.argv[3]||5;const rng=()=>{sd=sd*16807%2147483647;return sd/2147483647;},sh=a=>{for(let i=a.length-1;i>0;i--){const j=rng()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
const ok=i=>{const c=C[i];return !(c.w&&(c.w.opp||c.w.self||c.w.e==='kill'||c.w.e==='draw'))&&!/^kill/.test(c.do.o);};
const mk=p=>{const S=E.newGame(1);S.p=[{b:p.b.slice(),h:p.h.slice()},{b:Array(9).fill(-2),h:[]}];S.d=p.d.slice();S.deck=[...Array(E.N).keys()].filter(c=>![...p.b,...p.h,...p.d].includes(c));return S;};
const out=[],t0=Date.now();let n=0;
while(out.length<want&&Date.now()-t0<50000){n++;const hard=out.length>=want/3,A=sh([...Array(E.N).keys()].filter(ok)),nb=3+(rng()*(hard?3:2)|0),nh=3+(rng()*2|0),nd=hard?1+(rng()*3|0):0;
  const b=Array(9).fill(-2);sh([[6,7,8,3,4],[6,7,3,4,0],[7,4,1,6,8],[8,5,2,7,4],[6,3,7,4,1]])[0].slice(0,nb).forEach((p,i)=>b[p]=A[i]);if([0,1,2,3,4,5,6,7,8].some(p=>b[p]!==-2&&(C[b[p]].r>3-(p/3|0)||(p<6&&b[p+3]===-2))))continue; // plateau construit dans les règles
  const p={b,h:A.slice(nb,nb+nh),d:A.slice(nb+nh,nb+nh+nd)};
  let good=[];for(const m of E.legal(mk(p))){if(m.a!=='play')continue;const r=AI.solve(E.apply(AI.toSim(mk(p)),m),2500,26,rng);if(r)good.push([m,r]);}
  if(good.length!==1)continue;const[m,r]=good[0];let T=E.apply(AI.toSim(mk(p)),m);for(const x of r.path)T=E.apply(E.clone(T),x);const cyc=[...new Set(T.cycle)],steps=r.path.filter(x=>x.a==='res').length;
  if(steps<(hard?4:3))continue;const id=cyc.slice().sort().join();if(out.some(q=>q.id===id))continue;out.push({...p,cyc,id,n:steps,first:m.c});}
out.sort((a,b)=>a.n-b.n);fs.writeFileSync('puzzles.json',JSON.stringify(out));console.log(out.length,'énigmes sur',n,'essais :',out.map(p=>p.n+' '+C[p.first].id+' > '+p.cyc.map(c=>C[c].id).join('+')).join(' | '));
