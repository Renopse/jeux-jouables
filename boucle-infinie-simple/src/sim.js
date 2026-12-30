/* node sim.js [parties] [niveau A] [niveau B] [graine] : statistiques entre bots */
const E=require('./engine.js'),AI=require('./ai.js'),fs=require('fs');AI.setBook(JSON.parse(fs.readFileSync(__dirname+'/book.json')));
const n=+process.argv[2]||40,la=+(process.argv[3]??2),lb=+(process.argv[4]??2),s0=+process.argv[5]||1;if(process.argv[7])E.R.ATK=+process.argv[7];if(process.argv[8])E.R.DRAW=+process.argv[8];const t0=Date.now();let w=[0,0,0],T=[],how={},first=0,left=[],pw={},pl={},acts={},chain=[],big=0;
for(let g=0;g<n;g++){const S=E.newGame(s0+g),lv=g%2?[lb,la]:[la,lb],mem=[{},{}];let r=(s0+g)*7919%2147483647;const rng=()=>{r=r*16807%2147483647;return r/2147483647;};let k=0;while(S.win==null&&k++<5000)E.apply(S,AI.choose(S,lv[S.cur],mem[S.cur],rng));
 how[S.how]=(how[S.how]||0)+1;T.push(S.turn);left.push(S.deck.length);if(S.win<0){w[2]++;continue;}w[g%2?1-S.win:S.win]++;if(S.win===0)first++;
 S.log.forEach(l=>{if(l.k==='place'){pl[l.c]=(pl[l.c]||0)+1;if(l.p===S.win)pw[l.c]=(pw[l.c]||0)+1;}if(['atk','kill','draw'].includes(l.k)&&(l.k!=='draw'||l.by==null))acts[l.k]=(acts[l.k]||0)+1;});
 const per={};S.log.forEach(l=>{if(l.k==='res')per[l.t]=(per[l.t]||0)+1;});for(let t=1;t<=S.turn;t++)chain.push(per[t]||0);}
T.sort((a,b)=>a-b);chain.sort((a,b)=>a-b);const q=(A,x)=>A[Math.min(A.length-1,A.length*x|0)];
console.log(`parties ${n} | niveau${la} ${w[0]} niveau${lb} ${w[1]} nulles ${w[2]} | premier joueur ${first}/${n} | ${JSON.stringify(how)} | tours p10 ${q(T,.1)} médiane ${q(T,.5)} p90 ${q(T,.9)} | effets choisis par tour : moyenne ${(chain.reduce((a,b)=>a+b,0)/chain.length).toFixed(1)} p90 ${q(chain,.9)} max ${chain[chain.length-1]} | par partie : attaques ${(acts.atk/n).toFixed(1)}, destructions ${(acts.kill/n).toFixed(1)}, pioches ${(acts.draw/n).toFixed(1)} | pioche restante ${left.join(' ')} | ${((Date.now()-t0)/n).toFixed(0)} ms`);
if(process.argv[6]==='oui')console.log(E.CARDS.map((c,i)=>pl[i]?c.id+' '+(pw[i]||0)+'/'+pl[i]:c.id+' 0').join(', '));
