// Réussite : une FreeCell courte. Touchez une carte (ou une suite rangée), puis sa destination.
import * as R from './reussite-rules.js';
import { clamp } from './kit.js';

export default {
  id: 'reussite',
  intro: 'Rangez les 28 cartes sur les quatre piles, de l’As au 7, par couleur. En colonne, alternez rouge et noir en descendant. Touchez une carte puis sa destination ; touchez deux fois une carte pour l’envoyer seule au bon endroit. 4 minutes.',
  async run(el, k) {
    const LIMIT = 240;
    const st = R.deal();
    let sel = null, t0 = performance.now(), resolve;
    el.insertAdjacentHTML('beforeend', `<div class="mg-hud" id="ph"></div><div class="cards" id="pb"></div><div class="row center"><button class="ghost" id="pq">J'arrête ici</button></div>`);
    const board = el.querySelector('#pb'), hud = el.querySelector('#ph');
    const done = new Promise((r) => (resolve = r));
    const left = () => Math.max(0, LIMIT - (performance.now() - t0) / 1000);
    const cardHTML = (c, attrs, extra = '') => `<button class="card ${R.red(c) ? 'red' : ''} ${extra}" ${attrs}>${R.label(c)}</button>`;
    function draw() {
      const isSel = (src) => sel && JSON.stringify(sel) === JSON.stringify(src);
      board.innerHTML = `<div class="top">
        ${st.free.map((c, i) => c ? cardHTML(c, `data-free="${i}"`, isSel({ free: i }) ? 'sel' : '') : `<button class="slot" data-free="${i}" aria-label="case libre"></button>`).join('')}
        <span class="gap"></span>
        ${st.found.map((n, s) => n ? cardHTML({ s, r: n }, 'data-found="1"', 'found') : `<button class="slot found" data-found="1" aria-label="pile ${R.SUITS[s]}">${R.SUITS[s]}</button>`).join('')}
      </div><div class="cols">${st.cols.map((col, j) => `<div class="col" data-col="${j}">${col.map((c, i) => cardHTML(c, `data-col="${j}" data-i="${i}"`, sel && sel.col === j && i >= sel.i ? 'sel' : '')).join('') || `<button class="slot" data-col="${j}" aria-label="colonne vide"></button>`}</div>`).join('')}</div>`;
      hud.innerHTML = `<span>Rangées <b>${R.placed(st)}</b> / 28</span><span>Temps <b>${Math.ceil(left())} s</b></span>`;
    }
    function after() { R.autoplay(st); sel = null; draw(); if (R.won(st)) setTimeout(resolve, 700); }
    function quick(src) {
      if (R.canMove(st, src, { found: true })) return R.move(st, src, { found: true });
      for (let j = 0; j < R.COLS; j++) if (st.cols[j].length && R.canMove(st, src, { col: j })) return R.move(st, src, { col: j });
      for (let i = 0; i < R.FREE; i++) if (R.canMove(st, src, { free: i })) return R.move(st, src, { free: i });
      for (let j = 0; j < R.COLS; j++) if (R.canMove(st, src, { col: j })) return R.move(st, src, { col: j });
      return false;
    }
    k.on(board, 'click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const d = b.dataset;
      const here = d.free != null ? { free: +d.free } : d.found ? { found: true } : d.i != null ? { col: +d.col, i: +d.i } : d.col != null ? { col: +d.col } : null;
      if (!here) return;
      if (sel) {
        const same = JSON.stringify(sel) === JSON.stringify(here);
        const dst = here.found ? { found: true } : here.free != null ? { free: here.free } : { col: here.col };
        if (same ? quick(sel) : R.move(st, sel, dst)) return after();
        sel = null;
      }
      if (here.free != null && st.free[here.free]) sel = here;
      else if (here.i != null && R.isRun(st.cols[here.col], here.i)) sel = here;
      draw();
    });
    k.on(el.querySelector('#pq'), 'click', () => resolve());
    draw();
    k.loop(() => { hud.lastElementChild.innerHTML = `Temps <b>${Math.ceil(left())} s</b>`; if (left() <= 0) resolve(); return left() > 0 && !R.won(st); });
    await Promise.race([done, new Promise((r) => k.signal.addEventListener('abort', r))]);
    const part = R.placed(st) / 28;
    return clamp(0.8 * part + (R.won(st) ? 0.2 * Math.min(1, left() / 120 + 0.25) : 0));
  },
};
