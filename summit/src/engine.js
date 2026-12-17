/* SUMMIT — moteur (pur, sans DOM, état JSON) */
const ENGINE = (() => {
'use strict';
const VERSION = 'v1.21';
const SUMMIT = 45, ZONES = [10, 16, 26, 36];
/* Faces des 4 dés d'avalanche (zones 10, 16, 26, 36) */
const DICE = [[2, 3, 4, 2, 3, 4], [2, 3, 4, 5, 6, 7], [1, 2, 3, 1, 2, 3], [1, 2, 3, 4, 5, 6]];
const GOLD = { 2: [2, 1], 3: [2, 1, 0], 4: [2, 1, 1, 0] };
const SK = ['re', 'ex', 'sh', 'ha', 'rl', 'sp', 'as'];
const SKN = { re: 'Recrues', ex: 'Expérience', sh: 'Sherpas', ha: 'Harnais', rl: 'Relais', sp: 'Sponsors', as: 'Assistance', po: 'Polyvalence', w: 'Blanc' };
const TILES = __TILES__; /* [valeur, 'G'|'S', côté1, côté2, côté3] dans le sens horaire */
const W = 'w', PO = 'po';
const pad = e => { e = e.slice(0, 3); while (e.length < 3) e.push(W); return e; };
const HT = (v, ...e) => ({ v, e: pad(e) });
/* Sami et Sami 2 : même ordre Expérience - Polyvalent - Sponsor sur toutes les tuiles ; niveau 1 : un Polyvalent remplacé par un Sponsor (v1.15) */
const SAMI_T = [HT(1, 'ex', PO, 'sp'), HT(2, 'ex', PO, 'sp'), HT(3, 'ex', PO, 'sp'), HT(4, 'ex', PO, 'sp'), HT(5, PO, PO, PO), HT(6, PO, PO, PO), HT(7, PO, PO, PO), HT(8, PO, PO, PO)];
const isSami = p => p.hero === 'sami' || p.hero === 'sami2';
const HEROES = {
  alex: { name: 'Alex', title: 'Le copieur',
    base: 'N’importe quel joueur peut vous payer 1 or pour avoir un emplacement de cordée en plus ce tour. Vous aussi, en payant 1 or à la banque.',
    A: 'Quand vous achetez une compétence : +1 relais.', Ac: 'Relais niveau 5',
    B: 'Acheter une compétence ne coûte qu’1 or.', Bc: 'Ne faire aucune connexion pendant un tour',
    tiles: [HT(1, 'ex', 'as'), HT(3, 'ex', 'as', 'as'), HT(4, 'ex', 'as', 'as'), HT(5, 'ex', 'as', 'as'), HT(7, 'ex', 'as', 'as'), HT(9, PO, 'as', 'as'), HT(10, PO, 'as', 'as'), HT(11, PO, 'as', 'as')] },
  sami: { name: 'Sami', title: 'Le connecteur',
    base: 'Un Polyvalent au début de votre cordée ; un second à la fin quand le harnais est fini et les 8 emplacements occupés.',
    A: 'Chaque connexion avec un Polyvalent : +1 relais.', Ac: 'Relais niveau 5',
    B: '6 connexions de couleurs différentes : +4 relais.', Bc: '6 emplacements de cordée débloqués',
    tiles: SAMI_T },
  sami2: { name: 'Sami 2', title: 'Le connecteur (variante)',
    base: 'Un Polyvalent au début de votre cordée ; un second à la fin quand le harnais est fini et les 8 emplacements occupés.',
    A: 'Chaque connexion avec un Polyvalent : +2 harnais.', Ac: 'Relais niveau 5',
    B: '6 connexions de couleurs différentes : +4 relais.', Bc: '6 emplacements de cordée débloqués',
    tiles: SAMI_T },
  kim: { name: 'Kim', title: 'La logisticienne',
    base: 'Mise en place : 5 emplacements de cordée. Il faut 1 harnais de plus pour débloquer le suivant.',
    A: 'Si vous avez 2 connexions identiques : +2 relais.', Ac: 'Dépasser 20 sur la montagne',
    B: 'Si vous avez 2 Sherpas connectés : +2 relais.', Bc: 'Avoir 3 Sherpas dans sa cordée',
    tiles: [HT(2, 'as', 'ha'), HT(3, 'as', 'ha'), HT(4, 'as', 'ha', 'ha'), HT(5, 'as', 'ha', 'ha'), HT(6, 'as', 'ha', 'sh'), HT(7, 'sh', PO, 'ha'), HT(8, 'sh', 'ha', PO), HT(9, 'sh', PO, 'ha')] },
  tashi: { name: 'Tashi', title: 'Le pari',
    base: 'Mise en place : votre première recrue est sur Sherpa plutôt que Grimpeur.',
    A: 'Pour chaque Sherpa perdu en avalanche : +1 relais.', Ac: 'Perdre 2 alpinistes dans une avalanche',
    B: 'Chaque connexion Sherpa/Grimpeur donne aussi +1 relais.', Bc: 'Avoir 3 Sherpas et 3 Grimpeurs dans la cordée',
    tiles: [HT(0, 'ex', 'ex', 'ex'), HT(3, 'ex', 'ex', 'ex'), HT(5, 'sp', 'ex', 'ex'), HT(7, 'ex', 'ex', 'ex'), HT(9, 'ex', 'ex', 'ex'), HT(11, PO, PO, PO), HT(12, PO, PO, PO), HT(13, PO, PO, PO)] },
  junko: { name: 'Junko', title: 'La prévoyante',
    base: 'Une fois par tour, vous pouvez secourir un alpiniste emporté de n’importe quelle cordée, et le recruter (il rejoint votre main).',
    A: 'Quand vous secourez un Sherpa : avancez de 2 sur la piste de harnais.', Ac: 'Secourir un Sherpa de votre cordée',
    B: 'Une fois par tour, choisissez la valeur d’un dé d’avalanche. Gagnez 1 or par Sherpa perdu ce tour.', Bc: 'Avoir 3 Sherpas dans la cordée',
    tiles: [HT(2, 'sp'), HT(4, 'sp'), HT(5, 'sp'), HT(7, 'sp', 'sp'), HT(9, 'sp'), HT(11, PO), HT(13, PO), HT(15, PO)] },
  lynn: { name: 'Lynn', title: 'La constructrice',
    base: 'Une connexion blanc-blanc compte comme une connexion Relais.',
    A: 'Une connexion blanc-blanc compte comme la connexion de votre choix.', Ac: 'Camp de base au niveau 6',
    B: 'Votre camp de base progresse de 2 et non de 1.', Bc: 'Dépasser 22 sur la montagne',
    tiles: [HT(1, 'ex', 'rl'), HT(2, 'ex', 'rl'), HT(2, 'ex', 'rl'), HT(4, 'ex', 'rl'), HT(7, 'ex', 'rl'), HT(9), HT(11, 'rl'), HT(12, 'rl')] },
};
const HERO_IDS = Object.keys(HEROES);

/* ---------- hasard reproductible ---------- */
function rnd(G) { let t = (G.rng = (G.rng + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const ri = (G, n) => Math.floor(rnd(G) * n);
function shuffle(G, a) { for (let i = a.length - 1; i > 0; i--) { const j = ri(G, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ---------- tuiles ---------- */
const isHero = id => typeof id === 'string';
function tile(G, id) {
  if (isHero(id)) { const [, h] = id.split(':'); const p = G.players.find(x => x.hero === h); const t = HEROES[h].tiles[p ? p.lvl : 0]; return { v: t.v, k: 'H', e: t.e, hero: h }; }
  const t = TILES[id]; return { v: t[0], k: t[1], e: [t[2], t[3], t[4]] };
}
const tval = (G, p, id) => { const t = tile(G, id); return t.v; };
/* Position i : pair = triangle pointe en haut, impair = pointe en bas.
   r = rotation (0..2). Renvoie [côté gauche, côté droit, côté libre]. */
function sides(e, i, r) {
  if (i % 2 === 0) return [e[r % 3], e[(r + 1) % 3], e[(r + 2) % 3]];
  return [e[(r + 2) % 3], e[(r + 1) % 3], e[r % 3]];
}

/* ---------- état ---------- */
function newPlayer(G, i, spec) {
  const hero = spec.hero;
  const p = { id: i, name: spec.name, human: !!spec.human, style: spec.style || null, hero, lvl: 0, gold: 0, camp: 0, pos: 0,
    hand: [], cord: [], choice: {}, ready: false, expN: 0, harn: 1, slots: hero === 'kim' ? 5 : 4,
    tokens: [{ f: ['A', 'A', 'S'], i: 0 }, { f: ['A', 'A', 'A', 'S'], i: 0 }, { f: ['A', 'A', 'A', 'S'], i: 1 } /* v1.17 : la 3e recrue démarre sur le 2e Grimpeur */, { f: ['-', 'A', 'S'], i: 0 }, { f: ['-', 'A', 'S'], i: 0 }],
    power: null, can: { A: false, B: false }, extraSlot: 0, paidAlex: false, lastLost: 0, rescuedSherpa: false, buys: 0 };
  if (hero === 'tashi') p.tokens[0] = { f: ['S'], i: 0 };
  if (spec.token) p.token = spec.token;
  return p;
}
function newState(specs, seed) {
  const G = { v: VERSION, rng: seed >>> 0 || 1, round: 0, phase: 'plan', log: [], last: null, over: false, winners: null,
    pile: { G: [], S: [] }, disc: { G: [], S: [] }, wait: null, dice: null };
  TILES.forEach((t, id) => G.pile[t[1]].push(id));
  shuffle(G, G.pile.G); shuffle(G, G.pile.S);
  const free = shuffle(G, HERO_IDS.slice());
  G.players = specs.map((s, i) => newPlayer(G, i, Object.assign({}, s, { hero: s.hero && HEROES[s.hero] ? s.hero : null })));
  G.players.forEach(p => { if (!p.hero || G.players.some(q => q !== p && q.hero === p.hero)) p.hero = free.find(h => !G.players.some(q => q.hero === h)); });
  G.players.forEach(p => { if (!p.human) p.name = HEROES[p.hero].name; }); /* bots : nom de leur héros (retour de Renaud, v1.9) */
  G.players.forEach(p => { if (p.hero === 'kim') p.slots = 5; if (p.hero === 'tashi') p.tokens[0] = { f: ['S'], i: 0 }; });
  G.players.forEach(p => { p.hand.push('H:' + p.hero); p.hand.push(draw(G, 'G'), draw(G, 'G')); });
  startRound(G);
  return G;
}
function draw(G, k) {
  if (!G.pile[k].length) { G.pile[k] = shuffle(G, G.disc[k]); G.disc[k] = []; }
  return G.pile[k].length ? G.pile[k].pop() : null;
}
function discard(G, id) { if (id == null || isHero(id)) return; G.disc[TILES[id][1]].push(id); }
function log(G, text, pid, cls) { G.log.unshift({ r: G.round, pid: pid == null ? null : pid, text, cls: cls || '' }); if (G.log.length > 250) G.log.length = 250; }
const slotsOf = p => Math.min(8, p.slots + p.extraSlot);
const neighbors = (G, p) => { const n = G.players.length; const a = G.players[(p.id + n - 1) % n], b = G.players[(p.id + 1) % n]; return a === b ? [a] : [a, b]; };

function startRound(G) {
  G.round++; G.phase = 'plan'; G.wait = null; G.dice = null;
  for (const p of G.players) {
    let n = 0;
    for (const t of p.tokens) { const f = t.f[t.i]; if (f === 'A' || f === 'S') { const id = draw(G, f === 'A' ? 'G' : 'S'); if (id != null) { p.hand.push(id); n++; } } }
    p.ready = false; p.extraSlot = 0; p.paidAlex = false; p.choice = {}; p.buys = 0;
    /* garde la cordée précédente (survivants) comme point de départ */
    p.cord = trimCord(p.cord.map(c => c && p.hand.includes(c.t) ? c : null).slice(0, slotsOf(p)));
  }
  log(G, 'Manche ' + G.round + ' : chacun pioche et forme sa cordée.', null, 'round');
}

/* ---------- connexions d'une cordée ---------- */
/* La cordée est un tableau par emplacement : null = emplacement vide (un trou coupe les connexions). */
const trimCord = cord => { const c = (cord || []).slice(); while (c.length && !c[c.length - 1]) c.pop(); return c; };
/* Renvoie la liste des connexions : {a, b (indices), l, r (couleurs), col (couleur activée ou null), need (choix requis)} */
const samiEnd = (p, cord) => p.slots >= 8 && cord.length >= 8 && cord.slice(0, 8).every(Boolean);
function links(G, p, cord, choice) {
  cord = cord || p.cord; choice = choice || p.choice || {};
  const out = [];
  const S = cord.map((c, i) => c ? sides(tile(G, c.t).e, i, c.r) : null);
  const idx = S.map((x, i) => x ? i : -1).filter(i => i >= 0), f = idx[0], z = idx[idx.length - 1];
  const pairs = [];
  /* Sami : un Polyvalent au début de la cordée (avant le premier alpiniste) ; celui de la fin
     seulement quand le harnais est fini et que les 8 emplacements sont occupés (retour de Renaud, v1.9) */
  if (isSami(p) && idx.length) pairs.push([-1, f, PO, S[f][0]]);
  for (let i = 0; i + 1 < cord.length; i++) if (S[i] && S[i + 1]) pairs.push([i, i + 1, S[i][1], S[i + 1][0]]);
  if (isSami(p) && samiEnd(p, cord)) pairs.push([z, z + 1, S[z][1], PO]);
  for (const [a, b, l, r] of pairs) {
    let col = null, need = false, kind = '';
    if (l === W && r === W) {
      if (p.hero === 'lynn') { if (p.power === 'A') { need = true; kind = 'ww'; } else col = 'rl'; }
    } else if (l === PO && r === PO) { need = true; kind = 'pp'; }
    else if (l === PO && r !== W) col = r;
    else if (r === PO && l !== W) col = l;
    else if (l === r && l !== W) col = l;
    const key = a + '-' + b;
    if (need) col = SK.includes(choice[key]) ? choice[key] : null;
    out.push({ a, b, l, r, col, need, kind, key, poly: l === PO || r === PO });
  }
  return out;
}
const climbSum = (G, p, cord) => (cord || p.cord).reduce((s, c) => s + (c ? tval(G, p, c.t) : 0), 0);

/* ---------- coups pendant la préparation ---------- */
function validCord(G, p, cord) {
  if (!Array.isArray(cord)) return 'Cordée invalide.';
  if (cord.length > slotsOf(p)) return 'Pas assez d’emplacements de cordée.';
  const seen = new Set();
  for (const c of cord) {
    if (c == null) continue;
    if (!p.hand.some(h => h === c.t)) return 'Cet alpiniste n’est pas dans ta main.';
    const k = String(c.t); if (seen.has(k)) return 'Alpiniste en double.'; seen.add(k);
    if (![0, 1, 2].includes(c.r)) return 'Rotation invalide.';
  }
  return null;
}
function setCord(G, pid, cord, choice) {
  const p = G.players[pid]; if (G.phase !== 'plan') return 'Ce n’est plus le moment.';
  if (p.ready) return 'Tu as déjà validé : annule ta validation pour modifier.';
  if (!Array.isArray(cord)) return 'Cordée invalide.';
  cord = trimCord(cord.map(c => c ? { t: typeof c.t === 'string' ? c.t : c.t | 0, r: c.r | 0 } : null));
  const e = validCord(G, p, cord); if (e) return e;
  p.cord = cord; p.choice = {};
  for (const k in (choice || {})) if (SK.includes(choice[k])) p.choice[String(k).slice(0, 8)] = choice[k];
  return null;
}
const buyCost = p => p.hero === 'alex' && p.power === 'B' ? 1 : 2;
function buy(G, pid, col) {
  const p = G.players[pid];
  if (G.phase !== 'plan') return 'On achète pendant la préparation de la cordée.';
  if (!SK.includes(col) || col === 'as') return 'Compétence impossible à acheter.';
  const c = buyCost(p); if (p.gold < c) return 'Pas assez d’or (' + c + ' nécessaires).';
  p.gold -= c; p.buys++;
  const fx = applySkill(G, p, col, true);
  log(G, p.name + ' achète ' + SKN[col] + ' (' + c + ' or)' + (fx ? ' : ' + fx : '') + '.', pid, 'buy');
  if (p.hero === 'alex' && p.power === 'A') { relais(G, p, 1); log(G, 'Pouvoir d’Alex : +1 relais.', pid); }
  checkPowers(G, p);
  return null;
}
function payAlex(G, pid) {
  const p = G.players[pid]; if (G.phase !== 'plan' || p.ready) return 'Ce n’est pas le moment.';
  const alex = G.players.find(q => q.hero === 'alex'); /* v1.20 : tout le monde à table ; v1.21 : Alex aussi, en payant la banque */
  if (!alex) return 'Alex n’est pas à la table.';
  if (p.paidAlex) return 'Déjà fait ce tour.';
  if (p.gold < 1) return 'Il te faut 1 or.';
  if (slotsOf(p) >= 8) return 'Ta cordée est déjà au maximum.';
  p.gold--; if (alex !== p) alex.gold++; p.extraSlot++; p.paidAlex = true;
  log(G, p.name + ' paie 1 or ' + (alex === p ? 'à la banque' : 'à ' + alex.name) + ' : un emplacement de cordée en plus ce tour.', pid, 'buy');
  return null;
}
function setReady(G, pid, v) {
  const p = G.players[pid]; if (G.phase !== 'plan') return 'Ce n’est pas le moment.';
  if (v) { const e = validCord(G, p, p.cord); if (e) return e; if (!p.cord.some(Boolean)) return 'Place au moins un alpiniste dans ta cordée.';
    const l = links(G, p); if (l.some(x => x.need && !x.col)) return 'Choisis la couleur de chaque connexion polyvalente.'; }
  p.ready = !!v;
  if (G.players.every(q => q.ready)) resolveA(G);
  return null;
}
function choosePower(G, pid, w) {
  const p = G.players[pid]; if (p.power) return 'Pouvoir déjà choisi.';
  if (!['A', 'B'].includes(w) || !p.can[w]) return 'Condition pas encore remplie.';
  p.power = w; log(G, p.name + ' débloque le pouvoir ' + w + ' : ' + HEROES[p.hero][w], pid, 'power');
  return null;
}

/* ---------- effets ---------- */
function relais(G, p, n) { const step = p.hero === 'lynn' && p.power === 'B' ? 2 : 1; p.camp = Math.min(SUMMIT - 1, p.camp + n * step); }
/* case de la piste de harnais qui débloque l'emplacement suivant (le pion part de la case 1).
   v1.8 : une case de moins qu'avant (retour de Pierrick : « le premier harnais coûte 1 de trop ») ; Kim : +1 */
const harnNeed = p => p.slots + (p.hero === 'kim' ? 1 : 0);
function harness(G, p, n) {
  let unl = 0;
  for (let k = 0; k < n; k++) {
    if (p.slots >= 8) break;
    p.harn++;
    const need = harnNeed(p);
    if (p.harn >= need) { p.slots++; p.harn = 1; unl++; }
  }
  return unl;
}
function applySkill(G, p, col, now) {
  switch (col) {
    case 're': { const t = p.tokens.find(t => t.i < t.f.length - 1); if (t) { t.i++; return 'recrue ' + (p.tokens.indexOf(t) + 1) + ' → ' + ({ A: 'Grimpeur', S: 'Sherpa' }[t.f[t.i]]); } return 'recrues déjà au maximum'; }
    case 'ex': { p.expN++; if (p.expN % 2 === 0 && p.lvl < 7) { p.lvl++; return 'héros niveau ' + (p.lvl + 1); } return 'expérience ' + p.expN; }
    case 'sh': { const id = draw(G, 'S'); if (id != null) { if (G.phase === 'plan') p.hand.push(id); else (p._drawn = p._drawn || []).push(id); return 'pioche un Sherpa'; } return 'plus de Sherpa'; }
    case 'ha': { const u = harness(G, p, 1); return u ? 'un emplacement de cordée en plus' : 'harnais ' + p.harn; }
    case 'rl': { relais(G, p, 1); return 'camp au ' + p.camp; }
    case 'sp': { p.gold++; return '+1 or'; }
  }
  return '';
}

/* ---------- résolution ---------- */
function resolveA(G) {
  G.phase = 'reveal';
  const R = { round: G.round, P: {} };
  for (const p of G.players) {
    const L = links(G, p);
    const act = L.filter(l => l.col).map(l => l.col);
    R.P[p.id] = { cord: p.cord.map(c => c ? { t: c.t, r: c.r, v: tval(G, p, c.t), k: tile(G, c.t).k } : null), links: L.map(l => ({ a: l.a, b: l.b, l: l.l, r: l.r, col: l.col, poly: l.poly })),
      act, copies: [], fx: [], gold: 0, lost: [], extra: [],
      /* situation avant la résolution, pour l'enregistrement des parties (apprentissage des bots) */
      pre: { hand: p.hand.slice(), gold: p.gold, camp: p.camp, slots: slotsOf(p), lvl: p.lvl, power: p.power || null } };
  }
  G.R = R;
  /* Assistance : chaque Assistance copie une couleur activée par un voisin */
  G.wait = {};
  for (const p of G.players) {
    const nAs = R.P[p.id].act.filter(c => c === 'as').length; if (!nAs) continue;
    const opts = assistOptions(G, p);
    const n = Math.min(nAs, opts.length);
    if (!n) { R.P[p.id].fx.push('Assistance sans rien à copier'); continue; }
    if (p.human && opts.length > n) G.wait[p.id] = { kind: 'assist', n, opts };
    else R.P[p.id].copies = p.human ? opts.slice(0, n) : botAssist(G, p, opts, n);
  }
  if (Object.keys(G.wait).length) { G.phase = 'assist'; return; }
  resolveB(G);
}
function assistOptions(G, p) {
  const s = new Set();
  for (const q of neighbors(G, p)) if (q !== p) for (const c of G.R.P[q.id].act) if (c !== 'as') s.add(c);
  return SK.filter(c => s.has(c));
}
function chooseAssist(G, pid, cols) {
  const w = G.wait && G.wait[pid]; if (G.phase !== 'assist' || !w) return 'Rien à choisir.';
  cols = Array.isArray(cols) ? [...new Set(cols)] : [];
  if (cols.length !== w.n || cols.some(c => !w.opts.includes(c))) return 'Choisis ' + w.n + ' couleur' + (w.n > 1 ? 's différentes' : '') + '.';
  G.R.P[pid].copies = cols; delete G.wait[pid];
  if (!Object.keys(G.wait).length) resolveB(G);
  return null;
}
function resolveB(G) {
  const R = G.R; G.wait = null;
  for (const p of G.players) {
    const rp = R.P[p.id];
    const all = rp.act.filter(c => c !== 'as').concat(rp.copies);
    const order = ['re', 'ex', 'sh', 'ha', 'rl', 'sp'];
    for (const c of order) for (const x of all.filter(y => y === c)) { const fx = applySkill(G, p, c); rp.fx.push(SKN[c] + (rp.copies.includes(c) && !rp.act.includes(c) ? ' (copiée)' : '') + ' : ' + fx); }
    /* bonus de pouvoir */
    const L = links(G, p); const cols = L.filter(l => l.col).map(l => l.col);
    if (p.power === 'A' && p.hero === 'sami') { const n = L.filter(l => l.col && l.poly).length; if (n) { relais(G, p, n); rp.extra.push('Sami A : +' + n + ' relais'); } }
    if (p.power === 'A' && p.hero === 'sami2') { const n = L.filter(l => l.col && l.poly).length; if (n) { const u = harness(G, p, 2 * n); rp.extra.push('Sami 2 A : +' + 2 * n + ' harnais' + (u ? ' (' + u + ' emplacement' + (u > 1 ? 's' : '') + ' débloqué' + (u > 1 ? 's' : '') + ')' : '')); } }
    if (p.power === 'B' && isSami(p) && new Set(cols).size >= 6) { relais(G, p, 4); rp.extra.push('Sami B : +4 relais'); }
    if (p.power === 'A' && p.hero === 'kim') { const c = {}; cols.forEach(x => c[x] = (c[x] || 0) + 1); if (Object.values(c).some(n => n >= 2)) { relais(G, p, 2); rp.extra.push('Kim A : +2 relais'); } }
    if (p.power === 'B' && p.hero === 'kim') { if (L.some(l => l.col && l.a >= 0 && p.cord[l.a] && p.cord[l.b] && tile(G, p.cord[l.a].t).k === 'S' && tile(G, p.cord[l.b].t).k === 'S')) { relais(G, p, 2); rp.extra.push('Kim B : +2 relais'); } }
    if (p.power === 'B' && p.hero === 'tashi') { const n = L.filter(l => l.col && l.a >= 0 && p.cord[l.a] && p.cord[l.b] && [tile(G, p.cord[l.a].t).k, tile(G, p.cord[l.b].t).k].sort().join('') === 'GS').length; if (n) { relais(G, p, n); rp.extra.push('Tashi B : +' + n + ' relais'); } }
    if (p.hero === 'alex' && !cols.length) p.flagNoConn = true;
    rp.conns = cols.length;
  }
  /* ascension */
  for (const p of G.players) { const rp = R.P[p.id]; rp.camp = p.camp; rp.sum = climbSum(G, p); p.pos = Math.min(SUMMIT, p.camp + rp.sum); rp.pos = p.pos; if (p.pos > (p.best || 0)) p.best = p.pos; }
  /* or selon le rang */
  const order = G.players.slice().sort((a, b) => b.pos - a.pos), tab = GOLD[G.players.length] || GOLD[4];
  let rank = 0;
  for (let i = 0; i < order.length; i++) { if (i > 0 && order[i].pos < order[i - 1].pos) rank = i; const g = tab[rank] || 0; order[i].gold += g; R.P[order[i].id].gold = g; R.P[order[i].id].rank = rank + 1; }
  /* avalanche : lancer */
  const top = Math.max(...G.players.map(p => p.pos));
  const roll = ZONES.map((z, k) => top >= z ? DICE[k][ri(G, 6)] : null);
  /* Junko B : choisit la valeur d'un dé AVANT le lancer (plateau v2 ; retour d'Akiro v1.15) : les autres dés restent cachés */
  const jb = G.players.find(p => p.hero === 'junko' && p.power === 'B');
  if (jb && roll.some(d => d != null)) {
    if (jb.human) { G.hidden = roll; G.dice = roll.map(d => d == null ? null : '?'); G.phase = 'junkodie'; G.wait = { [jb.id]: { kind: 'junkodie' } }; return; }
    G.dice = roll; const b = botJunkoDie(G, jb); if (b) setDie(G, jb, b.z, b.v);
  } else G.dice = roll;
  afterDice(G);
}
function setDie(G, p, z, v) { G.dice[z] = v; log(G, p.name + ' (pouvoir B) fixe le dé de la zone ' + ZONES[z] + ' sur ' + v + ' avant le lancer.', p.id, 'power'); }
function junkoDie(G, pid, z, v) {
  const p = G.players[pid], w = G.wait && G.wait[pid];
  if (G.phase !== 'junkodie' || !w) return 'Ce n’est pas le moment.';
  const roll = G.hidden || G.dice;
  if (z != null) { z |= 0; v |= 0; if (roll[z] == null || !DICE[z].includes(v)) return 'Valeur impossible pour ce dé.'; }
  G.dice = roll; delete G.hidden;
  if (z != null) setDie(G, p, z, v);
  G.wait = null; G.phase = 'reveal'; afterDice(G); return null;
}
/* alpinistes qu'emporterait le dé de la zone z s'il valait v (les autres dés sont inconnus) */
function dieHits(G, z, v) {
  const out = [];
  for (const q of G.players) { if (q.pos < ZONES[z]) continue; const c = q.cord[v - 1]; if (c && !isHero(c.t)) out.push({ pid: q.id, t: c.t, S: TILES[c.t][1] === 'S' }); }
  return out;
}
/* bot : +1 par Sherpa emporté (or), -3 par alpiniste perdu chez lui, +0.3 par alpiniste adverse emporté */
function botJunkoDie(G, p) {
  let best = null;
  G.dice.forEach((d, z) => { if (d == null) return;
    for (const v of [...new Set(DICE[z])]) { const sc = dieHits(G, z, v).reduce((a, h) => a + (h.S ? 1 : 0) + (h.pid === p.id ? -3 : 0.3), 0); if (!best || sc > best.sc) best = { sc, z, v }; } });
  return best;
}
function afterDice(G) {
  const junko = G.players.find(p => p.hero === 'junko');
  if (junko) {
    const opts = junkoOptions(G, junko);
    if (opts.length) {
      if (junko.human) { G.phase = 'junko'; G.wait = { [junko.id]: { kind: 'junko', opts } }; return; }
      const pick = opts.slice().sort((x, y) => (TILES[y.t][1] === 'S' && junko.power === 'A' ? 3 : 0) + TILES[y.t][0] - (TILES[x.t][1] === 'S' && junko.power === 'A' ? 3 : 0) - TILES[x.t][0])[0];
      G.R.rescue = pick;
    }
  }
  resolveC(G);
}
/* Junko : alpinistes secourables, dans n'importe quelle cordée (règle confirmée par Renaud, v1.11) */
function junkoOptions(G, p) {
  const out = [];
  for (const q of G.players) {
    G.dice.forEach((d, z) => { if (d == null || q.pos < ZONES[z]) return; const c = q.cord[d - 1]; if (!c || isHero(c.t)) return;
      if (!out.some(o => o.pid === q.id && o.t === c.t)) out.push({ pid: q.id, t: c.t, z, i: d - 1 }); });
  }
  return out;
}
function junkoRescue(G, pid, k) {
  const p = G.players[pid], w = G.wait && G.wait[pid];
  if (G.phase !== 'junko' || p.hero !== 'junko' || !w) return 'Ce n’est pas le moment.';
  if (k != null) { const o = w.opts[k]; if (!o) return 'Choix invalide.'; G.R.rescue = o; }
  G.wait = null; resolveC(G); return null;
}
function lossesOf(G, p) {
  const idx = new Set();
  G.dice.forEach((d, k) => { if (d != null && p.pos >= ZONES[k]) { const i = d - 1; if (p.cord[i] && !isHero(p.cord[i].t)) idx.add(i); } });
  return [...idx].sort((a, b) => a - b);
}
function resolveC(G) {
  const R = G.R;
  for (const p of G.players) R.P[p.id].lost = lossesOf(G, p).map(i => p.cord[i].t);
  const junko = G.players.find(p => p.hero === 'junko');
  const o = junko && R.rescue;
  if (o && R.P[o.pid].lost.includes(o.t)) {
    const owner = G.players[o.pid];
    R.P[o.pid].lost = R.P[o.pid].lost.filter(t => t !== o.t);
    owner.cord = trimCord(owner.cord.map(c => c && c.t === o.t ? null : c)); owner.hand = owner.hand.filter(t => t !== o.t);
    (junko._drawn = junko._drawn || []).push(o.t);
    const isS = TILES[o.t][1] === 'S';
    if (isS && o.pid === junko.id) junko.rescuedSherpa = true;
    R.P[junko.id].extra.push('Junko secourt ' + (isS ? 'un Sherpa' : 'un Grimpeur') + (o.pid === junko.id ? '' : ' de ' + owner.name));
    if (isS && junko.power === 'A') { const u = harness(G, junko, 2); R.P[junko.id].extra.push('Junko A : +2 harnais' + (u ? ' (emplacement débloqué)' : '')); }
  }
  let sherpasLost = 0;
  for (const p of G.players) {
    const rp = R.P[p.id], nS = rp.lost.filter(t => TILES[t][1] === 'S').length; sherpasLost += nS;
    p.lastLost = rp.lost.length;
    if (p.hero === 'tashi' && p.power === 'A' && nS) { relais(G, p, nS); rp.extra.push('Tashi A : +' + nS + ' relais'); }
  }
  if (junko && junko.power === 'B' && sherpasLost) { junko.gold += sherpasLost; R.P[junko.id].extra.push('Junko : +' + sherpasLost + ' or (' + sherpasLost + ' Sherpa' + (sherpasLost > 1 ? 's emportés' : ' emporté') + ' par l’avalanche, toutes cordées)'); }
  /* défausse : alpinistes hors cordée et emportés */
  for (const p of G.players) {
    const rp = R.P[p.id];
    const keep = p.cord.filter(Boolean).map(c => c.t).filter(t => !rp.lost.includes(t));
    for (const t of p.hand) if (!keep.includes(t) && !isHero(t)) discard(G, t);
    p.hand = keep.slice(); if (!p.hand.includes('H:' + p.hero)) p.hand.unshift('H:' + p.hero);
    p.cord = trimCord(p.cord.map(c => c && (keep.includes(c.t) || isHero(c.t)) ? c : null));
    rp.slots = p.slots;
  }
  /* sherpas piochés pendant la manche (activation ou achat) : reviennent en main */
  for (const p of G.players) { for (const t of (p._drawn || [])) p.hand.push(t); p._drawn = []; }
  R.dice = G.dice.slice();
  /* journal */
  for (const p of G.players) {
    const rp = R.P[p.id];
    log(G, p.name + ' grimpe à ' + rp.pos + ' (camp ' + rp.camp + ' + ' + rp.sum + '), ' + rp.conns + ' connexion' + (rp.conns > 1 ? 's' : '') + (rp.gold ? ', +' + rp.gold + ' or' : '') + (rp.lost.length ? ', perd ' + rp.lost.length + ' alpiniste' + (rp.lost.length > 1 ? 's' : '') : '') + '.', p.id);
  }
  const zs = G.dice.map((d, k) => d == null ? null : 'zone ' + ZONES[k] + ' → ' + d).filter(Boolean);
  if (zs.length) log(G, 'Avalanches : ' + zs.join(', ') + '.', null, 'aval');
  for (const p of G.players) checkPowers(G, p, R.P[p.id]);
  G.last = R; G.R = null;
  /* fin de partie */
  const top = G.players.filter(p => p.pos >= SUMMIT);
  if (top.length) {
    top.sort((a, b) => b.camp - a.camp || b.gold - a.gold);
    const w = top.filter(p => p.camp === top[0].camp && p.gold === top[0].gold);
    G.over = true; G.phase = 'over'; G.winners = w.map(p => p.id);
    log(G, (w.length > 1 ? 'Victoire partagée : ' + w.map(p => p.name).join(' et ') : w[0].name + ' atteint le sommet et gagne') + ' !', null, 'win');
    return;
  }
  startRound(G);
}
function checkPowers(G, p, rp) {
  if (p.power) return;
  const cord = (rp ? rp.cord : p.cord.map(c => c && { k: tile(G, c.t).k })).filter(Boolean);
  const nS = cord.filter(c => c.k === 'S').length, nG = cord.filter(c => c.k === 'G').length;
  const C = {
    alex: [p.camp >= 5, !!p.flagNoConn],
    sami: [p.camp >= 5, p.slots >= 6],
    sami2: [p.camp >= 5, p.slots >= 6],
    kim: [(p.best || 0) > 20, nS >= 3],
    tashi: [rp ? rp.lost.length >= 2 : false, nS >= 3 && nG >= 3],
    junko: [!!p.rescuedSherpa, nS >= 3],
    lynn: [p.camp >= 6, (p.best || 0) > 22],
  }[p.hero];
  const was = p.can.A || p.can.B;
  if (C[0]) p.can.A = true; if (C[1]) p.can.B = true;
  if (!was && (p.can.A || p.can.B)) log(G, p.name + ' peut débloquer un pouvoir (' + [p.can.A && 'A', p.can.B && 'B'].filter(Boolean).join(' ou ') + ').', p.id, 'power');
  if (!p.human && (p.can.A || p.can.B)) {
    const m = p.style === 'mvp' && MVP[p.hero];
    if (m && m.pref) { /* bots MVP : visent leur meilleur pouvoir, et l'attendent jusqu'à la manche m.wait */
      const o = m.pref === 'A' ? 'B' : 'A';
      if (p.can[m.pref]) choosePower(G, p.id, m.pref); else if (p.can[o] && G.round >= m.wait) choosePower(G, p.id, o);
    } else choosePower(G, p.id, p.can.A && p.can.B ? (ri(G, 2) ? 'A' : 'B') : p.can.A ? 'A' : 'B');
  }
}

/* ---------- bots ---------- */
function skillValue(G, p, c) {
  const left = SUMMIT - p.camp;
  switch (c) {
    case 'rl': return 1.25 + (p.hero === 'lynn' && p.power === 'B' ? 1.2 : 0);
    case 'ha': return p.slots >= 8 ? 0 : 1.1 + (p.slots < 6 ? 0.6 : 0) - G.round * 0.04;
    case 're': return p.tokens.some(t => t.i < t.f.length - 1) ? Math.max(0.2, 1.5 - G.round * 0.12) : 0;
    case 'ex': return p.lvl < 7 ? Math.max(0.3, 1.3 - G.round * 0.06) : 0;
    case 'sh': return 1.1 - G.round * 0.03;
    case 'sp': return 0.75;
    case 'as': return 0.8;
  }
  return 0;
}
/* probabilité qu'un dé d'avalanche touche l'emplacement i, pour une position atteinte pos */
function hitProb(pos, i) {
  let miss = 1;
  ZONES.forEach((z, k) => { if (pos >= z) miss *= 1 - DICE[k].filter(d => d === i + 1).length / 6; });
  return 1 - miss;
}
const BOTW = { climb: 0.3, finish: 40, loss: 0.7, late: 0, buy2: 1, rlAt: 18, gain: 1, finRl: 0 }; /* réglé en simulation contre l'ancien bot (v1.8) */
/* relais gagnés pendant la manche (connexions + pouvoirs) : ils comptent AVANT l'ascension (resolveB) */
function campGain(G, p, cord, L) {
  const cols = L.filter(l => l.col).map(l => l.col), K = i => cord[i] && tile(G, cord[i].t).k;
  let n = cols.filter(c => c === 'rl').length * (p.hero === 'lynn' && p.power === 'B' ? 2 : 1);
  if (p.hero === 'sami' && p.power === 'A') n += L.filter(l => l.col && l.poly).length;
  if (isSami(p) && p.power === 'B' && new Set(cols).size >= 6) n += 4;
  if (p.hero === 'kim' && p.power === 'A') { const c = {}; cols.forEach(x => c[x] = (c[x] || 0) + 1); if (Object.values(c).some(k => k >= 2)) n += 2; }
  if (p.hero === 'kim' && p.power === 'B' && L.some(l => l.col && l.a >= 0 && K(l.a) === 'S' && K(l.b) === 'S')) n += 2;
  if (p.hero === 'tashi' && p.power === 'B') n += L.filter(l => l.col && l.a >= 0 && K(l.a) && K(l.b) && K(l.a) !== K(l.b)).length;
  return Math.min(n, SUMMIT - 1 - p.camp);
}
function evalCord(G, p, cord, choice) {
  const L = links(G, p, cord, choice || {});
  const sum = climbSum(G, p, cord);
  if (p.style === 'old') { let s = sum * 0.55; for (const l of L) if (l.col) s += skillValue(G, p, l.col); return s; }
  /* v2 (appris des parties de Renaud) : finir le plus tôt possible, monter fort en fin de partie,
     et ne pas exposer ses alpinistes aux avalanches (le héros, lui, n'est jamais emporté) */
  const pos = p.camp + (BOTW.gain ? campGain(G, p, cord, L) : 0) + sum, prog = Math.min(1, p.camp / 30);
  let s = sum * (BOTW.climb + BOTW.late * prog);
  if (pos >= SUMMIT) s += BOTW.finish + pos * 0.01;
  for (const l of L) if (l.col) s += skillValue(G, p, l.col) + (pos >= SUMMIT && l.col === 'rl' ? BOTW.finRl : 0);
  const mv = p.style === 'mvp', tA = mv && MVP.tashiA && p.hero === 'tashi' && p.power === 'A';
  cord.forEach((c, i) => { if (!c || isHero(c.t)) return; const h = hitProb(pos, i), S = tile(G, c.t).k === 'S';
    if (tA && S && MVP.tashi.expose) s += h * skillValue(G, p, 'rl'); /* Tashi A : un Sherpa emporté = +1 relais, on l'expose exprès */
    else s -= h * BOTW.loss * (tA && S ? 0.3 : 1) * (mv && p.hero === 'junko' ? MVP.junko.loss : 1); });
  if (p.style === 'mvp') s += mvpBonus(G, p, cord, L, pos);
  return s;
}
/* ---------- bots MVP (v1.19) : heuristiques propres à chaque héros ; chaque réglage se coupe à 0 pour les tests ---------- */
const MVP = {
  pw: 1,      /* valoriser les relais donnés par les pouvoirs (Kim, Sami, Tashi B) comme des relais de connexion */
  tashiA: 1,  /* Tashi A : un Sherpa emporté rapporte un relais, moins peur des avalanches */
  alex: { pref: 'B', wait: 3, nc: 1, ncRound: 1, ncMax: 9 },
  sami: { pref: 'A', wait: 99, unlock: 3 }, sami2: { pref: 'A', wait: 99, unlock: 3, ha: 1 },
  kim: { pref: 'A', wait: 99 }, tashi: { expose: 0 } /* aucune heuristique testée n'aide Tashi */,
  junko: { pref: 'B', wait: 4, loss: 0.5 }, lynn: { pref: 'B', wait: 99, unlock: 3 },
};
function mvpBonus(G, p, cord, L, pos) {
  const m = MVP[p.hero] || {}; let s = 0;
  const K = cord.filter(Boolean).map(c => tile(G, c.t).k), nS = K.filter(k => k === 'S').length, nG = K.filter(k => k === 'G').length;
  if (MVP.pw) { const extra = campGain(G, p, cord, L) - L.filter(l => l.col === 'rl').length; if (extra > 0) s += extra * skillValue(G, p, 'rl'); }
  if (p.hero === 'sami2' && p.power === 'A' && m.ha) s += 2 * L.filter(l => l.col && l.poly).length * skillValue(G, p, 'ha');
  if (!p.power && m.unlock) { /* progresser vers la condition du pouvoir visé */
    const U = m.unlock;
    if ((p.hero === 'kim' || p.hero === 'junko') && m.pref === 'B' && nS >= 3) s += U;
    if (p.hero === 'tashi' && m.pref === 'B' && nS >= 3 && nG >= 3) s += U;
    if (isSami(p) && m.pref === 'A' && p.camp < 5) s += Math.min(5, p.camp + campGain(G, p, cord, L)) * U / 5;
    if (p.hero === 'lynn' && m.pref === 'B' && (p.best || 0) <= 22 && pos > 22) s += U;
  }
  if (p._noConn) s -= 100 * L.filter(l => l.col).length; /* Alex : tour sans connexion pour débloquer B */
  return s;
}
/* Recherche en faisceau : gauche → droite, chaque tuile avec ses 3 rotations */
function botPlan(G, p) {
  const hand = p.hand.slice(), max = Math.min(slotsOf(p), hand.length);
  const ppChoice = cand => { /* choix des connexions polyvalentes : meilleure couleur */
    const L = links(G, p, cand, {}); const ch = {};
    const best = SK.filter(c => c !== 'as').sort((a, b) => skillValue(G, p, b) - skillValue(G, p, a))[0];
    for (const l of L) if (l.need) ch[l.key] = best;
    if (!BOTW.gain || !L.some(l => l.need)) return ch;
    const ch2 = {}; for (const l of L) if (l.need) ch2[l.key] = 'rl'; /* les relais montent avant l'ascension */
    return evalCord(G, p, cand, ch2) > evalCord(G, p, cand, ch) ? ch2 : ch;
  };
  let beam = [{ cord: [], sc: 0 }], bestAll = null;
  for (let d = 0; d < max; d++) {
    const next = [];
    for (const b of beam) {
      for (const t of hand) {
        if (b.cord.some(c => c.t === t)) continue;
        for (let r = 0; r < 3; r++) {
          const cord = b.cord.concat({ t, r });
          const ch = ppChoice(cord);
          next.push({ cord, ch, sc: evalCord(G, p, cord, ch) + rnd(G) * 0.05 });
        }
      }
    }
    next.sort((a, b) => b.sc - a.sc);
    beam = []; const seen = new Set();
    for (const n of next) { const k = n.cord.map(c => c.t + '/' + c.r).join(','); if (seen.has(k)) continue; seen.add(k); beam.push(n); if (beam.length >= 40) break; }
    if (!beam.length) break;
    if (!bestAll || beam[0].sc > bestAll.sc) bestAll = beam[0];
  }
  return bestAll || { cord: [], ch: {} };
}
function botBuy(G, p) {
  let guard = 0;
  while (guard++ < 10) {
    const c = buyCost(p); if (p.gold < c) break;
    let col = 'rl';
    if (p.slots < 8) { const need = harnNeed(p); if (need - p.harn <= 1 || (p.slots < 6 && G.round < 6)) col = 'ha'; }
    if (p.style === 'old' || !BOTW.buy2) { if (p.gold < c + 1 && rnd(G) < 0.3 && G.round < 4) break; } /* garde parfois un peu d'or */
    else if (p.camp >= BOTW.rlAt) col = 'rl'; /* v2 : en fin de course, tout l'or va au camp de base (comme les gagnants) */
    buy(G, p.id, col);
  }
}
function botTurn(G, p) {
  if (G.phase !== 'plan' || p.ready) return;
  const alex = G.players.find(q => q.hero === 'alex');
  if (alex && p.gold >= 1 && !p.paidAlex && p.hand.length > slotsOf(p) && slotsOf(p) < 8 && rnd(G) < 0.5) payAlex(G, p.id);
  botBuy(G, p);
  let b = botPlan(G, p);
  const ma = p.style === 'mvp' && p.hero === 'alex' && MVP.alex;
  if (ma && ma.nc && !p.power && !p.flagNoConn && G.round <= ma.ncRound && links(G, p, b.cord, b.ch || {}).filter(l => l.col).length <= ma.ncMax) {
    p._noConn = true; b = botPlan(G, p); delete p._noConn;
  }
  p.cord = b.cord; p.choice = b.ch || {};
  setReady(G, p.id, true);
}
function botAssist(G, p, opts, n) { return opts.slice().sort((a, b) => skillValue(G, p, b) - skillValue(G, p, a)).slice(0, n); }
function runBots(G) {
  let n = 0;
  for (const p of G.players) if (!p.human && G.phase === 'plan' && !p.ready) { botTurn(G, p); n++; }
  return n;
}

/* sherpas piochés en cours de manche : déjà ajoutés à la main (rien à faire) */
return { VERSION, SUMMIT, ZONES, DICE, GOLD, SK, SKN, TILES, HEROES, HERO_IDS, newState, tile, sides, links, climbSum, slotsOf, neighbors, setCord, buy, buyCost, payAlex, setReady, choosePower, chooseAssist, junkoRescue, junkoDie, dieHits, junkoOptions, assistOptions, botPlan, botTurn, runBots, evalCord, BOTW, MVP, harnNeed, lossesOf, isHero };
})();
if (typeof module !== 'undefined') module.exports = ENGINE;
