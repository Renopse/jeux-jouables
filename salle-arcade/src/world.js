// Le monde partagé de la salle d'arcade.
// Ce fichier ne touche ni au DOM ni au réseau : il se teste en Node (voir tests/).
//
// Principe : chaque joueur garde sa copie du monde et l'envoie à l'autre.
// merge(a, b) combine deux copies ; le résultat ne dépend ni de l'ordre ni des doublons
// (fusion commutative, associative, idempotente). On peut donc jouer chacun de son côté,
// hors ligne, et tout se recolle à la reconnexion.
//
// - bornes (cab) et reflets (refl) : « le dernier qui a écrit gagne » (champ at, puis by)
// - tickets : compteurs par joueur qui ne font que monter (earned / spent) ; solde = somme
// - records et nombre de parties : maximum par joueur

export const GAMES = {
  course:   { name: 'Course',    color: '#ff3d7f', price: 40, pay: 12, rate: 2.0, room: 0 },
  rythme:   { name: 'Rythme',    color: '#ffb000', price: 40, pay: 12, rate: 2.0, room: 0 },
  memoire:  { name: 'Mémoire',   color: '#19d3a2', price: 40, pay: 12, rate: 2.0, room: 0 },
  saut:     { name: 'Saut',      color: '#3d8bff', price: 90, pay: 22, rate: 3.5, room: 1 },
  reussite: { name: 'Réussite',  color: '#b14dff', price: 160, pay: 40, rate: 6.0, room: 2 },
};

export const START_TICKETS = 120;   // cadeau de bienvenue, identique chez les deux joueurs
export const LEARN_PLAYS = 3;       // parties à faire soi-même avant qu'un reflet apprenne
export const OFFLINE_CAP_H = 12;    // les reflets travaillent au plus 12 h sans vous
export const ROOM_BASE = { w: 12, h: 8 };
export const ROOM_MAX = 4;          // nombre d'agrandissements de la salle

const keyLess = (a, b) => (a.at !== b.at ? a.at < b.at : String(a.by) < String(b.by));
const lww = (a, b) => (!a ? b : !b ? a : keyLess(a, b) ? b : a);

export function newWorld() {
  // une première borne offerte, identique chez tout le monde (même identifiant) : la fusion ne la double pas
  const starter = { id: 'maison-1', game: 'rythme', x: 3, y: 3, by: '_', at: 0, del: 0 };
  return { v: 1, cab: { [starter.id]: starter }, refl: {}, earned: { _start: START_TICKETS }, spent: {}, best: {}, plays: {}, ext: {}, names: {} };
}

// ---------- Fusion ----------
function mergeMax(a = {}, b = {}) {
  const o = { ...a };
  for (const k in b) o[k] = Math.max(o[k] || 0, b[k] || 0);
  return o;
}
function mergeNestedMax(a = {}, b = {}) {
  const o = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = mergeMax(a[k], b[k]);
  return o;
}
function mergeLww(a = {}, b = {}) {
  const o = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = lww(a[k], b[k]);
  return o;
}
export function merge(a, b) {
  if (!a) return clone(b); if (!b) return clone(a);
  return {
    v: 1,
    cab: mergeLww(a.cab, b.cab),
    refl: mergeLww(a.refl, b.refl),
    earned: mergeMax(a.earned, b.earned),
    spent: mergeMax(a.spent, b.spent),
    best: mergeNestedMax(a.best, b.best),
    plays: mergeNestedMax(a.plays, b.plays),
    ext: mergeMax(a.ext, b.ext),
    names: mergeLww(a.names, b.names),
  };
}
export const clone = (w) => JSON.parse(JSON.stringify(w));

