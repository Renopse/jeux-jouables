// parties aléatoires : conservation des cartes à chaque coup
const E=require('./engine.js');let r=7;const rng=()=>{r=r*16807%2147483647;return r/2147483647;};let k=0,fin={};
for(let g=0;g<3000;g++){const S=E.newGame(g);let n=0;while(S.win==null&&n++<4000){const L=E.legal(S);if(!L.length)throw Error('bloqué '+g+S.ph);const M=L.filter(m=>m.a!=='end'&&(m.a!=='draw'||rng()<.4));E.apply(S,M.length?M[rng()*M.length|0]:L[0]);k++;
 const a=[...S.deck,...S.d,...S.p[0].h,...S.p[1].h,...S.p[0].b,...S.p[1].b].filter(c=>c!==-2);if(E.score(S,0)>9||E.score(S,1)>9)throw Error('plateau');if(S.hold!=null)a.push(S.hold);if(a.length!==E.N||new Set(a).size!==E.N)throw Error('perte '+g+' '+a.length+' '+S.ph);}fin[S.how]=(fin[S.how]||0)+1;}
console.log('ok',k,'coups',JSON.stringify(fin));
