// Salle d'arcade : boucle principale, déplacement, construction, bornes et jeu à deux.
import * as W from './world.js';
import { draw, TILE } from './render.js';
import { kit } from './games/kit.js';
import { connectLocal } from './net/local.js';
import { connectP2P } from './net/p2p.js';
import course from './games/course.js';
import saut from './games/saut.js';
import rythme from './games/rythme.js';
import memoire from './games/memoire.js';
import reussite from './games/reussite.js';

const GAME_MODULES = { course, saut, rythme, memoire, reussite };
const COLORS = ['#ff3d7f', '#3df5ff', '#ffc83d', '#3df58a', '#b14dff', '#ff8a00'];
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => Math.floor(n).toLocaleString('fr-FR');
const pct = (q) => Math.round(q * 100) + ' %';

// ---------- Sauvegarde locale ----------
// ?profil=2 donne un second joueur dans le même navigateur (pour tester à deux dans deux onglets)
const PROFILE = (new URLSearchParams(location.search).get('profil') || '').replace(/[^a-z0-9]/gi, '');
const sfx = PROFILE ? '.' + PROFILE : '';
const KEY = { me: 'arcade.me' + sfx, world: 'arcade.world.v1' + sfx, acc: 'arcade.acc' + sfx, room: 'arcade.room' + sfx };
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

let me = load(KEY.me, null);
let world = load(KEY.world, null) || W.newWorld();
const firstVisit = !me;
if (!me) me = { id: 'j' + Math.random().toString(36).slice(2, 10), name: 'Joueur', color: COLORS[Math.floor(Math.random() * COLORS.length)] };
store(KEY.me, me);

// ---------- État de la scène ----------
const size0 = W.roomSize(world);
const pos = { x: W.doorTile(world).x + 0.5, y: size0.h - 1.6, dir: 'up', walk: 0 };
let target = null, build = null, near = null, sheetFor = null, playing = false;
const partner = { id: null, name: '', color: '#fff', x: 0, y: 0, tx: 0, ty: 0, dir: 'down', walk: 0, visible: false, seen: 0 };
const keys = new Set();

// ---------- Réseau ----------
let links = [];
let lastSent = 0, dirtyWorld = false;
function send(m) { links.forEach((l) => l && l.send(m)); }
function onMessage(m) {
  if (!m || m.from === me.id) return;
  if (m.t === 'peer-open') { sendHello(); return; }
  if (m.t === 'peer-close') { partner.visible = false; renderHud(); return; }
  if (m.t === 'hello' || m.t === 'world') {
    const before = JSON.stringify(world);
    world = W.merge(world, m.w); store(KEY.world, world);
    if (m.t === 'hello') { partner.id = m.from; partner.name = m.name; partner.color = m.color; if (!partner.visible) send({ t: 'hello', from: me.id, name: me.name, color: me.color, w: world }); }
    if (JSON.stringify(world) !== before) { renderHud(); if (sheetFor) openSheet(sheetFor); }
  }
  if (m.t === 'pos') {
    if (partner.id !== m.from) { partner.id = m.from; partner.name = m.name; partner.color = m.color; }
    if (!partner.visible) { partner.x = m.x; partner.y = m.y; }
    partner.tx = m.x; partner.ty = m.y; partner.dir = m.dir; partner.moving = m.moving; partner.visible = true; partner.seen = performance.now();
    renderHud();
  }
}
function sendHello() { send({ t: 'hello', from: me.id, name: me.name, color: me.color, w: world }); }
function changed() { store(KEY.world, world); dirtyWorld = true; renderHud(); }

async function startNetwork() {
  links.forEach((l) => l && l.close()); links = [];
  const room = load(KEY.room, null) || new URLSearchParams(location.search).get('salle');
  links.push(connectLocal(room || 'solo', { onMessage }));
  if (room) {
    store(KEY.room, room);
    try { links.push(await connectP2P(room, { onMessage, onStatus: (s) => { netStatus = s; renderHud(); } })); }
    catch (e) { netStatus = 'hors ligne'; renderHud(); toast('Impossible de joindre le service de mise en relation : la partie continue en solo.'); }
  }
  sendHello();
}
let netStatus = '';

// ---------- Gains des reflets ----------
let lastAcc = load(KEY.acc, Date.now());
function accrue() {
  const now = Date.now();
  const g = W.accrue(world, me.id, lastAcc, now);
  if (now - lastAcc > 60e3 && g > 1) toast(`Pendant votre absence, vos reflets ont gagné ${fmt(g)} tickets`);
  lastAcc = now; store(KEY.acc, lastAcc);
  if (g > 0) changed();
}

