import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/games/reussite-rules.js';

test('la donne contient les 28 cartes, sans doublon', () => {
  const st = R.deal();
  const all = st.cols.flat().map(R.label);
  assert.equal(all.length, 28);
  assert.equal(new Set(all).size, 28);
});

test('on ne pose que rouge sur noir, en descendant', () => {
  const st = { cols: [[{ s: 0, r: 5 }], [{ s: 1, r: 4 }], [{ s: 3, r: 4 }], [], [], []], free: [null, null, null], found: [0, 0, 0, 0] };
  assert.ok(R.canMove(st, { col: 1, i: 0 }, { col: 0 }));
  assert.equal(R.canMove(st, { col: 2, i: 0 }, { col: 0 }), false);
});

test('la longueur des suites déplaçables dépend des cases libres', () => {
  const st = R.deal();
  assert.equal(R.maxRun(st, false), 4);
  st.free = [{ s: 0, r: 1 }, { s: 1, r: 1 }, { s: 2, r: 1 }];
  assert.equal(R.maxRun(st, false), 1);
});

test('le rangement automatique pose les As', () => {
  const st = { cols: [[{ s: 0, r: 3 }, { s: 0, r: 1 }], [], [], [], [], []], free: [{ s: 1, r: 1 }, null, null], found: [0, 0, 0, 0] };
  assert.equal(R.autoplay(st), 2);
  assert.deepEqual(st.found, [1, 1, 0, 0]);
});

test('un joueur glouton finit la plupart des donnes (les donnes ne sont pas injouables)', () => {
  let wins = 0;
  for (let n = 0; n < 200; n++) {
    let seed = n + 1; const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const st = R.deal(rng);
    // recherche en profondeur bornée
    const seen = new Set();
    const key = (s) => JSON.stringify([s.cols.map((c) => c.map(R.label).join()).sort(), s.found]);
    const solve = (s, depth) => {
      R.autoplay(s); if (R.won(s)) return true; if (depth > 120) return false;
      const k = key(s); if (seen.has(k) || seen.size > 20000) return false; seen.add(k);
      const srcs = [];
      for (let i = 0; i < R.FREE; i++) if (s.free[i]) srcs.push({ free: i });
      for (let j = 0; j < R.COLS; j++) for (let i = s.cols[j].length - 1; i >= 0 && R.isRun(s.cols[j], i); i--) srcs.push({ col: j, i });
      for (const src of srcs) {
        const dsts = [{ found: true }, ...Array.from({ length: R.COLS }, (_, j) => ({ col: j })), ...Array.from({ length: R.FREE }, (_, i) => ({ free: i }))];
        for (const dst of dsts) if (R.canMove(s, src, dst)) { const c = structuredClone(s); R.move(c, src, dst); if (solve(c, depth + 1)) return true; }
      }
      return false;
    };
    if (solve(st, 0)) wins++;
  }
  assert.ok(wins >= 180, `donnes résolues : ${wins} / 200`);
});
