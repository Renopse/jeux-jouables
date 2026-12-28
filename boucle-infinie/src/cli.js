/* Jouer en ligne de commande contre un bot.
 node cli.js new <graine> [niveau bot 0-2] [siège 0|1] [fichier]  |  node cli.js do <n> [n n ...] [fichier]  |  node cli.js show [fichier]  |  node cli.js rules */
const E=require('./engine.js'),AI=require('./ai.js'),T=require('./text.js'),fs=require('fs');AI.setBook(JSON.parse(fs.readFileSync(__dirname+'/book.json')));
const a=process.argv.slice(2);let file='partie.json';if(a.length&&/\.json$/.test(a[a.length-1]))file=a.pop();
const C=E.CARDS,nm=c=>c>=0?C[c].n:'—',Z=['Ciel','Terre','Enfers'];
function fmt(l,me){const w=l.p===me?'Vous':'Adversaire',n=x=>x.map(nm).join(', ');switch(l.k){case'draw':return l.by==null?`${w} : pioche ${l.p===me?n(l.cs):l.cs.length+' cartes'}`:`   ${nm(l.by)} → pioche ${l.p===me?n(l.cs):l.cs.length}`;case'play':return`${w} : joue ${nm(l.c)}`;case'pay':return`   coût payé avec ${n(l.cs)}`;case'place':return`   ${nm(l.c)} posé en case ${l.p+0}${l.free?' (gratuit)':''}`.replace(/case \d/,'case '+l.p);case'gift':return`   ${nm(l.c)} posé chez ${l.p===me?'l’adversaire':'vous (carte désormais à vous)'}, recouvre ${nm(l.over)}`;case'cover':return`   ${nm(l.c)} est recouvert (sacrifié)`;case'move':return`   ${nm(l.by)} → déplace ${n(l.cs)} (${l.from}→${l.to})${l.opp?' chez l’adversaire':''}`;case'loop':return`   ∞∞ BOUCLE : ${n(l.cs)}`;case'res':return null;case'fizzle':return`   ${nm(l.by)} : sans effet`;case'reshuffle':return'   (défausses remélangées dans la pioche)';case'skip':return null;case'limit':return`${w} : défausse ${nm(l.c)} (limite de main)`;
 default:return`   ${nm(l.by)} → ${l.k} ${l.cs?n(l.cs):nm(l.c)}${l.opp?' (chez l’adversaire)':''}`;}}
function board(b){let s='';for(let r=0;r<3;r++)s+='   '+[0,1,2].map(c=>`${r*3+c}:${nm(b[r*3+c])}`.padEnd(22)).join('')+' ('+Z[r]+')\n';return s;}
function show(G){const S=G.S,me=G.seat,o=1-me;const L=S.log.slice(G.seen||0);G.seen=S.log.length;const out=L.map(l=>fmt(l,me)).filter(Boolean);if(out.length)console.log(out.join('\n'));
 if(S.win!=null){console.log(S.win===me?'\n*** VOUS GAGNEZ : boucle infinie ! ***':S.win===o?'\n*** L’ADVERSAIRE GAGNE : boucle infinie ('+[...new Set(S.cycle)].map(nm).join(' + ')+') ***':'\nNulle');return;}
 console.log(`\n=== Tour ${S.turn} | pioche ${S.deck.length} ===\nPLATEAU ADVERSE (main ${S.p[o].h.length}, défausse : ${S.p[o].d.map(nm).join(', ')||'vide'})\n${board(S.p[o].b)}VOTRE PLATEAU (défausse : ${S.p[me].d.map(nm).join(', ')||'vide'})\n${board(S.p[me].b)}`);
 console.log('MAIN :\n'+S.p[me].h.map(c=>'  - '+T.full(C[c])).join('\n'));
 const vis=S.p[me].b.concat(S.p[o].b).filter(c=>c>=0);console.log('TEXTE DES CARTES EN JEU :\n'+vis.map(c=>'  · '+T.full(C[c])).join('\n'));
 if(S.fx)console.log('EFFET EN COURS : '+nm(S.fx.c)+' — '+E.stepsOf(S.fx).map(T.step).join(' ; ')+(S.fx.t!=null?' | carte choisie : '+nm(S.fx.t)+', choisir la case':''));
 if(S.pend.length)console.log('EFFETS DÉCLENCHÉS EN ATTENTE : '+S.pend.map(p=>nm(p.c)).join(', '));
 console.log('CHOIX :');E.legal(S).forEach((m,i)=>{let t=m.a==='draw'?'Piocher 2 cartes':m.a==='play'?'Jouer '+nm(m.c):m.a==='pick'?(S.hold?'Payer avec ':'Choisir ')+nm(m.c):m.a==='cell'&&m.p>8?`Case ${m.p-9} ADVERSE : recouvrir ${nm(G.S.p[1-G.S.cur].b[m.p-9])}`:m.a==='cell'?`Case ${m.p}${S.ph==='main'?'':''}`:m.a==='skip'?'Ne pas appliquer':m.a==='res'?'Résoudre '+nm(S.pend[m.i].c):'Finir le tour';console.log(`  [${i}] ${t}`);});}
function bots(G){const S=G.S;while(S.win==null&&S.cur!==G.seat)E.apply(S,AI.choose(S,G.lvl,G.mem));}
if(a[0]==='new'){const G={S:E.newGame(+a[1]||1),lvl:+(a[2]??2),seat:+(a[3]||0),mem:{},seen:0};bots(G);show(G);fs.writeFileSync(file,JSON.stringify(G));}
else if(a[0]==='do'||a[0]==='show'){const G=JSON.parse(fs.readFileSync(file));if(a[0]==='do'){for(const x of a.slice(1)){const L=E.legal(G.S);if(!L[+x]){console.log('Choix invalide',x);break;}E.apply(G.S,L[+x]);if(G.S.win!=null)break;if(G.S.cur!==G.seat){bots(G);break;}}}else G.seen=Math.max(0,G.S.log.length-12);show(G);fs.writeFileSync(file,JSON.stringify(G));}
else if(a[0]==='rules')console.log(fs.readFileSync(__dirname+'/REGLES.md','utf8'));
else if(a[0]==='cards')C.forEach(c=>console.log(c.pan,T.full(c)));