// ---------- Lecture ----------
const sum = (o = {}) => Object.values(o).reduce((s, x) => s + x, 0);
export const tickets = (w) => sum(w.earned) - sum(w.spent);
export const roomLevel = (w) => Math.min(ROOM_MAX, sum(w.ext));
export function roomSize(w) {
  const l = roomLevel(w);
  return { w: ROOM_BASE.w + 4 * Math.ceil(l / 2), h: ROOM_BASE.h + 3 * Math.floor(l / 2) };
}
export const cabinets = (w) => Object.values(w.cab).filter((c) => !c.del);
export const cabAt = (w, x, y) => cabinets(w).find((c) => c.x === x && c.y === y) || null;
export const best = (w, pid, game) => (w.best[pid] || {})[game] || 0;
export const plays = (w, pid, game) => (w.plays[pid] || {})[game] || 0;
export const reflOf = (w, cabId) => { const r = w.refl[cabId]; return r && !r.del && w.cab[cabId] && !w.cab[cabId].del ? r : null; };
export const reflets = (w) => Object.entries(w.refl).filter(([id]) => reflOf(w, id)).map(([cab, r]) => ({ cab, ...r }));
export const gameUnlocked = (w, game) => GAMES[game].room <= roomLevel(w);

// ---------- Prix ----------
export function cabCost(w, game) {
  const n = cabinets(w).filter((c) => c.game === game).length;
  return Math.round(GAMES[game].price * Math.pow(1.5, n));
}
export function reflCost(w, pid) {
  const n = reflets(w).filter((r) => r.by === pid).length;
  return Math.round(30 * Math.pow(1.7, n));
}
export const extCost = (w) => (roomLevel(w) >= ROOM_MAX ? null : Math.round(300 * Math.pow(2.6, roomLevel(w))));

// Un reflet rejoue le meilleur score de celui qui l'a posé : tickets par minute
export const reflRate = (w, r) => { const c = w.cab[r.cab || '']; return c ? GAMES[c.game].rate * best(w, r.by, c.game) : 0; };

// ---------- Actions (chacune renvoie { ok, msg }) ----------
// Elles modifient w en place. now = horodatage (ms) ; pid = identifiant du joueur.
function spend(w, pid, n) { w.spent[pid] = (w.spent[pid] || 0) + n; }
function inside(w, x, y) { const s = roomSize(w); return x >= 1 && y >= 2 && x < s.w - 1 && y < s.h - 1; }
// La porte (en bas, au centre) et l'allée devant elle restent libres
export function doorTile(w) { const s = roomSize(w); return { x: Math.floor(s.w / 2), y: s.h - 1 }; }
export function canPlace(w, x, y) {
  if (!inside(w, x, y) || cabAt(w, x, y)) return false;
  const d = doorTile(w); return !(x === d.x && y >= d.y - 1);
}

export function place(w, pid, game, x, y, now) {
  if (!GAMES[game]) return { ok: false, msg: 'Borne inconnue' };
  if (!gameUnlocked(w, game)) return { ok: false, msg: 'Agrandissez la salle pour débloquer cette borne' };
  if (!canPlace(w, x, y)) return { ok: false, msg: 'Emplacement occupé' };
  const c = cabCost(w, game); if (tickets(w) < c) return { ok: false, msg: `Il faut ${c} tickets` };
  spend(w, pid, c);
  const id = `${pid}-${now.toString(36)}`;
  w.cab[id] = { id, game, x, y, by: pid, at: now, del: 0 };
  return { ok: true, id, msg: `${GAMES[game].name} installée (−${c} tickets)` };
}

// Déplacer une borne : gratuit ; son reflet la suit
export function move(w, pid, id, x, y, now) {
  const c = w.cab[id]; if (!c || c.del) return { ok: false, msg: 'Borne introuvable' };
  if (!canPlace(w, x, y)) return { ok: false, msg: 'Emplacement occupé' };
  w.cab[id] = { ...c, x, y, at: now, by: pid };
  return { ok: true, msg: 'Borne déplacée' };
}

