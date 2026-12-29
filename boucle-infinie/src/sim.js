/* node sim.js [parties] [niveau A] [niveau B] [graine] : statistiques de parties entre bots */
const E=require('./engine.js'),AI=require('./ai.js'),fs=require('fs');AI.setBook(JSON.parse(fs.readFileSync(__dirname+'/book.json')));
const n=+process.argv[2]||100,la=+(process.argv[3]??2),lb=+(process.argv[4]??2),s0=+process.argv[5]||1;
function play(seed,lv){const S=E.newGame(seed);let r=seed*7919%2147483647;const rng=()=>{r=r*16807%2147483647;return r/2147483647;};const mem=[{},{}];let k=0;
  while(S.win==null&&k++<6000){const a=E.actor(S),m=AI.choose(S,lv[a],mem[a],rng);E.apply(S,m);}return S;}
module.exports={play};
if(require.main===module){const t0=Date.now();let rip=0,pw={},marg=[],how={},left=[],w=[0,0,0],T=[],sig={},cw={},played={},gifts=0,inter=0,sizes={},ev={};
for(let g=0;g<n;g++){const S=play(s0+g,g%2?[lb,la]:[la,lb]);if(S.win==null||S.win<0){w[2]++;continue;}
  const who=(g%2)?1-S.win:S.win;w[who]++;if(S.win===0)inter++;T.push(S.turn);how[S.how]=(how[S.how]||0)+1;rip+=S.log.filter(l=>l.k==='rip').length;left.push(S.deck.length);S.log.filter(l=>l.k==='gift').length&&(gifts+=S.log.filter(l=>l.k==='gift').length);S.log.filter(l=>l.k==='place').forEach(l=>{played[l.c]=(played[l.c]||0)+1;if(l.p===S.win)pw[l.c]=(pw[l.c]||0)+1;});if(S.how!=='loop'){marg.push(Math.abs(S.score[0]-S.score[1]));continue;}
  const cyc=[...new Set(S.cycle)].sort((a,b)=>a-b);sizes[cyc.length]=(sizes[cyc.length]||0)+1;const k=cyc.map(c=>E.CARDS[c].id).join('+');sig[k]=(sig[k]||0)+1;cyc.forEach(c=>cw[c]=(cw[c]||0)+1);
  const kinds=new Set(S.log.slice(-60).filter(l=>l.e).map(l=>l.e));kinds.forEach(e=>ev[e]=(ev[e]||0)+1);
}
T.sort((a,b)=>a-b);const q=x=>T[Math.min(T.length-1,T.length*x|0)];
console.log(`parties ${n} | niveau${la}: ${w[0]} niveau${lb}: ${w[1]} nulles ${w[2]} | 1er joueur gagne ${(100*inter/T.length).toFixed(0)}% | tours (total des 2) p10 ${q(.1)} médiane ${q(.5)} p90 ${q(.9)} | ${((Date.now()-t0)/n).toFixed(0)} ms/partie`);
console.log('remplacements de cartes adverses par partie',(gifts/n).toFixed(1));console.log('victoires',JSON.stringify(how),'| ripostes',rip,'| pioche restante',left.join(' '),'| écarts au comptage',marg.join(' '));console.log('posées/gagnant',E.CARDS.map((c,i)=>played[i]?c.id+' '+(pw[i]||0)+'/'+played[i]:'').filter(Boolean).join(', '));
console.log('taille des boucles',JSON.stringify(sizes),'| boucles distinctes',Object.keys(sig).length);
console.log('verbes dans la fin',JSON.stringify(ev));
console.log('top boucles',Object.entries(sig).sort((a,b)=>b[1]-a[1]).slice(0,12).map(x=>x[1]+' '+x[0]).join(' ; '));
console.log('cartes dans les boucles gagnantes',E.CARDS.map((c,i)=>[cw[i]||0,c.id]).sort((a,b)=>b[0]-a[0]).map(x=>x.join(' ')).join(', '));}