// ---------- Entrées ----------
addEventListener('keydown', (e) => {
  if (playing || $('dlg').open) return;
  keys.add(e.code);
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') { if (near && !build) openSheet(near.id); }
  if (e.code === 'Escape') { build = null; closeSheet(); renderToolbar(); }
  if (e.code === 'KeyB') toggleBuild();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

const cv = $('world'); const g = cv.getContext('2d');
let view = { w: 0, h: 0 };
function resize() { const dpr = Math.min(2, devicePixelRatio || 1); view = { w: innerWidth, h: innerHeight }; cv.width = view.w * dpr; cv.height = view.h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); }
addEventListener('resize', resize); resize();

const cam = { x: pos.x, y: pos.y };
function toWorld(e) { return { x: (e.clientX - view.w / 2) / TILE + cam.x, y: (e.clientY - view.h / 2) / TILE + cam.y }; }
cv.addEventListener('pointermove', (e) => { if (build) { const p = toWorld(e); build.hover = { x: Math.floor(p.x), y: Math.floor(p.y) }; } });
cv.addEventListener('pointerdown', (e) => {
  if (playing) return;
  const p = toWorld(e), tx = Math.floor(p.x), ty = Math.floor(p.y);
  if (build) {
    if (build.moving) { const r = W.move(world, me.id, build.moving, tx, ty, Date.now()); toast(r.msg); if (r.ok) { changed(); build = null; renderToolbar(); } return; }
    if (!build.game) return toast('Choisissez d’abord une borne');
    const r = W.place(world, me.id, build.game, tx, ty, Date.now()); toast(r.msg);
    if (r.ok) { changed(); renderBuild(); }
    return;
  }
  const c = W.cabAt(world, tx, ty);
  if (c) { target = { x: c.x + 0.5, y: c.y + 1.45, cab: c.id }; closeSheet(); return; }
  target = { x: p.x, y: p.y }; closeSheet();
});

// ---------- Déplacement avec collisions ----------
const R = 0.3;
function solid(x, y) {
  const s = W.roomSize(world), tx = Math.floor(x), ty = Math.floor(y);
  if (tx < 1 || ty < 2 || tx >= s.w - 1 || ty >= s.h - 1) return true;
  return !!W.cabAt(world, tx, ty);
}
const blocked = (x, y) => solid(x - R, y - R) || solid(x + R, y - R) || solid(x - R, y + R) || solid(x + R, y + R);
function step(dt) {
  let dx = 0, dy = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA') || keys.has('KeyQ')) dx -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW') || keys.has('KeyZ')) dy -= 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) dy += 1;
  if (dx || dy) target = null;
  else if (target) {
    const ex = target.x - pos.x, ey = target.y - pos.y, d = Math.hypot(ex, ey);
    if (d < 0.12) { const cab = target.cab; target = null; if (cab) openSheet(cab); }
    else { dx = ex / d; dy = ey / d; }
  }
  const len = Math.hypot(dx, dy);
  if (len) {
    dx /= len; dy /= len;
    const sp = 4.5 * dt;
    const nx = pos.x + dx * sp, ny = pos.y + dy * sp;
    let moved = false;
    if (!blocked(nx, pos.y)) { pos.x = nx; moved = true; }
    if (!blocked(pos.x, ny)) { pos.y = ny; moved = true; }
    if (!moved && target) target = null; // bloqué : on s'arrête
    pos.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    pos.walk += dt; pos.moving = true;
  } else pos.moving = false;
  // borne la plus proche, devant laquelle on se tient
  let best = null, bd = 1.35;
  for (const c of W.cabinets(world)) { const d = Math.hypot(c.x + 0.5 - pos.x, c.y + 1 - pos.y); if (d < bd) { bd = d; best = c; } }
  if ((best && best.id) !== (near && near.id)) { near = best; renderToolbar(); }
}

