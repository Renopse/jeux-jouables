// Bots MVP : pour un héros, même partie jouée 2 fois (héros en MVP, puis en bot normal) contre 3 bots normaux.
// node tests/mvp.js <héros> <paires> [graine] [réglages MVP en JSON]
const E = require('../engine.built.js');
const hero = process.argv[2], N = +process.argv[3] || 300, seed0 = +process.argv[4] || 1;
if (process.argv[5]) { const o = JSON.parse(process.argv[5]); for (const k in o) E.MVP[k] = typeof o[k] === 'object' ? Object.assign({}, E.MVP[k], o[k]) : o[k]; }
const others = E.HERO_IDS.filter(h => h !== hero);
let w = { mvp: 0, base: 0 }, pw = { mvp: {}, base: {} }, n = 0;
for (let g = 0; g < N; g++) {
  const seed = seed0 + g * 7919; let r = seed;
  const rand = () => ((r = (r * 1103515245 + 12345) >>> 0) / 4294967296);
  const opp = others.slice().sort(() => rand() - .5).slice(0, 3), seat = Math.floor(rand() * 4);
  const heroes = opp.slice(); heroes.splice(seat, 0, hero);
  for (const st of ['mvp', 'base']) {
    const G = E.newState(heroes.map((h, i) => ({ name: 'B' + i, human: false, hero: h, style: i === seat && st === 'mvp' ? 'mvp' : null })), seed);
    let k = 0; while (!G.over && k++ < 80) E.runBots(G);
    if (!G.over) continue;
    const p = G.players[seat]; const win = G.winners.includes(seat) ? 1 / G.winners.length : 0;
    w[st] += win; const pk = p.power || '-'; pw[st][pk] = pw[st][pk] || [0, 0]; pw[st][pk][0]++; pw[st][pk][1] += win;
  }
  n++;
}
const f = x => (100 * x / n).toFixed(1) + '%';
const pf = o => Object.entries(o).map(([k, [c, v]]) => `${k}:${(100 * c / n).toFixed(0)}%→${(100 * v / c).toFixed(0)}%`).join(' ');
console.log(`${hero} n=${n} MVP ${f(w.mvp)} (${pf(pw.mvp)}) | normal ${f(w.base)} (${pf(pw.base)}) | écart ${((w.mvp - w.base) * 100 / n).toFixed(1)}`);
