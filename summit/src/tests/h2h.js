// bots v2 contre bots 'old' : part des victoires par style (places et h√©ros altern√©s)
const E=require('../engine.built.js');
const N=+process.argv[2]||300, np=+process.argv[3]||4; const W=process.argv[4]?JSON.parse(process.argv[4]):null; if(W)Object.assign(E.BOTW,W);
let win={old:0,v2:0},rounds=[];
for(let g=0;g<N;g++){
  /* chaque graine est jouÈe deux fois, styles inversÈs : supprime le biais de place */
  const flip=g%2, seed=Math.floor(g/2)*7919+11;
  const specs=[];for(let i=0;i<np;i++)specs.push({name:'B'+i,human:false,style:((i+flip)%2)?'old':'v2'});
  const G=E.newState(specs,seed); let guard=0;
  while(!G.over&&guard++<80)E.runBots(G);
  if(!G.over)continue; rounds.push(G.round);
  for(const w of G.winners)win[G.players[w].style||'v2']+=1/G.winners.length;
}
const t=win.old+win.v2; console.log(np+'j', 'v2', (100*win.v2/t).toFixed(1)+'%', 'old', (100*win.old/t).toFixed(1)+'%', 'manches', (rounds.reduce((a,b)=>a+b,0)/rounds.length).toFixed(2));
