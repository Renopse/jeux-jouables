{
const $ = s => document.querySelector(s);
const E = window.ENGINE;
const app = $('#app'), modal = $('#modal');
// Formulaires communs des jeux jouables (mêmes champs que les autres jeux du dépôt)
const RETOURS = { action: 'https://docs.google.com/forms/d/e/1FAIpQLSefkUPeCIZba-5x42CTYerjVR5bwCQd6EMdini0qW-qYxzghA/formResponse',
  view: 'https://docs.google.com/forms/d/e/1FAIpQLSefkUPeCIZba-5x42CTYerjVR5bwCQd6EMdini0qW-qYxzghA/viewform',
  e: { jeu: 'entry.1920235885', version: 'entry.157449768', pseudo: 'entry.819056228', type: 'entry.863097991', commentaire: 'entry.1290281517', contexte: 'entry.822375313' },
  types: ['Bug', 'Interface', 'Règle ou équilibrage', 'Erreur sur le matériel', 'Autre'] };
const GAMES = { action: 'https://docs.google.com/forms/d/e/1FAIpQLScd9r26LJ8K5S16NX7Ja17Zr3qmZal2Xl3HWK-tQpsu0ulD7g/formResponse',
  view: 'https://docs.google.com/forms/d/e/1FAIpQLScd9r26LJ8K5S16NX7Ja17Zr3qmZal2Xl3HWK-tQpsu0ulD7g/viewform',
  e: { jeu: 'entry.1143671763', version: 'entry.2076394480', partie: 'entry.1756075576' } };
const JEU = 'Miaou²';
// Page publique (GitHub Pages) : envoi direct aux formulaires. Dans l'artefact Claude, les envois vers Google sont bloqués : on ouvre le formulaire pré-rempli.
const STANDALONE = /github\.io$/.test(location.hostname);
const VER = window.MIAOU_VERSION;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AN = k => window.ANIMALS.find(a => a.k === k), BI = k => window.BIOMES.find(b => b.k === k);
const COLS = ['#e2443a', '#2c7be5', '#e8a100', '#8e44ad', '#16a085'];
const BOTS = ['Félix', 'Garfield', 'Tom', 'Salem', 'Azraël'];
const IMG = n => `img/${n}.webp`;
const tokImg = (a, red) => IMG((red ? 'r-' : 'a-') + a);
const OBJN = { ani: 'Animal', cote: 'À côté', hab: 'Habitat', forme: 'Forme' };
// position du rond blanc (où l'on pose le jeton) sur chaque type de carte, en % de la carte
const SPOT = { forme: [33, 51], cote: [31, 50], ani: [72, 50], lig: [70, 52], hab: [68, 52] };

let G = null;
let ui = { screen: 'home', nP: 3, seats: [{ name: '', ai: false }, { name: BOTS[0], ai: true }, { name: BOTS[1], ai: true }, { name: BOTS[2], ai: true }, { name: BOTS[3], ai: true }],
  opts: Object.assign({}, window.DEFAULT_OPTS), sel: null, hl: null, modal: null, pseudo: '', type: 'Règle ou équilibrage', comment: '', fbMsg: '', lastCell: null };

// ---------- sauvegarde ----------
function save() {
  if (NET.mode !== 'local') return;
  try { localStorage.setItem('miaou', JSON.stringify({ G, ui: { v: VER, nP: ui.nP, seats: ui.seats, opts: ui.opts, pseudo: ui.pseudo, comment: ui.comment, type: ui.type, screen: ui.screen } })); } catch (e) {}
}
function load(d) {
  if (!d) try { d = JSON.parse(localStorage.getItem('miaou') || 'null'); } catch (e) { d = null; }
  if (!d) return;
  if (d.ui) { if (d.ui.v !== VER) delete d.ui.opts; Object.assign(ui, d.ui); }
  ui.opts = Object.assign({}, window.DEFAULT_OPTS, ui.opts);
  if (d.G && d.G.v === VER) G = d.G; else if (ui.screen === 'game') ui.screen = 'home';
}
window.claude?.hot?.snapshot?.(() => NET.mode !== 'local' ? {} : ({ G, ui: { nP: ui.nP, seats: ui.seats, opts: ui.opts, pseudo: ui.pseudo, comment: ui.comment, type: ui.type, screen: ui.screen } }));

// ---------- jeu en ligne (PeerJS, comme Summit et Roll 50 : l'hôte fait foi) ----------
const NET = { mode: 'local', code: null, peer: null, conns: {}, host: null, lobby: [], bots: 1, status: '', err: '' };
const ONLINE_URL = 'https://renopse.github.io/jeux-jouables/miaou/';
const PEER_URL = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
const INVITE = ((location.hash.match(/j([A-Z0-9]{5})/i) || [])[1] || '').toUpperCase();
const TEST_BC = /bctest/.test(location.hash);   // tests : BroadcastChannel entre onglets au lieu de WebRTC
const ONLINE_OK = STANDALONE || TEST_BC;
const inviteLink = code => /^https?:$/.test(location.protocol) ? location.origin + location.pathname + '#j' + code : '';
function loadPeer() { if (window.Peer) return Promise.resolve(window.Peer); return new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = PEER_URL; sc.onload = () => window.Peer ? res(window.Peer) : rej(); sc.onerror = rej; document.head.appendChild(sc); }); }
function mkConnBC(bc, mine, other) { const h = { data: [], close: [] }; return { peer: other, send(d) { bc.postMessage({ k: 'data', from: mine, to: other, d }); }, on(ev, f) { (h[ev] = h[ev] || []).push(f); }, _h: h, close() {} }; }
async function transportHost(code, onConn, onReady, onFail) {
  if (TEST_BC) { const bc = new BroadcastChannel('miaou-' + code), conns = {}; bc.onmessage = e => { const m = e.data; if (m.to !== 'host') return;
      if (m.k === 'hello') { const c = mkConnBC(bc, 'host', m.from); conns[m.from] = c; onConn(c); bc.postMessage({ k: 'welcome', from: 'host', to: m.from }); }
      else if (m.k === 'data' && conns[m.from]) conns[m.from]._h.data.forEach(f => f(m.d)); }; onReady(); return { destroy() { bc.close(); } }; }
  let Peer; try { Peer = await loadPeer(); } catch (e) { onFail('La connexion n’a pas pu se charger. Vérifiez votre connexion internet.'); return null; }
  const peer = new Peer('miaou-' + code.toLowerCase(), { debug: 0 });
  peer.on('open', () => onReady()); peer.on('connection', c => onConn(c));
  peer.on('error', e => onFail(e && e.type === 'unavailable-id' ? 'Ce code est déjà pris : recréez la partie.' : 'Connexion au serveur impossible (' + (e && e.type || 'erreur') + ').'));
  return peer;
}
async function transportJoin(code, onOpen, onData, onClose, onFail) {
  if (TEST_BC) { const id = 'g' + Math.random().toString(36).slice(2, 8), bc = new BroadcastChannel('miaou-' + code), c = mkConnBC(bc, id, 'host');
    bc.onmessage = e => { const m = e.data; if (m.to !== id) return; if (m.k === 'welcome') onOpen(c); else if (m.k === 'data') onData(m.d); };
    bc.postMessage({ k: 'hello', from: id, to: 'host' }); return { destroy() { bc.close(); } }; }
  let Peer; try { Peer = await loadPeer(); } catch (e) { onFail('La connexion n’a pas pu se charger. Vérifiez votre connexion internet.'); return null; }
  const peer = new Peer({ debug: 0 });
  peer.on('error', e => onFail(e && e.type === 'peer-unavailable' ? 'Aucune partie avec ce code.' : 'Connexion impossible (' + (e && e.type || 'erreur') + ').'));
  peer.on('open', () => { const c = peer.connect('miaou-' + code.toLowerCase(), { reliable: true, serialization: 'json' }); c.on('open', () => onOpen(c)); c.on('data', onData); c.on('close', onClose); c.on('error', onClose); });
  return peer;
}
let TOKEN = null;
function myToken() { if (TOKEN) return TOKEN; try { TOKEN = sessionStorage.getItem('miaou-token'); if (!TOKEN) { TOKEN = Math.random().toString(36).slice(2, 12); sessionStorage.setItem('miaou-token', TOKEN); } } catch (e) { TOKEN = Math.random().toString(36).slice(2, 12); } return TOKEN; }
const cleanName = n => String(n || '').replace(/[<>]/g, '').trim().slice(0, 20) || 'Joueur';
function newCode() { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let c = ''; for (let i = 0; i < 5; i++) c += A[Math.random() * A.length | 0]; return c; }
function leaveNet() { try { NET.peer && NET.peer.destroy && NET.peer.destroy(); } catch (e) {} NET.mode = 'local'; NET.peer = null; NET.conns = {}; NET.host = null; NET.lobby = []; NET.err = ''; }
async function hostGame(name) {
  leaveNet(); G = null; NET.mode = 'host'; NET.code = newCode(); NET.status = 'Ouverture…';
  NET.lobby = [{ name: cleanName(name), token: myToken(), host: true, online: true }]; ui.screen = 'lobby'; render();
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
    if (!L) { if (G) { c.send({ t: 'err', msg: 'La partie a déjà commencé.' }); return; } if (NET.lobby.length >= 5) { c.send({ t: 'err', msg: 'La partie est complète.' }); return; } L = { token }; NET.lobby.push(L); }
    L.name = cleanName(m.name); L.online = true; NET.conns[token] = c; c._token = token;
    if (G) c.send({ t: 'state', G });
    broadcastLobby(); render(); return;
  }
  if (!G || G.over) return;
  const pid = G.P.findIndex(P => P.token === c._token);
  if (pid < 0 || pid !== G.cur) { c.send({ t: 'err', msg: 'Ce n’est pas votre tour.' }); return; }
  const err = applyAction(m.t, m.x);
  if (err) c.send({ t: 'err', msg: err });
}
function broadcastLobby() { for (const k of Object.keys(NET.conns)) try { NET.conns[k].send({ t: 'lobby', lobby: NET.lobby.map(l => ({ name: l.name, online: !!l.online, host: !!l.host })), bots: NET.bots, code: NET.code }); } catch (e) {} }
function broadcast() { if (NET.mode !== 'host' || !G) return; for (const k of Object.keys(NET.conns)) try { NET.conns[k].send({ t: 'state', G }); } catch (e) {} }
function hostStart() {
  readHome();
  const humans = NET.lobby.map(l => ({ name: l.name, ai: false, token: l.token }));
  const nb = Math.max(0, Math.min(NET.bots, 5 - humans.length));
  const seats = humans.concat(BOTS.slice(0, nb).map(n => ({ name: n, ai: true })));
  if (seats.length < 2) { NET.err = 'Il faut au moins deux joueurs : ajoutez une IA ou attendez les autres.'; render(); return; }
  G = E.newGame(seats, ui.opts);
  G.online = true; G.P.forEach((P, i) => { if (seats[i].token) P.token = seats[i].token; });
  G.first = G.cur = Math.random() * G.n | 0;
  G.log.push({ t: 'auto', msg: `${G.P[G.cur].name} commence.` });
  ui.screen = 'game'; ui.sel = null; ui.lastCell = null; ui.modal = null; NET.err = '';
  broadcast(); render();
}
function replaceByAI(pid) {
  if (NET.mode !== 'host' || !G) return; const P = G.P[pid]; if (!P || P.ai || P.token === myToken()) return;
  P.ai = true; delete P.token; G.log.push({ t: 'auto', msg: `${P.name} est remplacé par une IA.` }); broadcast(); render();
}
async function joinGame(name, code) {
  leaveNet(); G = null; NET.mode = 'guest'; NET.code = code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); NET.status = 'Connexion…'; ui.screen = 'lobby'; render();
  NET.peer = await transportJoin(NET.code, c => { NET.host = c; NET.status = 'ok'; c.send({ t: 'hello', name: cleanName(name), token: myToken() }); render(); },
    m => guestMsg(m), () => { NET.status = 'lost'; NET.err = 'Connexion perdue avec l’hôte.'; render(); }, m => { NET.err = m; render(); });
}
function guestMsg(m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'lobby') { NET.lobby = m.lobby || []; NET.bots = m.bots | 0; render(); }
  else if (m.t === 'state') {
    const wasOver = G && G.over, prevMoves = G ? G.moves.length : 0;
    G = m.G; ui.screen = 'game';
    if (G.moves.length !== prevMoves) { const l = G.moves[G.moves.length - 1]; ui.lastCell = l && typeof l.dst === 'number' ? l.dst : null; ui.sel = null; }
    if (!humanTurn()) ui.sel = null;
    if (G.over && !wasOver) ui.modal = { t: 'end' };
    render();
  }
  else if (m.t === 'err') { NET.err = String(m.msg || 'Coup refusé.'); render(); setTimeout(() => { NET.err = ''; render(); }, 3000); }
}
// une action de jeu : jouée ici (local, hôte) ou envoyée à l'hôte (invité)
function act(t, x) {
  if (NET.mode === 'guest') { if (NET.host) NET.host.send({ t, x }); return; }
  const err = applyAction(t, x); if (err) { NET.err = err; render(); }
}
function applyAction(t, x) {
  if (!G || G.over) return 'Partie terminée.';
  if (t === 'move') { const mv = { src: x && x.src === 'red' ? 'red' : +(x && x.src), dst: x && typeof x.dst === 'number' ? x.dst : String(x && x.dst) }; if (!E.play(G, mv)) return 'Coup impossible.'; after(mv); return ''; }
  if (t === 'renew') { if (!E.doRenew(G)) return 'Renouvellement impossible.'; ui.sel = null; save(); broadcast(); render(); return ''; }
  if (t === 'pick') { if (!E.pickObj(G, String(x && x.k), +(x && x.i))) return 'Objectif impossible à prendre.'; after(null); return ''; }
  if (t === 'pass') { if (!E.mustPass(G)) return 'Vous pouvez encore jouer.'; E.pass(G); after(null); return ''; }
  return 'Action inconnue.';
}
function lobbyHTML() {
  const L = NET.lobby, host = NET.mode === 'host';
  const nH = L.length, maxB = Math.max(0, 5 - nH);
  return `<div class="card" style="max-width:640px;margin:auto">
    <h2>Partie en ligne ${NET.code ? esc(NET.code) : ''}</h2>
    ${NET.err ? `<p style="color:var(--red)"><b>${esc(NET.err)}</b></p>` : ''}
    ${host ? (NET.status === 'ready' ? `<p>Code à donner : <b style="font-size:28px;letter-spacing:3px">${esc(NET.code)}</b></p>${inviteLink(NET.code) ? `<p class="small">Ou ce lien : <code>${esc(inviteLink(NET.code))}</code> <button class="btn" data-act="copylink">Copier</button></p>` : ''}` : '<p>Ouverture de la partie…</p>')
      : (NET.status === 'ok' ? '<p>Connecté. L’hôte va lancer la partie.</p>' : NET.status === 'lost' ? '' : '<p>Connexion…</p>')}
    <h3>Joueurs</h3><ul>${L.map((l, i) => `<li><span style="color:${COLS[i]}">●</span> ${esc(l.name)}${l.host ? ' (hôte)' : ''}${l.online ? '' : ' <span class="muted">· hors ligne</span>'}</li>`).join('')}</ul>
    ${host ? `<p><b>IA en plus</b> <span class="seg" role="group">${Array.from({ length: maxB + 1 }, (_, n) => `<button data-act="bots" data-n="${n}" aria-pressed="${Math.min(NET.bots, maxB) === n}">${n}</button>`).join('')}</span></p>
      <p class="small muted">${nH + Math.min(NET.bots, maxB)} joueurs. Les variantes de l’accueil s’appliquent.</p>
      <div class="acts"><button class="btn go" data-act="hoststart">Lancer la partie</button><button class="btn" data-act="leave">Annuler</button></div>`
      : `<p class="small muted">IA en plus : ${NET.bots}</p><div class="acts"><button class="btn" data-act="leave">Quitter</button></div>`}
  </div>`;
}

