/* Recense les boucles à 2 et 3 cartes : node book.js → book.json. Une 4e carte sans effet est en main (« carte neutre »). */
const RAW=require('./cards.js'),N=RAW.length;for(let i=0;i<2;i++)RAW.push({id:'_n'+i,n:'Neutre',pan:'-',w:{e:'jamais'},do:{o:'draw',n:1}});
const E=require('./engine.js'),AI=require('./ai.js'),fs=require('fs');let sd=3;const rng=()=>{sd=sd*16807%2147483647;return sd/2147483647;};
/* K en jeu sauf « hold », jouée ce tour-ci */
function test(K,neu){for(const h of K){E.R.RANG=0;E.R.COST=[0,0,0,0];const S=E.newGame(1);S.sim=1;S.deck=[];S.left=99;const b=Array(9).fill(-2);[4,1,3].forEach((p,i)=>{const o=K.filter(c=>c!==h);if(o[i]!=null)b[p]=o[i];});if(neu)b[7]=N;S.p[0]={b,h:[h]};S.p[1]={b:Array(9).fill(-2),h:[]};S.d=[];
  E.apply(S,{a:'play',c:h});for(const p of [5,0]){const X=E.apply(E.clone(S),{a:'cell',p});if(X.win===0||(X.cur===0&&AI.solve(X,1500,22,rng)))return true;}}return false;}
module.exports={test};
if(require.main===module){const ok=[];for(let a=0;a<N;a++)for(let b=a+1;b<N;b++)if(test([a,b],1))ok.push([a,b]);const two=ok.length;
 for(let a=0;a<N;a++)for(let b=a+1;b<N;b++)for(let c=b+1;c<N;c++){const K=[a,b,c];if(ok.some(k=>k.length<3&&k.every(x=>K.includes(x))))continue;if(test(K,0)||test(K,1))ok.push(K);}
 fs.writeFileSync('book.json',JSON.stringify(ok));const cnt={};ok.forEach(k=>k.forEach(c=>cnt[RAW[c].id]=(cnt[RAW[c].id]||0)+1));console.log('boucles à 2 :',two,ok.slice(0,two).map(k=>k.map(c=>RAW[c].id).join('+')).join(' '),'| à 3 :',ok.length-two,JSON.stringify(cnt));}
