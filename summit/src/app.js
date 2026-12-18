'use strict';
const E = ENGINE;
const STANDALONE = !!window.SUMMIT_STANDALONE;
const ONLINE_URL = 'https://renopse.github.io/jeux-jouables/summit/';
const SAVE_KEY = 'summit-v1';
const PC = ['#e4572e', '#2e86de', '#20a464', '#f0b429'];
const COL = { re: '#8e44ad', ex: '#f26b1d', sh: '#4cc9d9', ha: '#8d979d', rl: '#1e6fd9', sp: '#3d1f86', as: '#161616', w: '#ffffff', po: 'url(#poly)' };
const ABR = { re: 'Rc', ex: 'Ex', sh: 'Sh', ha: 'Ha', rl: 'Rl', sp: 'Sp', as: 'As', po: '★', w: '' };
const BOTN = ['Bot 1', 'Bot 2', 'Bot 3']; /* renommés au lancement avec le nom de leur héros */
/* description des compétences (infobulles au survol + règles) */
const SKD = { re: 'Tournez votre jeton Recrue le plus à gauche qui n’est pas encore sur Sherpa.', ex: 'Tournez le jeton Expérience : toutes les 2 activations, le héros passe au niveau suivant.',
  sh: 'Piochez un Sherpa (pour la manche suivante).', ha: 'Avancez sur la piste de harnais ; en arrivant sur l’emplacement bloqué suivant, il s’ouvre et le pion revient au début.',
  rl: 'Avancez votre camp de base de 1.', sp: 'Gagnez 1 or.', as: 'Copiez une couleur activée ce tour par un de vos voisins.',
  po: 'Vaut n’importe quelle couleur.', w: 'Ne s’active jamais.' };
const skTip = c => (E.SKN[c] || c) + (SKD[c] ? ' : ' + SKD[c] : '');
/* effet en quelques mots (aide de jeu du volet gauche) */
const SKS = { re: 'recrue suivante', ex: 'expérience +1', sh: 'pioche un Sherpa', ha: 'harnais +1', rl: 'camp de base +1', sp: '+1 or', as: 'copie un voisin', po: 'vaut toute couleur', w: 'ne s’active pas' };
function colorsHtml(big) {
  return ['re', 'ex', 'sh', 'ha', 'rl', 'sp', 'as', 'po', 'w'].map(c => `<span class="crow"><i class="sw sw-${c}" style="background:${c === 'po' ? 'linear-gradient(135deg,#8e44ad,#1e6fd9,#4cc9d9,#8d979d,#f26b1d)' : COL[c]}"></i><b>${E.SKN[c]}</b>${big ? `<span>${esc(SKD[c])}</span>` : `<em>${SKS[c]}</em>`}</span>`).join('');
}
const FORM = { action: 'https://docs.google.com/forms/d/e/1FAIpQLSefkUPeCIZba-5x42CTYerjVR5bwCQd6EMdini0qW-qYxzghA/formResponse',
  view: 'https://docs.google.com/forms/d/e/1FAIpQLSefkUPeCIZba-5x42CTYerjVR5bwCQd6EMdini0qW-qYxzghA/viewform',
  e: { jeu: 'entry.1920235885', version: 'entry.157449768', pseudo: 'entry.819056228', type: 'entry.863097991', commentaire: 'entry.1290281517', contexte: 'entry.822375313' },
  types: ['Bug', 'Interface', 'Règle ou équilibrage', 'Erreur sur le matériel', 'Autre'] };

let G = null, gen = 0, botTimer = null;
let ui = { sel: null, sheet: null, revealSeen: 0, assist: [] };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = s => document.querySelector(s);
const NET = { mode: 'solo', myPid: 0, code: null, peer: null, conns: {}, host: null, lobby: [], bots: 1, status: '', err: '' };
const me = () => G && G.players[NET.myPid];
function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => el.hidden = true, 3000); }
function save() { if (NET.mode !== 'solo' || !G) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); } catch (e) {} }
function loadSaved() { try { const s = localStorage.getItem(SAVE_KEY); const g = s ? JSON.parse(s) : null; return g && g.v === E.VERSION ? g : null; } catch (e) { return null; } }
function myName() { try { return localStorage.getItem('summit-name') || ''; } catch (e) { return ''; } }
function setName(n) { try { localStorage.setItem('summit-name', n); } catch (e) {} }
const cleanName = n => String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 18) || 'Joueur';

/* ---------- coups ---------- */
const INTENTS = {
  cord: (pid, x) => E.setCord(G, pid, x.cord, x.choice),
  buy: (pid, x) => E.buy(G, pid, x.col),
  alex: pid => E.payAlex(G, pid),
  ready: (pid, x) => E.setReady(G, pid, !!x.v),
  power: (pid, x) => E.choosePower(G, pid, x.w),
  assist: (pid, x) => E.chooseAssist(G, pid, x.cols),
  junko: (pid, x) => E.junkoRescue(G, pid, x.k == null ? null : x.k | 0),
  jdie: (pid, x) => E.junkoDie(G, pid, x.z == null ? null : x.z | 0, x.v | 0),
};
const UNDO = {}, UNDOABLE = ['cord', 'buy', 'alex', 'power'];
function markUndo() {
  if (!G) return;
  G.undo = G.players.map(p => { const st = UNDO[p.id]; const ok = !!(st && st.length && st[st.length - 1].after === G.seq && G.phase === 'plan' && !p.ready); if (!ok && st && st.length && st[st.length - 1].after !== G.seq) UNDO[p.id] = []; return ok; });
}
function runIntent(pid, a, x) {
  if (!G || G.over) return 'La partie est terminée.';
  if (a === 'undo') { if (!G.undo || !G.undo[pid]) return 'Rien à annuler.'; const u = UNDO[pid].pop(); G = JSON.parse(u.snap); markUndo(); changed(); return null; }
  if (!INTENTS[a] || !G.players[pid]) return 'Coup inconnu.';
  const snap = JSON.stringify(G); let err;
  try { err = INTENTS[a](pid, x || {}); } catch (e) { console.error(e); err = 'Coup impossible.'; }
  if (err) { G = JSON.parse(snap); return err; }
  G.seq = (G.seq || 0) + 1;
  if (UNDOABLE.includes(a) && G.phase === 'plan') { (UNDO[pid] = UNDO[pid] || []).push({ snap, after: G.seq }); if (UNDO[pid].length > 40) UNDO[pid].shift(); }
  markUndo(); changed(); return null;
}
/* ---------- enregistrement des parties (pour améliorer les bots) ----------
   Chaque manche résolue est ajoutée à G.hist ; en fin de partie, l'hôte (ou le joueur solo) envoie le tout,
   une seule fois, au formulaire commun « Parties – Jeux jouables » (champ Jeu = Summit). Depuis la v1.13, le prénom des joueurs humains
   est envoyé (n, et k = prénom normalisé) : les statistiques par personnage sont relues dans la feuille, liées au prénom. */
const GAMES = { action: 'https://docs.google.com/forms/d/e/1FAIpQLScd9r26LJ8K5S16NX7Ja17Zr3qmZal2Xl3HWK-tQpsu0ulD7g/formResponse',
  e: { jeu: 'entry.1143671763', version: 'entry.2076394480', partie: 'entry.1756075576' } };
const SKBYNAME = Object.fromEntries(Object.entries(E.SKN).map(([k, v]) => [v, k]));
function recordRound() {
  if (!G || !G.last || NET.mode === 'guest') return;
  G.hist = G.hist || []; const R = G.last; if (G.hist.some(h => h.r === R.round)) return;
  G.hist.push({ r: R.round, d: R.dice, P: G.players.map(p => { const rp = R.P[p.id] || {};
    const buys = G.log.filter(l => l.r === R.round && l.pid === p.id && l.cls === 'buy').map(l => { const m = l.text.match(/achète (.+?) \(/); return m ? SKBYNAME[m[1]] || m[1] : '?'; });
    return { c: (rp.cord || []).map(c => c ? [c.t, c.r] : null), a: rp.act || [], cp: rp.copies || [], b: buys, pre: rp.pre || null, pos: rp.pos, camp: rp.camp, rk: rp.rank, g: rp.gold, lost: rp.lost || [] }; }) });
}
function gameRecord() {
  return { jeu: 'Summit', v: E.VERSION, id: (G.rng >>> 0).toString(36) + '-' + Date.now().toString(36), date: new Date().toISOString(), mode: NET.mode, rounds: G.round,
    players: G.players.map(p => ({ h: p.hero, hum: !!p.human, n: p.human ? p.name : null, k: p.human ? nameKey(p.name) : null, style: p.style || null, power: p.power || null, lvl: p.lvl, slots: p.slots, camp: p.camp, pos: p.pos, gold: p.gold })),
    win: G.winners, hist: G.hist || [] };
}
async function sendGame() {
  if (!G || !G.over || G.sentGame || NET.mode === 'guest' || !G.players.some(p => p.human)) return;
  G.sentGame = true; save();
  if (!GAMES.action || !STANDALONE) return; /* l'artefact Claude ne peut pas joindre Google Forms */
  const body = new FormData(); body.set(GAMES.e.jeu, 'Summit'); body.set(GAMES.e.version, E.VERSION); body.set(GAMES.e.partie, JSON.stringify(gameRecord()));
  try { await fetch(GAMES.action, { method: 'POST', mode: 'no-cors', body }); } catch (e) { G.sentGame = false; save(); }
}
/* ---------- statistiques par personnage, liées au prénom (v1.13) ----------
   Relues dans la feuille des parties (partagée en lecture par lien) ; repli sur les statistiques de cet appareil. */
const GAMES_SHEET = '1K5BC_fHjiWC4q1ExDDlnEFrYOgXJYgs1A-LoT5k78N0';
/* v1.14 : un prénom est obligatoire (les statistiques y sont liées) */
function needName() { const el = $('#lname'), n = (el.value || '').trim();
  if (!n || nameKey(n) === 'toi') { toast('Entre ton prénom : tes statistiques y sont liées.'); el.focus(); el.classList.add('need'); return ''; }
  return n; }
const nameKey = n => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 18);
const ONLINE = { key: null, st: null, busy: false, err: false };
function csvCells(t) { const out = []; let cur = '', q = false; for (let i = 0; i < t.length; i++) { const c = t[i];
  if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
  else if (c === '"') q = true; else if (c === '\n') { out.push(cur); cur = ''; } else if (c !== '\r' && c !== ',') cur += c; }
  if (cur) out.push(cur); return out; }
