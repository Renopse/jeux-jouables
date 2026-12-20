// OUTWIT — moteur de règles (pur, sans DOM) + IA
(function () {
  const C = id => window.CARD[id];
  const clanLk = card => window.CLANS[card.clan].lk;
  const o = i => 1 - i;

  // Résout un combat. s = { c:[carteA,carteB], role:['att'|'def',..], n:[orbes], p:[orbes de puissance],
  //   prev:['win'|'lose'|'tie'|null,..], hp:[..], link:[bool,bool], linksTot:[..], eshu:[0|1,..], obatala:bool }
  function resolve(s) {
    const c = s.c, notes = [];
    const nm = i => c[i].n;
    const pa = [!!c[0].pw, !!c[1].pw];
    const want = i => {
      const k = c[i].pw, n = s.n;
      if (k === 'loki') return s.role[i] === 'def';
      if (k === 'morana') return s.role[i] === 'att';
      if (k === 'enlil') return true;
      if (k === 'change') return n[i] > n[o(i)];
      if (k === 'cernunnos') return n[i] % 2 === 1;
      return false;
    };
    const w0 = want(0), w1 = want(1);
    if (w0 && pa[1]) { pa[1] = false; notes.push(`${nm(0)} annule le pouvoir de ${nm(1)}`); }
    if (w1 && pa[0]) { pa[0] = false; notes.push(`${nm(1)} annule le pouvoir de ${nm(0)}`); }
    const lk = [!!s.link[0], !!s.link[1]], lc = [clanLk(c[0]), clanLk(c[1])];
    for (const i of [0, 1]) if (pa[i] && c[i].pw === 'cancelLink' && lk[o(i)]) { lk[o(i)] = false; notes.push(`${nm(i)} annule le lien de ${nm(o(i))}`); }
    for (const i of [0, 1]) if (pa[i] && c[i].pw === 'supay' && lk[o(i)]) { lk[i] = true; lc[i] = lc[o(i)]; notes.push(`${nm(i)} copie le lien adverse`); }
    for (const i of [0, 1]) if (lk[i] && lc[i] === 'yor' && s.prev[i] === 'lose' && pa[o(i)]) { pa[o(i)] = false; notes.push(`Lien Yoruba : pouvoir de ${nm(o(i))} annulé`); }
    const P = (i, k) => pa[i] && c[i].pw === k;
    const L = (i, k) => lk[i] && lc[i] === k;
    const bp = s.bp || [[], []];
    const B = (i, k) => bp[i].includes(k);
    const lm = [B(0, 'liens_renforces') ? 2 : 1, B(1, 'liens_renforces') ? 2 : 1];

    const E = [s.n[0], s.n[1]];
    for (const i of [0, 1]) {
      if (L(i, 'bonus1')) { E[i] += lm[i]; notes.push(`Lien Celte : +${lm[i]} orbe pour ${nm(i)}`); }
      if (P(i, 'morrigan') && s.n[i] === 2) { E[i] += 2; notes.push('Morrigan : +2 orbes'); }
    }
    for (const i of [0, 1]) if (P(i, 'kitsune') && E[o(i)] > 0) { E[o(i)]--; E[i]++; notes.push('Kitsune vole 1 orbe de la mise adverse'); }
    let bf = [c[0].f, c[1].f], bd = [c[0].d, c[1].d];
    if (P(0, 'perun') || P(1, 'perun')) { bf = [3, 3]; bd = [3, 3]; notes.push('Perun : Force 3 et dégâts 3 pour les deux cartes'); }
    if (s.obatala) { bd = [3, 3]; notes.push('Obatala : toutes les cartes ont 3 dégâts ce tour'); }
    const mod = [0, 0];
    for (const i of [0, 1]) {
      const j = o(i);
      if (P(i, 'heracles') && s.n[i] === 3) mod[i] += 2;
      if (P(i, 'bastet') && s.prev[i] === 'win') mod[i] += 1;
      if (P(i, 'guanyu') && s.n[i] < s.n[j]) mod[i] += 1;
      if (P(i, 'ogun') && s.hp[i] < 5) mod[i] += 3;
      if (P(i, 'shango')) mod[i] += 2 * s.linksTot[i];
      if (s.eshu[i]) mod[i] += 3;
      if (L(i, 'f1')) mod[i] += lm[i];
      if (P(i, 'mamaquilla') && s.role[i] === 'att') mod[i] += 6;
      if (P(i, 'anubis') && s.role[i] === 'att') mod[j] -= 6;
      if (P(i, 'inti') && s.role[i] === 'att') mod[j] -= 1;
      if (L(i, 'nord') && s.prev[i] === 'lose') mod[j] -= 5 * lm[i];
      if (s.firstAtt && s.firstAtt[i] && B(i, 'premiere_frappe')) { mod[i] += 5; notes.push(`Première frappe : +5 Force pour ${nm(i)}`); }
      if (B(i, 'dernier_souffle') && s.hp[i] < 4) { mod[i] += 1; notes.push(`Dernier souffle : +1 Force pour ${nm(i)}`); }
      if (P(i, 'seth') && s.n[j]) { mod[i] -= s.n[j]; notes.push(`Seth : −${s.n[j]} Force (orbes adverses)`); }
      if (P(i, 'veles') && s.prev[i] === 'lose') { mod[i] += bf[j]; notes.push(`Veles : +${bf[j]} Force (Force de ${nm(j)})`); }
    }
    const F = [0, 1].map(i => {
      const shield = P(i, 'shield');
      if (shield && mod[i]) notes.push(`${nm(i)} : bouclier, Force non modifiée`);
      return Math.max(0, bf[i] * E[i] + (shield ? 0 : mod[i]));
    });
    let w = F[0] > F[1] ? 0 : F[1] > F[0] ? 1 : -1;
    if (w < 0) for (const i of [0, 1]) if (B(i, 'departage') && !B(o(i), 'departage')) { w = i; notes.push(`Départage : ${nm(i)} gagne l’égalité`); }
    const hp = [0, 0], orb = [0, 0], pw = [0, 0], D = [0, 0];
    const fx = { fenrir: false, obatala: false, eshu: [0, 0] };
    if (w >= 0) {
      const l = o(w);
      let d = bd[w] + 2 * s.p[w];
      if (L(w, 'd1')) d += lm[w];
      if (P(w, 'zeus') && F[w] >= 14) { d += 2; notes.push('Zeus : +2 dégâts'); }
      if (P(w, 'nuwa') && s.n[w] === s.n[l]) { d += 2; notes.push('Nuwa : +2 dégâts'); }
      if (P(w, 'dagda') && s.n[w] > 0 && s.n[w] % 2 === 0) { d += 2; notes.push('Dagda : +2 dégâts'); }
      if (P(l, 'minus1')) d--;
      if (L(l, 'm1')) d -= lm[l];
      if (P(w, 'seth')) d -= s.n[l];
      d = Math.max(0, d); D[w] = d; hp[l] -= d;
      if (P(l, 'thor')) { hp[w] -= 2; notes.push('Thor perd mais inflige 2 dégâts'); }
      if (P(l, 'freyja')) { hp[w] -= 1; notes.push('Freyja perd mais inflige 1 dégât'); }
      if (P(l, 'regain2')) { orb[l] += 2; notes.push(`${nm(l)} : +2 orbes`); }
      if (P(l, 'pachamama')) { hp[l] += 2; notes.push('Pachamama : +2 PV'); }
      if (P(l, 'raijin')) { orb[l] += s.n[l]; notes.push('Raijin récupère sa mise'); }
      if (P(l, 'eshu')) { fx.eshu[l] = 1; notes.push('Eshu : +3 Force au prochain tour'); }
      if (P(w, 'fenrir')) { fx.fenrir = true; notes.push('Fenrir : tout le monde mise 2 orbes au prochain tour'); }
      if (P(w, 'isis')) { hp[w] += 3; notes.push('Isis : +3 PV'); }
      if (P(w, 'izanami')) { hp[w] += 1; hp[l] -= 1; notes.push('Izanami : +1 PV, −1 PV adverse'); }
      if (P(w, 'obatala')) { fx.obatala = true; notes.push('Obatala : 3 dégâts pour tous au prochain tour'); }
      if (L(w, 'orb2')) { orb[w] += 2 * lm[w]; notes.push(`Lien Inca : +${2 * lm[w]} orbes`); }
      if (L(w, 'pw')) { pw[w] += lm[w]; orb[w] -= lm[w]; notes.push(`Lien Japonais : ${lm[w]} orbe(s) échangé(s) contre autant d’orbes de puissance`); }
      if (B(w, 'interets')) { orb[w] += 1; notes.push(`Intérêts : +1 orbe pour ${nm(w)}`); }
      if (B(l, 'riposte') && s.role[l] === 'def') { hp[w] -= 1; notes.push(`Riposte : ${nm(w)} subit 1 dégât`); }
    }
    for (const i of [0, 1]) {
      const j = o(i);
      if (P(i, 'meduse') && s.n[i] >= 4) { hp[i] += 2; notes.push('Méduse : +2 PV'); }
      if (P(i, 'taranis')) { hp[i] += 1; notes.push('Taranis : +1 PV'); }
      if (P(i, 'susanoo') && F[j] >= 20) { orb[i] += 1; orb[j] -= 1; notes.push('Susanoo vole 1 orbe'); }
      if (c[i].clan === 4 && !s.link[i]) { hp[i] -= 1; notes.push(`${nm(i)} sans lien : −1 PV`); }
      if (B(i, 'ermite') && !s.link[i]) { hp[i] += 1; notes.push(`Ermite : +1 PV pour ${nm(i)}`); }
      if (B(i, 'econome') && s.n[i] === 0) { pw[i] += 1; notes.push(`Économe : +1 orbe de puissance pour ${nm(i)}`); }
    }
    return { F, D, E, w, hp, orb, pw, fx, pa, lk, notes };
  }

  // Lien réalisé si la carte posée touche une carte voisine de même symbole (côté posé)
  function linkFor(row, i, card, side) {
    if (!row.length) return false;
    const nb = C(side === 'L' ? row[0].c[i] : row[row.length - 1].c[i]);
    return side === 'L' ? card.R === nb.L : card.L === nb.R;
  }

  // ---------- IA ----------
  function stateFor(G, a, b, cards, links, bets) {
    const att = G.att;
    return {
      c: cards,
      role: [0, 1].map(i => i === att ? 'att' : 'def'),
      n: bets.map(x => x[0]), p: bets.map(x => x[1]),
      prev: G.P.map(p => p.prev), hp: G.P.map(p => p.hp),
      link: links, linksTot: G.P.map((p, i) => p.links + (links[i] ? 1 : 0)),
      eshu: G.P.map(p => p.eshu), obatala: G.obatala,
      bp: G.P.map(p => p.bonus || []), firstAtt: G.P.map((p, i) => i === att && !p.attacked)
    };
  }
  function value(G, me, r, bets) {
    const op = o(me), P = G.P;
    const left = G.maxRound - G.round;
    const k = left > 0 ? 0.45 + 0.08 * left : 0.05;
    const myHp = P[me].hp + r.hp[me], opHp = P[op].hp + r.hp[op];
    let v = (r.hp[me] - r.hp[op]);
    if (opHp <= 0 && myHp > 0) v += 60;
    if (myHp <= 0 && opHp > 0) v -= 60;
    v -= k * (bets[me][0] - r.orb[me]) + 1.6 * k * (bets[me][1] - r.pw[me]);
    v += k * 0.6 * (bets[op][0] - r.orb[op]);
    if (r.fx.eshu[me]) v += 1.2;
    if (left === 0) v += (myHp - opHp) * 0.3;
    return v;
  }
  function betOptions(G, i) {
    const p = G.P[i], out = [];
    if (G.fenrir) return [[Math.min(2, p.orbs), 0]];
    const maxN = Math.min(p.orbs, 7);
    for (let n = 0; n <= maxN; n++) for (let q = 0; q <= Math.min(p.pw, 1); q++) out.push([n, q]);
    return out;
  }
  function oppModel(G, j) {
    const opts = betOptions(G, j);
    return opts.map(([n, q]) => ({ b: [n, q], w: (n === 0 ? 0.5 : n <= 3 ? 1.4 : 0.7) * (q ? 0.35 : 1) }));
  }
  function bestBet(G, me, myCard, opCard, links, known) {
    const op = o(me);
    const model = known ? [{ b: known, w: 1 }] : oppModel(G, op);
    const tw = model.reduce((a, m) => a + m.w, 0);
    let best = null;
    for (const mb of betOptions(G, me)) {
      let ev = 0;
      for (const m of model) {
        const bets = me === 0 ? [mb, m.b] : [m.b, mb];
        const cards = me === 0 ? [myCard, opCard] : [opCard, myCard];
        const r = resolve(stateFor(G, 0, 0, cards, links, bets));
        ev += m.w * value(G, me, r, bets);
      }
      ev /= tw;
      if (!best || ev > best.ev + 1e-9) best = { ev, bet: mb };
    }
    return best;
  }
  function unseenCards(G, j) {
    const p = G.P[j];
    const played = new Set(G.row.map(col => col.c[j]));
    return p.clans.flatMap(ci => window.CARDS.filter(c => c.clan === ci && !played.has(c.id)));
  }
  function aiChooseCard(G, me) {
    const op = o(me), hand = G.P[me].hand.map(C);
    const sides = G.row.length ? ['L', 'R'] : ['R'];
    let best = null;
    if (G.att === me) {
      const pool = unseenCards(G, op);
      const sample = pool.sort(() => Math.random() - 0.5).slice(0, 8);
      for (const card of hand) for (const side of sides) {
        const myLink = linkFor(G.row, me, card, side);
        let ev = 0;
        for (const oc of sample) {
          const opLink = linkFor(G.row, op, oc, side);
          const links = me === 0 ? [myLink, opLink] : [opLink, myLink];
          ev += bestBet(G, me, card, oc, links).ev;
        }
        ev = ev / sample.length + Math.random() * 0.3;
        if (!best || ev > best.ev) best = { ev, id: card.id, side };
      }
    } else {
      const ac = C(G.cur.c[op]), side = G.cur.side;
      const opLink = G.cur.link[op];
      for (const card of hand) {
        const myLink = linkFor(G.row, me, card, side);
        const links = me === 0 ? [myLink, opLink] : [opLink, myLink];
        const ev = bestBet(G, me, card, ac, links).ev + Math.random() * 0.3;
        if (!best || ev > best.ev) best = { ev, id: card.id, side };
      }
    }
    return best;
  }
  function aiBet(G, me, known) {
    const op = o(me);
    const cards = [C(G.cur.c[0]), C(G.cur.c[1])];
    const res = bestBet(G, me, cards[me], cards[op], G.cur.link, known);
    return res.bet;
  }
  // Ajustements après révélation (Ea / Brigid ±1, lien chinois +1) : options possibles pour i
  function adjustOptions(G, i) {
    const cards = [C(G.cur.c[0]), C(G.cur.c[1])];
    const bets = G.cur.bet;
    const r = resolve(stateFor(G, 0, 0, cards, G.cur.link, bets));
    const opts = [0];
    const reserve = G.P[i].orbs;
    const adj = r.pa[i] && cards[i].pw === 'adjust';
    const chi = r.lk[i] && window.CLANS[cards[i].clan].lk === 'add1';
    const set = new Set([0]);
    if (adj) { if (reserve > 0) set.add(1); if (bets[i][0] > 0) set.add(-1); }
    if (chi && reserve > 0) set.add(1);
    if (adj && chi && reserve > 1) set.add(2);
    if (G.fenrir) return [0];
    return [...set].sort((a, b) => a - b);
  }
  function aiAdjust(G, me) {
    const opts = adjustOptions(G, me);
    const cards = [C(G.cur.c[0]), C(G.cur.c[1])];
    let best = null;
    for (const d of opts) {
      const bets = G.cur.bet.map((b, i) => i === me ? [b[0] + d, b[1]] : b.slice());
      const r = resolve(stateFor(G, 0, 0, cards, G.cur.link, bets));
      const v = value(G, me, r, bets);
      if (!best || v > best.v) best = { v, d };
    }
    return best.d;
  }

  window.ENGINE = { resolve, linkFor, stateFor, aiChooseCard, aiBet, aiAdjust, adjustOptions };
})();
