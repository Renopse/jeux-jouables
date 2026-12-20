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
  try { localStorage.setItem('miaou', JSON.stringify({ G, ui: { nP: ui.nP, seats: ui.seats, opts: ui.opts, pseudo: ui.pseudo, comment: ui.comment, type: ui.type, screen: ui.screen } })); } catch (e) {}
}
function load(d) {
  if (!d) try { d = JSON.parse(localStorage.getItem('miaou') || 'null'); } catch (e) { d = null; }
  if (!d) return;
  if (d.ui) Object.assign(ui, d.ui);
  ui.opts = Object.assign({}, window.DEFAULT_OPTS, ui.opts);
  if (d.G && d.G.v === VER) G = d.G; else if (ui.screen === 'game') ui.screen = 'home';
}
window.claude?.hot?.snapshot?.(() => ({ G, ui: { nP: ui.nP, seats: ui.seats, opts: ui.opts, pseudo: ui.pseudo, comment: ui.comment, type: ui.type, screen: ui.screen } }));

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
    <h2>Peuplez le parc ensemble, marquez seul</h2>
    <p class="muted">À tour de rôle, prenez un animal dans la rivière et posez-le dans le paysage ou sur un de vos objectifs. Fin quand le paysage est plein.</p>
    ${resume ? `<p><button class="btn go" data-act="resume">Reprendre la partie en cours</button></p>` : ''}
    <p><b>Joueurs</b> <span class="seg" role="group">${[2, 3, 4, 5].map(n => `<button data-act="np" data-n="${n}" aria-pressed="${ui.nP === n}">${n}</button>`).join('')}</span></p>
    ${ui.seats.slice(0, ui.nP).map((s, i) => `<div class="seat"><input id="seat${i}" maxlength="20" placeholder="${i ? 'Prénom' : 'Votre prénom'}" value="${esc(s.name)}" aria-label="Joueur ${i + 1}" style="border-left:6px solid ${COLS[i]}">
      <span class="seg" role="group"><button data-act="ai" data-i="${i}" data-v="0" aria-pressed="${!s.ai}">Humain</button><button data-act="ai" data-i="${i}" data-v="1" aria-pressed="${s.ai}">IA</button></span></div>`).join('')}
    <p class="small muted">${ui.nP <= 3 ? `À ${ui.nP} joueurs : sans Grenouille ni Plaine. ` : ''}Grille ${window.SETUP[ui.nP].rows} × ${window.SETUP[ui.nP].cols}, ${window.SETUP[ui.nP].tok} jetons par animal.</p>
    <p><button class="btn go" data-act="start">Jouer</button></p>
    <details class="var"><summary>Variantes (points de règle à confirmer)</summary>
      <label>Forme : biome de la carte ${sel('o-formeBiome', o.formeBiome, [['all', 'toutes les cases dessus'], ['one', 'au moins une case dessus'], ['none', 'ignoré']])}</label>
      <label>Forme à 3 cases ${sel('o-formePV3', o.formePV3, [[4, '4 PV'], [5, '5 PV'], [6, '6 PV'], [8, '8 PV']])}</label>
      <label>Forme à 2 cases ${sel('o-formePV2', o.formePV2, [[2, '2 PV'], [3, '3 PV'], [4, '4 PV']])}</label>
      <label>Cartes Forme ${sel('o-formeSet', o.formeSet, [[3, 'à 3 cases'], [2, 'à 2 cases'], [0, 'toutes']])}</label>
      <label>Carte Animal ${sel('o-animalFace', o.animalFace, [['rouge', 'face rouge (biomes)'], ['verte', 'face verte (lignes/colonnes)'], ['hasard', 'au hasard']])}</label>
      <label>« À côté » ${sel('o-adj', o.adj, [[4, 'côtés (4 voisins)'], [8, 'avec diagonales (8)']])}</label>
      <label>Rivière renouvelée ${sel('o-discard', o.discard, [['out', 'jetons hors jeu'], ['bag', 'jetons remélangés']])}</label>
      <label>Jeton rouge ${sel('o-redOnObj', o.redOnObj, [[true, 'paysage ou objectif'], [false, 'paysage seulement']])}</label>
    </details>
  </div></div>`;
}
function readHome() {
  ui.seats.slice(0, ui.nP).forEach((s, i) => { const el = $('#seat' + i); if (el) s.name = el.value.trim(); });
  const num = ['formePV3', 'formePV2', 'formeSet', 'adj'];
  for (const k of Object.keys(window.DEFAULT_OPTS)) {
    const el = $('#o-' + k); if (!el) continue;
    ui.opts[k] = k === 'redOnObj' ? el.value === 'true' : num.includes(k) ? +el.value : el.value;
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
const humanTurn = () => G && !G.over && !isAI(G.cur);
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
  const P = G.P[p], o = P.obj, img = cardImg(p, k), spot = SPOT[k === 'ani' ? (P.face === 'verte' ? 'lig' : 'ani') : k];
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
    return `<button class="cell${can ? ' can' : ''}${hl.has(i) ? ' hl' : ''}" style="background-image:url(${IMG('b-' + c.b)})" ${can ? `data-act="dst" data-d="${i}"` : 'tabindex="-1"'} aria-label="${BI(c.b).n}${c.t ? ', ' + AN(c.t.a).n : ''}">
      ${c.t ? `<img class="tk${ui.lastCell === i ? ' new' : ''}" src="${tokImg(c.t.a, c.t.red)}" alt="">${c.t.red ? '' : `<span class="own" style="background:${COLS[c.t.p]}" title="posé par ${esc(G.P[c.t.p].name)}"></span>`}` : ''}
      ${can ? `<span class="gain">${g[i] ? '+' + g[i] : '0'}</span>` : ''}</button>`;
  }).join('');
  let status;
  if (G.over) status = `Partie terminée : ${G.winners.map(i => esc(G.P[i].name)).join(' et ')} ${G.winners.length > 1 ? 'gagnent' : 'gagne'} !`;
  else if (isAI(G.cur)) status = `<span class="dot" style="background:${COLS[G.cur]}"></span>${esc(cur.name)} réfléchit…`;
  else if (E.mustPass(G)) status = `<span class="dot" style="background:${COLS[G.cur]}"></span>${esc(cur.name)} : aucun coup possible`;
  else status = `<span class="dot" style="background:${COLS[G.cur]}"></span>${esc(cur.name)} : ${ui.sel === null ? 'choisissez un animal' : 'où le poser ?'}${G.last ? ' (dernier tour : objectifs seulement)' : ''}`;
  const myTurn = humanTurn();
  const river = G.river.map((a, i) => `<button class="tok" data-act="src" data-s="${i}" aria-pressed="${ui.sel === i}" ${myTurn ? '' : 'disabled'} aria-label="${AN(a).n}"><img src="${tokImg(a)}" alt=""></button>`).join('');
  const red = !G.over && cur.red && !isAI(G.cur) ? `<span class="sep"></span><button class="tok" data-act="src" data-s="red" aria-pressed="${ui.sel === 'red'}" aria-label="Votre jeton rouge (${AN(cur.obj.ani).n})" title="Jeton rouge : une fois par partie"><img src="${tokImg(cur.obj.ani, true)}" alt=""></button>` : '';
  const logs = G.log.slice(-30).map(l => `<li>${esc(logText(l))}</li>`).reverse().join('');
  return `<div class="game">
  <div><p class="status">${status}</p>
    <div class="card rv"><b>Rivière</b> <span class="bagn">· pioche : ${G.bag.length} jeton${G.bag.length > 1 ? 's' : ''}</span>
      <div class="river" style="margin-top:8px">${river || '<span class="muted">vide</span>'}${red}</div>
      <div class="acts" style="margin-top:10px">
        ${myTurn && E.canRenew(G) ? '<button class="btn" data-act="renew">Renouveler la rivière (3 identiques)</button>' : ''}
        ${myTurn && E.mustPass(G) ? '<button class="btn go" data-act="pass">Passer</button>' : ''}
        ${myTurn && ui.sel !== null ? '<button class="btn" data-act="unsel">Annuler</button>' : ''}
        ${G.over ? '<button class="btn go" data-act="end">Voir les scores</button><button class="btn" data-act="home">Nouvelle partie</button>' : ''}
      </div></div>
    <div class="board" style="grid-template-columns:repeat(${G.cols},minmax(0,1fr))">${board}</div>
    <p class="small muted">Les pastilles de couleur indiquent qui a posé chaque jeton. Survolez ou touchez une carte objectif pour voir les cases qui comptent.</p></div>
  <div class="side">
    <div class="players">${G.P.map((P, i) => `<div class="pl${i === G.cur && !G.over ? ' cur' : ''}" style="--c:${COLS[i]}"><h3><span class="dot"></span>${esc(P.name)}${P.ai ? ' <small class="muted">(IA)</small>' : ''}<span class="sc">${scores[i].total} PV</span></h3>
      <div class="objs">${['forme', 'cote', 'hab', 'ani'].map(k => objHTML(i, k, i === G.cur ? g : null, scores[i])).join('')}</div></div>`).join('')}</div>
    <details class="card"><summary><b>Journal</b></summary><ul class="log">${logs}</ul></details>
  </div></div>`;
}
function dstName(p, d) { return typeof d === 'number' ? `en ${BI(G.grid[d].b).n} (ligne ${(d / G.cols | 0) + 1}, colonne ${d % G.cols + 1})` : `sur son objectif ${OBJN[d]}`; }
function logText(l) {
  if (l.t === 'move') return `${G.P[l.p].name} pose ${l.red ? 'son jeton rouge (' + AN(l.a).n + ')' : 'un ' + AN(l.a).n} ${dstName(l.p, l.dst)}.`;
  return l.msg || '';
}

// ---------- tours ----------
let aiTimer = null;
function schedule() {
  clearTimeout(aiTimer);
  if (!G || G.over || ui.screen !== 'game') return;
  if (isAI(G.cur)) aiTimer = setTimeout(aiStep, 750);
}
function aiStep() {
  if (!G || G.over || !isAI(G.cur)) return;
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
  save(); render();
}
function humanDst(d) {
  if (!humanTurn() || ui.sel === null) return;
  const mv = { src: ui.sel, dst: typeof d === 'string' && /^\d+$/.test(d) ? +d : d };
  if (E.play(G, mv)) after(mv);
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
  <p>Paysage de 4×4 (2 joueurs), 4×5 (3), 5×5 (4) ou 5×6 (5) tuiles biomes. À 2 et 3 joueurs, ni Grenouille ni Plaine. Chaque joueur reçoit 4 objectifs : Forme, À côté, Habitat et Animal, et le jeton rouge de l’animal de sa carte Animal. Rivière de 4 jetons.</p>
  <h3>Tour de jeu</h3>
  <p>1. Prenez un jeton de la rivière, ou une fois par partie votre jeton rouge. S’il y a 3 animaux identiques dans la rivière, vous pouvez d’abord la renouveler ; à 4 identiques, elle est renouvelée d’office.<br>
  2. Posez-le sur une case libre du paysage, ou sur un de vos objectifs libres : il fixe alors l’animal de cet objectif (sur « À côté », il doit être différent de l’animal imprimé).<br>
  3. La rivière est complétée.</p>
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
  const L = [`Miaou² ${VER} · ${G.n} joueurs · ${G.over ? 'partie finie' : 'tour ' + G.turn} · options ${JSON.stringify(G.O)}`];
  G.P.forEach((P, i) => {
    const o = P.obj, f = E.formeById(o.forme.id);
    L.push(`${P.name}${P.ai ? ' (IA)' : ''} : ${S[i].total} PV — Forme ${f.id} ${f.b} ${f.c.length} cases [${o.forme.a || '-'}] ${S[i].forme.pts} · À côté ${o.cote.p} [${o.cote.a || '-'}] ${S[i].cote.pts} · Habitat ${o.hab.b} [${o.hab.a || '-'}] ${S[i].hab.pts} · Animal ${o.ani} (${P.face}) ${S[i].ani.pts}${P.red ? ' · rouge non utilisé' : ''}`);
  });
  L.push('Paysage : ' + Array.from({ length: G.rows }, (_, r) => G.grid.slice(r * G.cols, (r + 1) * G.cols).map(c => c.b.slice(0, 3) + (c.t ? ':' + c.t.a.slice(0, 3) + (c.t.red ? '*' : '') : '')).join(' ')).join(' / '));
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
  else if (m.t === 'zoom') body = `<h2>${esc(G.P[m.p].name)} · ${OBJN[m.k]}</h2><img class="zoomc" src="${IMG(cardImg(m.p, m.k))}" alt=""><p>${esc(objText(m.p, m.k))}</p><p><b>${E.score(G, m.p)[m.k].pts} PV</b> · ${esc(E.score(G, m.p)[m.k].detail)}</p>`;
  modal.innerHTML = `<div class="overlay" data-act="close"><div class="panel" role="dialog" aria-modal="true"><button class="x" data-act="close" aria-label="Fermer">×</button>${body}</div></div>`;
}
function render() {
  $('#ver').textContent = VER;
  app.innerHTML = ui.screen === 'game' && G ? gameHTML() : homeHTML();
  renderModal();
  schedule();
}

// ---------- événements ----------
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t) return;
  const act = t.dataset.act;
  if (act === 'close' && t.classList.contains('overlay') && e.target !== t) return;
  switch (act) {
    case 'np': readHome(); ui.nP = +t.dataset.n; render(); break;
    case 'ai': readHome(); { const s = ui.seats[+t.dataset.i]; s.ai = t.dataset.v === '1'; if (s.ai && !s.name) s.name = BOTS[+t.dataset.i]; } render(); break;
    case 'start': start(); break;
    case 'resume': ui.screen = 'game'; render(); break;
    case 'home': clearTimeout(aiTimer); ui.screen = 'home'; ui.modal = null; save(); render(); break;
    case 'rules': ui.modal = { t: 'rules' }; renderModal(); break;
    case 'fb': ui.fbMsg = ''; ui.modal = { t: 'fb' }; renderModal(); break;
    case 'end': ui.modal = { t: 'end' }; renderModal(); break;
    case 'close': readFb(); ui.modal = null; renderModal(); break;
    case 'send': sendRetour(); break;
    case 'src': if (humanTurn()) { const s = t.dataset.s === 'red' ? 'red' : +t.dataset.s; ui.sel = ui.sel === s ? null : s; render(); } break;
    case 'unsel': ui.sel = null; render(); break;
    case 'dst': humanDst(t.dataset.d); break;
    case 'renew': if (humanTurn() && E.doRenew(G)) { ui.sel = null; save(); render(); } break;
    case 'pass': if (humanTurn()) { E.pass(G); after(null); } break;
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

const boot = d => { load(d && d.G !== undefined ? d : null); render(); };
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot();
}