function statsFromGames(games, key) {
  const st = { done: [], h: {} };
  for (const g of games) {
    const i = g.players.findIndex(q => q.hum && q.k === key); if (i < 0) continue; const p = g.players[i];
    const k3 = q => [q.pos, q.camp, q.gold], better = q => { const a = k3(q), b = k3(p); for (let j = 0; j < 3; j++) if (a[j] !== b[j]) return a[j] > b[j]; return false; };
    const W = g.win || [], rk = W.includes(i) ? 1 : 1 + g.players.filter((q, j) => q !== p && (W.includes(j) || better(q))).length; /* un gagnant passe toujours devant */
    addGame(st.h[p.h] = st.h[p.h] || { n: 0, w: 0, best: 9, pos: 0 }, rk, p.pos); /* parties dans l'ordre de la feuille (chronologique) */
  }
  return st;
}
async function fetchStats(name) {
  const key = nameKey(name); if (!key || !STANDALONE) return;
  if (ONLINE.key === key && (ONLINE.st || ONLINE.busy)) return;
  Object.assign(ONLINE, { key, st: null, busy: true, err: false });
  const tq = `select D where B = 'Summit' and D contains '"k":"${key.replace(/['"\\]/g, '')}"'`;
  try {
    const r = await fetch(`https://docs.google.com/spreadsheets/d/${GAMES_SHEET}/gviz/tq?tqx=out:csv&tq=${encodeURIComponent(tq)}`);
    if (!r.ok) throw new Error(r.status);
    const games = csvCells(await r.text()).map(c => { try { return JSON.parse(c); } catch (e) { return null; } }).filter(g => g && g.players);
    if (ONLINE.key === key) { ONLINE.st = statsFromGames(games, key); ONLINE.busy = false; }
  } catch (e) { if (ONLINE.key === key) { ONLINE.busy = false; ONLINE.err = true; } }
  refreshStats();
}
/* ne redessine que le tableau (redessiner tout l'accueil ferait perdre un clic sur « Jouer ») */
function refreshStats() { const el = document.getElementById('statsbox'); if (el && !G) el.innerHTML = statsHtml(); }
/* ---------- statistiques par personnage (sur cet appareil) ---------- */
const STATS_KEY = 'summit-stats';
/* v1.18 : série de victoires (cur = en cours, ser = record) et taux de victoire */
function addGame(h, rk, pos) { h.n++; if (rk === 1) { h.w++; h.cur = (h.cur || 0) + 1; h.ser = Math.max(h.ser || 0, h.cur); } else h.cur = 0; h.best = Math.min(h.best, rk); h.pos = Math.max(h.pos, pos); }
function loadStats() { try { return JSON.parse(localStorage.getItem(STATS_KEY)) || { done: [], h: {} }; } catch (e) { return { done: [], h: {} }; } }
function myRank(p) { const key = q => [q.pos, q.camp, q.gold]; const better = q => { const a = key(q), b = key(p); for (let k = 0; k < 3; k++) if (a[k] !== b[k]) return a[k] > b[k]; return false; }; return G.winners.includes(p.id) ? 1 : 1 + G.players.filter(q => q !== p && better(q)).length; }
function recordStats() {
  const p = me(); if (!G || !G.over || !p || !G.gid) return;
  const st = loadStats(); if (st.done.includes(G.gid)) return;
  addGame(st.h[p.hero] = st.h[p.hero] || { n: 0, w: 0, best: 9, pos: 0 }, myRank(p), p.pos);
  st.done = st.done.concat(G.gid).slice(-60);
  try { localStorage.setItem(STATS_KEY, JSON.stringify(st)); } catch (e) {}
}
function statsHtml() {
  const nm = myName(), key = nameKey(nm); if (key && ONLINE.key !== key) fetchStats(nm);
  const on = ONLINE.key === key && ONLINE.st && Object.keys(ONLINE.st.h).length ? ONLINE.st : null;
  const st = on || loadStats();
  const note = on ? `Liées au prénom « ${esc(nm)} », sur tous les navigateurs (parties terminées et envoyées depuis la v1.13).`
    : ONLINE.key === key && ONLINE.busy ? 'Recherche de tes parties en ligne…' : 'Comptées sur cet appareil, en solo et en ligne, à partir de la v1.8.' + (key && ONLINE.err ? ' (Statistiques en ligne indisponibles pour le moment.)' : '');
  if (!Object.keys(st.h).length) return key && ONLINE.busy ? `<section class="panel stats"><p class="sub">${note}</p></section>` : '';
  return `<section class="panel stats"><h2>Tes statistiques par personnage</h2><table><thead><tr><th>Personnage</th><th>Parties</th><th>Victoires</th><th>Taux</th><th>Série</th><th>Meilleure place</th></tr></thead><tbody>${E.HERO_IDS.map(k => { const h = st.h[k];
    return `<tr class="${h && h.w ? 'won' : ''}"><td><b>${E.HEROES[k].name}</b></td>${h ? `<td>${h.n}</td><td>${h.w ? `🏆 ${h.w}` : '0'}</td><td>${Math.round(100 * h.w / h.n)} %</td><td>${h.cur || 0}${(h.ser || 0) > (h.cur || 0) ? ` <span class="sub">(record ${h.ser})</span>` : ''}</td><td>${h.best === 1 ? '1<sup>re</sup>' : h.best + '<sup>e</sup>'}</td>` : '<td colspan="5" class="sub">pas encore joué</td>'}</tr>`; }).join('')}</tbody></table><p class="sub">${note}</p></section>`;
}
function changed() { recordRound(); save(); scheduleBots(); broadcast(); render(); if (G && G.over) sendGame(); }
function scheduleBots() {
  if (!G || G.over || NET.mode === 'guest' || botTimer || SEQ.busy) return;
  if (G.phase !== 'plan' || !G.players.some(p => !p.human && !p.ready)) return;
  const my = gen;
  botTimer = setTimeout(() => { botTimer = null; if (my !== gen || !G || G.over) return; E.runBots(G); G.seq = (G.seq || 0) + 1; markUndo(); changed(); }, 600);
}
function send(a, x) {
  if (NET.mode === 'guest') { if (!NET.host || !NET.host.open) { toast('Connexion perdue avec l’hôte.'); return false; } NET.host.send({ t: 'intent', a, x: x || null }); return true; }
  const err = runIntent(NET.myPid, a, x); if (err) { toast(err); render(); return false; } return true;
}
function newSolo(nBots, hero, name) {
  gen++; NET.mode = 'solo'; NET.myPid = 0;
  const specs = [{ name: cleanName(name || 'Toi'), human: true, hero }];
  for (let i = 0; i < nBots; i++) specs.push({ name: BOTN[i], human: false, style: 'mvp' }); /* v1.19 : bots MVP */
  G = E.newState(specs, (Math.random() * 2 ** 32) >>> 0); G.gid = Math.random().toString(36).slice(2, 10);
  ui = { sel: null, sheet: null, revealSeen: 0, assist: [] }; for (const k in UNDO) delete UNDO[k]; SEQ.played = 0; changed(); dealAnim();
}

/* ---------- réseau (PeerJS, comme Roll 50) ---------- */
const PEER_URL = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
const INVITE = ((location.hash.match(/j([A-Z0-9]{5})/i) || [])[1] || '').toUpperCase();
const inviteLink = code => /^https?:$/.test(location.protocol) ? location.origin + location.pathname + '#j' + code : '';
const TEST_BC = /bctest/.test(location.hash);
function loadPeer() { if (window.Peer) return Promise.resolve(window.Peer); return new Promise((res, rej) => { const s = document.createElement('script'); s.src = PEER_URL; s.onload = () => window.Peer ? res(window.Peer) : rej(); s.onerror = rej; document.head.appendChild(s); }); }
function mkConnBC(bc, mine, other) { const h = { data: [], open: [], close: [] }; return { peer: other, open: true, send(d) { bc.postMessage({ k: 'data', from: mine, to: other, d }); }, on(ev, f) { (h[ev] = h[ev] || []).push(f); }, _h: h, close() {} }; }
async function transportHost(code, onConn, onReady, onFail) {
  if (TEST_BC) { const bc = new BroadcastChannel('summit-' + code), conns = {}; bc.onmessage = e => { const m = e.data; if (m.to !== 'host') return;
      if (m.k === 'hello') { const c = mkConnBC(bc, 'host', m.from); conns[m.from] = c; onConn(c); bc.postMessage({ k: 'welcome', from: 'host', to: m.from }); }
      else if (m.k === 'data' && conns[m.from]) conns[m.from]._h.data.forEach(f => f(m.d)); }; onReady(); return { destroy() { bc.close(); } }; }
  let Peer; try { Peer = await loadPeer(); } catch (e) { onFail('La connexion n’a pas pu se charger. Vérifie ta connexion internet.'); return null; }
  const peer = new Peer('summit-' + code.toLowerCase(), { debug: 0 });
  peer.on('open', () => onReady()); peer.on('connection', c => onConn(c));
  peer.on('error', e => onFail(e && e.type === 'unavailable-id' ? 'Ce code est déjà pris, recrée la partie.' : 'Connexion au serveur impossible (' + (e && e.type || 'erreur') + ').'));
  return peer;
}
async function transportJoin(code, onOpen, onData, onClose, onFail) {
  if (TEST_BC) { const id = 'g' + Math.random().toString(36).slice(2, 8), bc = new BroadcastChannel('summit-' + code), c = mkConnBC(bc, id, 'host');
    bc.onmessage = e => { const m = e.data; if (m.to !== id) return; if (m.k === 'welcome') onOpen(c); else if (m.k === 'data') onData(m.d); };
    bc.postMessage({ k: 'hello', from: id, to: 'host' }); return { destroy() { bc.close(); } }; }
  let Peer; try { Peer = await loadPeer(); } catch (e) { onFail('La connexion n’a pas pu se charger. Vérifie ta connexion internet.'); return null; }
  const peer = new Peer({ debug: 0 });
  peer.on('error', e => onFail(e && e.type === 'peer-unavailable' ? 'Aucune partie avec ce code.' : 'Connexion impossible (' + (e && e.type || 'erreur') + ').'));
  peer.on('open', () => { const c = peer.connect('summit-' + code.toLowerCase(), { reliable: true, serialization: 'json' }); c.on('open', () => onOpen(c)); c.on('data', onData); c.on('close', onClose); c.on('error', onClose); });
  return peer;
}
let TOKEN = null;
function myToken() { if (TOKEN) return TOKEN; try { TOKEN = sessionStorage.getItem('summit-token'); if (!TOKEN) { TOKEN = Math.random().toString(36).slice(2, 12); sessionStorage.setItem('summit-token', TOKEN); } } catch (e) { TOKEN = Math.random().toString(36).slice(2, 12); } return TOKEN; }
function newCode() { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 5; i++) s += A[Math.floor(Math.random() * A.length)]; return s; }
async function hostGame(name, hero) {
  gen++; G = null; NET.mode = 'host'; NET.myPid = 0; NET.code = newCode(); NET.conns = {}; NET.err = ''; NET.status = 'Ouverture…';
  NET.lobby = [{ name: cleanName(name), token: myToken(), host: true, online: true, hero }]; render();
  NET.peer = await transportHost(NET.code, onHostConn, () => { NET.status = 'ready'; render(); }, m => { NET.err = m; render(); });
}
function onHostConn(c) {
  c.on('data', m => hostMsg(c, m));
  c.on('close', () => { for (const k of Object.keys(NET.conns)) if (NET.conns[k] === c) { delete NET.conns[k]; const L = NET.lobby.find(l => l.token === k); if (L) L.online = false; } broadcastLobby(); render(); });
}
function hostMsg(c, m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'hello') {
    const token = String(m.token || '').slice(0, 20); let L = NET.lobby.find(l => l.token === token);
    if (!L) { if (G) { c.send({ t: 'err', msg: 'La partie a déjà commencé.' }); return; } if (NET.lobby.length >= 4) { c.send({ t: 'err', msg: 'La partie est complète.' }); return; } L = { token }; NET.lobby.push(L); }
    L.name = cleanName(m.name); L.hero = E.HEROES[m.hero] ? m.hero : null; L.online = true; NET.conns[token] = c; c._token = token;
    if (G) c.send({ t: 'state', G, you: G.players.findIndex(p => p.token === token) });
    broadcastLobby(); render(); return;
  }
  if (m.t === 'intent' && G) { const pid = G.players.findIndex(p => p.token === c._token); if (pid < 0) return; const err = runIntent(pid, String(m.a), m.x); if (err) c.send({ t: 'err', msg: err }); }
}
function broadcastLobby() { for (const k of Object.keys(NET.conns)) try { NET.conns[k].send({ t: 'lobby', lobby: NET.lobby.map(l => ({ name: l.name, online: !!l.online, host: !!l.host, hero: l.hero })), bots: NET.bots, code: NET.code }); } catch (e) {} }
function broadcast() { if (NET.mode !== 'host' || !G) return; for (const k of Object.keys(NET.conns)) try { NET.conns[k].send({ t: 'state', G, you: G.players.findIndex(p => p.token === k) }); } catch (e) {} }
function hostStart() {
  const humans = NET.lobby.map(l => ({ name: l.name, human: true, token: l.token, hero: l.hero }));
  const bots = BOTN.slice(0, Math.max(0, Math.min(NET.bots, 4 - humans.length))).map(n => ({ name: n, human: false, style: 'mvp' }));
  if (humans.length + bots.length < 2) { toast('Il faut au moins deux joueurs : ajoute un bot ou attends tes co-auteurs.'); return; }
  gen++; G = E.newState(humans.concat(bots), (Math.random() * 2 ** 32) >>> 0); G.gid = Math.random().toString(36).slice(2, 10);
  G.players.forEach((p, i) => { if (humans[i]) p.token = humans[i].token; });
  ui.revealSeen = 0; for (const k in UNDO) delete UNDO[k]; SEQ.played = 0; changed(); dealAnim();
}
function replaceByBot(pid) {
  if (NET.mode !== 'host' || !G) return; const p = G.players[pid]; if (!p || !p.human || pid === NET.myPid) return;
  p.human = false; p.style = 'mvp'; delete p.token; p.ready = false;
  G.log.unshift({ r: G.round, pid: null, text: p.name + ' est remplacé par un bot.', cls: '' });
  if (G.wait && G.wait[pid]) { if (G.phase === 'assist') E.chooseAssist(G, pid, G.wait[pid].opts.slice(0, G.wait[pid].n)); else if (G.phase === 'junko') E.junkoRescue(G, pid, null); else if (G.phase === 'junkodie') E.junkoDie(G, pid, null); }
  changed();
}
async function joinGame(name, code, hero) {
  gen++; G = null; NET.mode = 'guest'; NET.code = code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); NET.err = ''; NET.status = 'Connexion…'; NET.lobby = []; render();
  NET.peer = await transportJoin(NET.code, c => { NET.host = c; NET.status = 'ok'; c.send({ t: 'hello', name: cleanName(name), token: myToken(), hero }); render(); },
    m => guestMsg(m), () => { NET.status = 'lost'; render(); toast('Connexion perdue avec l’hôte.'); }, m => { NET.err = m; render(); });
}
function guestMsg(m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'lobby') { NET.lobby = m.lobby || []; NET.bots = m.bots | 0; render(); }
  else if (m.t === 'state') { const first = !G; G = m.G; NET.myPid = m.you | 0; if (first || SEQ.played == null) SEQ.played = G.last ? G.last.round : 0; render(); }
  else if (m.t === 'err') { toast(String(m.msg || 'Coup refusé.')); render(); }
}