// Ranger une borne rend la moitié de son prix de base
export function remove(w, pid, id, now) {
  const c = w.cab[id]; if (!c || c.del) return { ok: false, msg: 'Borne introuvable' };
  w.cab[id] = { ...c, del: 1, at: now, by: pid };
  const back = Math.round(GAMES[c.game].price / 2);
  w.earned[pid] = (w.earned[pid] || 0) + back;
  return { ok: true, msg: `Borne rangée (+${back} tickets)` };
}

// Une partie jouée soi-même : q entre 0 et 1
export function played(w, pid, game, q) {
  q = Math.max(0, Math.min(1, q));
  const g = GAMES[game];
  w.plays[pid] = { ...(w.plays[pid] || {}), [game]: plays(w, pid, game) + 1 };
  const record = q > best(w, pid, game);
  if (record) w.best[pid] = { ...(w.best[pid] || {}), [game]: q };
  const gain = Math.round(g.pay * (0.25 + q));
  w.earned[pid] = (w.earned[pid] || 0) + gain;
  return { gain, record, learned: plays(w, pid, game) === LEARN_PLAYS };
}

export function canReflect(w, pid, cabId) {
  const c = w.cab[cabId]; if (!c || c.del) return { ok: false, msg: 'Borne introuvable' };
  if (reflOf(w, cabId)) return { ok: false, msg: 'Un reflet occupe déjà cette borne' };
  const p = plays(w, pid, c.game);
  if (p < LEARN_PLAYS) return { ok: false, msg: `Jouez encore ${LEARN_PLAYS - p} fois pour qu'un reflet apprenne` };
  const k = reflCost(w, pid); if (tickets(w) < k) return { ok: false, msg: `Il faut ${k} tickets` };
  return { ok: true, cost: k };
}
export function reflect(w, pid, cabId, now) {
  const ok = canReflect(w, pid, cabId); if (!ok.ok) return ok;
  spend(w, pid, ok.cost);
  w.refl[cabId] = { by: pid, at: now, del: 0 };
  return { ok: true, msg: `Votre reflet s'installe (−${ok.cost} tickets)` };
}
export function dismiss(w, pid, cabId, now) {
  const r = reflOf(w, cabId); if (!r) return { ok: false, msg: 'Pas de reflet ici' };
  if (r.by !== pid) return { ok: false, msg: 'Ce reflet appartient à votre partenaire' };
  w.refl[cabId] = { ...r, del: 1, at: now, by: pid };
  return { ok: true, msg: 'Reflet congédié' };
}

export function extend(w, pid) {
  const c = extCost(w); if (c == null) return { ok: false, msg: 'La salle est à sa taille maximale' };
  if (tickets(w) < c) return { ok: false, msg: `Il faut ${c} tickets` };
  spend(w, pid, c); w.ext[pid] = (w.ext[pid] || 0) + 1;
  const unlocked = Object.entries(GAMES).filter(([, g]) => g.room === roomLevel(w)).map(([, g]) => g.name);
  return { ok: true, msg: `La salle s'agrandit !${unlocked.length ? ' Nouvelle borne : ' + unlocked.join(', ') : ''}` };
}

export function rename(w, pid, name, color, now) {
  w.names[pid] = { name: String(name).slice(0, 24), color, at: now, by: pid };
}

// Gains des reflets : seul leur propriétaire les compte (pas de double comptage),
// y compris pour le temps passé hors ligne, plafonné à OFFLINE_CAP_H.
export function accrue(w, pid, fromMs, toMs) {
  const dt = Math.max(0, Math.min(toMs - fromMs, OFFLINE_CAP_H * 3600e3)) / 60e3;
  if (dt <= 0) return 0;
  const g = reflets(w).filter((r) => r.by === pid).reduce((s, r) => s + reflRate(w, r), 0) * dt;
  if (g > 0) w.earned[pid] = (w.earned[pid] || 0) + g;
  return g;
}
export const ratePerMin = (w, pid) => reflets(w).filter((r) => !pid || r.by === pid).reduce((s, r) => s + reflRate(w, r), 0);