// ---------- Boucle ----------
let lastT = performance.now(), posSent = 0, accT = 0;
function frame(t) {
  const dt = Math.min(0.05, (t - lastT) / 1000); lastT = t;
  if (!playing) step(dt);
  cam.x += (pos.x - cam.x) * Math.min(1, dt * 6); cam.y += (pos.y - cam.y) * Math.min(1, dt * 6);
  if (partner.visible) {
    partner.x += (partner.tx - partner.x) * Math.min(1, dt * 10); partner.y += (partner.ty - partner.y) * Math.min(1, dt * 10);
    if (partner.moving) partner.walk += dt;
    if (t - partner.seen > 6000) { partner.visible = false; renderHud(); }
  }
  if (t - posSent > 100 && links.length) { posSent = t; send({ t: 'pos', from: me.id, name: me.name, color: me.color, x: pos.x, y: pos.y, dir: pos.dir, moving: pos.moving }); }
  accT += dt; if (accT > 1) { accT = 0; accrue(); }
  if (dirtyWorld && t - lastSent > 400) { dirtyWorld = false; lastSent = t; send({ t: 'world', from: me.id, w: world }); }
  draw(g, view.w, view.h, { world, cam, t: t / 1000, me: { ...me, ...pos }, partner, build, near, target });
  requestAnimationFrame(frame);
}

// ---------- Interface ----------
let toastT = null;
function toast(msg) { const el = $('toast'); el.textContent = msg; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (el.hidden = true), 3200); }
function partnerInfo() {
  const others = Object.entries(world.names).filter(([id]) => id !== me.id);
  return partner.visible ? partner : others.length ? { name: others[0][1].name, color: others[0][1].color, offline: true } : null;
}
function renderHud() {
  $('tk').textContent = fmt(W.tickets(world));
  const r = W.ratePerMin(world);
  $('rate').textContent = r > 0 ? `+${r.toFixed(1).replace('.', ',')}/min` : '';
  $('me-dot').style.background = me.color; $('me-name').textContent = me.name;
  const p = partnerInfo();
  $('partner').textContent = p ? `· avec ${p.name}${p.offline ? ' (absent)' : ''}` : netStatus ? `· ${netStatus}` : '';
  $('duo-btn').textContent = load(KEY.room, null) ? `Salle ${load(KEY.room, '')}` : 'Jouer à deux';
}
function renderToolbar() {
  $('build-btn').textContent = build ? 'Terminer' : 'Installer une borne';
  const b = $('act-btn');
  b.hidden = !near || !!build;
  if (near) b.textContent = `Jouer : ${W.GAMES[near.game].name}`;
}
$('act-btn').onclick = () => near && openSheet(near.id);
$('build-btn').onclick = () => toggleBuild();
function toggleBuild() {
  if (build) { build = null; closeSheet(); } else { build = { game: null }; renderBuild(); }
  renderToolbar();
}
function renderBuild() {
  sheetFor = null;
  const sheet = $('sheet'); sheet.hidden = false;
  const ext = W.extCost(world);
  sheet.innerHTML = `<button class="close-x" data-x aria-label="Fermer">✕</button><h3>Installer une borne</h3>
    <p class="muted">Choisissez une borne, puis touchez une case libre de la salle. Les tickets sont communs avec votre partenaire.</p>
    <div class="palette">${Object.entries(W.GAMES).map(([id, G]) => {
      const lock = !W.gameUnlocked(world, id), cost = W.cabCost(world, id);
      return `<button data-g="${id}" style="--c:${G.color}" aria-pressed="${build && build.game === id}" ${lock ? 'disabled' : ''}><b>${G.name}</b><span class="muted">${lock ? `Salle niveau ${G.room}` : `${fmt(cost)} tickets`}</span></button>`;
    }).join('')}</div>
    <div class="row">${ext != null ? `<button data-ext ${W.tickets(world) < ext ? 'disabled' : ''}>Agrandir la salle — ${fmt(ext)} tickets</button>` : '<span class="muted">La salle est à sa taille maximale.</span>'}</div>`;
  sheet.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.x != null) return toggleBuild();
    if (b.dataset.g) { build.game = b.dataset.g; renderBuild(); }
    if (b.dataset.ext != null) { const r = W.extend(world, me.id); toast(r.msg); if (r.ok) { changed(); renderBuild(); } }
  };
}
function closeSheet() { $('sheet').hidden = true; sheetFor = null; }
function openSheet(id) {
  const c = world.cab[id]; if (!c || c.del) return closeSheet();
  sheetFor = id;
  const G = W.GAMES[c.game], sheet = $('sheet'); sheet.hidden = false;
  const myBest = W.best(world, me.id, c.game), myPlays = W.plays(world, me.id, c.game);
  const pid = Object.keys(world.names).find((x) => x !== me.id);
  const pBest = pid ? W.best(world, pid, c.game) : 0;
  const r = W.reflOf(world, id); const rOwner = r ? (r.by === me.id ? 'vous' : (world.names[r.by] || {}).name || 'votre partenaire') : null;
  const can = W.canReflect(world, me.id, id);
  const owner = c.by === '_' ? 'la maison (offerte)' : c.by === me.id ? 'vous' : (world.names[c.by] || {}).name || 'votre partenaire';
  sheet.innerHTML = `<button class="close-x" data-x aria-label="Fermer">✕</button><h3 style="color:${G.color}">${G.name}</h3>
    <p class="muted">Installée par ${esc(owner)}. ${GAME_MODULES[c.game].intro}</p>
    <p>Votre record : <b>${myPlays ? pct(myBest) : '—'}</b>${pid ? ` · ${esc((world.names[pid] || {}).name || 'Partenaire')} : <b>${pBest ? pct(pBest) : '—'}</b>` : ''} · parties jouées : ${myPlays}</p>
    <p>${r ? `Un reflet de <b>${esc(rOwner)}</b> joue ici : +${W.reflRate(world, { ...r, cab: id }).toFixed(1).replace('.', ',')} tickets/min, au niveau de son meilleur score.` : myPlays < W.LEARN_PLAYS ? `Jouez encore <b>${W.LEARN_PLAYS - myPlays}</b> fois : votre reflet apprendra en vous regardant, puis jouera ici à votre place.` : 'Votre reflet sait jouer à cette borne. Installez-le : il jouera à votre meilleur score, même quand vous êtes absent.'}</p>
    <div class="row"><button class="gold" data-play>Jouer</button>
      ${!r ? `<button data-refl ${can.ok ? '' : 'disabled'} title="${esc(can.msg || '')}">Installer mon reflet${can.ok ? ` — ${fmt(can.cost)} tickets` : ''}</button>` : r.by === me.id ? '<button data-dismiss>Congédier mon reflet</button>' : ''}
      <button data-move>Déplacer</button><button data-rm>Ranger (+${fmt(G.price / 2)})</button></div>`;
  sheet.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset, now = Date.now();
    if (d.x != null) return closeSheet();
    if (d.play != null) return play(id);
    let res = null;
    if (d.refl != null) res = W.reflect(world, me.id, id, now);
    if (d.dismiss != null) res = W.dismiss(world, me.id, id, now);
    if (d.rm != null) { res = W.remove(world, me.id, id, now); closeSheet(); }
    if (d.move != null) { build = { moving: id }; closeSheet(); renderToolbar(); toast('Touchez la case où déplacer la borne'); return; }
    if (res) { toast(res.msg); if (res.ok) changed(); if (sheetFor) openSheet(id); }
  };
}