/* ---------- dessin des tuiles ---------- */
const S3 = Math.sqrt(3) / 2;
function triPts(i, s, x0) { const x = x0 + i * s / 2, h = s * S3; return i % 2 === 0 ? [[x, h], [x + s / 2, 0], [x + s, h]] : [[x, 0], [x + s / 2, h], [x + s, 0]]; }
/* bande colorée le long d'un côté : trapèze vers le centre */
function band(a, b, c, col, k, txt, fs) {
  const g = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];
  const lerp = (p, t) => [p[0] + (g[0] - p[0]) * t, p[1] + (g[1] - p[1]) * t];
  const a2 = lerp(a, k), b2 = lerp(b, k);
  let s = `<polygon points="${[a, b, b2, a2].map(p => p.map(n => n.toFixed(1)).join(',')).join(' ')}" fill="${COL[col]}" stroke="#0003" stroke-width=".6"><title>${esc(skTip(col))}</title></polygon>`;
  if (txt && ABR[col]) { const m = [(a[0] + b[0] + a2[0] + b2[0]) / 4, (a[1] + b[1] + a2[1] + b2[1]) / 4]; let ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
    s += `<text x="${m[0].toFixed(1)}" y="${m[1].toFixed(1)}" transform="rotate(${ang.toFixed(0)} ${m[0].toFixed(1)} ${m[1].toFixed(1)})" class="bt" font-size="${fs}" fill="${col === 'sh' || col === 'w' ? '#0a3940' : '#fff'}">${ABR[col]}</text>`; }
  return s;
}
/* tuile id à la position i (parité) avec rotation r, dans une bande commençant à x0 */
function tileSvg(id, i, r, s, x0, opts) {
  opts = opts || {};
  const t = opts.hl != null ? (ht => ({ v: ht.v, k: 'H', e: ht.e, hero: id.slice(2) }))(E.HEROES[id.slice(2)].tiles[opts.hl]) : E.tile(G, id), [L, R, F] = E.sides(t.e, i, r), P = triPts(i, s, x0);
  /* côtés : up : gauche=P0-P1, droit=P1-P2, libre=P2-P0 ; down : gauche=P0-P1, droit=P1-P2, libre=P2-P0 */
  const g = [(P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3];
  const k = 0.3, fs = Math.max(9, s * 0.11), txt = s >= 92;
  let out = `<g class="tile${opts.sel ? ' sel' : ''}${opts.lost ? ' lost' : ''}" data-cx="${g[0].toFixed(1)}" data-cy="${g[1].toFixed(1)}" ${opts.attr || ''}>`;
  out += `<polygon points="${P.map(p => p.join(',')).join(' ')}" fill="${t.k === 'H' ? '#fff6dc' : '#eef3f6'}" stroke="${t.k === 'H' ? '#c99a2e' : '#33414a'}" stroke-width="${t.k === 'H' ? 2.4 : 1.2}"/>`;
  out += band(P[0], P[1], P[2], L, k, txt, fs) + band(P[1], P[2], P[0], R, k, txt, fs) + band(P[2], P[0], P[1], F, k, txt, fs);
  const col = t.k === 'S' ? '#c8102e' : t.k === 'H' ? '#8a5a00' : '#14202a';
  out += `<text x="${g[0].toFixed(1)}" y="${(g[1] + s * 0.06).toFixed(1)}" class="tv" font-size="${(s * 0.24).toFixed(1)}" fill="${col}">${t.v}</text>`;
  if (t.k === 'H') out += `<text x="${g[0].toFixed(1)}" y="${(g[1] + (i % 2 ? -s * 0.13 : s * 0.15)).toFixed(1)}" class="bt" font-size="${fs}" fill="#8a5a00">${esc(E.HEROES[t.hero].name.toUpperCase())}</text>`;
  if (opts.sel) out += `<polygon points="${P.map(p => p.join(',')).join(' ')}" fill="none" stroke="#ffd166" stroke-width="4"/>`;
  if (opts.lost) out += `<line x1="${P[0][0]}" y1="${P[0][1]}" x2="${P[2][0]}" y2="${P[2][1]}" stroke="#c8102e" stroke-width="4"/>`;
  return out + '</g>';
}
const DEFS = `<defs><linearGradient id="poly" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#8e44ad"/><stop offset=".2" stop-color="#1e6fd9"/><stop offset=".4" stop-color="#4cc9d9"/><stop offset=".6" stop-color="#8d979d"/><stop offset=".8" stop-color="#f26b1d"/><stop offset="1" stop-color="#3d1f86"/></linearGradient></defs>`;
/* une cordée complète, avec marqueurs de connexion */
function cordSvg(p, cord, s, opts) {
  opts = opts || {};
  const n = Math.max(cord.length, opts.slots || 0), w = (n + 1) * s / 2 + 8, h = s * S3 + 8;
  let out = `<svg class="cordsvg" data-s="${s}" viewBox="-4 -4 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Cordée">${DEFS}`;
  for (let i = 0; i < n; i++) { if (cord[i]) continue; const P = triPts(i, s, 0); const locked = opts.locked && i >= opts.locked;
    out += `<polygon class="slot${locked ? ' lk' : ''}" points="${P.map(q => q.join(',')).join(' ')}" ${opts.slotAttr ? opts.slotAttr(i) : ''}/>`; }
  cord.forEach((c, i) => { if (!c) return; out += tileSvg(c.t, i, c.r, s, 0, { sel: opts.sel === i, lost: opts.lost && opts.lost.includes(c.t), attr: opts.tileAttr ? opts.tileAttr(i) : '' }); });
  const L = opts.links || E.links(G, p, cord, opts.choice);
  for (const l of L) {
    let x, y;
    if (l.a < 0) { const P = triPts(l.b, s, 0); x = (P[0][0] + P[1][0]) / 2 - 6; y = (P[0][1] + P[1][1]) / 2; }
    else if (!cord[l.b]) { const P = triPts(l.a, s, 0); x = (P[1][0] + P[2][0]) / 2 + 6; y = (P[1][1] + P[2][1]) / 2; }
    else { const P = triPts(l.b, s, 0); x = (P[0][0] + P[1][0]) / 2; y = (P[0][1] + P[1][1]) / 2; }
    const r = Math.max(7, s * 0.1);
    if (l.col) out += `<g class="lk" data-lk="${L.indexOf(l)}" ${opts.linkAttr && l.need ? opts.linkAttr(l) : ''}><title>${esc('Activée — ' + skTip(l.col))}</title><circle cx="${x}" cy="${y}" r="${r}" fill="${COL[l.col]}" stroke="#fff" stroke-width="2.5"/><text x="${x}" y="${y + r * .38}" class="bt" font-size="${r * 1.05}" fill="${l.col === 'sh' ? '#0a3940' : '#fff'}">${ABR[l.col]}</text></g>`;
    else if (l.need) out += `<g ${opts.linkAttr ? opts.linkAttr(l) : ''} class="need"><title>Connexion polyvalente : touche pour choisir la couleur</title><circle cx="${x}" cy="${y}" r="${r * 1.15}" fill="url(#poly)" stroke="#fff" stroke-width="2.5"/><text x="${x}" y="${y + r * .4}" class="bt" font-size="${r * 1.1}" fill="#fff">?</text></g>`;
  }
  /* Sami : son Polyvalent de début de cordée reste toujours visible (retour de Renaud, v1.9) */
  if (p && (p.hero === 'sami' || p.hero === 'sami2') && !L.some(l => l.a < 0 && (l.col || l.need))) {
    const f = Math.max(0, cord.findIndex(Boolean)), P = triPts(f, s, 0), r = Math.max(7, s * 0.1);
    const x = (P[0][0] + P[1][0]) / 2 - 6, y = (P[0][1] + P[1][1]) / 2;
    out += `<g class="samipo"><title>Polyvalent de Sami : début de la cordée (vaut n’importe quelle couleur)</title><circle cx="${x}" cy="${y}" r="${r * 0.9}" fill="url(#poly)" stroke="#fff" stroke-width="2" opacity=".85"/><text x="${x}" y="${y + r * .35}" class="bt" font-size="${r * 0.9}" fill="#fff">P</text></g>`;
  }
  return out + '</svg>';
}
/* une tuile seule ; par = 1 pour la dessiner pointe en bas (comme aux positions impaires de la cordée) */
function handTile(id, s, attr, sel, r, par) { par = par || 0; const w = s + 6, h = s * S3 + 6; return `<svg viewBox="-3 -3 ${w} ${h}" width="${w}" height="${h}" class="htile" ${attr || ''}>${DEFS}${tileSvg(id, par, r || 0, s, -par * s / 2, { sel })}</svg>`; }
/* animation de rotation : la tuile part de son ancienne orientation et tourne de 120° */
function spin(g, from) { if (!g || !g.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return; g.style.transformOrigin = `${g.dataset.cx}px ${g.dataset.cy}px`; g.animate([{ transform: `rotate(${from}deg)` }, { transform: 'rotate(0deg)' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' }); }
function runAnim() { const a = ui.anim; if (!a) return; ui.anim = null; spin(document.querySelector(a.sel || `#cordbox g.tile[data-i="${a.i}"]`), a.from); }
/* sens : +1 horaire (touche E), -1 antihoraire (touche A) */
const turnR = (r, dir) => (r + (dir > 0 ? 2 : 1)) % 3;
/* orientation d'une tuile en main : par 0 = pointe en haut, 1 = pointe en bas ; r = rotation */
function hOri(t) { ui.hOri = ui.hOri || {}; return ui.hOri[String(t)] || { par: 0, r: 0 }; }
function setHOri(t, o) { ui.hOri = ui.hOri || {}; ui.hOri[String(t)] = { par: o.par, r: o.r }; }

/* ---------- montagne ---------- */
const ZC = ['#d63b2f', '#2f80d6', '#1b1b1b', '#7b3fc4'];
const MNT = { pts: null };
function mountainSvg() {
  const nar = window.innerWidth < 640, W = nar ? 560 : 900, H = nar ? 300 : 250, pts = [];
  for (let k = 0; k <= 45; k++) { const t = k / 45; const x = 26 + t * (W - 90); const y = H - 34 - t * (H - 96) - Math.sin(k * 1.7) * 9 * (1 - t * .3) - (k === 45 ? 10 : 0); pts.push([x, y]); }
  MNT.pts = pts; const f = p => p.map(n => n.toFixed(1)).join(','), ridge = pts.map(f).join(' ');
  const snow = pts.slice(24).map(f).join(' ') + ' ' + pts.slice(24).reverse().map((p, j) => f([p[0] + 6, p[1] + 18 + (j % 3) * 7])).join(' ');
  let s = `<svg viewBox="0 0 ${W} ${H}" class="mnt" role="img" aria-label="La montagne Eiger, cases 0 à 45">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--sky1)"/><stop offset="1" stop-color="var(--sky2)"/></linearGradient>
  <linearGradient id="rock" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5d6b76"/><stop offset="1" stop-color="#2c363e"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  <polygon points="0,${H} 0,${H - 70} ${W * .13},${H - 120} ${W * .26},${H - 80} ${W * .42},${H - 150} ${W * .58},${H - 100} ${W * .71},${H - 170} ${W * .84},${H - 120} ${W},${H - 160} ${W},${H}" fill="var(--far)"/>
  <polygon points="0,${H} ${ridge} ${W},${pts[45][1] + 70} ${W},${H}" fill="url(#rock)"/>
  <polygon points="${snow}" fill="#f4f8fb" opacity=".95"/>
  <polyline points="${ridge}" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 5" opacity=".75"/>`;
  E.ZONES.forEach((z, k) => { const [x, y] = pts[z]; const d = G && G.phase !== 'plan' && G.dice && G.dice[k] != null ? G.dice[k] : (G && G.last && G.last.dice[k] != null ? G.last.dice[k] : '?');
    s += `<line x1="${x}" y1="${y + 6}" x2="${x}" y2="${H}" stroke="${ZC[k]}" stroke-width="2" stroke-dasharray="4 4" opacity=".85"/><rect x="${x - 11}" y="${y + 18}" width="22" height="22" rx="5" fill="${ZC[k]}" stroke="#fff" stroke-width="1.5"/><text x="${x}" y="${y + 34}" class="bt" font-size="14" fill="#fff">${d}</text>`; });
  for (let k = 0; k < 45; k += 5) { const [x, y] = pts[k]; s += `<text x="${x}" y="${y - 12}" class="bt" font-size="${nar ? 15 : 13}" fill="var(--mtxt)">${k}</text>`; }
  s += `<text x="${pts[45][0] + 12}" y="${pts[45][1] + 4}" class="bt" font-size="${nar ? 16 : 14}" fill="var(--mtxt)" text-anchor="start">45</text>`;
  if (G) G.players.forEach((p, i) => {
    const [cx, cy] = pts[p.camp], ox = i * 5 - 8; s += `<g><line x1="${cx + ox}" y1="${cy}" x2="${cx + ox}" y2="${cy - 24}" stroke="#fff" stroke-width="1.5"/><polygon points="${cx + ox},${cy - 24} ${cx + ox + 13},${cy - 20} ${cx + ox},${cy - 16}" fill="${PC[i]}" stroke="#fff" stroke-width=".8"/></g>`;
    const pos = G.phase === 'plan' && G.last ? G.last.P[p.id].pos : p.pos; const [x, y] = pts[pos];
    s += `<g class="pawn" data-pid="${i}"><circle cx="${x}" cy="${y - 4 - i * 17}" r="${nar ? 10 : 9}" fill="${PC[i]}" stroke="#fff" stroke-width="2"/><text x="${x}" y="${y + 1 - i * 17}" class="bt" font-size="12" fill="#fff">${esc(p.name[0])}</text></g>`;
  });
  return s + '</svg>';
}
/* ---------- rendu ---------- */
function shell() {
  document.getElementById('app').innerHTML = `
  <header class="top"><div class="logo"><svg viewBox="0 0 40 32" aria-hidden="true"><path d="M2 30 15 6l6 10 5-6 12 20z" fill="currentColor"/><path d="m15 6-4 8 4-2 2 3z" fill="#fff"/></svg><b>SUMMIT</b></div>
  <div class="tb" id="tb"></div></header>
  <section id="mnt" class="mwrap"></section>
  <main class="wrap"><div id="main"></div><div id="players"></div>
  <div class="grid2"><div id="logbox"></div><div id="side"></div></div></main>
  <aside id="dock" hidden></aside><aside id="drawer" hidden></aside>
  <div id="sheet" hidden></div><div id="toast" class="toast" hidden role="status"></div>`;
}
/* volet gauche : ton héros et ses pouvoirs en permanence ; un clic ouvre le plateau complet par-dessus, un autre le referme */
function renderDock() {
  const dock = $('#dock'), dr = $('#drawer'), p = me();
  document.body.classList.toggle('hasdock', !!(G && p));
  if (!G || !p) { dock.hidden = true; dr.hidden = true; ui.drawer = null; return; }
  const h = E.HEROES[p.hero], open = ui.drawer === p.id;
  const pw = w => `<div class="dpw ${p.power === w ? 'on' : p.power ? 'off' : p.can[w] ? 'can' : ''}" title="Condition : ${esc(h[w + 'c'])}"><b>${w}</b>${esc(h[w])}</div>`;
  const need = E.harnNeed(p);
  dock.hidden = false;
  /* .dstat : tous les statuts, affichés en permanence quand l'écran est assez large (sinon dans le plateau ouvert) */
  dock.innerHTML = `<button class="dk${open ? ' open' : ''}" data-a="drawer" data-i="${p.id}" aria-expanded="${open}" style="--pc:${PC[p.id]}" title="${open ? 'Fermer' : 'Ouvrir'} le plateau détaillé">
    <span class="dh"><b>${esc(h.name)}</b><span class="dgold">${p.gold}<small> or</small></span></span>
    <span class="dpws">${pw('A')}${pw('B')}</span>
    <span class="dstat">
      <span class="drow"><small>Héros</small><span>niveau <b>${p.lvl + 1}</b>/8 · valeur ${h.tiles[p.lvl].v} <span class="lnk" data-a="herotiles" role="button" tabindex="0">prochaines tuiles ▸</span></span></span>
      <span class="drow"><small>Expérience</small><span class="pips">${[0, 1].map(k => `<i class="${k < p.expN % 2 ? 'on' : ''}"></i>`).join('')}<em>${p.expN % 2}/2 vers le niveau ${Math.min(8, p.lvl + 2)}</em></span></span>
      <span class="drow"><small>Recrues</small><span class="toks">${tokensHtml(p, true)}</span></span>
      <span class="drow"><small>Harnais</small><span class="harn mini">${harnHtml(p)}</span>${harnTrack(p)}<em>${p.slots < 8 ? `piste ${p.harn}/${need} → emplacement ${p.slots + 1}` : 'cordée au maximum'}</em></span>
      <span class="drow"><small>Camp de base</small><span>case <b>${p.camp}</b> · position ${p.pos}</span></span>
    </span>
    <span class="dmore">${open ? '◂ Fermer le plateau' : 'Plateau détaillé ▸'}</span></button>
    <button class="dk dcol" data-a="colors" title="Agrandir l’aide des couleurs"><span class="dh"><b>Couleurs</b><span>agrandir ⤢</span></span><span class="cgrid">${colorsHtml(false)}</span></button>`;
  const q = ui.drawer != null && G.players[ui.drawer];
  if (!q) { dr.hidden = true; dr.innerHTML = ''; ui.drawer = null; return; }
  dr.hidden = false;
  dr.innerHTML = `<button class="x" data-a="drawer" data-i="${q.id}" aria-label="Fermer">×</button>${boardHtml(q)}`;
}
function render() {
  $('#tb').innerHTML = `${G ? `<span class="pill">Manche ${G.round}</span>` : ''}<button class="ghost sm" data-a="rules">Règles</button><button class="ghost sm" data-a="feedback">Avis</button>${G ? `<button class="ghost sm" data-a="menu">Menu</button>` : ''}`;
  if (!SEQ.climbing) $('#mnt').innerHTML = mountainSvg();
  renderDock();
  if (!G) { $('#players').innerHTML = ''; $('#main').innerHTML = renderLobby(); $('#logbox').innerHTML = ''; $('#side').innerHTML = renderClaude(); renderSheet(); return; }
  $('#players').innerHTML = renderPlayers();
  $('#main').innerHTML = renderMain();
  $('#logbox').innerHTML = `<section class="panel"><h2>Journal</h2><ol class="log">${G.log.slice(0, 40).map(l => `<li class="${l.cls}">${l.pid != null ? `<i style="background:${PC[l.pid]}"></i>` : ''}${esc(l.text)}</li>`).join('')}</ol></section>`;
  $('#side').innerHTML = renderClaude();
  renderSheet(); runAnim(); maybeReveal();
}
function renderLobby() {
  const nm = esc(myName());
  const heroSel = `<label>Héros<select id="lhero"><option value="">Au hasard</option>${E.HERO_IDS.map(h => `<option value="${h}">${E.HEROES[h].name} — ${E.HEROES[h].title}</option>`).join('')}</select></label>`;
  if (NET.mode === 'host') {
    return `<section class="panel"><h2>Partie en ligne</h2>${NET.err ? `<p class="err">${esc(NET.err)}</p>` : NET.status !== 'ready' ? '<p>Ouverture de la partie…</p>' : `
      <p>Code : <b class="code">${NET.code}</b></p>${inviteLink(NET.code) ? `<p class="sub">Lien à envoyer : <span class="mono">${esc(inviteLink(NET.code))}</span> <button class="ghost sm" data-a="copylink">Copier</button></p>` : ''}
      <ul class="lob">${NET.lobby.map(l => `<li>${esc(l.name)} ${l.host ? '(hôte)' : ''} · ${l.hero ? E.HEROES[l.hero].name : 'héros au hasard'} ${l.online ? '' : '· hors ligne'}</li>`).join('')}</ul>
      <label>Bots en plus<select id="nbots">${[0, 1, 2, 3].map(n => `<option ${n === NET.bots ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <div class="row"><button class="btn" data-a="hoststart">Lancer la partie</button><button class="ghost" data-a="leave">Annuler</button></div>`}</section>`;
  }
  if (NET.mode === 'guest') return `<section class="panel"><h2>Partie ${esc(NET.code)}</h2>${NET.err ? `<p class="err">${esc(NET.err)}</p>` : NET.status === 'ok' ? `<p>Connecté. En attente du lancement par l’hôte.</p><ul class="lob">${NET.lobby.map(l => `<li>${esc(l.name)} · ${l.hero ? E.HEROES[l.hero].name : 'héros au hasard'}</li>`).join('')}</ul><p class="sub">Bots : ${NET.bots}</p>` : '<p>Connexion…</p>'}<button class="ghost" data-a="leave">Quitter</button></section>`;
  const saved = loadSaved();
  return `<section class="panel hero-in"><h1>Grimpez l’Eiger avant les autres</h1>
    <p class="sub">2 à 4 joueurs · formez votre cordée de triangles, connectez les couleurs, gare aux avalanches.</p>
    <div class="form"><label>Ton prénom<input id="lname" maxlength="18" value="${nm}" placeholder="Ex. Renaud"></label>${heroSel}</div>
    <div class="cards3">
      <div class="opt"><h3>Solo contre des bots</h3><label>Nombre de bots<select id="lbots"><option>1</option><option selected>2</option><option>3</option></select></label><button class="btn" data-a="solo">Jouer</button>${saved ? `<button class="ghost" data-a="resume">Reprendre la partie (manche ${saved.round})</button>` : ''}</div>
      <div class="opt"><h3>Créer une partie en ligne</h3><p class="sub">Tes co-auteurs rejoignent avec un code. Les places vides peuvent être des bots.</p>${STANDALONE ? '<button class="btn" data-a="host">Créer</button>' : `<p class="sub">Le jeu en ligne marche depuis la page publique : <a href="${ONLINE_URL}" target="_blank" rel="noopener">${ONLINE_URL.replace('https://', '')}</a></p>`}</div>
      <div class="opt"><h3>Rejoindre</h3>${STANDALONE ? `<label>Code<input id="lcode" maxlength="5" value="${esc(INVITE)}" placeholder="ABCDE"></label><button class="btn" data-a="join">Rejoindre</button>` : `<p class="sub">Depuis la page publique, avec le code de l’hôte.</p>`}</div>
    </div></section><div id="statsbox">${statsHtml()}</div>`;
}
function renderPlayers() {
  return `<div class="plist">${G.players.map((p, i) => {
    const h = E.HEROES[p.hero], st = G.phase === 'plan' ? (p.ready ? 'Prêt' : p.human ? 'Prépare sa cordée…' : 'Réfléchit…') : G.wait && G.wait[p.id] ? 'Doit choisir…' : '';
    return `<div class="pc${i === NET.myPid ? ' mine' : ''}${ui.drawer === i ? ' viewing' : ''}" style="--pc:${PC[i]}" data-a="drawer" data-i="${i}" tabindex="0" role="button" title="Voir le plateau de ${esc(p.name)}"><div class="pn"><i></i><b>${esc(p.name)}</b><span>${h.name}</span><span class="eye">Plateau ▸</span></div>
      <div class="ps"><span title="Or">● ${p.gold} or</span><span title="Camp de base">⛺ ${p.camp}</span><span title="Emplacements de cordée">⛓ ${E.slotsOf(p)}</span><span title="Niveau du héros">★ ${p.lvl + 1}</span>${p.power ? `<span>Pouvoir ${p.power}</span>` : ''}</div>
      <div class="pst">${st}${NET.mode === 'host' && p.human && i !== NET.myPid && !(NET.conns[p.token] && NET.conns[p.token].open !== false) ? ` <button class="ghost xs" data-a="tobot" data-i="${i}">Remplacer par un bot</button>` : ''}</div></div>`;
  }).join('')}</div>`;
}
function lastPanel(open) {
  const R = G.last; if (!R) return '';
  const dice = R.dice.map((d, k) => d == null ? '' : `<span class="die" style="background:${ZC[k]}">${E.ZONES[k]}+ : ${d}</span>`).join('');
  return `<details class="panel last" ${open ? 'open' : ''}><summary><h2>Résultat de la manche ${R.round}</h2></summary>
    <div class="dice">${dice || '<span class="sub">Personne n’a atteint une zone d’avalanche.</span>'}</div>
    ${G.players.map((p, i) => { const rp = R.P[p.id]; return `<div class="res"><div class="rh"><i style="background:${PC[i]}"></i><b>${esc(p.name)}</b> · ${rp.rank}<sup>e</sup> à ${rp.pos} (camp ${rp.camp} + ${rp.sum})${rp.gold ? ` · +${rp.gold} or` : ''}</div>
      <div class="scroll">${cordSvg(p, rp.cord, 56, { links: rp.links, lost: rp.lost })}</div>
      <p class="sub">${rp.fx.length ? esc(rp.fx.join(' · ')) : 'Aucune activation.'}${rp.extra.length ? ' · ' + esc(rp.extra.join(' · ')) : ''}${rp.lost.length ? ` · <b class="red">${rp.lost.length} emporté${rp.lost.length > 1 ? 's' : ''} par l’avalanche</b>` : ''}</p></div>`; }).join('')}
  </details>`;
}
const FACE = { A: 'G', S: 'S', '-': '·' }, FACEN = { A: 'Grimpeur', S: 'Sherpa', '-': 'rien' };
function tokensHtml(p, mini) {
  const nx = p.tokens.findIndex(t => t.i < t.f.length - 1);
  const nA = p.tokens.filter(t => t.f[t.i] === 'A').length, nS = p.tokens.filter(t => t.f[t.i] === 'S').length;
  const toks = p.tokens.map((t, i) => `<span class="rtok${i === nx ? ' nx' : ''}" title="Recrue ${i + 1} : ${FACEN[t.f[t.i]]}${i === nx ? ' (la prochaine activation Recrues la tourne : ' + FACEN[t.f[t.i + 1]] + ')' : ''}">${t.f.map((f, k) => `<i class="rf ${f === '-' ? 'n' : f}${k === t.i ? ' cur' : ''}">${FACE[f]}</i>`).join('')}</span>`).join('');
  return `<span class="rsum"><b>${nA}</b> Grimpeur${nA > 1 ? 's' : ''} + <b class="rS">${nS}</b> Sherpa${nS > 1 ? 's' : ''} piochés à chaque manche</span><span class="rtoks${mini ? ' mini' : ''}">${toks}</span>`;
}
/* piste de harnais en cours : carré vert = position du pion, dernière case = emplacement débloqué */
function harnTrack(p) {
  if (p.slots >= 8) return '';
  const need = E.harnNeed(p); let o = '';
  for (let k = 1; k <= need; k++) o += `<span class="${k < p.harn ? 'done' : ''}${k === p.harn ? ' here' : ''}${k === need ? ' goal' : ''}" title="${k === p.harn ? 'Ton pion est ici' : k === need ? 'Débloque l’emplacement ' + (p.slots + 1) : 'Case ' + k}">${k === need ? '🔓' : k}</span>`;
  return `<span class="htrack">${o}</span>`;
}
function harnHtml(p) {
  return [1, 2, 3, 4, 5, 6, 7, 8].map(k => `<span class="${k <= p.slots ? 'open' : 'lock'}${k === p.slots + 1 ? ' next' : ''}" title="${k === p.slots ? 'Tu es ici : ' + k + ' emplacements de cordée' : k === p.slots + 1 ? 'Prochain emplacement' : 'Emplacement ' + k}">${k}</span>`).join('');
}
function boardHtml(p) {
  const h = E.HEROES[p.hero], ht = h.tiles[p.lvl];
  const need = E.harnNeed(p);
  const mine = p === me();
  const pw = w => `<div class="pw ${p.power === w ? 'on' : p.power ? 'off' : p.can[w] ? 'can' : ''}"><b>${w}</b> <span>${esc(h[w])}</span><small>Condition : ${esc(h[w + 'c'])}</small>${mine && !p.power && p.can[w] ? `<button class="btn sm" data-a="power" data-w="${w}">Choisir ${w}</button>` : ''}</div>`;
  return `<section class="panel board"><div class="bh"><div><h2>${mine ? '' : esc(p.name) + ' · '}${h.name} <span class="sub">${h.title}</span></h2><p class="sub">${esc(h.base)}</p></div><div class="gold">${p.gold}<small>or</small></div></div>
    <div class="pws">${pw('A')}${pw('B')}</div>
    <div class="tracks">
      <div><h3>Recrues</h3><div class="toks">${tokensHtml(p)}</div></div>
      <div><h3>Héros</h3><p>Niveau ${p.lvl + 1}/8 · valeur ${ht.v} · expérience ${p.expN % 2}/2</p><button class="ghost sm" data-a="herotiles" data-i="${p.id}">Voir les tuiles du héros</button></div>
      <div><h3>Harnais</h3><div class="harn">${harnHtml(p)}</div>${harnTrack(p)}<p class="sub">${p.slots < 8 ? `Piste : ${p.harn}/${need} pour ouvrir l’emplacement ${p.slots + 1}` : 'Cordée au maximum'}</p></div>
      <div><h3>Camp de base</h3><p>Case ${p.camp}</p></div>
    </div></section>`;
}
function renderMain() {
  const p = me(); if (!p) return '<section class="panel"><p>Tu es spectateur de cette partie.</p></section>';
  if (G.over) {
    recordStats(); const hs = loadStats().h[p.hero];
    const w = G.winners.map(i => G.players[i].name).join(' et ');
    return `<section class="panel win"><h1>${esc(w)} ${G.winners.length > 1 ? 'partagent la victoire' : 'atteint le sommet'} !</h1>
      <p>Classement final : ${G.players.slice().sort((a, b) => b.pos - a.pos || b.camp - a.camp || b.gold - a.gold).map(q => `${esc(q.name)} (${q.pos}, camp ${q.camp}, ${q.gold} or)`).join(' · ')}</p>
      ${hs ? `<p class="sub">Avec ${E.HEROES[p.hero].name} : ${hs.n} partie${hs.n > 1 ? 's' : ''}, ${hs.w} victoire${hs.w > 1 ? 's' : ''}${myRank(p) === 1 && hs.w === 1 ? ', ta première avec ce personnage !' : '.'}</p>` : ''}
      <div class="row">${NET.mode !== 'guest' ? '<button class="btn" data-a="again">Nouvelle partie</button>' : ''}<button class="ghost" data-a="feedback">Donner un avis</button></div></section>${lastPanel(true)}${boardHtml(p)}`;
  }
  if (G.phase === 'assist' || G.phase === 'junko' || G.phase === 'junkodie') {
    const w = G.wait && G.wait[p.id];
    if (!w) return `<section class="panel"><p>Résolution en cours : ${G.players.filter(q => G.wait && G.wait[q.id]).map(q => esc(q.name)).join(', ')} doit choisir…</p></section>${boardHtml(p)}`;
    if (w.kind === 'assist') {
      const cur = ui.assist.filter(c => w.opts.includes(c));
      return `<section class="panel act"><h2>Assistance</h2><p>Choisis ${w.n} couleur${w.n > 1 ? 's différentes' : ''} activée${w.n > 1 ? 's' : ''} ce tour par tes voisins, à copier.</p>
      <div class="chips">${w.opts.map(c => `<button class="chip${cur.includes(c) ? ' on' : ''}" style="--c:${COL[c]}" title="${esc(skTip(c))}" data-a="asel" data-c="${c}">${E.SKN[c]}</button>`).join('')}</div>
      <button class="btn" data-a="assistgo" ${cur.length === w.n ? '' : 'disabled'}>Valider</button></section>${boardHtml(p)}`;
    }
    if (w.kind === 'junkodie') {
      /* Junko B (v1.15) : choix AVANT le lancer ; chaque valeur montre qui serait emporté, et les cordées sont affichées */
      const who = h => (h.pid === p.id ? 'toi' : G.players[h.pid].name) + ' ' + (h.S ? 'Sherpa' : 'Grimpeur');
      const rows = G.dice.map((d, z) => d == null ? '' : `<div class="jdie"><span class="die" style="background:${ZC[z]}">${E.ZONES[z]}+</span> ${[...new Set(E.DICE[z])].map(v => { const h = E.dieHits(G, z, v).map(who); return `<button class="ghost sm" data-a="jdie" data-z="${z}" data-v="${v}" title="${esc(h.length ? 'Emporte : ' + h.join(', ') : 'N’emporte personne')}">${v}<small> · ${h.length ? esc(h.join(', ')) : 'personne'}</small></button>`; }).join(' ')}</div>`).join('');
      const cords = G.players.map(q => { const zs = E.ZONES.filter((z, k) => G.dice[k] != null && q.pos >= z);
        return `<div class="jcord"><p><b>${esc(q.id === p.id ? 'Ta cordée' : q.name)}</b> <span class="sub">· position ${q.pos} · ${zs.length ? 'touchée par les dés ' + zs.map(z => z + '+').join(', ') : 'hors des zones d’avalanche'}</span></p>${cordSvg(q, q.cord, 58, { slots: E.slotsOf(q) })}</div>`; }).join('');
      return `<section class="panel act"><h2>Junko (pouvoir B) : choisir la valeur d’un dé</h2><p class="sub">Avant le lancer, fixe la valeur d’un dé d’avalanche ; les autres seront lancés au hasard. Le dé désigne l’emplacement emporté (1 = le plus à gauche). Tu gagnes 1 or par Sherpa perdu ce tour, dans toutes les cordées.</p>${rows}
      <div class="row"><button class="ghost" data-a="jdiepass">Ne rien fixer : tout au hasard</button></div>
      <h3>Les cordées</h3><div class="jcords">${cords}</div></section>${boardHtml(p)}`;
    }
    const sel = ui.junko;
    return `<section class="panel act"><h2>Junko : secourir un alpiniste</h2><p>Dés : ${G.dice.map((d, k) => d == null ? '' : `<span class="die" style="background:${ZC[k]}">${E.ZONES[k]}+ : ${d}</span>`).join(' ')}</p>
      <p class="sub">Choisis un alpiniste emporté, dans n’importe quelle cordée : il rejoint ta main comme une recrue.</p>
      <div class="hand">${w.opts.map((o, k) => `<div class="resc${sel === k ? ' on' : ''}" data-a="jsel" data-k="${k}" tabindex="0" role="button">${handTile(o.t, 80, '', sel === k)}<small>${esc(G.players[o.pid].name)} · position ${o.i + 1} (dé ${E.ZONES[o.z]}+)</small></div>`).join('')}</div>
      <div class="row"><button class="btn" data-a="junkogo" ${sel != null ? '' : 'disabled'}>Secourir</button><button class="ghost" data-a="junkopass">Ne secourir personne</button></div></section>${boardHtml(p)}`;
  }
  /* préparation */
  const L = E.links(G, p), act = L.filter(l => l.col).map(l => l.col), sum = E.climbSum(G, p), pos = Math.min(E.SUMMIT, p.camp + sum);
  /* tuiles aussi grandes que la largeur le permet (toute la cordée visible sans défiler si possible) */
  const slots = E.slotsOf(p), avail = (($('#main') && $('#main').clientWidth) || window.innerWidth) - 72, size = Math.max(84, Math.min(180, Math.floor(avail / ((slots + 1) / 2))));
  const inHand = p.hand.filter(t => !p.cord.some(c => c && c.t === t));
  const zones = E.ZONES.filter(z => pos >= z);
  const alex = G.players.find(q => q.hero === 'alex');
  const lock = p.ready;
  return `${lastPanel(G.last && ui.lastOpen && ui.lastOpen[G.last.round] != null ? ui.lastOpen[G.last.round] : ui.revealSeen !== (G.last && G.last.round))}
  <section class="panel act${lock ? ' locked' : ''}"><div class="bh"><h2>Ta cordée <span class="sub">${p.cord.filter(Boolean).length}/${slots} alpinistes</span></h2><div class="climb"><b>${pos}</b><small>camp ${p.camp} + ${sum}</small></div></div>
    <div class="scroll cordbox" id="cordbox">${cordSvg(p, p.cord, size, { slots, sel: ui.sel, tileAttr: i => `data-a="csel" data-i="${i}" ${lock ? '' : `data-dt="c:${i}"`} tabindex="0"`, slotAttr: i => `data-a="noop" data-slot="${i}"`, linkAttr: l => `data-a="pp" data-k="${l.key}" tabindex="0"` })}</div>
    <div class="row tools">${ui.sel != null && p.cord[ui.sel] ? `<button class="ghost sm" data-a="rot" data-d="-1" title="Touche A">⟲ Pivoter <kbd>A</kbd></button><button class="ghost sm" data-a="rot" data-d="1" title="Touche E">⟳ Pivoter <kbd>E</kbd></button><button class="ghost sm" data-a="rm">Retirer</button>` : `<span></span>`}</div>
    <div class="prev"><div><h3>Activations</h3><div class="chips">${act.length ? act.map(c => `<span class="chip on" style="--c:${COL[c]}" title="${esc(skTip(c))}">${E.SKN[c]}</span>`).join('') : '<span class="sub">Aucune connexion de même couleur.</span>'}</div></div>
      <div><h3>Risque</h3><p class="sub">${zones.length ? `Zones d’avalanche atteintes : ${zones.join(', ')}. Un dé par zone.` : 'Aucune zone d’avalanche.'}</p></div></div>
    <h3>Ta main <span class="sub">${inHand.length}</span></h3>
    <div class="hand" id="handbox">${inHand.map((t, j) => { const o = hOri(t); return `<div class="hcell${ui.deal === G.round ? ' deal' : ''}" style="--d:${j * 90}ms">${handTile(t, size * 0.86, `data-a="add" data-t="${t}" ${lock ? '' : `data-dt="h:${t}"`} tabindex="0" role="button" title="Glisse sur un emplacement, ou touche pour poser au premier emplacement libre"`, false, o.r, o.par)}${lock ? '' : `<div class="hrot"><button class="ghost xs" data-a="hrot" data-t="${t}" data-d="-1" title="Tourner de 60° (touche A)">⟲</button><span>${o.par ? 'pointe en bas' : 'pointe en haut'}</span><button class="ghost xs" data-a="hrot" data-t="${t}" data-d="1" title="Tourner de 60° (touche E)">⟳</button></div>`}</div>`; }).join('') || '<span class="sub">Main vide.</span>'}</div>
    <div class="row buy">${E.SK.filter(c => c !== 'as').map(c => `<button class="chip" style="--c:${COL[c]}" title="${esc(skTip(c))}" data-a="buy" data-c="${c}" ${p.gold >= E.buyCost(p) ? '' : 'disabled'}>${E.SKN[c]}</button>`).join('')}<span class="sub">Acheter : ${E.buyCost(p)} or</span></div>
    ${alex && !p.paidAlex ? `<div class="row"><button class="ghost sm" data-a="alex" ${p.gold >= 1 && !lock ? '' : 'disabled'}>${alex === p ? 'Payer 1 or à la banque' : 'Payer 1 or à ' + esc(alex.name) + ' (Alex)'} : +1 emplacement ce tour</button></div>` : ''}
    <div class="row end">${lock ? `<span class="okmsg">Cordée validée. En attente des autres…</span><button class="ghost" data-a="unready">Modifier</button>` : `${G.undo && G.undo[NET.myPid] ? `<button class="ghost" data-a="undo" title="Annule ton dernier coup de cette manche (Ctrl+Z)">↶ Annuler le dernier coup</button>` : ''}<button class="btn big" data-a="ready">Valider ma cordée</button>`}</div>
  </section>${boardHtml(p)}`;
}
function renderClaude() {
  if (STANDALONE) return '';
  return `<section class="panel" id="instr-panel"><h2>Consignes pour Claude</h2><p class="sub">Un retour, une règle à changer, un bug : écris-le ici. Ça m’arrive avec l’état de ta partie, je mets le jeu à jour et je remplis le formulaire de retours.</p>
    <textarea id="instr" placeholder="Ex. : les avalanches sont trop rares, ajoute un dé à 20."></textarea>
    <div class="row"><button class="btn" data-a="sendclaude">Envoyer à Claude</button></div><p class="sub" id="instr-status" aria-live="polite"></p></section>`;
}
function ctxText() {
  if (!G) return 'Accueil';
  const p = me();
  return `Summit ${E.VERSION} · manche ${G.round} · phase ${G.phase} · ${G.players.map(q => `${q.name} (${E.HEROES[q.hero].name}) pos ${q.pos} camp ${q.camp} or ${q.gold} emplacements ${q.slots} niv ${q.lvl + 1}${q.power ? ' pouvoir ' + q.power : ''}`).join(' ; ')}` + (p ? ` · ma cordée : ${p.cord.map(c => c ? E.tile(G, c.t).v : '_').join('-')}` : '');
}
/* ---------- feuilles (règles, avis, menu) ---------- */
function renderSheet() {
  const el = $('#sheet'); if (!ui.sheet) { el.hidden = true; el.innerHTML = ''; el.dataset.k = ''; return; }
  /* un formulaire déjà ouvert n'est pas reconstruit (sinon le texte en cours de frappe est perdu) */
  if (ui.sheet === 'feedback' && el.dataset.k === 'feedback' && !el.hidden) return; el.dataset.k = ui.sheet;
  el.hidden = false; let body = '';
  if (ui.sheet === 'rules') body = RULES_HTML();
  else if (ui.sheet === 'colors') body = `<h2>Aide de jeu : les couleurs</h2><p class="sub">Deux alpinistes voisins dont les côtés qui se touchent ont la même couleur forment une connexion : la couleur s’active. Un emplacement vide coupe la cordée.</p><div class="cbig">${colorsHtml(true)}</div><p>À tout moment de la préparation : <b>2 or = 1 activation</b> de la couleur de ton choix.</p>`;
  else if (ui.sheet === 'herotiles') { const q = G && G.players[ui.heroOf != null ? ui.heroOf : NET.myPid]; if (q) { const h = E.HEROES[q.hero];
    body = `<h2>${h.name} : tuiles du héros</h2><p class="sub">Une activation Expérience sur deux fait passer au niveau suivant.</p><div class="htl">${h.tiles.map((t, k) => `<div class="htt${k === q.lvl ? ' cur' : k < q.lvl ? ' past' : ''}"><svg viewBox="-3 -3 96 84" width="96" height="84">${DEFS}${tileSvg('H:' + q.hero, 0, 0, 90, 0, { hl: k })}</svg><small>Niveau ${k + 1}${k === q.lvl ? ' · actuel' : ''}</small></div>`).join('')}</div>`; } }
  else if (ui.sheet === 'feedback') {
    const pre = new URLSearchParams({ usp: 'pp_url' }); pre.set(FORM.e.jeu, 'Summit'); pre.set(FORM.e.version, E.VERSION); pre.set(FORM.e.pseudo, myName()); pre.set(FORM.e.type, 'Interface'); pre.set(FORM.e.contexte, ctxText().slice(0, 1500));
    body = `<h2>Donner un avis</h2>
      <form id="fb"><label>Pseudo<input id="fbn" maxlength="40" value="${esc(myName())}"></label><label>Type<select id="fbt">${FORM.types.map(t => `<option${t === 'Interface' ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>Commentaire<textarea id="fbc" rows="5" required></textarea></label>
      <div class="row">${STANDALONE ? '<button class="btn" type="submit">Envoyer</button>' : '<button class="btn" type="submit">Envoyer à Claude</button>'}<a class="ghost lnk" href="${FORM.view}?${pre.toString()}" target="_blank" rel="noopener">Ouvrir le formulaire</a></div><p class="sub" id="fbs" aria-live="polite"></p></form>`;
  } else if (ui.sheet === 'menu') body = `<h2>Menu</h2><div class="col">${NET.mode !== 'guest' ? '<button class="btn" data-a="again">Nouvelle partie</button>' : ''}<button class="ghost" data-a="leave">Retour à l’accueil</button></div>`;
  else if (ui.sheet === 'gold') { const p = me(), c = E.buyCost(p), n = Math.floor(p.gold / c);
    body = `<h2>Il te reste ${p.gold} or</h2><p>Tu peux acheter ${n} activation${n > 1 ? 's' : ''} (${c} or chacune) avant de valider. Veux-tu dépenser ton or ?</p>
      <div class="chips">${E.SK.filter(x => x !== 'as').map(x => `<button class="chip" style="--c:${COL[x]}" title="${esc(skTip(x))}" data-a="buy" data-c="${x}">${E.SKN[x]}</button>`).join('')}</div>
      <div class="row"><button class="btn" data-a="ready" data-force="1">Valider sans dépenser</button><button class="ghost" data-a="close">Revenir à ma cordée</button></div>`; }
  else if (ui.sheet === 'power') { const p = me(), h = E.HEROES[p.hero], ws = ['A', 'B'].filter(w => p.can[w]);
    body = `<h2>Pouvoir à débloquer</h2><p>Tu peux débloquer ${ws.length > 1 ? 'un pouvoir (A ou B)' : 'le pouvoir ' + ws[0]} et tu ne l’as pas encore choisi. Veux-tu le faire avant de valider ?</p>
      ${ws.map(w => `<div class="pw can"><b>${w}</b> <span>${esc(h[w])}</span> <button class="btn sm" data-a="power" data-w="${w}">Choisir ${w}</button></div>`).join('')}
      <div class="row"><button class="btn" data-a="ready" data-force="p">Valider sans choisir</button><button class="ghost" data-a="close">Revenir à ma cordée</button></div>`; }
  else if (ui.sheet === 'pp') { const k = ui.ppKey; body = `<h2>Connexion polyvalente</h2><p class="sub">Choisis la couleur activée par cette connexion.</p><div class="chips">${E.SK.map(c => `<button class="chip" style="--c:${COL[c]}" title="${esc(skTip(c))}" data-a="ppset" data-c="${c}">${E.SKN[c]}</button>`).join('')}</div>`; }
  el.innerHTML = `<div class="scrim" data-a="close"></div><div class="sh" role="dialog" aria-modal="true"><button class="x" data-a="close" aria-label="Fermer">×</button>${body}</div>`;
  const f = $('#fb'); if (f) f.onsubmit = sendFeedback;
}
async function sendFeedback(e) {
  e.preventDefault();
  const n = $('#fbn').value.trim(), t = $('#fbt').value, c = $('#fbc').value.trim(), st = $('#fbs');
  if (!c) { st.textContent = 'Écris d’abord ton commentaire.'; return; }
  setName(n || myName());
  if (STANDALONE) {
    const body = new FormData(); body.set(FORM.e.jeu, 'Summit'); body.set(FORM.e.version, E.VERSION); body.set(FORM.e.pseudo, n); body.set(FORM.e.type, t); body.set(FORM.e.commentaire, c); body.set(FORM.e.contexte, ctxText().slice(0, 1500));
    try { await fetch(FORM.action, { method: 'POST', mode: 'no-cors', body }); ui.sheet = null; renderSheet(); toast('Merci ! Retour envoyé.'); } catch (err) { st.textContent = 'Envoi impossible : utilise « Ouvrir le formulaire ».'; }
    return;
  }
  st.textContent = await toClaude(`[Retour Summit pour le formulaire] Pseudo : ${n || '—'} · Type : ${t}\n${c}`, $('.sh'));
  if (/Envoyé/.test(st.textContent)) { ui.sheet = null; renderSheet(); toast('Merci ! Retour envoyé.'); }
}
async function toClaude(text, anchorEl) {
  const cm = await (window.claude && window.claude.use ? window.claude.use('comments') : null);
  if (!cm) return 'L’envoi direct n’est pas disponible ici : utilise « Ouvrir le formulaire ».';
  try {
    const can = await cm.canSendToClaude();
    if (can === 'available') { await cm.sendToClaude({ anchor: await cm.anchorFor(anchorEl || $('#instr-panel')), text: (text + '\n\n[' + ctxText() + ']').slice(0, 3800) }); return 'Envoyé. Je réponds dans le fil de commentaires et je mets le jeu à jour.'; }
    await cm.openComposer({ element: anchorEl || $('#instr-panel') }); return 'Écris ton message dans le commentaire qui vient de s’ouvrir et choisis « Envoyer à Claude ».';
  } catch (e) { return e && e.code === 'rate_limited' ? 'Trop d’envois rapprochés : réessaie dans un instant.' : 'Envoi impossible pour l’instant.'; }
}
function RULES_HTML() {
  const H = E.HEROES;
  return `<h2>Règles de Summit</h2>
  <p>Soyez le premier à atteindre le sommet (case 45). Chaque manche, tout le monde joue en même temps.</p>
  <ol class="steps"><li><b>Piochez</b> selon vos jetons Recrues : un Grimpeur par « Grimpeur », un Sherpa par « Sherpa ».</li>
  <li><b>Formez votre cordée</b> : alignez vos triangles, en les pivotant à votre guise, dans la limite de vos emplacements (4 au départ). Vous pouvez laisser un emplacement vide : il n’y a pas de connexion à travers un trou.</li>
  <li><b>Défaussez</b> les alpinistes hors cordée (le héros reste toujours).</li>
  <li><b>Activez</b> chaque couleur réunie entre deux alpinistes voisins. Le blanc ne compte pas. Un côté Polyvalent vaut n’importe quelle couleur.</li>
  <li><b>Grimpez</b> depuis votre camp de base de la somme des valeurs de la cordée.</li>
  <li><b>Récompense</b> selon le rang : 2 j. 2-1 · 3 j. 2-1-0 · 4 j. 2-1-1-0 or. Égalité : tous prennent le meilleur rang.</li>
  <li><b>Avalanches</b> : un dé par zone atteinte (10, 16, 26, 36). Le dé désigne l’emplacement de l’alpiniste emporté (1 = le plus à gauche) ; s’il est vide, personne n’est emporté. Le héros n’est jamais emporté. Dés : zone 10 2-3-4-2-3-4 · zone 16 2-3-4-5-6-7 · zone 26 1-2-3-1-2-3 · zone 36 1 à 6.</li>
  <li><b>Redescendez</b> au camp avec les survivants. Si quelqu’un est au sommet, la partie s’arrête : le camp le plus haut gagne, puis le plus d’or.</li></ol>
  <h3>Compétences</h3><ul class="sk">${E.SK.map(c => [c, SKD[c]]).map(([c, t]) => `<li><span class="chip on" style="--c:${COL[c]}" title="${esc(skTip(c))}">${E.SKN[c]}</span> ${t}</li>`).join('')}</ul>
  <p>À tout moment de la préparation : <b>2 or = 1 activation</b> de la compétence de votre choix.</p>
  <h3>Héros</h3>${E.HERO_IDS.map(h => `<div class="hr"><b>${H[h].name}</b>, ${H[h].title}. ${esc(H[h].base)}<br><small>A (${esc(H[h].Ac)}) : ${esc(H[h].A)} — B (${esc(H[h].Bc)}) : ${esc(H[h].B)}</small></div>`).join('')}
  <h3>Choix provisoires de cette version</h3><ul class="sub">
  <li>Recrue 3 : elle démarre sur son 2e Grimpeur (deux activations Recrues suffisent pour la passer sur Sherpa).</li>
  <li>Recrues 4 et 5 : face vide au départ, elles s’ouvrent (Grimpeur puis Sherpa) une fois les trois premières sur Sherpa.</li>
  <li>Ordre des couleurs sur les tuiles héros : celui du fichier des plateaux, côtés manquants en blanc.</li>
  <li>Harnais : il faut atteindre le numéro de l’emplacement bloqué suivant (Kim : un de plus).</li>
  <li>Une connexion Polyvalent-Polyvalent active la couleur de votre choix.</li></ul>`;
}

/* ---------- actions ---------- */
/* Retour de Pierrick (v1.10) : une tuile posée tourne d'elle-même pour se connecter à un voisin,
   si son orientation actuelle ne crée aucune connexion (on garde une rotation choisie qui connecte déjà). */
function autoRot(cord, k) {
  const p = me(), c = cord[k]; if (!p || !c) return false;
  const score = r => { const cc = cord.slice(); cc[k] = { t: c.t, r }; return E.links(G, p, trimC(cc), p.choice).filter(l => (l.a === k || l.b === k) && (l.col || l.need)).length; };
  if (score(c.r)) return false;
  let best = c.r, bs = 0; for (const r of [0, 1, 2]) { const v = score(r); if (v > bs) { bs = v; best = r; } }
  if (best === c.r) return false;
  ui.anim = { i: k, from: turnR(c.r, 1) === best ? -120 : 120 }; c.r = best; return true;
}
function myCord() { return me().cord.map(c => c ? { t: c.t, r: c.r } : null); }
function trimC(cord) { while (cord.length && !cord[cord.length - 1]) cord.pop(); return cord; }
function pushCord(cord, choice) { const p = me(); send('cord', { cord, choice: choice || p.choice }); }
const actions = {
  noop() {},
  rules() { ui.sheet = 'rules'; renderSheet(); }, feedback() { ui.sheet = 'feedback'; renderSheet(); }, menu() { ui.sheet = 'menu'; renderSheet(); },
  close() { ui.sheet = null; renderSheet(); },
  drawer(d) { const i = +d.i; ui.drawer = ui.drawer === i ? null : i; render(); },
  solo() { const n = needName(); if (!n) return; setName(n); newSolo(+$('#lbots').value, $('#lhero').value || null, n); },
  resume() { const s = loadSaved(); if (s) { gen++; NET.mode = 'solo'; NET.myPid = 0; G = s; ui.revealSeen = G.last ? G.last.round : 0; SEQ.played = G.last ? G.last.round : 0; changed(); } },
  host() { const n = needName(); if (!n) return; setName(n); hostGame(n, $('#lhero').value || null); },
  join() { const n = needName(), c = $('#lcode').value; if (!n) return; if (!c.trim()) { toast('Entre le code de la partie.'); return; } setName(n); joinGame(n, c, $('#lhero').value || null); },
  hoststart() { NET.bots = +$('#nbots').value; hostStart(); },
  copylink() { const l = inviteLink(NET.code); try { navigator.clipboard.writeText(l).then(() => toast('Lien copié.'), () => toast(l)); } catch (e) { toast(l); } },
  leave() { gen++; try { NET.peer && NET.peer.destroy && NET.peer.destroy(); } catch (e) {} NET.mode = 'solo'; NET.peer = null; G = null; ui.sheet = null; render(); },
  again() { ui.sheet = null; if (NET.mode === 'host') { hostStart(); return; } const p = me(); newSolo(G ? G.players.length - 1 : 2, p ? p.hero : null, p ? p.name : myName()); },
  tobot(d) { replaceByBot(+d.i); },
  add(d) { const p = me(); if (p.ready) return; const t = /^H:/.test(d.t) ? d.t : +d.t; const o = hOri(t), cord = myCord(); let k = -1;
    const free = !(ui.hOri && ui.hOri[String(t)]); /* jamais tournée : n'importe quelle forme */
    for (let i = free ? 0 : o.par; i < E.slotsOf(p); i += free ? 1 : 2) if (!cord[i]) { k = i; break; }
    if (k < 0) { toast(cord.filter(Boolean).length >= E.slotsOf(p) ? 'Plus d’emplacement libre : retire un alpiniste ou débloque un harnais.' : `Plus d’emplacement libre ${o.par ? 'pointe en bas' : 'pointe en haut'} : tourne la tuile (A / E).`); return; }
    while (cord.length <= k) cord.push(null); cord[k] = { t, r: o.r }; autoRot(cord, k); ui.sel = k; ui.revealSeen = G.last ? G.last.round : 0; pushCord(cord); },
  csel(d) { if (me().ready) return; const i = +d.i; ui.sel = ui.sel === i ? null : i; render(); },
  rot(d) { const p = me(); if (!p || p.ready) return; const cord = myCord(), c = cord[ui.sel]; if (!c) return; const dir = d && d.d ? +d.d : 1; c.r = turnR(c.r, dir); ui.anim = { i: ui.sel, from: dir > 0 ? -120 : 120 }; pushCord(cord, {}); },
  rm() { const cord = myCord(), c = cord[ui.sel]; if (c) setHOri(c.t, { par: ui.sel % 2, r: c.r }); cord[ui.sel] = null; ui.sel = null; pushCord(trimC(cord), {}); },
  hrot(d) { const t = /^H:/.test(d.t) ? d.t : +d.t, dir = +d.d || 1, o = hOri(t); turn60(o, dir); setHOri(t, o); ui.anim = { sel: `#handbox [data-dt="h:${t}"] g.tile`, from: dir > 0 ? -60 : 60 }; render(); },
  colors() { ui.sheet = 'colors'; renderSheet(); },
  herotiles(d) { ui.heroOf = d && d.i != null ? +d.i : null; ui.sheet = 'herotiles'; renderSheet(); },
  reload() { location.reload(); },
  skipreveal() { SEQ.skip = true; },
  pp(d) { if (me().ready) return; ui.ppKey = d.k; ui.sheet = 'pp'; renderSheet(); },
  ppset(d) { const ch = Object.assign({}, me().choice, { [ui.ppKey]: d.c }); ui.sheet = null; renderSheet(); pushCord(myCord(), ch); },
  buy(d) { send('buy', { col: d.c }); if (ui.sheet === 'gold') { const p = me(); if (p && p.gold < Math.max(2, E.buyCost(p))) ui.sheet = null; renderSheet(); } },
  alex() { send('alex'); },
  ready(d) { const p = me(), f = d && d.force;
    /* v1.22 : pouvoir A/B débloquable mais pas choisi → vérification, comme pour l'or */
    if (p && !f && !p.power && (p.can.A || p.can.B)) { ui.sheet = 'power'; renderSheet(); return; }
    if (p && f !== '1' && p.gold >= Math.max(2, E.buyCost(p))) { ui.sheet = 'gold'; renderSheet(); return; }
    ui.sheet = null; renderSheet(); ui.sel = null; ui.revealSeen = G.last ? G.last.round : 0; send('ready', { v: true }); },
  unready() { send('ready', { v: false }); },
  undo() { ui.sel = null; send('undo'); },
  power(d) { if (ui.sheet === 'power') { ui.sheet = null; renderSheet(); } send('power', { w: d.w }); },
  asel(d) { const w = G.wait[NET.myPid]; ui.assist = ui.assist.includes(d.c) ? ui.assist.filter(x => x !== d.c) : ui.assist.concat(d.c).slice(-w.n); render(); },
  assistgo() { send('assist', { cols: ui.assist.slice() }); ui.assist = []; },
  jsel(d) { ui.junko = +d.k; render(); },
  jdie(d) { send('jdie', { z: +d.z, v: +d.v }); }, jdiepass() { send('jdie', { z: null }); },
  junkogo() { send('junko', { k: ui.junko }); ui.junko = null; }, junkopass() { send('junko', { k: null }); ui.junko = null; },
  async sendclaude() { const ta = $('#instr'), st = $('#instr-status'); const t = ta.value.trim(); if (!t) { st.textContent = 'Écris d’abord ta consigne.'; return; } st.textContent = await toClaude(t); if (/Envoyé/.test(st.textContent)) ta.value = ''; },
};

/* ---------- séquence animée de fin de manche ----------
   1) tes connexions se résolvent une par une ; 2) les alpinistes grimpent sur la montagne ;
   3) les pièces gagnées volent vers les joueurs ; 4) la pioche de la nouvelle manche est distribuée.
   Pendant la séquence, les bots attendent. « Passer » accélère tout. */
const SEQ = { busy: false, skip: false, played: null, climbing: false };
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const pause = ms => new Promise(r => setTimeout(r, SEQ.skip ? 0 : ms));
function maybeReveal() {
  if (!G || !G.last || SEQ.busy || SEQ.played == null || G.last.round <= SEQ.played) return;
  playReveal(G.last);
}
async function playReveal(R) {
  SEQ.busy = true; SEQ.skip = RM(); SEQ.played = R.round;
  try { await showConnections(R); await climbAnim(R); await coinsAnim(R); await podium(R); }
  catch (e) { console.error(e); }
  finally { SEQ.climbing = false; $('#reveal') && $('#reveal').remove(); SEQ.busy = false; await dealAnim(); }
}
async function dealAnim() {
  if (!G || G.over || RM()) { scheduleBots(); return; }
  SEQ.busy = true; ui.deal = G.round; render(); ui.deal = null;
  const n = document.querySelectorAll('#handbox .hcell').length; await pause(n * 90 + 450);
  SEQ.busy = false; scheduleBots();
}
/* 4) podium de la manche (retour de Renaud, v1.10) : reste affiché jusqu'au clic du joueur */
function podium(R) {
  const qs = G.players.filter(q => R.P[q.id]).map(q => ({ q, rp: R.P[q.id] })).sort((a, b) => a.rp.rank - b.rp.rank || b.rp.pos - a.rp.pos);
  if (!qs.length) return Promise.resolve();
  const H = [150, 112, 84, 62], order = qs.length >= 3 ? [1, 0, 2, 3].filter(i => i < qs.length) : qs.map((_, i) => i);
  const ov = document.createElement('div'); ov.id = 'podium';
  ov.innerHTML = `<div class="pod" role="dialog" aria-label="Podium de la manche"><h2>Manche ${R.round} : classement</h2>
    <div class="podr">${order.map((i, j) => { const { q, rp } = qs[i], pi = G.players.indexOf(q), lost = (rp.lost || []).length;
      return `<div class="podc${pi === NET.myPid ? ' me' : ''}" style="--d:${(qs.length - 1 - i) * 350}ms;--c:${PC[pi]}"><div class="podn"><b>${esc(q.name)}</b><small>${esc(E.HEROES[q.hero].name)}</small>
        <span>case ${rp.pos}${rp.gold ? ` · +${rp.gold} or` : ''}</span>${lost ? `<span class="red">−${lost} emporté${lost > 1 ? 's' : ''}</span>` : ''}</div>
        <div class="podb" style="height:${H[Math.min(rp.rank - 1, 3)]}px"><i>${rp.rank}</i></div></div>`; }).join('')}</div>
    <button class="btn" data-a="noop" id="podok">Continuer</button></div>`;
  document.body.appendChild(ov);
  return new Promise(res => { const end = e => { if (e && e.type === 'keydown' && !['Enter', ' ', 'Escape'].includes(e.key)) return; if (e) e.preventDefault(); document.removeEventListener('keydown', end, true); ov.classList.add('out'); setTimeout(() => { ov.remove(); res(); }, 250); };
    ov.addEventListener('click', () => end()); document.addEventListener('keydown', end, true); setTimeout(() => $('#podok') && $('#podok').focus(), 50); });
}
/* 1) connexions une par une, dans un panneau par-dessus le jeu */
async function showConnections(R) {
  const p = me(); if (!p || !R.P[p.id]) return; const rp = R.P[p.id];
  const L = rp.links || [], cord = rp.cord || [], n = Math.max(cord.length, 1);
  const size = Math.max(70, Math.min(130, Math.floor((Math.min(720, innerWidth) - 60) / ((n + 1) / 2))));
  const ov = document.createElement('div'); ov.id = 'reveal';
  ov.innerHTML = `<div class="rv" role="dialog" aria-label="Résolution de ta cordée"><div class="rvh"><h2>Manche ${R.round} · ta cordée</h2><button class="ghost sm" data-a="skipreveal">Passer ▸</button></div>
    <div class="rvc">${cordSvg(p, cord, size, { links: L })}</div><ol class="rvl"></ol></div>`;
  document.body.appendChild(ov);
  const list = ov.querySelector('.rvl'), lk = [...ov.querySelectorAll('.lk')];
  const line = (html, cls) => { const li = document.createElement('li'); li.className = cls || ''; li.innerHTML = html; list.appendChild(li); list.scrollTop = list.scrollHeight; };
  const pool = (rp.fx || []).slice(), take = c => { const i = pool.findIndex(f => f.startsWith(E.SKN[c] + ' :')); return i >= 0 ? pool.splice(i, 1)[0] : null; };
  const act = L.map((l, j) => ({ l, j })).filter(x => x.l.col);
  if (!act.length) { line('Aucune connexion ce tour.', 'mut'); await pause(900); }
  for (const { l, j } of act) {
    lk.forEach(g => g.classList.toggle('dim', +g.dataset.lk !== j)); const g = lk.find(x => +x.dataset.lk === j); if (g) { g.classList.remove('hit'); void g.getBBox(); g.classList.add('hit'); }
    const fx = l.col === 'as' ? `Assistance : tu copies ${(rp.copies || []).map(c => E.SKN[c]).join(', ') || 'rien'}` : (take(l.col) || E.SKN[l.col]);
    line(`<span class="chip on" style="--c:${COL[l.col]}">${E.SKN[l.col]}</span> ${esc(fx.replace(/^[^:]+: /, ''))}`);
    await pause(800);
  }
  lk.forEach(g => g.classList.remove('dim'));
  for (const f of pool) { line(esc(f), 'cp'); await pause(500); }
  for (const x of (rp.extra || [])) { line(esc(x), 'ex'); await pause(500); }
  line(`<b>Montée : camp ${rp.camp} + ${rp.sum} → case ${rp.pos}</b> · ${rp.rank}<sup>e</sup>${rp.gold ? ` · +${rp.gold} or` : ''}`, 'up');
  if ((rp.lost || []).length) { line(`<b class="red">Avalanche : ${rp.lost.length} alpiniste${rp.lost.length > 1 ? 's' : ''} emporté${rp.lost.length > 1 ? 's' : ''}</b>`, 'av'); ov.querySelector('.rvc').innerHTML = cordSvg(p, cord, size, { links: L, lost: rp.lost }); }
  await pause(1300);
  ov.classList.add('out'); await pause(250); ov.remove();
}
/* 2) les alpinistes grimpent, en léger décalé, comme une course */
async function climbAnim(R) {
  if (SEQ.skip || !MNT.pts) return;
  SEQ.climbing = true; $('#mnt').innerHTML = mountainSvg();
  const pts = MNT.pts, anims = [];
  G.players.forEach((q, i) => {
    const rp = R.P[q.id]; if (!rp) return; const g = document.querySelector(`#mnt .pawn[data-pid="${i}"]`); if (!g || !g.animate) return;
    const from = rp.camp, to = rp.pos; if (to <= from) return;
    const kf = []; for (let k = from; k <= to; k++) kf.push({ transform: `translate(${(pts[k][0] - pts[to][0]).toFixed(1)}px,${(pts[k][1] - pts[to][1]).toFixed(1)}px)` });
    const a = g.animate(kf, { duration: 350 + (to - from) * 75, delay: i * 380, easing: 'ease-in-out', fill: 'backwards' }); anims.push(a.finished.catch(() => {}));
    a.finished.then(() => { const t = document.createElementNS('http://www.w3.org/2000/svg', 'text'); const [x, y] = pts[to]; t.setAttribute('x', x); t.setAttribute('y', y - 30 - i * 17); t.setAttribute('class', 'bt plus'); t.setAttribute('fill', PC[i]); t.textContent = '+' + (to - from); g.parentNode && g.parentNode.appendChild(t); setTimeout(() => t.remove(), 1600); }).catch(() => {});
  });
  const stop = new Promise(r => { const iv = setInterval(() => { if (SEQ.skip) { clearInterval(iv); r(); } }, 100); Promise.all(anims).then(() => { clearInterval(iv); r(); }); });
  await stop; await pause(500);
  SEQ.climbing = false; $('#mnt').innerHTML = mountainSvg();
}
/* 3) pièces : du pion sur la montagne vers la carte du joueur (et ton compteur d'or) */
async function coinsAnim(R) {
  if (SEQ.skip) return;
  const fly = (a, b, n, delay) => { const el = document.createElement('div'); el.className = 'coinfly'; el.innerHTML = `<i></i>+${n}`; document.body.appendChild(el);
    const an = el.animate([{ transform: `translate(${a.x}px,${a.y}px) scale(.6)`, opacity: 0 }, { transform: `translate(${a.x}px,${a.y - 30}px) scale(1.15)`, opacity: 1, offset: .25 }, { transform: `translate(${b.x}px,${b.y}px) scale(.8)`, opacity: .9 }],
      { duration: 900, delay, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'both' }); return an.finished.then(() => el.remove()).catch(() => el.remove()); };
  const ctr = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2 - 20, y: r.top + r.height / 2 - 14 }; };
  const jobs = [];
  G.players.forEach((q, i) => {
    const rp = R.P[q.id]; if (!rp) return; const n = (rp.gold || 0) + (rp.fx || []).filter(f => f.startsWith(E.SKN.sp + ' :')).length; if (!n) return;
    const pawn = document.querySelector(`#mnt .pawn[data-pid="${i}"]`), card = document.querySelectorAll('#players .pc')[i];
    const to = i === NET.myPid && $('#dock .dgold') && !$('#dock').hidden ? $('#dock .dgold') : card && card.querySelector('.ps span');
    if (pawn && to) jobs.push(fly(ctr(pawn), ctr(to), n, jobs.length * 180));
  });
  await Promise.all(jobs);
}
/* ---------- cliquer-glisser des tuiles (souris et tactile) ---------- */
const DRAG = { st: null, until: 0 };
function dragTileId(src) { const v = src.slice(2); if (src[0] === 'h') return /^H:/.test(v) ? v : +v; const c = me() && me().cord[+v]; return c ? c.t : null; }
function dropTarget(x, y) { const el = document.elementFromPoint(x, y); if (!el) return null; return el.closest('#cordbox') ? 'cord' : el.closest('#handbox') ? 'hand' : null; }
/* emplacement visé sous le pointeur ; la tuile tenue ne va que dans un emplacement de sa forme
   (pair = pointe en haut, impair = pointe en bas) : sinon, l'emplacement voisin le plus proche de cette forme */
function slotAt(d, x) {
  const svg = $('#cordbox .cordsvg'); if (!svg) return null;
  const s = +svg.dataset.s, n = E.slotsOf(me()), rx = x - svg.getBoundingClientRect().left - 4;
  let best = null, bd = 1e9;
  for (let i = 0; i < n; i++) { const cx = i * s / 2 + s / 2, dd = Math.abs(cx - rx) - (i % 2 === d.par ? s * 0.12 : 0); if (dd < bd) { bd = dd; best = i; } }
  return best;
}
function showTarget(k) {
  document.querySelectorAll('#cordbox .tgt').forEach(n => n.remove());
  const svg = $('#cordbox .cordsvg'); if (!svg || k == null) return; const s = +svg.dataset.s, P = triPts(k, s, 0);
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'polygon'); el.setAttribute('class', 'tgt'); el.setAttribute('points', P.map(q => q.join(',')).join(' ')); svg.appendChild(el);
}
/* la tuile tenue tourne de 60° : elle alterne pointe en haut / pointe en bas en gardant l'ordre de ses couleurs */
function turn60(d, dir) { if (dir > 0) { if (d.par === 0) d.par = 1; else { d.par = 0; d.r = (d.r + 2) % 3; } } else { if (d.par === 1) d.par = 0; else { d.par = 1; d.r = (d.r + 1) % 3; } } }
function drawGhost(d) { d.ghost.innerHTML = handTile(d.id, d.size, '', false, d.r, d.par); placeGhost(d); }
/* le centre de gravité de la tuile reste sous le pointeur (pointe en haut : aux 2/3 de la hauteur, en bas : au 1/3) */
function placeGhost(d) { if (!d.ghost || d.px == null) return; const h = d.size * S3; d.ghost.style.transform = `translate(${d.px - d.size / 2 - 3}px,${d.py - (d.par ? h / 3 : 2 * h / 3) - 3}px)`; }
function dragEnd(e, drop) {
  const d = DRAG.st; DRAG.st = null; if (!d || !d.on) return;
  d.ghost.remove(); showTarget(null); document.body.classList.remove('dragging', 'dropout'); document.querySelectorAll('.droph').forEach(n => n.classList.remove('droph'));
  DRAG.until = performance.now() + 350;
  const p = me(); if (!drop || !p || p.ready || G.phase !== 'plan') return;
  const tgt = dropTarget(e.clientX, e.clientY), cord = myCord(), src = d.src[0] === 'c' ? +d.src.slice(2) : -1;
  if (tgt !== 'cord') { if (src >= 0) { setHOri(d.id, d); cord[src] = null; ui.sel = null; pushCord(trimC(cord), {}); } else { setHOri(d.id, d); render(); } return; } /* hors de la cordée : retirée */
  const k = slotAt(d, e.clientX); if (k == null) return;
  if (k % 2 !== d.par) turn60(d, 1); /* autre forme d'emplacement : la tuile tourne d'elle-même */
  if (k === src && cord[src].r === d.r) return;
  const occ = cord[k] && k !== src ? cord[k] : null;
  if (src >= 0) cord[src] = null;
  while (cord.length <= k) cord.push(null);
  cord[k] = { t: d.id, r: d.r };
  /* emplacement occupé : l'occupant prend la place libérée si elle a sa forme, sinon il retourne dans la main */
  if (occ && src >= 0) { const o = { par: k % 2, r: occ.r }; if (src % 2 !== k % 2) turn60(o, 1); cord[src] = { t: occ.t, r: o.r }; } else if (occ) setHOri(occ.t, { par: k % 2, r: occ.r });
  autoRot(cord, k);
  ui.sel = k; ui.revealSeen = G.last ? G.last.round : 0; pushCord(trimC(cord), {});
}
document.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !G || G.phase !== 'plan') return; const el = e.target.closest('[data-dt]'); const p = me();
  if (!el || !p || p.ready) return; const id = dragTileId(el.dataset.dt); if (id == null) return;
  const svg = $('#cordbox .cordsvg'), ci = el.dataset.dt[0] === 'c' ? +el.dataset.dt.slice(2) : -1;
  DRAG.st = { src: el.dataset.dt, id, x: e.clientX, y: e.clientY, on: false, ghost: null, r: ci >= 0 ? p.cord[ci].r : hOri(id).r, size: svg ? +svg.dataset.s : 110, par: ci >= 0 ? ci % 2 : hOri(id).par };
});
document.addEventListener('pointermove', e => {
  const d = DRAG.st; if (!d) return;
  d.px = e.clientX; d.py = e.clientY;
  if (!d.on) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return; d.on = true;
    d.ghost = document.createElement('div'); d.ghost.className = 'dghost'; document.body.appendChild(d.ghost); drawGhost(d); document.body.classList.add('dragging'); }
  e.preventDefault(); placeGhost(d);
  const tgt = dropTarget(e.clientX, e.clientY);
  showTarget(tgt === 'cord' ? slotAt(d, e.clientX) : null);
  $('#cordbox') && $('#cordbox').classList.toggle('droph', tgt === 'cord'); document.body.classList.toggle('dropout', d.src[0] === 'c' && tgt !== 'cord');
}, { passive: false });
document.addEventListener('pointerup', e => dragEnd(e, true));
document.addEventListener('pointercancel', e => dragEnd(e, false));
document.addEventListener('click', e => { if (performance.now() < DRAG.until) { e.preventDefault(); return; } const el = e.target.closest('[data-a]'); if (!el || el.disabled) return; const f = actions[el.dataset.a]; if (f) { e.preventDefault(); f(el.dataset); } });
document.addEventListener('keydown', e => {
  const k = (e.key || '').toLowerCase();
  if ((k === 'a' || k === 'e') && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target.closest && e.target.closest('input,textarea,select,[contenteditable]'))) {
    const dir = k === 'e' ? 1 : -1, d = DRAG.st;
    if (d && d.on) { turn60(d, dir); drawGhost(d); spin(d.ghost.querySelector('g.tile'), dir > 0 ? -60 : 60); const el = document.elementFromPoint(d.px, d.py); if (el && el.closest('#cordbox')) showTarget(slotAt(d, d.px)); e.preventDefault(); return; }
    if (!G || G.phase !== 'plan' || !me() || me().ready) return;
    const hh = document.querySelector('#handbox [data-dt]:hover'); if (hh) { actions.hrot({ t: hh.dataset.dt.slice(2), d: dir }); e.preventDefault(); return; }
    const hc = document.querySelector('#cordbox g.tile:hover'); if (hc) { ui.sel = +hc.dataset.i; actions.rot({ d: dir }); e.preventDefault(); return; }
    if (ui.sel != null && me().cord[ui.sel]) { actions.rot({ d: dir }); e.preventDefault(); return; }
  }
});
document.addEventListener('toggle', e => { if (e.target.matches && e.target.matches('details.last') && G && G.last) { ui.lastOpen = ui.lastOpen || {}; ui.lastOpen[G.last.round] = e.target.open; } }, true);
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !(e.target.matches && e.target.matches('input,textarea,select')) && G && G.undo && G.undo[NET.myPid]) { e.preventDefault(); actions.undo(); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (ui.sheet) actions.close(); else if (ui.drawer != null) { ui.drawer = null; render(); } } if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-a][tabindex]')) { e.preventDefault(); const f = actions[e.target.dataset.a]; if (f) f(e.target.dataset); } });
let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => G && render(), 200); });
/* une nouvelle version publiée ? (la page peut rester en cache quelques minutes) */
async function checkUpdate() {
  if (!STANDALONE || !/^https?:$/.test(location.protocol)) return;
  try { const t = await (await fetch(location.pathname + '?v=' + Date.now(), { cache: 'no-store' })).text(); const m = t.match(/const VERSION = '([^']+)'/);
    if (m && m[1] !== E.VERSION && !$('.upd')) { const b = document.createElement('div'); b.className = 'upd'; b.innerHTML = `Nouvelle version ${esc(m[1])} disponible <button class="btn sm" data-a="reload">Recharger</button>`; document.body.appendChild(b); } } catch (e) {}
}
shell(); render(); checkUpdate(); setInterval(checkUpdate, 5 * 60 * 1000);
if (STANDALONE && INVITE) setTimeout(() => { const c = $('#lcode'); if (c) c.focus(); }, 50);

/* statistiques : relire celles du prénom saisi à l'accueil */
document.addEventListener('change', e => { if (e.target && e.target.id === 'lname' && !G) { setName(e.target.value); e.target.classList.remove('need'); fetchStats(e.target.value); refreshStats(); } });
