// Règles de la Réussite (une FreeCell raccourcie : 28 cartes, de l'As au 7, 6 colonnes, 3 cases libres).
// Sans DOM : testé dans tests/reussite.test.js.

export const SUITS = ['♠', '♥', '♦', '♣'];
export const RANKS = 7;
export const FREE = 3, COLS = 6;
export const red = (c) => c.s === 1 || c.s === 2;
export const label = (c) => (c.r === 1 ? 'A' : String(c.r)) + SUITS[c.s];

export function deal(rng = Math.random) {
  const deck = [];
  for (let s = 0; s < 4; s++) for (let r = 1; r <= RANKS; r++) deck.push({ s, r });
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const cols = Array.from({ length: COLS }, () => []);
  deck.forEach((c, i) => cols[i % COLS].push(c));
  return { cols, free: Array(FREE).fill(null), found: [0, 0, 0, 0] };
}

export const fits = (card, onto) => !onto || (onto.r === card.r + 1 && red(onto) !== red(card));
// la suite qui part de l'index i jusqu'au bas de la colonne est-elle bien rangée ?
export function isRun(col, i) {
  for (let k = i; k < col.length - 1; k++) if (!fits(col[k + 1], col[k])) return false;
  return i >= 0 && i < col.length;
}
export function maxRun(st, toEmptyCol) {
  const freeCells = st.free.filter((x) => !x).length;
  const empty = st.cols.filter((c) => c.length === 0).length - (toEmptyCol ? 1 : 0);
  return (freeCells + 1) * Math.pow(2, Math.max(0, empty));
}
export const toFoundation = (st, c) => st.found[c.s] === c.r - 1;

// src : { free: i } ou { col: j, i: index }. dst : { found: true } | { free: i } | { col: j }
export function cards(st, src) {
  if (src.free != null) return st.free[src.free] ? [st.free[src.free]] : [];
  return st.cols[src.col].slice(src.i);
}
export function canMove(st, src, dst) {
  const cs = cards(st, src); if (!cs.length) return false;
  if (src.col != null && !isRun(st.cols[src.col], src.i)) return false;
  if (dst.found) return cs.length === 1 && toFoundation(st, cs[0]);
  if (dst.free != null) return cs.length === 1 && !st.free[dst.free];
  if (dst.col != null) {
    if (dst.col === src.col) return false;
    const col = st.cols[dst.col], top = col[col.length - 1];
    return fits(cs[0], top) && cs.length <= maxRun(st, col.length === 0);
  }
  return false;
}
export function move(st, src, dst) {
  if (!canMove(st, src, dst)) return false;
  const cs = cards(st, src);
  if (src.free != null) st.free[src.free] = null; else st.cols[src.col].splice(src.i);
  if (dst.found) st.found[cs[0].s]++;
  else if (dst.free != null) st.free[dst.free] = cs[0];
  else st.cols[dst.col].push(...cs);
  return true;
}
// rangement automatique des cartes qui ne servent plus à rien
const safe = (st, c) => toFoundation(st, c) && (c.r <= 2 || st.found.every((f, s) => (s === 1 || s === 2) === red(c) || f >= c.r - 1));
export function autoplay(st) {
  let moved = 0, again = true;
  while (again) {
    again = false;
    for (let i = 0; i < FREE; i++) if (st.free[i] && safe(st, st.free[i])) { move(st, { free: i }, { found: true }); moved++; again = true; }
    for (let j = 0; j < COLS; j++) { const col = st.cols[j]; if (col.length && safe(st, col[col.length - 1])) { move(st, { col: j, i: col.length - 1 }, { found: true }); moved++; again = true; } }
  }
  return moved;
}
export const placed = (st) => st.found.reduce((a, b) => a + b, 0);
export const won = (st) => placed(st) === 4 * RANKS;