// ---------- Mini-jeux ----------
async function play(cabId) {
  const c = world.cab[cabId]; const M = GAME_MODULES[c.game], G = W.GAMES[c.game];
  closeSheet(); playing = true; keys.clear();
  const box = $('mg'), area = $('mg-area'); box.hidden = false;
  $('mg-title').textContent = G.name; $('mg-title').style.color = G.color;
  const ac = new AbortController();
  const quit = () => { ac.abort(); box.hidden = true; playing = false; };
  $('mg-quit').onclick = quit;
  const esc = (e) => { if (e.code === 'Escape') quit(); };
  addEventListener('keydown', esc, { signal: ac.signal });
  area.innerHTML = `<p>${M.intro}</p><div class="row center"><button class="big gold" id="mg-go">Commencer</button></div>`;
  await new Promise((res) => { $('mg-go').onclick = res; addEventListener('keydown', (e) => { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); res(); } }, { signal: ac.signal, once: true }); ac.signal.addEventListener('abort', res); });
  if (ac.signal.aborted) return;
  area.innerHTML = '';
  const q = await M.run(area, kit(ac.signal));
  if (ac.signal.aborted) return;
  const res = W.played(world, me.id, c.game, q); changed();
  area.innerHTML = `<div class="result"><p class="big-score">${pct(q)}</p>
    <p>+${res.gain} tickets${res.record ? ' · <b>nouveau record !</b>' : ''}</p>
    ${res.learned ? '<p><b>Votre reflet a appris cette borne !</b> Vous pouvez l’installer pour qu’il joue à votre place.</p>' : ''}
    ${W.reflOf(world, cabId) && W.reflOf(world, cabId).by === me.id && res.record ? '<p>Votre reflet rejoue désormais ce nouveau record.</p>' : ''}
    <div class="row center"><button class="big gold" id="mg-again">Rejouer</button><button class="big" id="mg-back">Retour à la salle</button></div></div>`;
  $('mg-again').onclick = () => { ac.abort(); play(cabId); };
  $('mg-back').onclick = () => { quit(); openSheet(cabId); };
}

