{
const $ = s => document.querySelector(s);
const C = id => window.CARD[id];
const E = window.ENGINE;
const o = i => 1 - i;
const app = $('#app');
// Formulaires communs des jeux jouables (mêmes champs que les autres jeux du dépôt)
const RETOURS = { action: 'https://docs.google.com/forms/d/e/1FAIpQLSefkUPeCIZba-5x42CTYerjVR5bwCQd6EMdini0qW-qYxzghA/formResponse',
  view: 'https://docs.google.com/forms/d/e/1FAIpQLSefkUPeCIZba-5x42CTYerjVR5bwCQd6EMdini0qW-qYxzghA/viewform',
  e: { jeu: 'entry.1920235885', version: 'entry.157449768', pseudo: 'entry.819056228', type: 'entry.863097991', commentaire: 'entry.1290281517', contexte: 'entry.822375313' },
  types: ['Bug', 'Interface', 'Règle ou équilibrage', 'Erreur sur le matériel', 'Autre'] };
const GAMES = { action: 'https://docs.google.com/forms/d/e/1FAIpQLScd9r26LJ8K5S16NX7Ja17Zr3qmZal2Xl3HWK-tQpsu0ulD7g/formResponse',
  view: 'https://docs.google.com/forms/d/e/1FAIpQLScd9r26LJ8K5S16NX7Ja17Zr3qmZal2Xl3HWK-tQpsu0ulD7g/viewform',
  e: { jeu: 'entry.1143671763', version: 'entry.2076394480', partie: 'entry.1756075576' } };
const JEU = 'Outwit';
// Page publique (GitHub Pages) : envoi direct aux formulaires. Dans l'artefact Claude, les envois vers Google sont bloqués : on ouvre le formulaire pré-rempli.
const STANDALONE = /github\.io$/.test(location.hostname);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const SYMN = { o: 'orange', v: 'violet', j: 'jaune' };

let G = null;
let cfg = { mode: 'ai', n0: 'Vous', n1: 'Joueur 2', first: '0', clans: 'draft', match: 'match' };
const ui = { sel: null, n: 0, q: 0, modal: null, comment: '', pseudo: '', type: 'Règle ou équilibrage', aiTimer: null, fbMsg: '' };

// ---------- sauvegarde ----------
function save() {
  if (!G) return; // le menu ne doit pas effacer la partie sauvegardée (bouton « Reprendre »)
  try { localStorage.setItem('outwit-save', JSON.stringify({ G, cfg, comment: ui.comment, pseudo: ui.pseudo })); } catch (e) { }
}
function loadSaved() {
  try { return JSON.parse(localStorage.getItem('outwit-save') || 'null'); } catch (e) { return null; }
}

// ---------- mise en place ----------
const nameOf = i => G.names[i];
const isAI = i => G.mode === 'ai' && i === 1;
const log = t => G.log.push(t);

function newGame() {
  const mode = cfg.mode;
  const names = mode === 'ai' ? [cfg.n0.trim() || 'Vous', 'L’Oracle'] : [cfg.n0.trim() || 'Joueur 1', cfg.n1.trim() || 'Joueur 2'];
  const first = cfg.first === 'r' ? (Math.random() * 2 | 0) : +cfg.first;
  G = {
    mode, names, first, phase: 'draft', viewer: 0, pass: null,
    P: [0, 1].map(() => ({ clans: [], deck: [], hand: [], orbs: 10, pw: 2, hp: 10, prev: null, links: 0, eshu: 0, bonus: [], removed: [], attacked: false })),
    row: [], round: 1, maxRound: 5, att: first, cur: null, fenrir: false, obatala: false, log: [], winner: null,
    draft: null, started: new Date().toLocaleString('fr-FR'),
    // Match en 3 manches : 2 manches gagnantes, pouvoirs bonus draftés entre les manches
    match: (cfg.match || 'match') === 'match' ? { need: 2, maxN: 5, n: 1, wins: [0, 0], results: [], taken: [], offer: null, last: null } : null
  };
  const pool = shuffle([...Array(10).keys()]);
  if (cfg.clans === 'random') {
    G.P[0].clans = pool.slice(0, 2); G.P[1].clans = pool.slice(2, 4);
    startMatch();
  } else {
    G.draft = { pool: pool.slice(0, 4), order: [first, o(first), o(first), first], step: 0 };
    if (G.mode === 'hot') G.viewer = first;
  }
  ui.sel = null; ui.modal = null;
  update();
}
function draftPick(ci) {
  const d = G.draft, who = d.order[d.step];
  G.P[who].clans.push(ci);
  d.pool = d.pool.filter(x => x !== ci);
  d.step++;
  if (d.step === 3) { G.P[d.order[3]].clans.push(d.pool[0]); d.pool = []; startMatch(); }
  else if (G.mode === 'hot') G.viewer = d.order[d.step];
  update();
}
function aiDraft() {
  const d = G.draft;
  const score = ci => window.CARDS.filter(c => c.clan === ci).reduce((a, c) => a + c.f * 2.6 + c.d + (c.pw ? 1.2 : 0), 0) + Math.random() * 6;
  const best = d.pool.slice().sort((a, b) => score(b) - score(a))[0];
  draftPick(best);
}
const hasB = (i, k) => (G.P[i].bonus || []).includes(k);
const anyB = k => hasB(0, k) || hasB(1, k);
function startMatch() {
  G.P.forEach((p, i) => log(`${nameOf(i)} joue ${p.clans.map(ci => window.CLANS[ci].n).join(' + ')}`));
  startManche();
}
// Remet les compteurs à zéro pour une manche (et applique les pouvoirs bonus de début de manche)
function startManche() {
  const M = G.match;
  G.P.forEach((p, i) => {
    p.deck = shuffle(window.CARDS.filter(c => p.clans.includes(c.clan) && !(p.removed || []).includes(c.id)).map(c => c.id));
    p.hand = p.deck.splice(0, hasB(o(i), 'disette') ? 3 : 4);
    p.hp = hasB(i, 'reserve') ? 12 : 10;
    p.orbs = 10 + (hasB(i, 'deux_orbes') ? 2 : 0) + (anyB('abondance') ? 4 : 0);
    p.pw = 2 + (hasB(i, 'orbe_rouge') ? 1 : 0);
    p.prev = null; p.links = 0; p.eshu = 0; p.attacked = false;
  });
  G.row = []; G.round = 1; G.fenrir = false; G.obatala = false; G.sent = false; G.winner = null;
  G.maxRound = anyB('prolongation') ? 6 : 5;
  G.att = M && M.n % 2 === 0 ? o(G.first) : G.first;
  G.att0 = G.att;
  G.phase = 'play';
  if (M) {
    log(`═ Manche ${M.n} · score ${M.wins[0]}–${M.wins[1]}`);
    G.P.forEach((p, i) => p.bonus.length && log(`${nameOf(i)} : pouvoirs ${p.bonus.map(k => BON(k).n).join(', ')}`));
  }
  newRound();
}
const BON = k => window.BONUS.find(b => b.k === k);
function newRound() {
  G.cur = { sub: 'att', c: [null, null], side: null, link: [false, false], bet: [null, null], order: null, bi: 0, reveal: false, adjq: [], res: null };
  ui.sel = null;
  log(`— Tour ${G.round}${G.round > G.maxRound ? ' (combat décisif)' : ''} : ${nameOf(G.att)} attaque`);
  needPass(G.att);
}
function needPass(i) {
  if (G.mode === 'hot' && G.viewer !== i) G.pass = i;
}

// ---------- actions ----------
function actor() {
  if (!G || G.phase !== 'play' || !G.cur) return null;
  const c = G.cur;
  if (c.sub === 'att') return G.att;
  if (c.sub === 'def') return o(G.att);
  if (c.sub === 'bet') return c.order[c.bi];
  if (c.sub === 'adjust') return c.adjq[0];
  return null;
}
function playCard(i, id, side) {
  const c = G.cur, p = G.P[i];
  const card = C(id);
  if (c.sub === 'att') {
    c.side = G.row.length ? side : 'R';
    c.link[i] = E.linkFor(G.row, i, card, c.side);
    c.c[i] = id;
    log(`${nameOf(i)} pose ${card.n}${G.row.length ? (c.side === 'L' ? ' à gauche' : ' à droite') : ''}${c.link[i] ? ' — lien !' : ''}`);
    c.sub = 'def';
    needPass(o(i));
  } else {
    c.link[i] = E.linkFor(G.row, i, card, c.side);
    c.c[i] = id;
    log(`${nameOf(i)} répond avec ${card.n}${c.link[i] ? ' — lien !' : ''}`);
    enterBet();
  }
  p.hand = p.hand.filter(x => x !== id);
  ui.sel = null;
  update();
}
function enterBet() {
  const c = G.cur;
  c.sub = 'bet'; c.bi = 0; ui.n = 0; ui.q = 0;
  if (G.fenrir) {
    for (const i of [0, 1]) { const n = Math.min(2, G.P[i].orbs); G.P[i].orbs -= n; c.bet[i] = [n, 0]; }
    log('Fenrir : chaque joueur mise 2 orbes');
    enterAdjust();
    return;
  }
  // qui doit révéler sa mise en premier : Odin (carte) et Second (pouvoir bonus) ; deux effets contraires s'annulent
  const odin = [0, 1].filter(i => C(c.c[i]).pw === 'odin' && G.P[i].prev === 'win');
  const sec = [0, 1].filter(i => hasB(i, 'second'));
  const firsts = new Set([...(odin.length === 1 ? [o(odin[0])] : []), ...(sec.length === 1 ? [o(sec[0])] : [])]);
  if (firsts.size === 1) {
    const f = [...firsts][0];
    c.order = [f, o(f)]; c.reveal = true;
    log(`${odin.length === 1 && o(odin[0]) === f ? 'Odin' : 'Second'} : ${nameOf(f)} doit révéler sa mise en premier`);
  } else c.order = [G.att, o(G.att)];
  needPass(c.order[0]);
}
function placeBet(i, n, q) {
  const c = G.cur, p = G.P[i];
  n = Math.max(0, Math.min(n, p.orbs)); q = Math.max(0, Math.min(q, p.pw));
  p.orbs -= n; p.pw -= q; c.bet[i] = [n, q];
  c.bi++;
  ui.n = 0; ui.q = 0;
  if (c.bi >= 2) {
    log(`Mises révélées : ${nameOf(0)} ${fmtBet(c.bet[0])} · ${nameOf(1)} ${fmtBet(c.bet[1])}`);
    enterAdjust();
  } else needPass(c.order[1]);
  update();
}
const fmtBet = b => `${b[0]} orbe${b[0] > 1 ? 's' : ''}${b[1] ? ` + ${b[1]} puissance` : ''}`;
function enterAdjust() {
  const c = G.cur;
  c.sub = 'adjust';
  c.adjq = [G.att, o(G.att)].filter(i => E.adjustOptions(G, i).length > 1);
  if (!c.adjq.length) return doResolve();
  needPass(c.adjq[0]);
}
function applyAdjust(i, d) {
  const c = G.cur;
  if (d) {
    c.bet[i][0] += d; G.P[i].orbs -= d;
    log(`${nameOf(i)} ajuste sa mise : ${d > 0 ? '+' : ''}${d} orbe → ${fmtBet(c.bet[i])}`);
  }
  c.adjq.shift();
  if (!c.adjq.length) doResolve();
  else needPass(c.adjq[0]);
  update();
}
function doResolve() {
  const c = G.cur;
  const cards = [C(c.c[0]), C(c.c[1])];
  const st = E.stateFor(G, 0, 0, cards, c.link, c.bet);
  const r = E.resolve(st);
  for (const i of [0, 1]) {
    const p = G.P[i];
    p.hp = p.hp + r.hp[i];
  }
  // orbes : vols et échanges bornés par la réserve
  for (const i of [0, 1]) {
    const p = G.P[i];
    if (r.pw[i] && p.orbs + r.orb[i] < 0) { r.orb[i] += 1; r.pw[i] = 0; }
  }
  for (const i of [0, 1]) {
    const p = G.P[i], j = o(i);
    if (p.orbs + r.orb[i] < 0) { const miss = -(p.orbs + r.orb[i]); r.orb[i] += miss; r.orb[j] -= miss; }
  }
  for (const i of [0, 1]) { G.P[i].orbs += r.orb[i]; G.P[i].pw += r.pw[i]; }
  G.P[G.att].attacked = true;
  for (const i of [0, 1]) {
    const p = G.P[i];
    if (c.link[i]) p.links++;
    p.prev = r.w === i ? 'win' : r.w < 0 ? 'tie' : 'lose';
    p.eshu = r.fx.eshu[i];
  }
  G.fenrir = r.fx.fenrir; G.obatala = r.fx.obatala;
  const col = { c: c.c.slice(), link: c.link.slice(), att: G.att, round: G.round, res: { F: r.F, D: r.D, w: r.w, bet: c.bet.map(b => b.slice()), E: r.E } };
  if (c.side === 'L') G.row.unshift(col); else G.row.push(col);
  c.res = { ...col.res, notes: r.notes, hp: r.hp };
  const fs = `${cards[0].n} ${r.F[0]} vs ${cards[1].n} ${r.F[1]}`;
  log(`Force : ${fs}. ${r.w < 0 ? 'Égalité, aucun dégât.' : `${nameOf(r.w)} gagne et inflige ${r.D[r.w]} dégât${r.D[r.w] > 1 ? 's' : ''}.`}`);
  r.notes.forEach(n => log('  · ' + n));
  log(`PV : ${nameOf(0)} ${G.P[0].hp} · ${nameOf(1)} ${G.P[1].hp}`);
  c.sub = 'result';
  if (G.mode === 'hot') G.pass = null;
}
function nextRound() {
  const [a, b] = G.P;
  const done = a.hp <= 0 || b.hp <= 0;
  if (done || G.round >= G.maxRound) {
    if (a.hp !== b.hp) return finish(a.hp > b.hp ? 0 : 1);
    if (!a.hand.length && !a.deck.length || !b.hand.length && !b.deck.length) return finish(-1);
    if (G.round === G.maxRound) log('Égalité de PV : combat décisif !');
  }
  for (const p of G.P) if (p.deck.length) p.hand.push(p.deck.shift());
  G.att = o(G.att); G.round++;
  newRound();
  update();
}
function finish(w) {
  G.winner = w; G.pass = null;
  const M = G.match;
  if (!M) {
    G.phase = 'over';
    log(w < 0 ? 'Partie nulle.' : `${nameOf(w)} remporte la partie !`);
    sendGame(); update(); return;
  }
  if (w >= 0) M.wins[w]++;
  M.results.push({ n: M.n, w, hp: G.P.map(p => p.hp) });
  M.last = w;
  log(w < 0 ? `Manche ${M.n} nulle.` : `${nameOf(w)} remporte la manche ${M.n} (${M.wins[0]}–${M.wins[1]}).`);
  sendGame();
  if (M.wins.some(x => x >= M.need) || M.n >= M.maxN) {
    G.phase = 'over';
    G.winner = M.wins[0] === M.wins[1] ? -1 : (M.wins[0] > M.wins[1] ? 0 : 1);
    log(G.winner < 0 ? 'Match nul.' : `${nameOf(G.winner)} remporte le match !`);
  } else G.phase = 'between';
  update();
}
// ---------- draft des pouvoirs bonus entre deux manches ----------
function startPowers() {
  const M = G.match, w = M.last;
  const pool = shuffle(window.BONUS.map(b => b.k).filter(k => !M.taken.includes(k)));
  // le perdant de la manche choisit en premier ; après une manche nulle, celui qui n'a pas commencé
  const firstPick = w >= 0 ? o(w) : o(G.att0 ?? G.first);
  M.offer = { cards: pool.slice(0, 3), order: [firstPick, o(firstPick)], step: 0, purge: null };
  G.phase = 'powers';
  if (G.mode === 'hot') G.viewer = firstPick;
  update();
}
function powerPick(k) {
  const M = G.match, of = M.offer, who = of.order[of.step];
  G.P[who].bonus.push(k); M.taken.push(k);
  of.cards = of.cards.filter(x => x !== k);
  log(`${nameOf(who)} prend le pouvoir « ${BON(k).n} »`);
  if (k === 'epuration') { of.purge = who; update(); return; }
  powerNext();
}
function purgeCard(id) {
  const M = G.match, who = M.offer.purge;
  G.P[who].removed.push(id); M.offer.purge = null;
  log(`${nameOf(who)} retire ${C(id).n} de son deck`);
  powerNext();
}
function powerNext() {
  const M = G.match, of = M.offer;
  of.step++;
  if (of.step >= 2 || !of.cards.length) { M.offer = null; M.n++; startManche(); update(); return; }
  if (G.mode === 'hot') G.viewer = of.order[of.step];
  update();
}
const cardScore = c => c.f * 2.6 + c.d + (c.pw ? 1.2 : 0);
function aiPowers() {
  const of = G.match.offer;
  if (of.purge !== null) {
    const mine = window.CARDS.filter(c => G.P[1].clans.includes(c.clan) && !G.P[1].removed.includes(c.id));
    return purgeCard(mine.sort((a, b) => cardScore(a) - cardScore(b))[0].id);
  }
  const best = of.cards.slice().sort((a, b) => (BON(b).v + Math.random() * 2) - (BON(a).v + Math.random() * 2))[0];
  powerPick(best);
}

// ---------- IA ----------
function aiAct() {
  ui.aiTimer = null;
  if (!G) return;
  if (G.phase === 'draft') { if (isAI(G.draft.order[G.draft.step])) aiDraft(); return; }
  if (G.phase === 'powers') { if (powerActor() === 1 && isAI(1)) aiPowers(); return; }
  const a = actor();
  if (a === null || !isAI(a)) return;
  const c = G.cur;
  if (c.sub === 'att' || c.sub === 'def') {
    const ch = E.aiChooseCard(G, 1);
    playCard(1, ch.id, ch.side);
  } else if (c.sub === 'bet') {
    const known = c.reveal && c.bi === 1 ? c.bet[c.order[0]] : null;
    const b = E.aiBet(G, 1, known);
    placeBet(1, b[0], b[1]);
  } else if (c.sub === 'adjust') {
    applyAdjust(1, E.aiAdjust(G, 1));
  }
}
function schedule() {
  if (ui.aiTimer || !G || G.mode !== 'ai') return;
  const draftAI = (G.phase === 'draft' && isAI(G.draft.order[G.draft.step])) || (G.phase === 'powers' && isAI(powerActor()));
  const a = actor();
  if (draftAI || (a !== null && isAI(a))) ui.aiTimer = setTimeout(aiAct, 750);
}

// ---------- rendu ----------
function cardHTML(id, cls = '', extra = '') {
  const c = C(id);
  const unk = window.UNKNOWN_STATS.includes(id) ? `<b class="unk"><span>${c.f}</span><span>${c.d}</span></b>` : '';
  return `<div class="card ${cls}" data-id="${id}" ${extra}><img src="img/${id}.webp" alt="${esc(c.n)}" draggable="false">${unk}<i class="hs l s-${c.L}"></i><i class="hs r s-${c.R}"></i></div>`;
}
const backHTML = (ci, cls = '') => `<div class="card back ${cls}"><img src="img/dos-${window.CLANS[ci].k}.webp" alt="Dos ${esc(window.CLANS[ci].n)}"></div>`;
const hearts = hp => `<span class="hp" aria-label="${hp} PV"><b>${Math.max(0, hp)}</b><span class="hpbar"><span style="width:${Math.max(0, Math.min(10, hp)) * 10}%"></span></span></span>`;
const orbs = (n, q) => `<span class="orbs"><span class="orb"></span>${n}<span class="orb pw"></span>${q}</span>`;
const clanChips = cl => cl.map(ci => `<span class="chip" style="--c:${window.CLANS[ci].col}">${window.CLANS[ci].n}</span>`).join('');

function powerActor() { const of = G.match && G.match.offer; return of ? (of.purge !== null ? of.purge : of.order[of.step]) : null; }
function render() {
  if (!G) return renderMenu();
  if (G.phase === 'draft') return renderDraft();
  if (G.phase === 'powers') return renderPowers();
  renderBoard();
}
const bonusChips = i => (G.P[i].bonus || []).map(k => `<span class="chip bonus" title="${esc(BON(k).d)}">${esc(BON(k).n)}</span>`).join('');
function bonusCard(k, act) {
  const b = BON(k);
  return `<article class="bcard"><span class="cat">${esc(b.cat)}</span><h3>${esc(b.n)}</h3><p class="bt">${esc(b.t)}</p><p class="muted small">${esc(b.d)}</p>${act ? `<button class="btn gold" data-act="bonus" data-k="${k}">Prendre</button>` : ''}</article>`;
}
function renderPowers() {
  const M = G.match, of = M.offer, who = powerActor();
  const mine = G.mode === 'hot' || who === 0;
  const head = `<p class="score">Score ${esc(nameOf(0))} <b>${M.wins[0]}</b> – <b>${M.wins[1]}</b> ${esc(nameOf(1))} · manche ${M.n + 1} à venir</p>
    <div class="picked">${[0, 1].map(i => `<div><b>${esc(nameOf(i))}</b> ${bonusChips(i) || '<span class="muted">aucun pouvoir</span>'}</div>`).join('')}</div>`;
  if (of.purge !== null) {
    const p = G.P[who];
    const cards = window.CARDS.filter(c => p.clans.includes(c.clan) && !p.removed.includes(c.id));
    app.innerHTML = `<section class="draft"><h2>Épuration</h2>${head}
      <p class="lead"><b>${esc(nameOf(who))}</b> retire une carte de son deck pour le reste du match${mine ? ' : touchez la carte à retirer.' : '…'}</p>
      <div class="row5 purge">${cards.map(c => cardHTML(c.id, 'thumb', mine ? 'data-act="purge"' : 'data-act="zoom"')).join('')}</div></section>`;
    return;
  }
  app.innerHTML = `<section class="draft"><h2>Draft des pouvoirs</h2>${head}
    <p class="lead"><b>${esc(nameOf(who))}</b> ${of.step === 0 ? (M.last >= 0 ? 'a perdu la manche et choisit en premier' : 'choisit en premier') : 'choisit parmi les pouvoirs restants'}${mine ? '' : '…'}</p>
    <div class="bonuses">${of.cards.map(k => bonusCard(k, mine)).join('')}</div>
    <p class="muted small">Le pouvoir qui reste est défaussé. Les pouvoirs restent acquis jusqu’à la fin du match.</p></section>`;
}

function renderMenu() {
  const saved = loadSaved();
  const canResume = saved && saved.G && saved.G.phase !== 'over';
  const fan = ['thor', 'zeus', 'anubis', 'susanoo', 'oshun'].map((id, k) => cardHTML(id, 'fan', `style="--k:${k - 2}"`)).join('');
  app.innerHTML = `
  <section class="menu">
    <div class="hero">
      <div class="fanbox">${fan}</div>
      <div class="intro">
        <h1>Outwit<small>Battle of the Gods</small></h1>
        <p>Deux clans divins, des mises secrètes d’orbes, un match en 3 manches. Posez vos dieux côte à côte pour former des liens, misez plus malin que l’adversaire et réduisez ses PV à zéro. Entre les manches, draftez des pouvoirs bonus.</p>
        <form id="setup" class="setup">
          <fieldset><legend>Mode</legend>
            <label class="opt"><input type="radio" name="mode" value="ai" ${cfg.mode === 'ai' ? 'checked' : ''}> Contre l’IA</label>
            <label class="opt"><input type="radio" name="mode" value="hot" ${cfg.mode === 'hot' ? 'checked' : ''}> 2 joueurs, même écran</label>
          </fieldset>
          <div class="names">
            <label>Joueur 1<input id="n0" value="${esc(cfg.n0)}" maxlength="18"></label>
            <label class="${cfg.mode === 'ai' ? 'dim' : ''}">Joueur 2<input id="n1" value="${esc(cfg.n1)}" maxlength="18" ${cfg.mode === 'ai' ? 'disabled' : ''}></label>
          </div>
          <fieldset><legend>Format</legend>
            <label class="opt"><input type="radio" name="match" value="match" ${cfg.match !== 'single' ? 'checked' : ''}> Match en 3 manches (pouvoirs bonus)</label>
            <label class="opt"><input type="radio" name="match" value="single" ${cfg.match === 'single' ? 'checked' : ''}> Partie simple</label>
          </fieldset>
          <fieldset><legend>Clans</legend>
            <label class="opt"><input type="radio" name="clans" value="draft" ${cfg.clans === 'draft' ? 'checked' : ''}> Draft (4 clans tirés)</label>
            <label class="opt"><input type="radio" name="clans" value="random" ${cfg.clans === 'random' ? 'checked' : ''}> Au hasard (1re partie)</label>
          </fieldset>
          <fieldset><legend>Qui commence</legend>
            <label class="opt"><input type="radio" name="first" value="0" ${cfg.first === '0' ? 'checked' : ''}> Joueur 1</label>
            <label class="opt"><input type="radio" name="first" value="1" ${cfg.first === '1' ? 'checked' : ''}> ${cfg.mode === 'ai' ? 'L’IA' : 'Joueur 2'}</label>
            <label class="opt"><input type="radio" name="first" value="r" ${cfg.first === 'r' ? 'checked' : ''}> Au hasard</label>
          </fieldset>
          <div class="btns">
            <button class="btn gold" type="submit">Nouvelle partie</button>
            ${canResume ? '<button class="btn" type="button" data-act="resume">Reprendre la partie</button>' : ''}
          </div>
        </form>
      </div>
    </div>
  </section>`;
}

function renderDraft() {
  const d = G.draft, who = d.order[d.step];
  const mine = G.mode === 'hot' || who === 0;
  const steps = ['choisit 1 clan', 'choisit 2 clans', 'choisit son 2e clan', 'prend le dernier clan'];
  app.innerHTML = `
  <section class="draft">
    <h2>Draft des clans</h2>
    <p class="lead"><b>${esc(nameOf(who))}</b> ${steps[d.step]}${!mine ? '…' : ''}</p>
    <div class="picked">${[0, 1].map(i => `<div><b>${esc(nameOf(i))}</b> ${clanChips(G.P[i].clans) || '<span class="muted">—</span>'}</div>`).join('')}</div>
    <div class="clans">${d.pool.map(ci => {
    const cl = window.CLANS[ci];
    const cards = window.CARDS.filter(c => c.clan === ci);
    return `<article class="clan" style="--c:${cl.col}">
        <header>${backHTML(ci, 'mini')}<div><h3>${cl.n}</h3><p><b>Lien :</b> ${esc(cl.lt)}</p></div></header>
        <div class="row5">${cards.map(c => cardHTML(c.id, 'thumb', 'data-act="zoom"')).join('')}</div>
        ${mine ? `<button class="btn gold" data-act="pick" data-ci="${ci}">Choisir ${cl.n}</button>` : ''}
      </article>`;
  }).join('')}</div>
  </section>`;
}

function renderBoard() {
  const me = G.mode === 'hot' ? G.viewer : 0, op = o(me);
  const c = G.cur, a = actor();
  const myTurn = a === me && !G.pass;
  const P = G.P;
  const cols = G.row.map(col => ({ ...col }));
  const live = c && c.sub !== 'result' && c.c[G.att] ? { c: c.c, link: c.link, att: G.att, round: G.round, res: null, live: true } : null;
  if (live) { if (c.side === 'L') cols.unshift(live); else cols.push(live); }
  const choosing = myTurn && (c.sub === 'att' || c.sub === 'def');
  const sel = choosing && ui.sel ? C(ui.sel) : null;
  const slot = side => {
    const lk = E.linkFor(G.row, me, sel, side);
    return `<button class="slot" data-act="place" data-side="${side}"><span>Poser ${side === 'L' ? 'à gauche' : 'à droite'}</span>${lk ? '<em>Lien !</em>' : ''}</button>`;
  };
  const colHTML = col => {
    const r = col.res;
    const cell = i => {
      const id = col.c[i];
      if (!id) return `<div class="card empty"><span>${col.live && c.sub === 'def' ? 'En attente…' : ''}</span></div>`;
      const win = r && r.w === i, lose = r && r.w === o(i);
      const chips = r ? `<div class="res"><span class="f">${r.F[i]}</span>${win ? `<span class="d">−${r.D[i]}</span>` : ''}<span class="b">${fmtBetShort(r.bet[i])}</span></div>` : '';
      return `<div class="cell ${win ? 'win' : ''} ${lose ? 'lose' : ''} ${col.link[i] ? 'linked' : ''}">${cardHTML(id, 'onb', 'data-act="zoom"')}${chips}<span class="role">${col.att === i ? 'Attaque' : 'Défense'}${col.link[i] ? ' · lien' : ''}</span></div>`;
    };
    return `<div class="col ${col.live ? 'live' : ''}"><span class="rn">T${col.round}</span>${cell(op)}${cell(me)}</div>`;
  };
  const showSlots = sel && c.sub === 'att';
  const board = `<div class="board" id="board">
      ${showSlots && G.row.length ? slot('L') : ''}
      ${cols.map(colHTML).join('') || (showSlots ? '' : '<p class="muted emptyrow">Le premier combat ouvrira la ligne de cartes.</p>')}
      ${showSlots ? slot('R') : ''}
    </div>`;
  const opHand = P[op].hand.map(() => backHTML(P[op].clans[0], 'tiny')).join('');
  const myHand = (G.mode === 'hot' && G.pass !== null) ? P[me].hand.map(() => backHTML(P[me].clans[0], 'hand')).join('')
    : P[me].hand.map(id => cardHTML(id, `hand ${ui.sel === id ? 'sel' : ''} ${choosing ? 'can' : ''}`, `data-act="${choosing ? 'sel' : 'zoom'}"`)).join('');
  app.innerHTML = `
  <section class="game">
    <div class="pbar opp">
      <div class="who"><b>${esc(nameOf(op))}</b>${clanChips(P[op].clans)}${bonusChips(op)}</div>
      <div class="stats">${hearts(P[op].hp)}${orbs(P[op].orbs, P[op].pw)}<span class="deck">${P[op].deck.length} en pioche</span></div>
      <div class="ohand">${opHand}</div>
    </div>
    <div class="round">${G.match ? `<span class="mscore">Manche ${G.match.n} · ${G.match.wins[0]}–${G.match.wins[1]}</span>` : ''}<span>Tour ${Math.min(G.round, 99)}${G.round > G.maxRound ? ' · décisif' : ` / ${G.maxRound}`}</span>${flags()}</div>
    ${board}
    <div class="prompt">${promptHTML(me, myTurn)}</div>
    <div class="pbar me">
      <div class="who"><b>${esc(nameOf(me))}</b>${clanChips(P[me].clans)}${bonusChips(me)}</div>
      <div class="stats">${hearts(P[me].hp)}${orbs(P[me].orbs, P[me].pw)}<span class="deck">${P[me].deck.length} en pioche</span></div>
    </div>
    <div class="hand">${myHand}</div>
    <details class="log"><summary>Journal de la partie</summary><ol>${G.log.slice().reverse().map(l => `<li>${esc(l)}</li>`).join('')}</ol></details>
  </section>
  ${G.pass !== null && G.phase === 'play' ? passHTML() : ''}
  ${G.phase === 'over' ? overHTML() : ''}
  ${G.phase === 'between' ? betweenHTML() : ''}`;
  const b = $('#board');
  if (b && live) { b.scrollLeft = c.side === 'L' ? 0 : b.scrollWidth; }
  else if (b && showSlots) b.scrollLeft = b.scrollWidth;
}
const fmtBetShort = b => `${b[0]}${b[1] ? '+' + b[1] + 'P' : ''}`;
function flags() {
  const f = [];
  if (G.fenrir && G.phase === 'play') f.push('Fenrir : mises forcées à 2');
  if (G.obatala && G.phase === 'play') f.push('Obatala : 3 dégâts pour tous');
  G.P.forEach((p, i) => p.eshu && f.push(`Eshu : +3 Force pour ${nameOf(i)}`));
  return f.map(t => `<span class="flag">${esc(t)}</span>`).join('');
}
function promptHTML(me, myTurn) {
  if (G.phase === 'over' || G.phase === 'between') return '';
  const c = G.cur, a = actor(), op = o(me);
  if (c.sub === 'result') {
    const r = c.res, w = r.w;
    const cards = [C(c.c[0]), C(c.c[1])];
    const line = w < 0 ? 'Égalité : aucun dégât.' : `<b>${esc(nameOf(w))}</b> gagne le combat (${r.F[w]} contre ${r.F[o(w)]}) et inflige <b>${r.D[w]}</b> dégât${r.D[w] > 1 ? 's' : ''}.`;
    const end = G.P.some(p => p.hp <= 0) || (G.round >= G.maxRound && G.P[0].hp !== G.P[1].hp);
    return `<div class="result">
      <p class="big">${line}</p>
      <p class="muted">${esc(cards[0].n)} : ${fmtBet(r.bet[0])} → Force ${r.F[0]} · ${esc(cards[1].n)} : ${fmtBet(r.bet[1])} → Force ${r.F[1]}</p>
      ${r.notes.length ? `<ul class="notes">${r.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
      <button class="btn gold" data-act="next">${end ? 'Voir le résultat' : 'Tour suivant'}</button>
    </div>`;
  }
  if (!myTurn) {
    const what = { att: 'choisit sa carte d’attaque', def: 'choisit sa carte de défense', bet: 'mise en secret', adjust: 'ajuste sa mise' }[c.sub];
    return `<p class="wait"><span class="dot"></span>${esc(nameOf(a))} ${what}…</p>`;
  }
  if (c.sub === 'att') {
    if (!ui.sel) return `<p><b>Vous attaquez.</b> Choisissez une carte de votre main${G.row.length ? ', puis le côté où la poser (un lien se forme si les demi-symboles qui se touchent sont identiques)' : ''}.</p>`;
    if (!G.row.length) return `<p>${esc(C(ui.sel).n)} sélectionné.</p><button class="btn gold" data-act="place" data-side="R">Attaquer avec ${esc(C(ui.sel).n)}</button>`;
    return `<p>${esc(C(ui.sel).n)} sélectionné : touchez une case « Poser » à gauche ou à droite de la ligne.</p>`;
  }
  if (c.sub === 'def') {
    const ac = C(c.c[op]);
    if (!ui.sel) return `<p><b>Vous défendez</b> contre ${esc(ac.n)} (Force ${ac.f}, ${ac.d} dégâts). Choisissez votre carte : elle se place en face.</p>`;
    const lk = E.linkFor(G.row, me, C(ui.sel), c.side);
    return `<p>Défendre avec ${esc(C(ui.sel).n)}${lk ? ' — <b class="gold">lien !</b>' : ''}</p><button class="btn gold" data-act="defend">Jouer ${esc(C(ui.sel).n)}</button>`;
  }
  if (c.sub === 'bet') {
    const p = G.P[me], card = C(c.c[me]);
    const known = c.reveal && c.bi === 1 ? c.bet[c.order[0]] : null;
    ui.n = Math.min(ui.n, p.orbs); ui.q = Math.min(ui.q, p.pw);
    return `<div class="betbox">
      <p><b>Pari divin.</b> ${esc(card.n)} : Force ${card.f} × orbes misés.${known ? ` <span class="gold">Mise révélée de ${esc(nameOf(c.order[0]))} : ${fmtBet(known)}</span>` : ' La mise adverse reste secrète.'}</p>
      <div class="steppers">
        <div class="step"><span>Orbes</span><button class="btn sq" data-act="n-">−</button><b>${ui.n}</b><button class="btn sq" data-act="n+">+</button><small>réserve ${p.orbs}</small></div>
        <div class="step pw"><span>Puissance</span><button class="btn sq" data-act="q-">−</button><b>${ui.q}</b><button class="btn sq" data-act="q+">+</button><small>réserve ${p.pw} · +2 dégâts si victoire</small></div>
      </div>
      <p class="muted">Force de base : ${card.f} × ${ui.n} = <b>${card.f * ui.n}</b> (avant pouvoirs et liens). Les orbes misés sont perdus.</p>
      <button class="btn gold" data-act="bet">Miser ${fmtBet([ui.n, ui.q])}</button>
    </div>`;
  }
  if (c.sub === 'adjust') {
    const opts = E.adjustOptions(G, me);
    const lab = d => d === 0 ? 'Ne rien changer' : `${d > 0 ? '+' : ''}${d} orbe${Math.abs(d) > 1 ? 's' : ''}`;
    return `<div><p><b>Après révélation</b> (mises : ${esc(nameOf(0))} ${fmtBet(c.bet[0])} · ${esc(nameOf(1))} ${fmtBet(c.bet[1])}). Votre carte ou votre lien permet d’ajuster votre mise :</p>
      <div class="btns">${opts.map(d => `<button class="btn ${d ? 'gold' : ''}" data-act="adj" data-d="${d}">${lab(d)}</button>`).join('')}</div></div>`;
  }
  return '';
}
function passHTML() {
  const i = G.pass;
  return `<div class="overlay pass"><div class="panel"><h2>Au tour de ${esc(nameOf(i))}</h2><p>Passez l’appareil à ${esc(nameOf(i))}. L’autre joueur détourne les yeux : la main et la mise sont secrètes.</p><button class="btn gold" data-act="iam">Je suis ${esc(nameOf(i))}</button></div></div>`;
}
function betweenHTML() {
  const M = G.match, w = M.last;
  const t = w < 0 ? `Manche ${M.n} nulle` : (G.mode === 'ai' && w === 0 ? `Vous remportez la manche ${M.n}` : `${esc(nameOf(w))} remporte la manche ${M.n}`);
  return `<div class="overlay"><div class="panel end">
    <h2>${t}</h2>
    <p class="big">Score ${esc(nameOf(0))} ${M.wins[0]} – ${M.wins[1]} ${esc(nameOf(1))}</p>
    <p class="muted">PV en fin de manche : ${esc(nameOf(0))} ${Math.max(0, G.P[0].hp)} · ${esc(nameOf(1))} ${Math.max(0, G.P[1].hp)}. Premier à 2 manches gagnées.</p>
    <div class="btns center"><button class="btn gold" data-act="powers">Draft des pouvoirs</button></div>
  </div></div>`;
}
function overHTML() {
  const w = G.winner, M = G.match;
  const t = w < 0 ? (M ? 'Match nul' : 'Partie nulle') : (G.mode === 'ai' ? (w === 0 ? 'Victoire !' : 'Défaite…') : `${esc(nameOf(w))} gagne${M ? ' le match' : ''} !`);
  return `<div class="overlay"><div class="panel end">
    <h2>${t}</h2>
    <p class="big">${M ? `Manches ${esc(nameOf(0))} ${M.wins[0]} – ${M.wins[1]} ${esc(nameOf(1))}` : `${esc(nameOf(0))} ${Math.max(0, G.P[0].hp)} PV · ${esc(nameOf(1))} ${Math.max(0, G.P[1].hp)} PV`}</p>
    <div class="btns center"><button class="btn gold" data-act="again">Rejouer</button><button class="btn" data-act="menu">Menu</button></div>
    <p class="small muted">${STANDALONE ? 'La partie a été enregistrée dans la feuille « Parties – Jeux jouables ».' : `<a href="${esc(gamesURL())}" target="_blank" rel="noopener">Enregistrer cette partie</a> dans la feuille « Parties – Jeux jouables ».`}</p>
    <details class="fbend"><summary>Donner mon avis</summary>${fbFields('fbend')}</details>
  </div></div>`;
}

// ---------- formulaires ----------
function partieText() {
  const L = [];
  L.push(`Jeu : Outwit – Battle of the Gods (${window.OUTWIT_VERSION})`);
  if (G && G.P[0].clans.length) {
    L.push(`Mode : ${G.mode === 'ai' ? 'contre l’IA' : '2 joueurs même écran'} · début ${G.started}`);
    G.P.forEach((p, i) => L.push(`${nameOf(i)} : ${p.clans.map(ci => window.CLANS[ci].n).join(' + ')} · ${Math.max(0, p.hp)} PV · ${p.orbs} orbes`));
    if (G.match) L.push(`Match : manche ${G.match.n}, score ${G.match.wins[0]}–${G.match.wins[1]} · pouvoirs : ${G.P.map((p, i) => nameOf(i) + ' ' + (p.bonus.map(k => BON(k).n).join(', ') || 'aucun')).join(' / ')}`);
    L.push(G.phase === 'over' ? `Résultat : ${G.winner < 0 ? 'nul' : nameOf(G.winner) + ' gagne'}` : `En cours : tour ${G.round}`);
    G.row.slice().sort((a, b) => a.round - b.round).forEach(col => {
      const r = col.res;
      L.push(`T${col.round} ${C(col.c[0]).n} ${fmtBetShort(r.bet[0])}→${r.F[0]} vs ${C(col.c[1]).n} ${fmtBetShort(r.bet[1])}→${r.F[1]} : ${r.w < 0 ? 'égalité' : nameOf(r.w) + ' −' + r.D[r.w]}`);
    });
  }
  let t = L.join('\n');
  if (t.length > 1500) t = t.slice(0, 1490) + '…';
  return t;
}
// Partie complète en JSON pour la feuille « Parties – Jeux jouables » (sert à améliorer l'IA)
function gameJSON() {
  return JSON.stringify({
    v: window.OUTWIT_VERSION, mode: G.mode, started: G.started, first: G.att0 ?? G.first, winner: G.match ? G.match.last : G.winner,
    match: G.match ? { manche: G.match.n, wins: G.match.wins } : null,
    players: G.P.map((p, i) => ({ n: nameOf(i), ai: isAI(i), clans: p.clans.map(ci => window.CLANS[ci].k), hp: p.hp, orbs: p.orbs, pw: p.pw, bonus: p.bonus, removed: p.removed })),
    rounds: G.row.slice().sort((a, b) => a.round - b.round).map(col => ({ r: col.round, att: col.att, c: col.c, link: col.link, bet: col.res.bet, F: col.res.F, D: col.res.D, w: col.res.w }))
  });
}
function gamesURL() {
  const q = new URLSearchParams({ usp: 'pp_url' });
  q.set(GAMES.e.jeu, JEU); q.set(GAMES.e.version, window.OUTWIT_VERSION); q.set(GAMES.e.partie, G ? gameJSON() : '');
  return GAMES.view + '?' + q.toString();
}
async function sendGame() {
  if (!STANDALONE || !G || G.sent) return;
  G.sent = true;
  const body = new FormData();
  body.set(GAMES.e.jeu, JEU); body.set(GAMES.e.version, window.OUTWIT_VERSION); body.set(GAMES.e.partie, gameJSON());
  try { await fetch(GAMES.action, { method: 'POST', mode: 'no-cors', body }); } catch (e) { G.sent = false; }
}
function retoursURL() {
  const q = new URLSearchParams({ usp: 'pp_url' });
  q.set(RETOURS.e.jeu, JEU); q.set(RETOURS.e.version, window.OUTWIT_VERSION); q.set(RETOURS.e.pseudo, ui.pseudo || (G ? nameOf(0) : ''));
  q.set(RETOURS.e.type, ui.type); q.set(RETOURS.e.commentaire, ui.comment); q.set(RETOURS.e.contexte, partieText());
  return RETOURS.view + '?' + q.toString();
}
async function sendRetour() {
  if (!ui.comment.trim()) { ui.fbMsg = 'Écrivez d’abord votre message.'; renderModal(); return; }
  const body = new FormData();
  body.set(RETOURS.e.jeu, JEU); body.set(RETOURS.e.version, window.OUTWIT_VERSION); body.set(RETOURS.e.pseudo, ui.pseudo || (G ? nameOf(0) : 'Anonyme'));
  body.set(RETOURS.e.type, ui.type); body.set(RETOURS.e.commentaire, ui.comment.trim()); body.set(RETOURS.e.contexte, partieText());
  try {
    await fetch(RETOURS.action, { method: 'POST', mode: 'no-cors', body });
    ui.comment = ''; ui.fbMsg = 'Merci ! Retour envoyé.'; save();
  } catch (e) { ui.fbMsg = 'Envoi impossible : utilisez « Ouvrir le formulaire ».'; }
  renderModal(); if (G && G.phase === 'over') render();
}
function fbFields(idc) {
  return `<label class="fbl">Pseudo<input id="fbn" maxlength="40" value="${esc(ui.pseudo || (G ? nameOf(0) : ''))}"></label>
    <label class="fbl">Type<select id="fbt">${RETOURS.types.map(t => `<option${t === ui.type ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
    <label class="fbl">Message<textarea id="${idc}" rows="4" placeholder="Bug, règle floue, carte trop forte, idée…">${esc(ui.comment)}</textarea></label>
    <div class="btns">${STANDALONE ? '<button class="btn gold" data-act="send">Envoyer</button>' : ''}<a class="btn ${STANDALONE ? '' : 'gold'}" id="formlink" href="${esc(retoursURL())}" target="_blank" rel="noopener">Ouvrir le formulaire pré-rempli</a></div>
    <p class="muted small" aria-live="polite">${esc(ui.fbMsg)}</p>`;
}

// ---------- fenêtres ----------
function modalHTML() {
  const m = ui.modal;
  if (!m) return '';
  let body = '';
  if (m.t === 'zoom') {
    const c = C(m.id), cl = window.CLANS[c.clan];
    body = `<div class="zoom">${cardHTML(c.id, 'big')}<div>
      <h2>${esc(c.n)}</h2><p><span class="chip" style="--c:${cl.col}">${cl.n}</span></p>
      <p class="kv"><span class="f">Force ${c.f}</span><span class="d">${c.d} dégât${c.d > 1 ? 's' : ''}</span></p>
      <h3>Pouvoir</h3><p>${esc(c.pt)}</p>
      <h3>Lien du clan</h3><p>${esc(cl.lt)}</p>
      <h3>Demi-symboles</h3><p>Gauche ${SYMN[c.L]} · droite ${SYMN[c.R]}</p></div></div>`;
  } else if (m.t === 'rules') {
    body = rulesHTML();
  } else if (m.t === 'cards') {
    body = `<h2>Les 50 cartes</h2>${window.CLANS.map((cl, ci) => `<h3 style="color:${cl.col}">${cl.n} <small>· lien : ${esc(cl.lt)}</small></h3><div class="row5">${window.CARDS.filter(c => c.clan === ci).map(c => cardHTML(c.id, 'thumb', 'data-act="zoom"')).join('')}</div>`).join('')}`;
  } else if (m.t === 'fb') {
    body = `<h2>Retours</h2>
      <p>Vos remarques arrivent dans le formulaire commun « Retours – Jeux jouables » (jeu = Outwit) : Claude les lit pour corriger et améliorer le jeu.</p>
      ${fbFields('fb')}
      <details><summary>Contexte joint automatiquement</summary><pre id="fbprev">${esc(partieText())}</pre></details>`;
  }
  return `<div class="overlay modal" data-act="close"><div class="panel ${m.t}" role="dialog" aria-modal="true"><button class="x" data-act="close" aria-label="Fermer">×</button>${body}</div></div>`;
}
function rulesHTML() {
  const cats = [...new Set(window.BONUS.map(b => b.cat))];
  return `<h2>Règles</h2>
  <p><b>Objectif d’une manche :</b> réduire l’adversaire à 0 PV, ou avoir le plus de PV après 5 tours (en cas d’égalité, tours décisifs jusqu’à un vainqueur).</p>
  <p><b>Mise en place :</b> chaque joueur joue 2 clans mélangés (10 cartes), pioche 4 cartes, reçoit 10 PV, 10 orbes et 2 orbes de puissance. Draft : le joueur 1 choisit un clan, le joueur 2 en choisit deux, le joueur 1 prend le dernier.</p>
  <h3>Un tour</h3>
  <ol>
    <li><b>Jeu :</b> l’attaquant pose une carte, à gauche ou à droite de la ligne. Le défenseur répond en face.</li>
    <li><b>Pari divin :</b> chacun mise en secret des orbes, puis révélation. Force finale = Force de la carte × orbes misés, modifiée par pouvoirs et liens. Un orbe de puissance n’ajoute pas de Force mais +2 dégâts en cas de victoire.</li>
    <li><b>Résolution :</b> pouvoirs, puis liens. La plus haute Force inflige ses dégâts. Égalité : aucun dégât. Les orbes misés sont perdus.</li>
    <li><b>Fin du tour :</b> chacun pioche une carte, l’attaquant change.</li>
  </ol>
  <h3>Les liens</h3>
  <p>Chaque carte porte deux demi-symboles (orange arrondi, violet triangle, jaune chevron). Seul compte le lien fait par la carte jouée : si le demi-symbole du côté où elle est posée est identique à celui de la carte voisine de son joueur, l’effet de lien de son clan s’active. Le défenseur peut aussi lier.</p>
  <h3>Match en 3 manches</h3>
  <ul>
    <li>Le premier joueur à remporter 2 manches gagne le match. Les clans restent les mêmes pendant tout le match.</li>
    <li>Chaque manche repart de zéro : PV, orbes, deck mélangé et main de 4 cartes. Le joueur qui attaque en premier alterne d’une manche à l’autre.</li>
    <li><b>Draft des pouvoirs :</b> entre deux manches, 3 pouvoirs bonus sont révélés. Le perdant de la manche en choisit un, puis le gagnant en choisit un parmi les deux restants. Le dernier est défaussé.</li>
    <li>Les pouvoirs s’accumulent jusqu’à la fin du match. Chaque pouvoir n’apparaît qu’une fois par match.</li>
  </ul>
  <h3>Pouvoirs bonus</h3>
  ${cats.map(cat => `<p class="small"><b>${esc(cat)} :</b> ${window.BONUS.filter(b => b.cat === cat).map(b => `<b>${esc(b.n)}</b> (${esc(b.d)})`).join(' · ')}</p>`).join('')}
  <h3>Précisions de cette version</h3>
  <ul class="small">
    <li>Données des cartes : tableur « Liste des cartes Outwit » (il fait foi sur les images).</li>
    <li>Thor / Freyja battus : l’adversaire subit quand même 2 / 1 dégât(s).</li>
    <li>Veles : si vous avez perdu le combat précédent, + Force égale à la Force de la carte adverse.</li>
    <li>Seth : −1 Force et −1 dégât pour Seth par orbe misé par l’adversaire.</li>
    <li>Mésopotamiens « Si pas de lien : −1 PV » : c’est le propriétaire de la carte qui perd 1 PV.</li>
    <li>Orbes « gratuits » (lien Celte, Morrigan) : comptent dans la Force mais ne sortent pas de la réserve.</li>
    <li>Bouclier : la Force du porteur ne peut pas être modifiée (le nombre d’orbes compte toujours).</li>
    <li>Les PV ne sont pas plafonnés. Fenrir : mise forcée de 2 orbes, sans orbe de puissance.</li>
    <li>Second et Odin : si les deux obligent des joueurs différents à révéler en premier, ils s’annulent.</li>
  </ul>`;
}

// ---------- évènements ----------
function update() { save(); render(); renderModal(); schedule(); }
function renderModal() {
  let m = $('#modal');
  if (!m) { m = document.createElement('div'); m.id = 'modal'; document.body.appendChild(m); }
  m.innerHTML = modalHTML();
}
function refreshFormLink() {
  const a = document.getElementById('formlink');
  if (a) a.href = retoursURL();
  const p = document.getElementById('fbprev');
  if (p) p.textContent = partieText();
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  const act = t.dataset.act;
  if (act === 'close') { if (e.target === t || t.classList.contains('x')) { ui.modal = null; renderModal(); } return; }
  if (act === 'zoom') { const id = t.dataset.id || t.closest('.card')?.dataset.id; if (id) { ui.modal = { t: 'zoom', id }; renderModal(); } return; }
  if (act === 'rules' || act === 'cards' || act === 'fb') { ui.modal = { t: act }; ui.fbMsg = ''; renderModal(); return; }
  if (act === 'newgame' || act === 'menu') { G = null; ui.modal = null; update(); return; }
  if (act === 'resume') { const s = loadSaved(); if (s && s.G) { G = s.G; ui.comment = s.comment || ''; } update(); return; }
  if (act === 'again') { newGame(); return; }
  if (act === 'send') { sendRetour(); return; }
  if (!G) return;
  const me = G.mode === 'hot' ? G.viewer : 0;
  if (act === 'pick') { draftPick(+t.dataset.ci); return; }
  if (G.phase === 'powers') {
    if (G.mode === 'ai' && powerActor() !== 0) return;
    if (act === 'bonus') { powerPick(t.dataset.k); return; }
    if (act === 'purge') { const id = t.closest('.card')?.dataset.id || t.dataset.id; if (id) purgeCard(id); return; }
    return;
  }
  if (act === 'powers' && G.phase === 'between') { startPowers(); return; }
  if (act === 'iam') { G.viewer = G.pass; G.pass = null; ui.sel = null; update(); return; }
  if (actor() !== me && act !== 'next') return;
  if (act === 'sel') {
    ui.sel = ui.sel === t.dataset.id ? null : t.dataset.id;
    render(); return;
  }
  if (act === 'place' && ui.sel) { playCard(me, ui.sel, t.dataset.side); return; }
  if (act === 'defend' && ui.sel) { playCard(me, ui.sel, G.cur.side); return; }
  if (act === 'n-') { ui.n = Math.max(0, ui.n - 1); render(); return; }
  if (act === 'n+') { ui.n = Math.min(G.P[me].orbs, ui.n + 1); render(); return; }
  if (act === 'q-') { ui.q = Math.max(0, ui.q - 1); render(); return; }
  if (act === 'q+') { ui.q = Math.min(G.P[me].pw, ui.q + 1); render(); return; }
  if (act === 'bet') { placeBet(me, ui.n, ui.q); return; }
  if (act === 'adj') { applyAdjust(me, +t.dataset.d); return; }
  if (act === 'next') { nextRound(); return; }
});
document.addEventListener('input', e => {
  const id = e.target.id;
  if (id === 'fb' || id === 'fbend') ui.comment = e.target.value;
  else if (id === 'fbn') ui.pseudo = e.target.value;
  else if (id === 'fbt') ui.type = e.target.value;
  else return;
  refreshFormLink(); save();
});
document.addEventListener('change', e => {
  const f = e.target.form;
  if (!f || f.id !== 'setup') return;
  cfg.mode = f.mode.value; cfg.clans = f.clans.value; cfg.first = f.first.value; cfg.match = f.match.value;
  cfg.n0 = $('#n0').value; cfg.n1 = $('#n1').value;
  render();
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'setup') return;
  e.preventDefault();
  const f = e.target;
  cfg = { mode: f.mode.value, clans: f.clans.value, first: f.first.value, match: f.match.value, n0: $('#n0').value, n1: $('#n1').value };
  newGame();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && ui.modal) { ui.modal = null; renderModal(); } });

// ---------- démarrage (rechargement à chaud conservé) ----------
function start(d) {
  if (d && d.G !== undefined) { G = d.G; cfg = d.cfg || cfg; ui.comment = d.comment || ''; }
  update();
}
window.claude?.hot?.snapshot?.(() => ({ G, cfg, comment: ui.comment }));
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
}
