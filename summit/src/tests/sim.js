const E=require('../engine.built.js');
const N=+process.argv[2]||200, np=+process.argv[3]||4;
let rounds=[],wins={},errs=0,avgGold=0,slots=[],lvl=[],powers={};
for(let g=0;g<N;g++){
  const specs=[];for(let i=0;i<np;i++)specs.push({name:'B'+i,human:false});
  const G=E.newState(specs,g*7919+3);
  let guard=0;
  while(!G.over&&guard++<80){ E.runBots(G); if(G.phase!=='plan'&&!G.over){errs++;console.log('stuck',G.phase);break;} }
  if(!G.over){errs++;continue;}
  rounds.push(G.round);
  for(const w of G.winners){const h=G.players[w].hero;wins[h]=(wins[h]||0)+1/G.winners.length;}
  for(const p of G.players){slots.push(p.slots);lvl.push(p.lvl);if(p.power)powers[p.hero+p.power]=(powers[p.hero+p.power]||0)+1;}
}
const avg=a=>(a.reduce((s,x)=>s+x,0)/a.length).toFixed(2);
console.log('games',rounds.length,'errs',errs,'rounds avg',avg(rounds),'min',Math.min(...rounds),'max',Math.max(...rounds));
console.log('wins',wins);console.log('slots',avg(slots),'lvl',avg(lvl));console.log('powers',powers);
// conservation des tuiles
{const G=E.newState([{name:'a'},{name:'b'},{name:'c'},{name:'d',hero:'junko'}].map((s,i)=>({...s,hero:i==3?'junko':null})),42);
let bad=0;for(let r=0;r<40&&!G.over;r++){E.runBots(G);const all=[...G.pile.G,...G.pile.S,...G.disc.G,...G.disc.S,...G.players.flatMap(p=>p.hand.filter(t=>typeof t==='number'))];const u=new Set(all);if(all.length!==u.size||u.size!==E.TILES.length){bad++;console.log('round',G.round,'count',all.length,'uniq',u.size);break;}}
console.log('conservation',bad?'KO':'OK');}