// ---------- Profil et jeu à deux ----------
function profileDialog(first) {
  const d = $('dlg');
  let color = me.color;
  $('dlg-body').innerHTML = `<h2>${first ? 'Bienvenue dans la salle !' : 'Votre profil'}</h2>
    ${first ? '<p>Installez des bornes, jouez-y, et laissez vos reflets jouer à votre place. Les tickets sont partagés avec votre partenaire.</p>' : ''}
    <label>Votre nom<br><input type="text" id="nm" maxlength="24" value="${esc(me.name)}"></label>
    <div class="swatches">${COLORS.map((c) => `<button style="background:${c}" data-c="${c}" aria-label="couleur" aria-pressed="${c === color}"></button>`).join('')}</div>
    <div class="row"><button class="gold" id="ok">C’est parti</button></div>`;
  d.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { color = b.dataset.c; d.querySelectorAll('[data-c]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
  $('ok').onclick = () => {
    me.name = ($('nm').value || 'Joueur').trim().slice(0, 24); me.color = color; store(KEY.me, me);
    W.rename(world, me.id, me.name, me.color, Date.now()); changed(); d.close(); sendHello();
  };
  d.showModal();
}
$('me-name').parentElement.onclick = () => profileDialog(false);
$('duo-btn').onclick = () => {
  const d = $('dlg'); const room = load(KEY.room, null);
  const link = (r) => `${location.origin}${location.pathname}?salle=${encodeURIComponent(r)}`;
  if (room) {
    $('dlg-body').innerHTML = `<h2>Salle <code class="code">${esc(room)}</code></h2>
      <p>Envoyez ce lien à votre partenaire : <br><a href="${esc(link(room))}">${esc(link(room))}</a></p>
      <p class="muted">État : ${esc(netStatus || '—')}. Vous pouvez jouer chacun de votre côté : vos deux salles se fusionnent dès que vous êtes connectés en même temps.</p>
      <div class="row"><button id="cp" class="gold">Copier le lien</button><button id="leave">Quitter la salle</button><button id="cl">Fermer</button></div>`;
    $('cp').onclick = () => navigator.clipboard?.writeText(link(room)).then(() => toast('Lien copié'));
    $('leave').onclick = () => { localStorage.removeItem(KEY.room); history.replaceState(null, '', location.pathname); netStatus = ''; startNetwork(); d.close(); renderHud(); };
  } else {
    const code = Math.random().toString(36).slice(2, 7).toUpperCase();
    $('dlg-body').innerHTML = `<h2>Jouer à deux</h2>
      <p>Créez une salle et envoyez le lien à votre partenaire, ou entrez le code qu’il vous a donné.</p>
      <div class="row"><button class="gold" id="mk">Créer la salle ${code}</button></div>
      <p><label>Code reçu<br><input type="text" id="jc" maxlength="12" placeholder="ex. K7Q2M"></label></p>
      <div class="row"><button id="jn">Rejoindre</button><button id="cl">Fermer</button></div>`;
    $('mk').onclick = () => { store(KEY.room, code); startNetwork(); renderHud(); d.close(); $('duo-btn').click(); };
    $('jn').onclick = () => { const v = $('jc').value.trim().toUpperCase(); if (!v) return; store(KEY.room, v); startNetwork(); renderHud(); d.close(); };
  }
  $('cl').onclick = () => d.close();
  d.showModal();
};

// ---------- Démarrage ----------
const urlRoom = new URLSearchParams(location.search).get('salle');
if (urlRoom) store(KEY.room, urlRoom.toUpperCase());
if (!world.names[me.id]) W.rename(world, me.id, me.name, me.color, Date.now());
accrue(); changed(); renderToolbar();
startNetwork();
if (firstVisit) profileDialog(true);
setTimeout(() => ($('help').hidden = true), 12000);
requestAnimationFrame(frame);

// accès pour les tests automatiques
window.arcadeTest = { get world() { return world; }, me, pos, W, play };