// ---------- accueil ----------
function homeHTML() {
  const resume = G && !G.over;
  const heroB = ['foret', 'mer', 'montagne', 'desert', 'plaine', 'mer', 'desert', 'plaine', 'foret', 'montagne', 'montagne', 'foret', 'mer', 'plaine', 'desert', 'plaine', 'desert', 'foret', 'montagne', 'mer'];
  const heroA = { 1: 'loup', 3: 'tigre', 6: 'aigle', 8: 'panda', 12: 'grenouille', 14: 'loup', 17: 'tigre', 19: 'panda' };
  const o = ui.opts;
  const sel = (id, v, list) => `<select id="${id}">${list.map(([k, t]) => `<option value="${k}"${String(v) === String(k) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  return `<div class="home">
  <div class="hero" aria-hidden="true"><div class="g">${heroB.map((b, i) => `<div style="background-image:url(${IMG('b-' + b)})">${heroA[i] ? `<img src="${tokImg(heroA[i], i === 6)}" alt="">` : ''}</div>`).join('')}</div></div>
  <div class="card">
    <h2>Peuplez le parc ensemble, marquez seul</h2>${NET.err ? `<p style="color:var(--red)"><b>${esc(NET.err)}</b></p>` : ''}
    <p class="muted">À tour de rôle, prenez un animal dans la rivière et posez-le dans le paysage ou sur un de vos objectifs. Fin quand le paysage est plein.</p>
    ${resume ? `<p><button class="btn go" data-act="resume">Reprendre la partie en cours</button></p>` : ''}
    <p><b>Joueurs</b> <span class="seg" role="group">${[2, 3, 4, 5].map(n => `<button data-act="np" data-n="${n}" aria-pressed="${ui.nP === n}">${n}</button>`).join('')}</span></p>
    ${ui.seats.slice(0, ui.nP).map((s, i) => `<div class="seat"><input id="seat${i}" maxlength="20" placeholder="${i ? 'Prénom' : 'Votre prénom'}" value="${esc(s.name)}" aria-label="Joueur ${i + 1}" style="border-left:6px solid ${COLS[i]}">
      <span class="seg" role="group"><button data-act="ai" data-i="${i}" data-v="0" aria-pressed="${!s.ai}">Humain</button><button data-act="ai" data-i="${i}" data-v="1" aria-pressed="${s.ai}">IA</button></span></div>`).join('')}
    <p class="small muted">${ui.nP <= 3 ? `À ${ui.nP} joueurs : sans Grenouille ni Plaine. ` : ''}Grille ${window.SETUP[ui.nP].rows} × ${window.SETUP[ui.nP].cols}, ${window.SETUP[ui.nP].tok} jetons par animal.</p>
    <p><button class="btn go" data-act="start">Jouer sur cet écran</button></p>
    <div class="card" style="margin-top:12px;background:var(--bg)"><b>Jouer en ligne</b>
      ${ONLINE_OK ? `<p class="small muted">Chacun sur son appareil : l’hôte crée la partie et donne le code ; les places vides peuvent être des IA. Votre nom est celui du joueur 1.</p>
      <div class="acts"><button class="btn go" data-act="host">Créer une partie</button>
      <input id="jcode" maxlength="5" placeholder="CODE" value="${esc(INVITE)}" aria-label="Code de la partie" style="width:110px;min-height:44px;border-radius:10px;border:1px solid var(--line);background:var(--panel);color:var(--ink);padding:0 10px;text-transform:uppercase;font-size:16px">
      <button class="btn" data-act="join">Rejoindre</button></div>`
      : `<p class="small muted">Le jeu en ligne marche depuis la page publique : <a href="${ONLINE_URL}" target="_blank" rel="noopener">${ONLINE_URL.replace('https://', '')}</a></p>`}
    </div>
    <details class="var"><summary>Variantes</summary>
      <label>Forme : biome de la carte ${sel('o-formeBiome', o.formeBiome, [['all', 'toutes les cases dessus'], ['one', 'au moins une case dessus'], ['none', 'ignoré']])}</label>
      <label>Forme à 3 cases ${sel('o-formePV3', o.formePV3, [[4, '4 PV'], [5, '5 PV'], [6, '6 PV'], [8, '8 PV']])}</label>
      <label>Forme à 2 cases ${sel('o-formePV2', o.formePV2, [[2, '2 PV'], [3, '3 PV'], [4, '4 PV']])}</label>
      <label>Cartes Forme ${sel('o-formeSet', o.formeSet, [[3, 'à 3 cases'], [2, 'à 2 cases'], [0, 'toutes']])}</label>
      <label>Carte Animal ${sel('o-animalFace', o.animalFace, [['rouge', 'face rouge (biomes)'], ['verte', 'face verte (lignes/colonnes)'], ['hasard', 'au hasard']])}</label>
      <label>« À côté » ${sel('o-adj', o.adj, [[4, 'côtés (4 voisins)'], [8, 'avec diagonales (8)']])}</label>
      <label>Rivière renouvelée ${sel('o-discard', o.discard, [['out', 'jetons hors jeu'], ['bag', 'jetons remélangés']])}</label>
      <label>Rivière ${sel('o-riviere', o.riviere, [['3types', 'jusqu’à 3 animaux différents (piles)'], ['4', '4 jetons (règle v1)']])}</label>
      <label>Paysage ${sel('o-brouillard', o.brouillard, [[true, 'caché, révélé autour des animaux'], [false, 'tout visible']])}</label>
      <label>Objectifs ${sel('o-objectifs', o.objectifs, [['progressifs', 'Forme + Animal, puis 2 à gagner'], ['tous', 'les 4 dès le départ']])}</label>
      <label>Jeton rouge ${sel('o-redOnObj', o.redOnObj, [[true, 'paysage ou objectif'], [false, 'paysage seulement']])}</label>
    </details>
  </div></div>`;
}
function readHome() {
  ui.seats.slice(0, ui.nP).forEach((s, i) => { const el = $('#seat' + i); if (el) s.name = el.value.trim(); });
  const num = ['formePV3', 'formePV2', 'formeSet', 'adj'];
  for (const k of Object.keys(window.DEFAULT_OPTS)) {
    const el = $('#o-' + k); if (!el) continue;
    ui.opts[k] = (k === 'redOnObj' || k === 'brouillard') ? el.value === 'true' : num.includes(k) ? +el.value : el.value;
  }
}
function start() {
  readHome();
  const seats = ui.seats.slice(0, ui.nP).map((s, i) => ({ name: s.name || (s.ai ? BOTS[i] : (i ? 'Joueur ' + (i + 1) : 'Vous')), ai: s.ai }));
  if (!seats.some(s => !s.ai)) seats[0].ai = false;
  G = E.newGame(seats, ui.opts);
  G.first = G.cur = Math.random() * G.n | 0;
  G.log.push({ t: 'auto', msg: `${G.P[G.cur].name} commence.` });
  ui.screen = 'game'; ui.sel = null; ui.lastCell = null; ui.modal = null;
  save(); render();
}

// ---------- partie ----------
const isAI = i => G.P[i].ai;
const mine = i => NET.mode === 'local' ? !G.P[i].ai : G.P[i].token === myToken();
const humanTurn = () => G && !G.over && mine(G.cur);
function srcAnimal(src) { return E.animalOfSrc(G, G.cur, src); }
function gains(src) {
  const p = G.cur, a = srcAnimal(src), isRed = src === 'red', base = E.score(G, p).total, out = {};
  for (const d of E.legalDst(G, p, a, isRed)) {
    const H = E.light(G);
    if (typeof d === 'number') H.grid[d].t = { a, red: isRed, p }; else H.P[p].obj[d].a = a;
    out[d] = E.score(H, p).total - base;
  }
  return out;
}
function cardImg(p, k) {
  const P = G.P[p], o = P.obj;
  if (k === 'ani') return P.face === 'verte' ? 'lig-' + o.ani : 'ani-' + o.ani;
  if (k === 'cote') return 'cote-' + o.cote.p;
  if (k === 'hab') return 'hab-' + o.hab.b;
  return o.forme.id;
}
function objText(p, k) {
  const P = G.P[p], o = P.obj, a = o[k] && o[k].a ? AN(o[k].a).n : null;
  if (k === 'ani') return P.face === 'verte'
    ? `${AN(o.ani).n} : 1 PV par ligne et 1 PV par colonne où il est présent. Toujours actif.`
    : `${AN(o.ani).n} présent dans des biomes différents : 1 / 2 / 5 / 9 / 15 PV pour 1 / 2 / 3 / 4 / 5 biomes. Toujours actif. Le jeton rouge est un ${AN(o.ani).n} réservé à ce joueur.`;
  if (k === 'cote') return `Posez un animal (autre que ${AN(o.cote.p).n}) : chaque jeton de cet animal qui touche${G.O.adj === 8 ? ' (diagonales comprises)' : ''} au moins un ${AN(o.cote.p).n} compte. 1-2-4-6-8-10 PV… ${a ? `Animal posé : ${a}.` : 'Aucun animal posé.'}`;
  if (k === 'hab') return `Posez un animal : chaque jeton de cet animal en ${BI(o.hab.b).n} compte. 1-4-9-16-25-36 PV. ${a ? `Animal posé : ${a}.` : 'Aucun animal posé.'}`;
  const f = E.formeById(o.forme.id), bm = G.O.formeBiome;
  return `Posez un animal : réalisez cette forme (pivotée ou retournée) avec cet animal${bm === 'all' ? `, toutes les cases en ${BI(f.b).n}` : bm === 'one' ? `, au moins une case en ${BI(f.b).n}` : ''}. ${E.formePV(G, f)} PV, une seule fois. ${a ? `Animal posé : ${a}.` : 'Aucun animal posé.'}`;
}
function objHTML(p, k, g, S) {
  const P = G.P[p], o = P.obj;
  if (!o[k]) {
    const done = [P.rew.forme ? '' : 'forme réalisée', P.rew.pv5 ? '' : '5 PV'].filter(Boolean);
    return `<div class="ob slot"><span>${OBJN[k]}</span><small>${done.length ? 'à gagner : ' + done.join(' ou ') : 'plus de carte'}</small></div>`;
  }
  const img = cardImg(p, k), spot = SPOT[k === 'ani' ? (P.face === 'verte' ? 'lig' : 'ani') : k];
  let tok = '';
  if (k === 'ani') { if (P.red) tok = `<img class="tk" src="${tokImg(o.ani, true)}" alt="jeton rouge" style="left:${spot[0]}%;top:${spot[1]}%">`; }
  else if (o[k].a) tok = `<img class="tk" src="${tokImg(o[k].a, o[k].red)}" alt="${AN(o[k].a).n}" style="left:${spot[0]}%;top:${spot[1]}%">`;
  const can = p === G.cur && g && k in g;
  return `<button class="ob${can ? ' can' : ''}" data-act="${can ? 'dst' : 'zoom'}" data-d="${k}" data-p="${p}" data-k="${k}" aria-label="${OBJN[k]} : ${esc(objText(p, k))}">
    <img class="c" src="${IMG(img)}" alt="" loading="lazy">${tok}<span class="pts">${S[k].pts} PV</span>${can ? `<span class="gain">+${g[k]}</span>` : ''}</button>`;
}
function gameHTML() {
  const g = humanTurn() && ui.sel !== null ? gains(ui.sel) : null;
  const scores = G.P.map((_, i) => E.score(G, i));
  const cur = G.P[G.cur];
  const hl = new Set(ui.hl || []);
  const board = G.grid.map((c, i) => {
    const can = g && i in g;
    if (!G.vis[i]) return `<div class="cell hid" aria-label="paysage caché"></div>`;
    return `<button class="cell${can ? ' can' : ''}${hl.has(i) ? ' hl' : ''}${ui.lastCell === i ? ' last' : ''}" style="background-image:url(${IMG('b-' + c.b)})" ${can ? `data-act="dst" data-d="${i}"` : 'tabindex="-1"'} aria-label="${BI(c.b).n}${c.t ? ', ' + AN(c.t.a).n : ''}">
      ${c.t ? `<img class="tk" src="${tokImg(c.t.a, c.t.red)}" alt="">` : ''}
      ${can ? `<span class="gain">${g[i] ? '+' + g[i] : '0'}</span>` : ''}</button>`;
  }).join('');
  let status;
  if (G.over) status = `Partie terminée : ${G.winners.map(i => esc(G.P[i].name)).join(' et ')} ${G.winners.length > 1 ? 'gagnent' : 'gagne'} !`;
  else if (isAI(G.cur)) status = `<span class="dot" style="background:${COLS[G.cur]}"></span>${esc(cur.name)} réfléchit…`;
  else if (!mine(G.cur)) status = `<span class="dot" style="background:${COLS[G.cur]}"></span>${esc(cur.name)} joue…`;
  else if (G.pick !== null) status = `<span class="dot" style="background:${COLS[G.cur]}"></span>${esc(cur.name)} : choisissez un nouvel objectif ${E.pickable(G, G.cur).map(k => OBJN[k]).join(' ou ')}`;
  else if (E.mustPass(G)) status = `<span class="dot" style="background:${COLS[G.cur]}"></span>${esc(cur.name)} : aucun coup possible`;
  else status = `<span class="dot" style="background:${COLS[G.cur]}"></span>${esc(cur.name)} : ${ui.sel === null ? 'choisissez un animal' : 'où le poser ?'}${G.last ? ' (dernier tour : objectifs seulement)' : ''}`;
  const myTurn = humanTurn();
  const canTake = myTurn && G.pick === null;
  const stacks = []; G.river.forEach((a, i) => { const st = stacks.find(x => x.a === a); if (st) st.n++; else stacks.push({ a, i, n: 1 }); });
  const river = stacks.map(({ a, i, n }) => `<button class="tok${n > 1 ? ' stack' : ''}" data-act="src" data-s="${i}" aria-pressed="${ui.sel === i}" ${canTake ? '' : 'disabled'} aria-label="${AN(a).n}${n > 1 ? ' ×' + n : ''}"><img src="${tokImg(a)}" alt="">${n > 1 ? `<span class="nb">×${n}</span>` : ''}</button>`).join('');
  const pk = myTurn && G.pick !== null ? E.pickable(G, G.cur) : [];
  const objRivers = G.objDeck ? `<div class="card rv orv">${E.NEWOBJ.map(k => `<div><b>${OBJN[k]}</b> <span class="bagn">· ${G.objDeck[k].length} en réserve</span>
      <div class="orow">${G.objRiver[k].map((c, j) => `<button class="oc${pk.includes(k) ? ' can' : ''}" data-act="${pk.includes(k) ? 'pick' : 'zoomc'}" data-k="${k}" data-i="${j}" aria-label="${OBJN[k]} ${k === 'cote' ? AN(c).n : BI(c).n}"><img src="${IMG((k === 'cote' ? 'cote-' : 'hab-') + c)}" alt=""></button>`).join('') || '<span class="muted small">plus de carte</span>'}</div></div>`).join('')}</div>` : '';
  const red = canTake && cur.red ? `<span class="sep"></span><button class="tok" data-act="src" data-s="red" aria-pressed="${ui.sel === 'red'}" aria-label="Votre jeton rouge (${AN(cur.obj.ani).n})" title="Jeton rouge : une fois par partie"><img src="${tokImg(cur.obj.ani, true)}" alt=""></button>` : '';
  const logs = G.log.slice(-30).map(l => `<li>${esc(logText(l))}</li>`).reverse().join('');
  return `<div class="game">
  <div><p class="status">${status}</p>${NET.err ? `<p style="color:var(--red)"><b>${esc(NET.err)}</b></p>` : ''}
    <div class="card rv"><b>Rivière</b> <span class="bagn">· pioche : ${G.bag.length} jeton${G.bag.length > 1 ? 's' : ''}</span>
      <div class="river" style="margin-top:8px">${river || '<span class="muted">vide</span>'}${red}</div>
      <div class="acts" style="margin-top:10px">
        ${myTurn && E.canRenew(G) ? '<button class="btn" data-act="renew">Renouveler la rivière (3 identiques)</button>' : ''}
        ${myTurn && E.mustPass(G) ? '<button class="btn go" data-act="pass">Passer</button>' : ''}
        ${myTurn && ui.sel !== null ? '<button class="btn" data-act="unsel">Annuler</button>' : ''}
        ${G.over ? '<button class="btn go" data-act="end">Voir les scores</button><button class="btn" data-act="home">Nouvelle partie</button>' : ''}
      </div></div>
    <div class="board" style="grid-template-columns:repeat(${G.cols},minmax(0,1fr))">${board}</div>
    <p class="small muted">${G.O.brouillard ? 'Poser un animal révèle les paysages voisins. ' : ''}Survolez ou touchez une carte objectif pour voir les cases qui comptent.</p>
    ${objRivers}</div>
  <div class="side">
    <div class="players">${G.P.map((P, i) => `<div class="pl${i === G.cur && !G.over ? ' cur' : ''}" style="--c:${COLS[i]}"><h3><span class="dot"></span>${esc(P.name)}${P.ai ? ' <small class="muted">(IA)</small>' : ''}${NET.mode === 'host' && !P.ai && P.token !== myToken() && !G.over ? ` <button class="btn" style="min-height:32px;font-size:13px" data-act="toai" data-p="${i}">→ IA</button>` : ''}<span class="sc">${scores[i].total} PV</span></h3>
      <div class="objs">${['forme', 'cote', 'hab', 'ani'].map(k => objHTML(i, k, i === G.cur ? g : null, scores[i])).join('')}</div></div>`).join('')}</div>
    <details class="card"><summary><b>Journal</b></summary><ul class="log">${logs}</ul></details>
  </div></div>`;
}
function dstName(p, d) { return typeof d === 'number' ? `en ${BI(G.grid[d].b).n} (ligne ${(d / G.cols | 0) + 1}, colonne ${d % G.cols + 1})` : `sur son objectif ${OBJN[d]}`; }
function logText(l) {
  if (l.t === 'pick') return `${G.P[l.p].name} prend l’objectif ${OBJN[l.k]} (${l.k === 'cote' ? AN(l.card).n : BI(l.card).n}).`;
  if (l.t === 'move') return `${G.P[l.p].name} pose ${l.red ? 'son jeton rouge (' + AN(l.a).n + ')' : 'un ' + AN(l.a).n} ${dstName(l.p, l.dst)}.`;
  return l.msg || '';
}

// ---------- tours ----------
let aiTimer = null;
function schedule() {
  clearTimeout(aiTimer);
  if (!G || G.over || ui.screen !== 'game' || NET.mode === 'guest') return;
  if (isAI(G.cur)) aiTimer = setTimeout(aiStep, 750);
}
function aiStep() {
  if (!G || G.over || !isAI(G.cur)) return;
  if (G.pick !== null) { const pk = E.aiPick(G); if (pk) E.pickObj(G, pk.k, pk.i); return after(null); }
  if (E.mustPass(G)) { E.pass(G); return after(null); }
  if (E.aiWantsRenew(G)) E.doRenew(G);
  const mv = E.aiChoose(G);
  if (!mv) { E.pass(G); return after(null); }
  E.play(G, mv); after(mv);
}
function after(mv) {
  ui.sel = null; ui.hl = null;
  ui.lastCell = mv && typeof mv.dst === 'number' ? mv.dst : null;
  if (G.over) { sendGame(); ui.modal = { t: 'end' }; }
  save(); broadcast(); render();
}
function humanDst(d) {
  if (!humanTurn() || ui.sel === null) return;
  act('move', { src: ui.sel, dst: typeof d === 'string' && /^\d+$/.test(d) ? +d : d });
}

// ---------- fin ----------
function endHTML() {
  const S = G.scores || G.P.map((_, i) => E.score(G, i));
  const order = G.P.map((_, i) => i).sort((a, b) => S[b].total - S[a].total);
  return `<h2>${G.winners.length > 1 ? 'Égalité !' : esc(G.P[G.winners[0]].name) + ' gagne !'}</h2>
  <table class="sc"><tr><th>Joueur</th><th>Forme</th><th>À côté</th><th>Habitat</th><th>Animal</th><th>Total</th></tr>
  ${order.map(i => `<tr class="${G.winners.includes(i) ? 'win' : ''}"><td><span style="color:${COLS[i]}">●</span> ${esc(G.P[i].name)}</td><td>${S[i].forme.pts}</td><td>${S[i].cote.pts}</td><td>${S[i].hab.pts}</td><td>${S[i].ani.pts}</td><td><b>${S[i].total}</b></td></tr>`).join('')}</table>
  <p class="small muted">${order.map(i => `<b>${esc(G.P[i].name)}</b> · Forme : ${esc(S[i].forme.detail)} · À côté : ${esc(S[i].cote.detail)} · Habitat : ${esc(S[i].hab.detail)} · Animal : ${esc(S[i].ani.detail)}`).join('<br>')}</p>
  <div class="acts"><button class="btn go" data-act="home">Nouvelle partie</button><button class="btn" data-act="fb">Donner mon avis</button><button class="btn" data-act="close">Voir le paysage</button></div>`;
}

// ---------- règles ----------
function rulesHTML() {
  const o = ui.opts;
  return `<h2>Règles de Miaou²</h2>
  <p>De 2 à 5 joueurs, 15 minutes. Vous peuplez ensemble un paysage d’animaux, mais chacun marque des points avec ses propres objectifs.</p>
  <h3>Mise en place</h3>
  <p>Paysage de 4×4 (2 joueurs), 4×5 (3), 5×5 (4) ou 5×6 (5) tuiles biomes${o.brouillard ? ', faces cachées sauf les 4 tuiles centrales' : ''}. À 2 et 3 joueurs, ni Grenouille ni Plaine. ${o.objectifs === 'progressifs' ? 'Chaque joueur reçoit 2 objectifs : Forme et Animal (avec le jeton rouge de cet animal). Deux rivières d’objectifs sont révélées : À côté et Habitat.' : 'Chaque joueur reçoit 4 objectifs : Forme, À côté, Habitat et Animal, et le jeton rouge de l’animal de sa carte Animal.'} ${o.riviere === '3types' ? 'On révèle des jetons jusqu’à avoir 3 animaux différents ; les animaux identiques s’empilent.' : 'Rivière de 4 jetons.'}</p>
  <h3>Tour de jeu</h3>
  <p>1. Prenez un jeton de la rivière, ou une fois par partie votre jeton rouge.${o.riviere === '3types' ? '' : ' S’il y a 3 animaux identiques dans la rivière, vous pouvez d’abord la renouveler ; à 4 identiques, elle est renouvelée d’office.'}<br>
  2. Posez-le sur une case libre${o.brouillard ? ' et visible' : ''} du paysage, ou sur un de vos objectifs libres : il fixe alors l’animal de cet objectif (sur « À côté », il doit être différent de l’animal imprimé).${o.brouillard ? ' Poser un animal révèle les tuiles voisines (côtés).' : ''}<br>
  3. La rivière est complétée.${o.objectifs === 'progressifs' ? '<br>4. À la fin de votre tour, si votre forme est réalisée, puis quand vous atteignez 5 PV, prenez un nouvel objectif dans une rivière d’objectifs : un À côté et un Habitat (deux types différents).' : ''}</p>
  <h3>Fin et décompte</h3>
  <p>Quand le paysage est plein, on termine le tour (les derniers joueurs ne peuvent plus que poser sur leurs objectifs). Seuls les objectifs avec un jeton comptent, sauf Animal, toujours actif. Le jeton rouge compte comme son animal.</p>
  <ul>
    <li><b>Forme</b> : la forme (pivotée ou retournée) réalisée avec l’animal posé${o.formeBiome === 'all' ? ', toutes ses cases sur le biome de la carte' : o.formeBiome === 'one' ? ', au moins une case sur le biome de la carte' : ''} : ${o.formePV3} PV (3 cases) ou ${o.formePV2} PV (2 cases), une seule fois.</li>
    <li><b>À côté</b> : chaque jeton de l’animal posé qui touche${+o.adj === 8 ? ' (diagonales comprises)' : ' par un côté'} au moins un animal imprimé sur la carte : 1-2-4-6-8-10 PV…</li>
    <li><b>Habitat</b> : chaque jeton de l’animal posé dans le biome de la carte : 1-4-9-16-25-36 PV.</li>
    <li><b>Animal</b> : ${o.animalFace === 'verte' ? '1 PV par ligne et 1 PV par colonne où l’animal est présent.' : 'nombre de biomes différents où l’animal est présent : 1-2-5-9-15 PV.'}${o.animalFace === 'hasard' ? ' (face tirée au hasard pour chaque joueur : la face verte donne 1 PV par ligne et par colonne.)' : ''}</li>
  </ul>
  <p>Le plus de points gagne ; en cas d’égalité, la victoire est partagée.</p>
  <p class="small muted">Jeu de Yoël Sayada, Enguerran Meurisse, Renaud et Pierrick Libralesso. Version jouable ${VER}. Les réglages en cours viennent des « Variantes » de l’accueil.</p>`;
}

// ---------- retours (formulaire commun) ----------
function partieText() {
  if (!G) return `Miaou² ${VER} – pas de partie en cours.`;
  const S = G.P.map((_, i) => E.score(G, i));
  const L = [`Miaou² ${VER} · ${G.n} joueurs${G.online ? ' (en ligne)' : ''} · ${G.over ? 'partie finie' : 'tour ' + G.turn} · options ${JSON.stringify(G.O)}`];
  G.P.forEach((P, i) => {
    const o = P.obj, f = E.formeById(o.forme.id);
    L.push(`${P.name}${P.ai ? ' (IA)' : ''} : ${S[i].total} PV — Forme ${f.id} ${f.b} ${f.c.length} cases [${o.forme.a || '-'}] ${S[i].forme.pts} · À côté ${o.cote ? o.cote.p + ' [' + (o.cote.a || '-') + ']' : '(pas gagné)'} ${S[i].cote.pts} · Habitat ${o.hab ? o.hab.b + ' [' + (o.hab.a || '-') + ']' : '(pas gagné)'} ${S[i].hab.pts} · Animal ${o.ani} (${P.face}) ${S[i].ani.pts}${P.red ? ' · rouge non utilisé' : ''}`);
  });
  L.push('Paysage : ' + Array.from({ length: G.rows }, (_, r) => G.grid.slice(r * G.cols, (r + 1) * G.cols).map(c => (G.vis && !G.vis[G.grid.indexOf(c)] ? '?' : '') + c.b.slice(0, 3) + (c.t ? ':' + c.t.a.slice(0, 3) + (c.t.red ? '*' : '') : '')).join(' ')).join(' / '));
  let t = L.join('\n');
  if (t.length > 1500) t = t.slice(0, 1490) + '…';
  return t;
}
function gameJSON() {
  return JSON.stringify({ v: VER, n: G.n, O: G.O, started: G.started, first: G.first, winners: G.winners,
    grid: G.grid.map(c => [c.b, c.t ? c.t.a : null, c.t ? c.t.p : null, c.t ? +c.t.red : 0]),
    players: G.P.map((P, i) => ({ n: P.name, ai: P.ai, face: P.face, obj: P.obj, score: G.scores ? G.scores[i].total : null })),
    moves: G.moves.map(m => [m.p, m.a, m.red ? 1 : 0, m.dst]) });
}
function gamesURL() {
  const q = new URLSearchParams({ usp: 'pp_url' });
  q.set(GAMES.e.jeu, JEU); q.set(GAMES.e.version, VER); q.set(GAMES.e.partie, G ? gameJSON() : '');
  return GAMES.view + '?' + q.toString();
}
async function sendGame() {
  if (!STANDALONE || !G || G.sent) return;
  G.sent = true;
  const body = new FormData();
  body.set(GAMES.e.jeu, JEU); body.set(GAMES.e.version, VER); body.set(GAMES.e.partie, gameJSON());
  try { await fetch(GAMES.action, { method: 'POST', mode: 'no-cors', body }); } catch (e) { G.sent = false; }
}
const myName = () => ui.pseudo || (G ? (G.P.find(P => !P.ai) || G.P[0]).name : '');
function retoursURL() {
  const q = new URLSearchParams({ usp: 'pp_url' });
  q.set(RETOURS.e.jeu, JEU); q.set(RETOURS.e.version, VER); q.set(RETOURS.e.pseudo, myName());
  q.set(RETOURS.e.type, ui.type); q.set(RETOURS.e.commentaire, ui.comment); q.set(RETOURS.e.contexte, partieText());
  return RETOURS.view + '?' + q.toString();
}
async function sendRetour() {
  readFb();
  if (!ui.comment.trim()) { ui.fbMsg = 'Écrivez d’abord votre message.'; return renderModal(); }
  const body = new FormData();
  body.set(RETOURS.e.jeu, JEU); body.set(RETOURS.e.version, VER); body.set(RETOURS.e.pseudo, myName() || 'Anonyme');
  body.set(RETOURS.e.type, ui.type); body.set(RETOURS.e.commentaire, ui.comment.trim()); body.set(RETOURS.e.contexte, partieText());
  try {
    await fetch(RETOURS.action, { method: 'POST', mode: 'no-cors', body });
    ui.comment = ''; ui.fbMsg = 'Merci ! Message envoyé à Claude.'; save();
  } catch (e) { ui.fbMsg = 'Envoi impossible : utilisez « Ouvrir le formulaire pré-rempli ».'; }
  renderModal();
}
function readFb() {
  const n = $('#fbn'), t = $('#fbt'), c = $('#fbc');
  if (n) ui.pseudo = n.value.trim(); if (t) ui.type = t.value; if (c) ui.comment = c.value;
}
function fbHTML() {
  return `<h2>Parler à Claude</h2>
  <p>Vos remarques arrivent dans le formulaire commun « Retours – Jeux jouables » (jeu = Miaou²). Claude les lit pour corriger les règles, l’IA et l’interface.</p>
  <label class="fbl">Pseudo<input id="fbn" maxlength="40" value="${esc(myName())}"></label>
  <label class="fbl">Type<select id="fbt">${RETOURS.types.map(t => `<option${t === ui.type ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
  <label class="fbl">Message<textarea id="fbc" rows="5" placeholder="Bug, règle mal comprise, objectif trop fort, idée…">${esc(ui.comment)}</textarea></label>
  <div class="acts">${STANDALONE ? '<button class="btn go" data-act="send">Envoyer</button>' : ''}<a class="btn ${STANDALONE ? '' : 'go'}" id="formlink" href="${esc(retoursURL())}" target="_blank" rel="noopener">Ouvrir le formulaire pré-rempli</a></div>
  <p class="small muted" aria-live="polite">${esc(ui.fbMsg)}</p>
  <details><summary>Contexte joint automatiquement</summary><pre>${esc(partieText())}</pre></details>
  ${G && G.over && !STANDALONE ? `<p class="small"><a href="${esc(gamesURL())}" target="_blank" rel="noopener">Envoyer aussi le détail de la partie</a> (sert à améliorer l’IA)</p>` : ''}`;
}

// ---------- rendu ----------
function renderModal() {
  const m = ui.modal;
  if (!m) { modal.innerHTML = ''; return; }
  let body = '';
  if (m.t === 'rules') body = rulesHTML();
  else if (m.t === 'fb') body = fbHTML();
  else if (m.t === 'end') body = endHTML();
  else if (m.t === 'card') body = `<h2>${OBJN[m.k]}</h2><img class="zoomc" src="${IMG((m.k === 'cote' ? 'cote-' : 'hab-') + m.c)}" alt=""><p>${m.k === 'cote' ? `Chaque jeton de l’animal posé qui touche au moins un ${AN(m.c).n} : 1-2-4-6-8-10 PV…` : `Chaque jeton de l’animal posé en ${BI(m.c).n} : 1-4-9-16-25-36 PV.`} On gagne une carte en réalisant sa forme, puis en atteignant 5 PV (une À côté et une Habitat).</p>`;
  else if (m.t === 'zoom') body = `<h2>${esc(G.P[m.p].name)} · ${OBJN[m.k]}</h2><img class="zoomc" src="${IMG(cardImg(m.p, m.k))}" alt=""><p>${esc(objText(m.p, m.k))}</p><p><b>${E.score(G, m.p)[m.k].pts} PV</b> · ${esc(E.score(G, m.p)[m.k].detail)}</p>`;
  modal.innerHTML = `<div class="overlay" data-act="close"><div class="panel" role="dialog" aria-modal="true"><button class="x" data-act="close" aria-label="Fermer">×</button>${body}</div></div>`;
}
function render() {
  $('#ver').textContent = VER;
  app.innerHTML = ui.screen === 'lobby' && NET.mode !== 'local' ? lobbyHTML() : ui.screen === 'game' && G ? gameHTML() : homeHTML();
  renderModal();
  schedule();
}

// ---------- événements ----------
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t) return;
  const what = t.dataset.act;
  if (what === 'close' && t.classList.contains('overlay') && e.target !== t) return;
  switch (what) {
    case 'np': readHome(); ui.nP = +t.dataset.n; render(); break;
    case 'ai': readHome(); { const s = ui.seats[+t.dataset.i]; s.ai = t.dataset.v === '1'; if (s.ai && !s.name) s.name = BOTS[+t.dataset.i]; } render(); break;
    case 'start': start(); break;
    case 'resume': ui.screen = 'game'; render(); break;
    case 'home': clearTimeout(aiTimer); if (NET.mode !== 'local') { leaveNet(); G = null; load(); } ui.screen = 'home'; ui.modal = null; save(); render(); break;
    case 'host': readHome(); hostGame(ui.seats[0].name || 'Hôte'); break;
    case 'join': { readHome(); const c = ($('#jcode') || {}).value || ''; if (c.trim().length < 5) { alertMsg('Entrez le code à 5 caractères.'); break; } joinGame(ui.seats[0].name || 'Invité', c); } break;
    case 'leave': leaveNet(); G = null; load(); ui.screen = 'home'; render(); break;
    case 'bots': NET.bots = +t.dataset.n; broadcastLobby(); render(); break;
    case 'hoststart': hostStart(); break;
    case 'toai': replaceByAI(+t.dataset.p); break;
    case 'copylink': try { navigator.clipboard.writeText(inviteLink(NET.code)).then(() => { t.textContent = 'Copié'; }, () => {}); } catch (e) {} break;
    case 'rules': ui.modal = { t: 'rules' }; renderModal(); break;
    case 'fb': ui.fbMsg = ''; ui.modal = { t: 'fb' }; renderModal(); break;
    case 'end': ui.modal = { t: 'end' }; renderModal(); break;
    case 'close': readFb(); ui.modal = null; renderModal(); break;
    case 'send': sendRetour(); break;
    case 'src': if (humanTurn()) { const s = t.dataset.s === 'red' ? 'red' : +t.dataset.s; ui.sel = ui.sel === s ? null : s; render(); } break;
    case 'unsel': ui.sel = null; render(); break;
    case 'dst': humanDst(t.dataset.d); break;
    case 'renew': if (humanTurn()) act('renew'); break;
    case 'pass': if (humanTurn()) act('pass'); break;
    case 'pick': if (humanTurn()) act('pick', { k: t.dataset.k, i: +t.dataset.i }); break;
    case 'zoomc': ui.modal = { t: 'card', k: t.dataset.k, c: G.objRiver[t.dataset.k][+t.dataset.i] }; renderModal(); break;
    case 'zoom': ui.modal = { t: 'zoom', p: +t.dataset.p, k: t.dataset.k }; renderModal(); break;
  }
});
document.addEventListener('input', e => { if (e.target.closest('#modal')) { readFb(); const a = $('#formlink'); if (a) a.href = retoursURL(); } });
// survol d'un objectif : cases qui comptent
const hover = e => {
  const t = e.target.closest('.ob'); if (!G || ui.screen !== 'game') return;
  const cells = t ? E.score(G, +t.dataset.p)[t.dataset.k].cells : null;
  if (JSON.stringify(cells) === JSON.stringify(ui.hl)) return;
  ui.hl = cells;
  document.querySelectorAll('.cell').forEach((c, i) => c.classList.toggle('hl', !!cells && cells.includes(i)));
};
document.addEventListener('pointerover', hover);
document.addEventListener('focusin', hover);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && ui.modal) { ui.modal = null; renderModal(); } });

function alertMsg(m) { NET.err = m; render(); setTimeout(() => { NET.err = ''; render(); }, 3000); }
const boot = d => { load(d && d.G !== undefined ? d : null); render(); };
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot();
}
