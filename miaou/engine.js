// Miaou² — règles pures (état JSON) et IA. Aucune dépendance au DOM : utilisable dans Node pour les tests.
(function () {
const W = typeof window !== 'undefined' ? window : globalThis;
const shuffle = (a, rnd = Math.random) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, rnd = Math.random) => a[rnd() * a.length | 0];
const OBJ = ['cote', 'hab', 'forme']; // objectifs sur lesquels on pose un jeton (la carte Animal est toujours active)
const NEWOBJ = ['cote', 'hab'];          // objectifs gagnés en cours de partie (règle « progressifs »)

// ---------- symétries des formes ----------
function norm(cells) {
  const r0 = Math.min(...cells.map(c => c[0])), c0 = Math.min(...cells.map(c => c[1]));
  return cells.map(([r, c]) => [r - r0, c - c0]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
const VARIANTS = {};
function variants(f) {
  if (VARIANTS[f.id]) return VARIANTS[f.id];
  const out = [], seen = new Set();
  let cur = f.c.map(x => x.slice());
  for (let flip = 0; flip < 2; flip++) {
    for (let rot = 0; rot < 4; rot++) {
      const n = norm(cur), key = JSON.stringify(n);
      if (!seen.has(key)) { seen.add(key); out.push(n); }
      cur = cur.map(([r, c]) => [c, -r]);
    }
    cur = cur.map(([r, c]) => [r, -c]);
  }
  return (VARIANTS[f.id] = out);
}
const formeById = id => W.FORMES.find(f => f.id === id);

// ---------- mise en place ----------
function newGame(players, opts = {}, rnd = Math.random) {
  const O = Object.assign({}, W.DEFAULT_OPTS, opts);
  const n = players.length, S = W.SETUP[n];
  const biomes = W.BIOMES.map(b => b.k).filter(k => !(S.small && k === 'plaine'));
  const animals = W.ANIMALS.map(a => a.k).filter(k => !(S.small && k === 'grenouille'));
  const tiles = shuffle(biomes.flatMap(b => Array(S.perBiome).fill(b)), rnd).slice(0, S.rows * S.cols);
  const grid = tiles.map(b => ({ b, t: null }));
  const bag = shuffle(animals.flatMap(a => Array(S.tok).fill(a)), rnd);
  // objectifs : un de chaque type, tous différents entre joueurs pour Animal / À côté / Habitat (5 cartes de chaque)
  const prog = O.objectifs === 'progressifs';
  const ani = shuffle(animals.slice(), rnd), cote = shuffle(animals.slice(), rnd), hab = shuffle(biomes.slice(), rnd);
  let formes = W.FORMES.filter(f => biomes.includes(f.b) && (O.formeSet === 0 || f.c.length === O.formeSet));
  formes = shuffle(formes, rnd);
  const usedShape = new Set();
  const P = players.map((p, i) => {
    // évite deux formes identiques (même dessin) chez deux joueurs quand c'est possible
    let fi = formes.findIndex(f => !usedShape.has(JSON.stringify(variants(f)[0])));
    if (fi < 0) fi = 0;
    const f = formes.splice(fi, 1)[0]; usedShape.add(JSON.stringify(variants(f)[0]));
    const face = O.animalFace === 'hasard' ? (rnd() < .5 ? 'rouge' : 'verte') : O.animalFace;
    return { name: p.name, ai: !!p.ai, red: true, face, rew: { forme: false, pv5: false }, pending: 0,
      obj: { ani: ani[i % ani.length], forme: { id: f.id, a: null, red: false },
        cote: prog ? null : { p: cote[i % cote.length], a: null, red: false }, hab: prog ? null : { b: hab[i % hab.length], a: null, red: false } } };
  });
  // paysage caché : seules les 4 tuiles centrales sont visibles au départ
  const vis = grid.map(() => !O.brouillard);
  if (O.brouillard) { const r0 = (S.rows - 2) >> 1, c0 = (S.cols - 2) >> 1; for (const [dr, dc] of [[0, 0], [0, 1], [1, 0], [1, 1]]) vis[(r0 + dr) * S.cols + c0 + dc] = true; }
  const G = { v: W.MIAOU_VERSION, n, rows: S.rows, cols: S.cols, grid, vis, bag, river: [], discard: [], P, O,
    objDeck: prog ? { cote, hab } : null, objRiver: { cote: [], hab: [] }, pick: null,
    first: 0, cur: 0, turn: 1, last: false, over: false, passes: 0, log: [], moves: [], refreshedThisTurn: false, started: Date.now() };
  refillObj(G);
  refill(G, rnd);
  return G;
}
function refillObj(G) {
  if (!G.objDeck) return;
  for (const k of NEWOBJ) while (G.objRiver[k].length < G.O.objRiver && G.objDeck[k].length) G.objRiver[k].push(G.objDeck[k].pop());
}
function refill(G, rnd = Math.random) {
  // règle « 3 types » : on révèle jusqu'à avoir 3 animaux différents (les identiques s'empilent)
  if (G.O.riviere === '3types') { while (new Set(G.river).size < 3 && G.bag.length) G.river.push(G.bag.pop()); return; }
  while (G.river.length < 4 && G.bag.length) G.river.push(G.bag.pop());
  // 4 identiques : on doit renouveler
  let guard = 0;
  while (G.river.length === 4 && new Set(G.river).size === 1 && G.bag.length && guard++ < 20) {
    G.log.push({ t: 'auto', msg: '4 animaux identiques : la rivière est renouvelée.' });
    renew(G, rnd);
  }
}
function renew(G, rnd = Math.random) {
  const old = G.river.splice(0);
  if (G.O.discard === 'bag') { G.bag.push(...old); shuffle(G.bag, rnd); } else G.discard.push(...old);
  while (G.river.length < 4 && G.bag.length) G.river.push(G.bag.pop());
}
const canRenew = G => G.O.riviere !== '3types' && G.pick === null && !G.over && !G.refreshedThisTurn && G.river.length === 4 && Math.max(...countBy(G.river)) >= 3 && G.bag.length > 0;
function countBy(arr) { const m = {}; arr.forEach(x => m[x] = (m[x] || 0) + 1); return Object.values(m); }
function doRenew(G, rnd) { if (!canRenew(G)) return false; renew(G, rnd); G.refreshedThisTurn = true; G.log.push({ t: 'renew', p: G.cur, msg: `${G.P[G.cur].name} renouvelle la rivière.` }); refill(G, rnd); return true; }

// ---------- coups ----------
// src : index dans la rivière (0-3) ou 'red'. dst : index de case, ou 'cote' / 'hab' / 'forme'.
const animalOfSrc = (G, p, src) => src === 'red' ? G.P[p].obj.ani : G.river[src];
const boardFull = G => G.grid.every(c => c.t);
function legalDst(G, p, a, isRed) {
  const out = [];
  if (!G.last) G.grid.forEach((c, i) => { if (!c.t && G.vis[i]) out.push(i); });
  if (!isRed || G.O.redOnObj) for (const k of OBJ) {
    const o = G.P[p].obj[k];
    if (!o || o.a) continue;
    if (k === 'cote' && o.p === a) continue;
    out.push(k);
  }
  return out;
}
function legalMoves(G, p = G.cur) {
  const mv = [], seen = new Set();
  G.river.forEach((a, i) => { if (seen.has(a)) return; seen.add(a); for (const d of legalDst(G, p, a, false)) mv.push({ src: i, dst: d }); });
  if (G.pick !== null) return mv;
  if (G.P[p].red) for (const d of legalDst(G, p, G.P[p].obj.ani, true)) mv.push({ src: 'red', dst: d });
  return mv;
}
function play(G, mv, rnd = Math.random) {
  const p = G.cur, P = G.P[p], isRed = mv.src === 'red', a = animalOfSrc(G, p, mv.src);
  if (!legalDst(G, p, a, isRed).includes(mv.dst)) return false;
  if (isRed) P.red = false; else G.river.splice(mv.src, 1);
  const tok = { a, red: isRed, p, turn: G.turn };
  if (typeof mv.dst === 'number') G.grid[mv.dst].t = tok;
  else { P.obj[mv.dst].a = a; P.obj[mv.dst].red = isRed; }
  if (typeof mv.dst === 'number' && G.O.brouillard) for (const j of neighbors(G, mv.dst, 4)) G.vis[j] = true;
  G.moves.push({ p, a, red: isRed, dst: mv.dst, turn: G.turn });
  G.log.push({ t: 'move', p, a, red: isRed, dst: mv.dst });
  G.passes = 0;
  refill(G, rnd);
  rewardsOrEnd(G);
  return true;
}
function pass(G) {
  G.log.push({ t: 'pass', p: G.cur, msg: `${G.P[G.cur].name} passe.` });
  G.passes++;
  rewardsOrEnd(G);
}
// objectifs gagnés : forme réalisée, puis 5 PV atteints (vérifié à la fin de son propre tour)
const pickable = (G, p) => G.objDeck ? NEWOBJ.filter(k => !G.P[p].obj[k] && G.objRiver[k].length) : [];
function rewardsOrEnd(G) {
  const p = G.cur, P = G.P[p];
  if (G.objDeck) {
    const s = score(G, p);
    if (!P.rew.forme && s.forme.pts > 0) { P.rew.forme = true; P.pending++; G.log.push({ t: 'auto', msg: `${P.name} réalise sa forme : nouvel objectif.` }); }
    if (!P.rew.pv5 && s.total >= 5) { P.rew.pv5 = true; P.pending++; G.log.push({ t: 'auto', msg: `${P.name} atteint 5 PV : nouvel objectif.` }); }
    if (P.pending > 0 && pickable(G, p).length) { G.pick = p; return; }
    P.pending = 0;
  }
  G.pick = null;
  endTurn(G);
}
function pickObj(G, k, i) {
  const p = G.cur, P = G.P[p];
  if (G.pick !== p || !pickable(G, p).includes(k) || !(i >= 0 && i < G.objRiver[k].length)) return false;
  const card = G.objRiver[k].splice(i, 1)[0];
  P.obj[k] = k === 'cote' ? { p: card, a: null, red: false } : { b: card, a: null, red: false };
  G.log.push({ t: 'pick', p, k, card });
  refillObj(G);
  P.pending--;
  if (P.pending > 0 && pickable(G, p).length) return true;
  P.pending = 0; G.pick = null; endTurn(G);
  return true;
}
function endTurn(G) {
  G.refreshedThisTurn = false;
  if (!G.last && boardFull(G)) { G.last = true; G.log.push({ t: 'auto', msg: 'Le paysage est complet : on termine le tour.' }); }
  G.cur = (G.cur + 1) % G.n;
  if (G.cur === G.first) G.turn++;
  if (G.last && G.cur === G.first) return finish(G);
  if (G.passes >= G.n) return finish(G);
  // aucun jeton nulle part : on passe automatiquement
}
function finish(G) { G.over = true; G.scores = G.P.map((_, i) => score(G, i)); const best = Math.max(...G.scores.map(s => s.total)); G.winners = G.scores.map((s, i) => s.total === best ? i : -1).filter(i => i >= 0); }
const mustPass = G => !G.over && G.pick === null && legalMoves(G).length === 0;

// ---------- décompte ----------
const tokA = c => c.t ? c.t.a : null;
function neighbors(G, i, adj) {
  const r = i / G.cols | 0, c = i % G.cols, out = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue;
    if (adj === 4 && dr && dc) continue;
    const rr = r + dr, cc = c + dc;
    if (rr >= 0 && rr < G.rows && cc >= 0 && cc < G.cols) out.push(rr * G.cols + cc);
  }
  return out;
}
function scoreAnimal(G, p) {
  const a = G.P[p].obj.ani, cells = G.grid.map((c, i) => [c, i]).filter(([c]) => tokA(c) === a);
  if (G.P[p].face === 'verte') {
    const rows = new Set(cells.map(([, i]) => i / G.cols | 0)), cols = new Set(cells.map(([, i]) => i % G.cols));
    return { pts: rows.size + cols.size, n: cells.length, cells: cells.map(([, i]) => i), detail: `${rows.size} ligne(s) + ${cols.size} colonne(s)` };
  }
  const bs = new Set(cells.map(([c]) => c.b));
  return { pts: W.PV.animal[Math.min(bs.size, 5)], n: bs.size, cells: cells.map(([, i]) => i), detail: `${bs.size} biome(s) différent(s)` };
}
const NONE = { pts: 0, n: 0, cells: [], detail: 'objectif pas encore gagné' };
function scoreHab(G, p, a = G.P[p].obj.hab && G.P[p].obj.hab.a) {
  if (!G.P[p].obj.hab) return NONE;
  const b = G.P[p].obj.hab.b; if (!a) return { pts: 0, n: 0, cells: [], detail: 'pas d’animal posé' };
  const cells = G.grid.map((c, i) => [c, i]).filter(([c]) => c.b === b && tokA(c) === a).map(([, i]) => i);
  return { pts: W.PV.habitat(cells.length), n: cells.length, cells, detail: `${cells.length} dans le biome` };
}
function scoreCote(G, p, a = G.P[p].obj.cote && G.P[p].obj.cote.a) {
  if (!G.P[p].obj.cote) return NONE;
  const pr = G.P[p].obj.cote.p; if (!a) return { pts: 0, n: 0, cells: [], detail: 'pas d’animal posé' };
  const cells = [];
  G.grid.forEach((c, i) => { if (tokA(c) === a && neighbors(G, i, G.O.adj).some(j => tokA(G.grid[j]) === pr)) cells.push(i); });
  return { pts: W.PV.cote(cells.length), n: cells.length, cells, detail: `${cells.length} à côté` };
}
const formePV = (G, f) => f.c.length === 3 ? G.O.formePV3 : G.O.formePV2;
function formeFits(G, f, cellsIdx) {
  const m = G.O.formeBiome;
  if (m === 'none') return true;
  const on = cellsIdx.filter(i => G.grid[i].b === f.b).length;
  return m === 'all' ? on === cellsIdx.length : on > 0;
}
// parcourt les placements de la forme ; cb(cellsIdx) renvoie true pour arrêter
function eachPlacement(G, f, cb) {
  for (const v of variants(f)) {
    const h = Math.max(...v.map(x => x[0])) + 1, w = Math.max(...v.map(x => x[1])) + 1;
    for (let r = 0; r + h <= G.rows; r++) for (let c = 0; c + w <= G.cols; c++) {
      if (cb(v.map(([dr, dc]) => (r + dr) * G.cols + c + dc))) return true;
    }
  }
  return false;
}
function scoreForme(G, p, a = G.P[p].obj.forme.a) {
  const f = formeById(G.P[p].obj.forme.id); if (!a) return { pts: 0, n: 0, cells: [], detail: 'pas d’animal posé' };
  let found = null;
  eachPlacement(G, f, idx => { if (idx.every(i => tokA(G.grid[i]) === a) && formeFits(G, f, idx)) { found = idx; return true; } return false; });
  return { pts: found ? formePV(G, f) : 0, n: found ? 1 : 0, cells: found || [], detail: found ? 'forme réalisée' : 'forme pas encore réalisée' };
}
function score(G, p) {
  const s = { ani: scoreAnimal(G, p), cote: scoreCote(G, p), hab: scoreHab(G, p), forme: scoreForme(G, p) };
  s.total = s.ani.pts + s.cote.pts + s.hab.pts + s.forme.pts;
  return s;
}

// ---------- IA ----------
// Valeur d'une position pour le joueur p : points acquis + potentiel (ce qui reste réalisable).
function potential(G, p) {
  const P = G.P[p], empty = G.grid.filter(c => !c.t).length, total = G.grid.length;
  const left = G.last ? 0 : empty / total;                 // part du paysage encore libre
  const avail = a => G.bag.filter(x => x === a).length + G.river.filter(x => x === a).length;
  const animals = [...new Set(G.bag.concat(G.river, G.grid.filter(c => c.t).map(c => c.t.a)))];
  let v = 0;
  // Animal
  const sa = scoreAnimal(G, p); v += sa.pts;
  if (left > 0) {
    if (P.face === 'verte') v += 0.9 * left * Math.min(avail(P.obj.ani), 4);
    else {
      const bs = new Set(sa.cells.map(i => G.grid[i].b));
      const missing = new Set(G.grid.filter((c, i) => !c.t && G.vis[i] && !bs.has(c.b)).map(c => c.b)).size;
      const nxt = Math.min(bs.size + 1, 5); v += 0.7 * left * (W.PV.animal[nxt] - W.PV.animal[bs.size]) * (missing ? 1 : 0) * Math.min(1, avail(P.obj.ani) / 2);
    }
  }
  // Habitat
  const habVal = a => {
    const s = scoreHab(G, p, a); let x = s.pts;
    const free = G.grid.filter((c, i) => !c.t && G.vis[i] && c.b === P.obj.hab.b).length;
    if (left > 0 && free && avail(a)) x += 0.6 * Math.min(free, 2) * (W.PV.habitat(s.n + 1) - s.pts) / 2;
    return x;
  };
  // À côté
  const coteVal = a => {
    const s = scoreCote(G, p, a); let x = s.pts;
    if (left > 0 && avail(a)) {
      let spots = 0; G.grid.forEach((c, i) => { if (!c.t && G.vis[i] && neighbors(G, i, G.O.adj).some(j => tokA(G.grid[j]) === P.obj.cote.p)) spots++; });
      x += 0.5 * Math.min(spots, 2) * (W.PV.cote(s.n + 1) - s.pts) / 2 + 0.3 * left;
    }
    return x;
  };
  // Forme : meilleur placement partiel encore possible
  const f = formeById(P.obj.forme.id);
  const formeVal = a => {
    const s = scoreForme(G, p, a); if (s.pts) return s.pts;
    if (left <= 0 && !G.last) return 0;
    let best = 0;
    eachPlacement(G, f, idx => {
      if (!formeFits(G, f, idx)) return false;
      let have = 0;
      for (const i of idx) { const t = tokA(G.grid[i]); if (t === a) have++; else if (t) return false; }
      if (G.last && have < idx.length) return false;
      best = Math.max(best, have / idx.length); return false;
    });
    const need = f.c.length * (1 - best);
    return best > 0 || left > 0.3 ? formePV(G, f) * (0.15 + 0.6 * best * best) * (avail(a) >= need ? 1 : 0.2) : 0;
  };
  const fn = { hab: habVal, cote: coteVal, forme: formeVal };
  for (const k of OBJ) {
    const o = P.obj[k];
    if (!o) continue;
    if (o.a) v += fn[k](o.a);
    else if (!G.over) {
      // objectif libre : meilleur animal possible, décoté (il faudra un tour pour le poser)
      let best = 0; for (const a of animals) if (!(k === 'cote' && a === o.p)) best = Math.max(best, fn[k](a));
      v += best * (G.last ? 0.9 : 0.75);
    }
  }
  // objectifs à gagner (règle progressive) : la forme réalisée et les 5 PV rapportent une carte
  if (G.objDeck && !G.over) {
    const tot = score(G, p).total;
    if (!P.rew.forme) v += scoreForme(G, p).pts > 0 ? 4 : 0;
    if (!P.rew.pv5) v += tot >= 5 ? 4 : 0.5 * Math.min(tot, 5);
  }
  return v;
}
function aiPick(G) {
  const p = G.cur; let best = null, bv = -1e9;
  for (const k of pickable(G, p)) G.objRiver[k].forEach((card, i) => {
    const H = light(G); H.P[p].obj[k] = k === 'cote' ? { p: card, a: null } : { b: card, a: null };
    const v = potential(H, p) + Math.random() * 0.01; if (v > bv) { bv = v; best = { k, i }; }
  });
  return best;
}
function clone(G) { return JSON.parse(JSON.stringify(G)); }
// copie légère pour l'IA : seuls la grille, la rivière et les objectifs changent
function light(G) {
  return Object.assign({}, G, { grid: G.grid.map(c => ({ b: c.b, t: c.t })), river: G.river.slice(),
    P: G.P.map(p => Object.assign({}, p, { obj: { ani: p.obj.ani, cote: p.obj.cote && Object.assign({}, p.obj.cote), hab: p.obj.hab && Object.assign({}, p.obj.hab), forme: Object.assign({}, p.obj.forme) } })) });
}
function aiChoose(G, rnd = Math.random) {
  const p = G.cur, moves = legalMoves(G, p);
  if (!moves.length) return null;
  const base = G.P.map((_, i) => potential(G, i));
  let best = null, bestV = -1e9;
  for (const mv of moves) {
    const H = light(G);
    const isRed = mv.src === 'red', a = animalOfSrc(H, p, mv.src);
    if (isRed) H.P[p].red = false; else H.river.splice(mv.src, 1);
    if (typeof mv.dst === 'number') H.grid[mv.dst].t = { a, red: isRed, p }; else H.P[p].obj[mv.dst].a = a;
    let v = potential(H, p) - base[p];
    let opp = 0; for (let i = 0; i < G.n; i++) if (i !== p) opp = Math.max(opp, potential(H, i) - base[i]);
    v -= 0.35 * opp;
    if (isRed) v -= G.last ? 0 : 1.2;                     // garder le jeton rouge pour plus tard
    v += rnd() * 0.05;
    if (v > bestV) { bestV = v; best = mv; }
  }
  return best;
}
function aiWantsRenew(G) {
  if (!canRenew(G)) return false;
  // renouvelle si aucun coup n'améliore sa position
  const p = G.cur, base = potential(G, p);
  const mv = aiChoose(G); if (!mv) return true;
  const H = clone(G); H.O = G.O; play(H, mv);
  return potential(H, p) - base < 0.5;
}

W.ENGINE = { light, pickObj, aiPick, pickable, NEWOBJ, newGame, legalMoves, legalDst, play, pass, mustPass, score, doRenew, canRenew, aiChoose, aiWantsRenew, neighbors, variants, formeById, formePV, animalOfSrc, potential, OBJ };
})();
