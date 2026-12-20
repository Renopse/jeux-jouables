// node tests/sim.js [parties] [joueurs] : parties entre IA (et contre un joueur aléatoire) + vérifications
global.window = globalThis;
require('../data.js'); require('../engine.js');
const E = window.ENGINE;
const N = +process.argv[2] || 100, NP = +process.argv[3] || 3;
let picks = 0, hidden = 0, tot = Array(NP).fill(0), wins = Array(NP).fill(0), turns = 0, rnd0 = 0, ai0 = 0;
for (let g = 0; g < N; g++) {
  const G = E.newGame(Array.from({ length: NP }, (_, i) => ({ name: 'J' + i, ai: true })));
  let guard = 0;
  while (!G.over && guard++ < 500) {
    if (G.pick !== null) { const pk = G.cur === 0 ? (() => { const k = E.pickable(G, 0)[0]; return { k, i: 0 }; })() : E.aiPick(G); if (!E.pickObj(G, pk.k, pk.i)) throw new Error('choix refusé'); picks++; continue; }
    if (E.mustPass(G)) { E.pass(G); continue; }
    if (E.aiWantsRenew(G)) E.doRenew(G);
    let mv;
    if (G.cur === 0) { const m = E.legalMoves(G); mv = m[Math.random() * m.length | 0]; } // J0 joue au hasard
    else mv = E.aiChoose(G);
    if (!E.play(G, mv)) throw new Error('coup illégal ' + JSON.stringify(mv));
  }
  if (!G.over) throw new Error('partie non finie');
  hidden += G.vis.filter(v => !v).length;
  const placed = G.grid.filter(c => c.t).length;
  if (placed !== G.grid.length && G.bag.length + G.river.length > 0) console.log('paysage incomplet', placed, G.grid.length);
  G.scores.forEach((s, i) => tot[i] += s.total);
  G.winners.forEach(i => wins[i]++);
  turns += G.moves.length / NP;
}
console.log(`${N} parties à ${NP} (J0 au hasard, les autres IA)`);
console.log('score moyen', tot.map(t => (t / N).toFixed(1)).join(' / '), '| victoires', wins.join(' / '), '| coups par joueur', (turns / N).toFixed(1), '| objectifs gagnés par partie', (picks / N).toFixed(1), '| cases cachées en fin', hidden);
