// parties aléatoires : conservation des 54 cartes à chaque coup
const E=require('./engine.js');let r=7;const rng=()=>{r=r*16807%2147483647;return r/2147483647;};let coups=0,fin={},ops={};
for(let g=0;g<2000;g++){const S=E.newGame(g);let k=0;while(S.win==null&&k++<3000){const L=E.legal(S);if(!L.length)throw Error('bloqué '+g+S.ph);const M=L.length>1?L.filter(m=>m.a!=='end'&&(m.a!=='draw'||rng()<.4)):L;E.apply(S,M.length?M[rng()*M.length|0]:L[0]);coups++;
const a=[...S.deck,...S.p[0].h,...S.p[1].h,...S.p[0].d,...S.p[1].d,...S.p[0].b.filter(x=>x>=0),...S.p[1].b.filter(x=>x>=0)];if(S.hold)a.push(S.hold.c);
if(a.length!==54||new Set(a).size!==54)throw Error('perte partie '+g+' '+a.length);}fin[S.win]=(fin[S.win]||0)+1;S.log.forEach(l=>{if(l.react||l.steal||l.k==='swap'||l.k==='gift')ops[l.react?'react':l.steal?'steal':l.k]=(ops[l.react?'react':l.steal?'steal':l.k]||0)+1});}
console.log('ok',coups,'coups',fin,ops);
