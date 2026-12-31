/* Moteur Unlock « Peintre à Paris » — multijoueur sans compte via un relais MQTT public. */
(() => {
"use strict";
const G = window.GAME, C = G.cards;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rid = (n = 6) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join("");
const LAND = new Set(["72", "71"]); // v1.9 : V redevient une carte portrait (la galerie de nuit)
const PLAN = G.plan || null; // plan de Paris (v1.9) : grande carte paysage
const isWide = id => LAND.has(id);
const PEN_MS = G.penaltyMin * 60000, DUR_MS = G.durationMin * 60000;
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
                set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

/* ---------------- état ---------------- */
// Identifiant par onglet : deux onglets du même navigateur = deux joueurs distincts.
const me = (() => { try { let v = sessionStorage.getItem("pap.me"); if (!v) { v = rid(8); sessionStorage.setItem("pap.me", v); } return v; } catch { return rid(8); } })();
let myName = store.get("pap.name", "");
let room = null, S = null, prevS = null;
const seenLog = new Set(); let firstRender = true;
const players = new Map();
let selecting = false; const selected = new Set();
let tab = "table";

const fresh = () => ({ v: 1, ts: Date.now(), by: me, startedAt: null, pausedAt: null, pausedMs: 0, penaltyMs: 0,
  inPlay: ["0"], discard: [], penalties: [], hints: 0, log: [], table: {}, unlocked: {}, done: {}, finishedAt: null });

const has = id => S.inPlay.includes(id);
const imgOf = id => `cards/${id}.${C[id] && C[id].overlay ? "png" : "jpg"}?v=${G.version}`; // version dans l'adresse : les cartes modifiées ne restent pas en cache
const label = id => id === "0" ? "Intro" : id;
function elapsed() { if (!S || !S.startedAt) return 0; const end = S.finishedAt || S.pausedAt || Date.now(); return Math.max(0, end - S.startedAt - S.pausedMs); }
function remaining() { return DUR_MS - elapsed() - (S ? S.penaltyMs : 0); }
function fmt(ms) { const neg = ms < 0; ms = Math.abs(ms); const m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60; return (neg ? "-" : "") + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0"); }

/* commit : applique une modification, versionne, sauvegarde, diffuse */
function commit(mut, msg) {
  const n = structuredClone(S); mut(n);
  if (msg) n.log.push({ id: rid(5), t: elapsed(), w: myName || "?", m: msg });
  if (n.log.length > 120) n.log = n.log.slice(-120);
  n.v = (S.v || 0) + 1; n.ts = Date.now(); n.by = me;
  if (msg) seenLog.add(n.log[n.log.length - 1].id);
  adopt(n, true);
  Net.publish(n);
}
function adopt(n, mine) {
  prevS = S; S = n; store.set("pap.state." + room, S); render(mine);
}
const newer = (a, b) => !b || a.v > b.v || (a.v === b.v && (a.ts > b.ts || (a.ts === b.ts && a.by > b.by)));

/* ---------------- réseau (MQTT public, sans compte) ---------------- */
const Net = (() => {
  const BROKERS = ["wss://broker.emqx.io:8084/mqtt", "wss://broker.hivemq.com:8884/mqtt", "wss://test.mosquitto.org:8081/mqtt"];
  let client = null, bi = 0, base = "", ok = false, gotState = false, timer = null;
  function dot(st) { const d = $("#netDot"); d.className = "net-dot " + (st ? "ok" : "ko"); d.title = st ? "Synchronisé avec les autres joueurs" : "Hors ligne : la partie continue en local et se resynchronisera"; }
  function connect(code, onReady) {
    base = "unlock-pap-7f3k/" + code;
    if (typeof mqtt === "undefined") { dot(false); onReady(false); return; }
    let readyCalled = false; const ready = v => { if (!readyCalled) { readyCalled = true; onReady(v); } };
    const tryBroker = () => {
      try { client && client.end(true); } catch {}
      const url = BROKERS[bi % BROKERS.length];
      client = mqtt.connect(url, { clientId: "pap_" + me + "_" + rid(4), clean: true, connectTimeout: 7000, reconnectPeriod: 4000,
        will: { topic: base + "/p/" + me, payload: "", retain: true, qos: 0 } });
      clearTimeout(timer);
      timer = setTimeout(() => { if (!ok) { bi++; if (bi < BROKERS.length * 2) tryBroker(); else ready(false); } }, 8000);
      client.on("connect", () => {
        ok = true; dot(true); clearTimeout(timer);
        client.subscribe([base + "/state", base + "/p/+"], { qos: 1 });
        presence();
        setTimeout(() => ready(true), 1800);
      });
      client.on("close", () => { ok = false; dot(false); });
      client.on("message", (topic, payload) => {
        const txt = payload.toString();
        if (topic.endsWith("/state")) {
          if (!txt) return; let n; try { n = JSON.parse(txt); } catch { return; }
          gotState = true;
          if (newer(n, S)) adopt(n, false);
          else if (S && newer(S, n) && n.by !== me) publish(S); // notre version est plus récente : on la rediffuse
        } else {
          const id = topic.split("/").pop();
          if (!txt) players.delete(id); else { try { players.set(id, JSON.parse(txt)); } catch {} }
          renderPlayers();
        }
      });
    };
    tryBroker();
    setInterval(presence, 60000);
  }
  function presence() { if (client && ok) client.publish(base + "/p/" + me, JSON.stringify({ name: myName || "Joueur", t: Date.now() }), { retain: true, qos: 0 }); }
  function publish(n) { if (client && ok) client.publish(base + "/state", JSON.stringify(n), { retain: true, qos: 1 }); }
  function leave() { if (client && ok) client.publish(base + "/p/" + me, "", { retain: true }); }
  return { connect, publish, presence, leave, get gotState() { return gotState; }, get ok() { return ok; } };
})();
window.addEventListener("pagehide", () => Net.leave());

/* ---------------- accueil ---------------- */
const nameInput = $("#nameInput"); nameInput.value = myName;
$("#versionTag").textContent = G.version;
/* Raccourci de test (v1.6) : 5 clics rapides sur le numéro de version → aller directement à un acte. */
const JUMPS = (() => {
  const a2 = ["33", "i", "30", "63", "51", "13", "14", "39", "57", "29", "21", "17", "27", "22", "70", "87", "66", "4", "18", "26", "77", "44", "54", "45", "46", "47", "5", "98", "7", "25", "ML", "31", "32"];
  const a3 = a2.concat(["35", "52", "N", "C", "G", "F", "48", "53", "T", "10"]);
  const sig = a3.concat(["11", "41", "90", "V", "35", "76"]);
  const fin = sig.concat(["86"]);
  return [["Acte I · la toile disparue", []], ["Acte II · le tableau volé", a2], ["Acte III · la vraie signature", a3],
          ["Énigme de la signature · carte 76", sig], ["Énigme finale · carte 86", fin]];
})();
function jumpTo(n) {
  const [name, steps] = JUMPS[n];
  commit(s => {
    Object.assign(s, fresh(), { v: s.v }); s.startedAt = Date.now();
    for (const id of steps) {
      const c = C[id]; if (!c) continue;
      s.discard = s.discard.filter(x => x !== id);
      if (!s.inPlay.includes(id)) s.inPlay.push(id);
      (c.discards || []).forEach(d => { const i = s.inPlay.indexOf(d); if (i >= 0) { s.inPlay.splice(i, 1); if (!s.discard.includes(d)) s.discard.push(d); } });
      if (c.unlock) s.unlocked[c.unlock] = true; if (id === "98") s.unlocked.red = true;
      if (id === "V") { s.done.l90 = true; s.unlocked.tilt = true; } // l'oiseau (90) est forcément réussi avant la galerie de nuit
    }
  }, `a utilisé le raccourci de test : ${name}.`);
  closeModal(); toast(`Raccourci de test : ${name}.`);
}
{ let clicks = [];
  $("#versionTag").onclick = () => {
    const now = Date.now(); clicks = clicks.filter(t => now - t < 2500).concat(now);
    if (clicks.length < 5 || !S) return; clicks = [];
    openModal(`<h2>Raccourci de test</h2><p class="muted">Repartir directement à un moment de l'aventure (le chrono redémarre, pour tous les joueurs de la partie).</p>
      <div class="btn-row" style="flex-direction:column;align-items:stretch">${JUMPS.map(([n], i) => `<button class="btn" data-jump="${i}">${esc(n)}</button>`).join("")}</div>`);
    $$("[data-jump]").forEach(b => b.onclick = () => jumpTo(+b.dataset.jump));
  };
}
function needName() { myName = nameInput.value.trim().slice(0, 24); if (!myName) { nameInput.focus(); toast("Indiquez un prénom ou pseudo pour que les autres vous reconnaissent.", true); return false; } store.set("pap.name", myName); return true; }
$("#createBtn").onclick = () => { if (!needName()) return; enter(rid(5).toUpperCase(), true); };
$("#joinBtn").onclick = () => { if (!needName()) return; const c = $("#codeInput").value.trim().toUpperCase().replace(/[^A-Z0-9]/g, ""); if (c.length < 4) { toast("Entrez le code donné par l'hôte (5 caractères).", true); return; } enter(c, false); };
const hashCode = location.hash.replace("#", "").toUpperCase().replace(/[^A-Z0-9]/g, "");
/* Lien d'aperçu : ?acte=2 (ou 3, ou fin) lance une nouvelle partie directement à cet acte, avec les bonnes cartes en jeu et défaussées. */
const startAct = (() => { const v = (new URLSearchParams(location.search).get("acte") || "").toLowerCase(); return { "1": 0, "2": 1, "3": 2, "signature": 3, "fin": 4 }[v]; })();
if (startAct !== undefined) {
  if (!myName) { myName = "Testeur"; nameInput.value = myName; store.set("pap.name", myName); }
  const code = rid(5).toUpperCase();
  history.replaceState(null, "", location.pathname + "#" + code); // un rechargement reprend la partie au lieu d'en recréer une
  setTimeout(() => { enter(code, true); if (startAct > 0) setTimeout(() => jumpTo(startAct), 300); }, 50);
} else if (hashCode.length >= 4) { $("#codeInput").value = hashCode; if (myName) setTimeout(() => enter(hashCode, false), 50); }

function enter(code, creating) {
  room = code; location.hash = code;
  $("#lobby").hidden = true; $("#game").hidden = false; $("#roomCode").textContent = code;
  const saved = store.get("pap.state." + code, null);
  S = saved && !creating ? saved : fresh();
  render(true);
  Net.connect(code, () => {
    if (!Net.gotState) { if (creating || !saved) { S.ts = Date.now(); } Net.publish(S); }
    Net.presence(); renderPlayers();
    if (!S.startedAt) showIntro();
  });
  setTimeout(() => { if (!S.startedAt && $("#modal").hidden) showIntro(); }, 2600);
}
$("#roomChip").onclick = async () => {
  const url = location.href.split("#")[0] + "#" + room;
  try { await navigator.clipboard.writeText(url); toast("Lien d'invitation copié : " + url); }
  catch { openModal(`<h2>Inviter des joueurs</h2><p>Envoyez ce lien ou le code <b>${esc(room)}</b> :</p><input style="width:100%" readonly value="${esc(url)}" onfocus="this.select()">`); }
};

/* ---------------- rendu ---------------- */
function render(mine) {
  if (!S) return;
  const added = prevS ? S.inPlay.filter(x => !prevS.inPlay.includes(x)) : [];
  // zone de jeu (table partagée)
  renderBoard(added);
  $("#countTable").textContent = S.inPlay.length;
  $("#discardGrid").innerHTML = S.discard.map(id => tile(id, false)).join("") || `<p class="empty">Rien pour l'instant.</p>`;
  $("#penGrid").innerHTML = S.penalties.map(id => tile(id, false)).join("") || `<p class="empty">Aucune, bravo !</p>`;
  $("#countDiscard").textContent = S.discard.length + S.penalties.length;
  const deck = deckIds(), fin = finale();
  $("#deckGrid").innerHTML = deck.map(id => `<button class="card-tile deck-tile${fin && pieceOf(id) >= 0 ? " takeable" : ""}" data-deck="${esc(id)}" aria-label="Carte ${esc(label(id))}, face cachée"><img loading="lazy" src="assets/dos.jpg" alt=""><span class="deck-num">${esc(label(id))}</span></button>`).join("") || `<p class="empty">La pioche est vide.</p>`;
  $("#countDeck").textContent = deck.length;
  $("#deckNote").innerHTML = fin ? "Dans la pioche, il ne reste que des cartes Pénalité : <b>cliquez sur une carte pour la prendre</b>. Son dos arrive sur la table." : "Toutes les cartes du jeu que vous n'avez pas encore révélées, face cachée. Pour en prendre une, tapez son numéro ou sa lettre dès que vous la voyez sur une carte en jeu.";
  $("#penCount").textContent = S.penalties.length ? `(${S.penalties.length} × ${G.penaltyMin} min)` : "";
  // machines
  const m = [];
  if (S.unlocked.paint) m.push(`<button class="btn machine-btn" data-machine="paint">🎨 Palette</button>`);
  if (has("66")) m.push(`<button class="btn machine-btn" data-machine="cook">🍲 Cuisine</button>`);
  if (has("42")) m.push(`<button class="btn machine-btn" data-machine="piano">🎹 Piano</button>`);
  $("#machines").innerHTML = m.join("");
  // journal
  $("#log").innerHTML = S.log.slice().reverse().map(l => `<li><time>${fmt(l.t)}</time><b>${esc(l.w)}</b> ${esc(l.m)}</li>`).join("") || `<li class="empty">Le journal de la partie s'affichera ici.</li>`;
  renderTimer(); renderPlayers();
  // notifications des autres joueurs
  if (!firstRender) {
    S.log.forEach(l => { if (!seenLog.has(l.id)) { seenLog.add(l.id); if (!mine) toast(`${l.w} ${l.m}`); } });
    if (prevS && S.penaltyMs > prevS.penaltyMs) flash();
    if (prevS && !prevS.finishedAt && S.finishedAt) setTimeout(showVictory, 400);
    if (prevS && !prevS.startedAt && S.startedAt && !mine) closeModal();
    if (prevS && prevS.startedAt && !S.startedAt && !mine) showIntro();
  } else { S.log.forEach(l => seenLog.add(l.id)); firstRender = false; }
  if (selecting) $$(".card-tile,.tcard").forEach(t => t.classList.toggle("selected", selected.has(t.dataset.id)));
}
function tile(id, isNew) {
  return `<button class="card-tile${isWide(id) ? " landscape" : ""}${isNew ? " new" : ""}" data-id="${esc(id)}" aria-label="Carte ${esc(label(id))} : ${esc(C[id]?.title || "")}"><img loading="lazy" src="${imgOf(id)}" alt=""></button>`;
}
function renderTimer() {
  const t = $("#timer"); const r = remaining();
  t.textContent = S && S.startedAt ? fmt(r) : fmt(DUR_MS);
  t.classList.toggle("low", r < 10 * 60000);
  t.classList.toggle("paused", !!(S && S.pausedAt));
  $("#pauseBtn").textContent = S && S.pausedAt ? "▶" : "❚❚";
}
setInterval(renderTimer, 500);
function renderPlayers() {
  const now = Date.now();
  const list = [...players.entries()].filter(([, p]) => p && now - (p.t || 0) < 200000);
  if (!list.find(([id]) => id === me)) list.unshift([me, { name: myName }]);
  $("#players").innerHTML = list.map(([id, p]) => `<span class="player${id === me ? " me" : ""}">${esc(p.name || "Joueur")}${id === me ? " (vous)" : ""}</span>`).join("");
}

/* ---------------- interactions générales ---------------- */
document.addEventListener("click", e => {
  const t = e.target.closest("[data-id]");
  if (t && (t.classList.contains("card-tile") || t.classList.contains("tcard"))) {
    if (Date.now() - lastDrag < 400) return;
    const id = t.dataset.id;
    if (selecting && S.inPlay.includes(id)) { selected.has(id) ? selected.delete(id) : selected.add(id); render(); updateCombineBar(); return; }
    showCard(id); return;
  }
  const dk = e.target.closest("[data-deck]");
  if (dk) { if (!guardStarted()) return; const id = dk.dataset.deck;
    if (finale() && pieceOf(id) >= 0) return placeBack(id);
    toast("Pour prendre une carte de la pioche, tapez son numéro ou sa lettre quand vous la voyez sur une carte en jeu."); return; }
  const o = e.target.closest("[data-open]");
  if (o) { const k = o.dataset.open; if (k === "rules") showRules(); if (k === "hint") showHintPicker(); if (k === "feedback") showFeedback(); return; }
  const mc = e.target.closest("[data-machine]");
  if (mc) { if (!guardStarted()) return; ({ paint: openPaint, cook: openCook, piano: openPiano })[mc.dataset.machine](); }
});
$$(".tab").forEach(b => b.onclick = () => { tab = b.dataset.tab; $$(".tab").forEach(x => x.classList.toggle("active", x === b)); $$(".panel").forEach(p => p.hidden = p.id !== "tab-" + tab); });
$("#pauseBtn").onclick = () => { if (!S.startedAt || S.finishedAt) return; commit(s => { if (s.pausedAt) { s.pausedMs += Date.now() - s.pausedAt; s.pausedAt = null; } else s.pausedAt = Date.now(); }, S.pausedAt ? "a relancé le chrono." : "a mis la partie en pause."); };

function guardStarted() { if (!S.startedAt) { showIntro(); return false; } if (S.pausedAt) { toast("La partie est en pause : relancez le chrono (▶).", true); return false; } return true; }

/* ---------------- prendre / combiner ---------------- */
function norm(x) { x = String(x).trim().toUpperCase(); if (x === "I") return "i"; if (x === "0" || x === "00") return "0"; return x.replace(/^0+(?=\d)/, ""); }
function cond(id) { const h = G.hidden[id]; if (!h) return false; if (h.done && !S.done[h.done]) return false; if (h.all) return h.all.every(has); if (h.any) return h.any.some(has); return false; }
function comboOK(id, sel) { return G.combos.some(c => c.gives === id && c.needs.every(n => (sel ? sel.includes(n) : has(n)))); }
function evaluate(id) {
  if (G.virtualPenalties[id] && comboOK(id)) return "vpen";
  if (G.traps && G.traps[id] && G.traps[id].all.every(has)) return "trap";
  const c = C[id]; if (!c) return "no";
  if (has(id)) return "have";
  if (S.discard.includes(id) && S.inPlay.some(x => (C[x].revives || []).includes(id))) return "ok";
  if (S.discard.includes(id) || S.penalties.includes(id)) return "gone";
  if (G.machineOnly.includes(id)) return "no";
  const visible = S.inPlay.some(x => (C[x].shows || []).includes(id));
  if (visible || comboOK(id) || cond(id)) return c.color === "pen" ? "pen" : "ok";
  return "no";
}
$("#takeForm").onsubmit = e => {
  e.preventDefault(); if (!guardStarted()) return;
  const id = norm($("#takeInput").value); if (!id) return;
  $("#takeInput").value = "";
  take(id);
};
function take(id) {
  const r = evaluate(id);
  if (r === "ok" || r === "pen") return grant(id);
  if (r === "vpen") return virtualPenalty(id);
  if (r === "trap") return virtualPenalty(id, G.traps[id].text);
  if (r === "have") { toast(`La carte ${label(id)} est déjà en jeu.`); showCard(id); return; }
  if (r === "gone") { toast(`La carte ${label(id)} a déjà été utilisée (voir l'onglet Défausse).`); return; }
  toast(`Vous ne voyez la carte ${label(id)} nulle part pour l'instant.`, true);
}
function grant(id, how) {
  const c = C[id];
  if (c.color === "pen") {
    commit(s => { if (!s.penalties.includes(id)) s.penalties.push(id); s.penaltyMs += PEN_MS; }, `a pris la carte ${id} : pénalité de ${G.penaltyMin} minutes !`);
    showCard(id, true); return;
  }
  commit(s => {
    s.discard = s.discard.filter(x => x !== id);
    if (!s.inPlay.includes(id)) s.inPlay.push(id);
    (c.discards || []).forEach(d => { const i = s.inPlay.indexOf(d); if (i >= 0) { s.inPlay.splice(i, 1); if (!s.discard.includes(d)) s.discard.push(d); } delete s.table[d]; });
    if (c.unlock) s.unlocked[c.unlock] = true;
    if (id === "98") s.unlocked.red = true;
    if (c.end) s.finishedAt = Date.now();
  }, `a révélé la carte ${label(id)}${how ? " (" + how + ")" : ""} — ${c.title}.`);
  if (c.end) return; // l'écran de victoire est ouvert par render()
  if (c.then && !has(c.then)) return grant(c.then, "souvenir"); // enchaînement direct (ex. 80 → Y, énigme retirée en v1.4)
  showCard(id, true);
}
function virtualPenalty(id, text) {
  commit(s => { s.penaltyMs += PEN_MS; }, `a tenté ${id} : pénalité de ${G.penaltyMin} minutes.`);
  openModal(`<div class="pen-banner">PÉNALITÉ · −${G.penaltyMin} min</div><p style="margin-top:12px">${esc(text || G.virtualPenalties[id])}</p>`);
}
function penalty(msg) {
  commit(s => { s.penaltyMs += PEN_MS; }, `${msg} (pénalité de ${G.penaltyMin} min)`);
  toast(`Pénalité : −${G.penaltyMin} min. ${msg}`, true);
}

/* combinaison */
$("#combineBtn").onclick = () => { if (!guardStarted()) return; selecting = true; selected.clear(); $("#combineBar").hidden = false; tab = "table"; $$(".tab")[0].click(); updateCombineBar(); };
$("#combineCancel").onclick = endCombine;
function endCombine() { selecting = false; selected.clear(); $("#combineBar").hidden = true; render(); }
function updateCombineBar() { $("#combineSel").textContent = [...selected].map(label).join(" + ") || "—"; }
$("#combineGo").onclick = () => {
  const sel = [...selected];
  if (sel.length < 2) { toast("Sélectionnez au moins deux cartes.", true); return; }
  const shop = sel.includes("77");
  const go = mod => {
    let sum = 0;
    for (const x of sel) {
      if (x === "77") { sum += mod; continue; }
      if (C[x].mod) { sum += C[x].mod; continue; }
      if (!/^\d+$/.test(x)) { toast(`La carte ${label(x)} ne peut pas se combiner (pas de numéro).`, true); return; }
      sum += +x;
    }
    const id = String(sum);
    const okCombo = G.combos.some(c => c.gives === id && c.needs.every(n => sel.includes(n)) && sel.every(n => c.needs.includes(n)));
    endCombine(); closeModal();
    if (!okCombo) { toast(`${sel.map(label).join(" + ")} = ${sum} : rien ne se passe, ces cartes ne vont pas ensemble.`, true); return; }
    if (has(id) || S.discard.includes(id)) { toast(`La carte ${id} est déjà sortie.`); return; }
    if (G.virtualPenalties[id]) return virtualPenalty(id);
    grant(id, "combinaison " + sel.map(x => x === "77" ? "+" + mod : C[x].mod ? "+" + C[x].mod : x).join(" + "));
  };
  if (shop) {
    openModal(`<h2>Boutique</h2><p class="muted">Quel article voulez-vous ? Indiquez le nombre bleu imprimé à côté de l'article sur la carte 77.</p>
      <form id="modForm" class="btn-row"><input id="modIn" inputmode="numeric" maxlength="3" placeholder="ex. 10" style="width:110px"><button class="btn btn-gold">Combiner</button></form>`);
    $("#modIn").focus();
    $("#modForm").onsubmit = e => { e.preventDefault(); const v = parseInt($("#modIn").value, 10); if (!v) { toast("Indiquez un nombre.", true); return; } go(v); };
  } else go(0);
};

/* ---------------- modale ---------------- */
let viewing = null; // carte affichée dans la vue agrandie (pour l'avis et le retour à la carte)
function openModal(html, onClose) { viewing = null; document.body.classList.remove("viewing"); $("#modalBody").innerHTML = html; $("#modal").hidden = false; $("#modal")._onClose = onClose; $("#modalClose").focus(); }
let pendingTakes = []; // numéros touchés sur une carte : ouverts à la fermeture de la carte actuelle
function closeModal() { const m = $("#modal"); if (m.hidden) return; m.hidden = true; document.body.classList.remove("viewing"); $("#modalBody").innerHTML = ""; const f = m._onClose; m._onClose = null; if (f) f();
  if (pendingTakes.length) setTimeout(() => { const t = pendingTakes.shift(); if (!S || !guardStarted()) { pendingTakes = []; return; } if (has(t)) showCard(t); else take(t); }, 80); }
$("#modalClose").onclick = closeModal;
$("#modal").addEventListener("click", e => { if (e.target.id === "modal") closeModal(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

function showCard(id, fresh) {
  const c = C[id]; if (!c) return;
  const inPlay = has(id), pen = c.color === "pen";
  const modTxt = c.mod ? `<div class="note">Modificateur bleu : <b>+${c.mod}</b></div>` : "";
  openModal(`
    ${pen && fresh ? `<div class="pen-banner">PÉNALITÉ · −${G.penaltyMin} minutes</div><br>` : ""}
    <div class="card-view${isWide(id) ? " land" : ""}">
      <div class="card-big"><span class="hot-wrap"><img id="bigImg" src="${imgOf(id)}" alt="Carte ${esc(label(id))}">${(window.HOTSPOTS?.[id] || []).map(([t, x, y]) => `<button class="hot" data-hot="${esc(t)}" style="left:${x * 100}%;top:${y * 100}%" aria-label="Prendre la carte ${esc(label(t))}"></button>`).join("")}</span></div>
      <div class="card-side">
        ${fresh ? "" : `<p class="eyebrow">Carte ${esc(label(id))}</p>
        <h2>${esc(c.title)}</h2>`}
        ${pen && !fresh ? `<p>${esc(c.text)}</p>` : ""}
        ${modTxt}
        ${c.overlay ? `<div class="note">Carte à poser sur le plan de Paris (13 et 14), dans la zone de jeu : placez son viseur rond sur un lieu, elle s'y aimante. Les rues visibles dans les fentes forment un numéro.</div>` : ""}
        ${c.plan ? `<div class="note">Posez dessus, dans la zone de jeu, la carte qui vous mène quelque part (ticket, mot, carte de visite…) : son viseur rond sur le lieu. La carte s'aimante au lieu le plus proche.</div>` : ""}
        ${c.unlock === "paint" ? `<div class="note">La machine <b>Palette</b> est disponible dans la barre d'actions.</div>` : ""}
        ${c.unlock === "cook" ? `<div class="note">La machine <b>Cuisine</b> est disponible dans la barre d'actions.</div>` : ""}
        ${c.unlock === "tilt" ? `<div class="note">La <b>Palette</b> sait maintenant <b>incliner</b> un tableau.</div>` : ""}
        ${c.unlock === "piano" ? `<div class="note">La machine <b>Piano</b> est disponible dans la barre d'actions.</div>` : ""}
        <div class="btn-row">
          ${pen && !fresh && finale() && S.penalties.includes(id) && !S.table["p:" + pieceOf(id)] ? `<button class="btn btn-gold" id="backOne">Poser son dos sur la table</button>` : ""}
          ${inPlay && !fresh && hintOf(id) ? `<button class="btn" id="hintThis">Indice</button>` : ""}
          ${inPlay && !fresh && id !== "0" ? `<button class="btn ghost" id="discardBtn">Défausser</button>` : ""}
          ${S.discard.includes(id) ? `<button class="btn" id="backBtn">Remettre en jeu</button>` : ""}
        </div>
        ${S.startedAt ? `<form id="viewTake" class="take view-take"><label for="viewTakeIn" class="sr">Numéro ou lettre de carte</label><input id="viewTakeIn" maxlength="3" placeholder="ex. 33" autocomplete="off" autocapitalize="characters"><button class="btn btn-gold" type="submit">Révéler</button><button class="btn ghost" type="button" data-open="feedback">✎ Avis</button></form>` : ""}
      </div>
    </div>`);
  viewing = id; document.body.classList.toggle("viewing", !!$("#viewTake"));
  // curseur prêt pour la carte suivante (pas sur écran tactile : le clavier cacherait la carte)
  if ($("#viewTakeIn") && matchMedia("(pointer: fine)").matches) setTimeout(() => $("#viewTakeIn") && $("#viewTakeIn").focus({ preventScroll: true }), 30);
  const vt = $("#viewTake");
  if (vt) vt.onsubmit = e => { e.preventDefault(); const t = norm($("#viewTakeIn").value); if (!t || !guardStarted()) return;
    $("#viewTakeIn").value = "";
    if (["no", "gone"].includes(evaluate(t))) return take(t); // refus : la carte actuelle reste ouverte, avec le message
    closeModal(); take(t); };
  const on = (s, f) => { const el = $(s); if (el) el.onclick = f; };
  on("#backOne", () => { closeModal(); placeBack(id); });
  on("#hintThis", () => showHint(id));
  $$("[data-hot]").forEach(b => { if (pendingTakes.includes(b.dataset.hot)) b.classList.add("queued"); b.onclick = e => { e.stopPropagation(); const t = b.dataset.hot; if (!pendingTakes.includes(t)) pendingTakes.push(t); b.classList.add("queued"); toast(`La carte ${label(t)} s'ouvrira quand vous fermerez celle-ci.`); }; });
  on("#discardBtn", () => { commit(s => { s.inPlay = s.inPlay.filter(x => x !== id); s.discard.push(id); delete s.table[id]; }, `a défaussé la carte ${label(id)}.`); closeModal(); });
  on("#backBtn", () => { commit(s => { s.discard = s.discard.filter(x => x !== id); s.inPlay.push(id); }, `a remis la carte ${label(id)} en jeu.`); closeModal(); });
}

function showIntro() {
  if (S.startedAt) return;
  openModal(`<div class="card-view"><div class="card-big"><img src="${imgOf("0")}" alt="Carte d'introduction"></div>
    <div class="card-side"><p class="eyebrow">Introduction</p><h2>Paris, 1886</h2>
    <p>Vous êtes un peintre talentueux qui doit encore faire ses preuves… et se payer de quoi vivre.</p>
    <p class="muted small">Quand toute l'équipe est prête, lancez le chrono de ${G.durationMin} minutes. Il est partagé par tous les joueurs.</p>
    <div class="btn-row"><button class="btn btn-gold" id="startBtn">Lancer le chrono</button><button class="btn ghost" data-open="rules">Règles</button></div></div></div>`);
  $("#startBtn").onclick = () => { commit(s => { if (!s.startedAt) s.startedAt = Date.now(); }, "a lancé l'aventure. Bonne chance !"); closeModal(); toast("C'est parti : prenez la carte 33."); };
}

/* ---------------- indices ---------------- */
function hintOf(id) { let c = C[id]; if (c && c.sameAs) c = C[c.sameAs]; return c && c.hint; }
function showHintPicker() {
  const ids = S.inPlay.filter(id => hintOf(id));
  openModal(`<h2>Indices</h2><p class="muted">Choisissez la carte sur laquelle vous bloquez. Chaque indice consulté est compté dans votre score.</p>
    <div class="quick-cards">${ids.map(id => `<button class="btn" data-h="${esc(id)}">${esc(label(id))}</button>`).join("") || "<p class='empty'>Aucune carte en jeu.</p>"}</div>`);
  $$("[data-h]").forEach(b => b.onclick = () => showHint(b.dataset.h));
}
function showHint(id) {
  const h = hintOf(id); if (!h) { toast("Pas d'indice pour cette carte."); return; }
  commit(s => { s.hints++; }, `a consulté un indice (carte ${label(id)}).`);
  openModal(`<p class="eyebrow">Indice · carte ${esc(label(id))}</p><h2>${esc(C[id].title)}</h2><div class="note">${esc(h[0])}</div>
    <p><button class="btn" id="solBtn">Voir la solution</button></p><div id="sol"></div>`);
  $("#solBtn").onclick = () => { commit(s => { s.hints++; }, `a consulté la solution (carte ${label(id)}).`); $("#sol").innerHTML = `<div class="note"><b>Solution :</b> ${esc(h[1])}</div>`; $("#solBtn").remove(); };
}

/* ---------------- machine : Palette ---------------- */
const COL = { bleu: "#2f6fd0", jaune: "#f0c419", rouge: "#d23b2e", or: "#e0b21f", violet: "#7b3fb5", vert: "#3f8a2a", blanc: "#ffffff", noir: "#222222", rose: "#f19bbd" };
const loadImg = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });

function openPaint() {
  openModal(`<div class="machine-head"><span class="dot"></span><h2>Palette</h2></div>
    <p>De quelle carte voulez-vous vous inspirer ?</p>
    ${S.unlocked.tilt ? `<p class="small muted">Nouveau : la Palette peut aussi changer l'<b>inclinaison</b> d'un tableau.</p>` : ""}
    <form id="pForm" class="take"><input id="pIn" maxlength="3" placeholder="N° / lettre" autocapitalize="characters"><button class="btn btn-gold">Choisir</button></form>
    <div class="quick-cards">${S.inPlay.map(id => `<button class="btn" data-p="${esc(id)}">${esc(label(id))}</button>`).join("")}</div>
    <div id="pMsg"></div>`);
  const choose = raw => {
    const id = norm(raw);
    if (!has(id)) { $("#pMsg").innerHTML = `<p class="note">La carte ${esc(label(id))} n'est pas en jeu.</p>`; return; }
    if (id === "63") { if (S.done.Y) return msg("Vous avez déjà peint cet autoportrait (carte 18)."); return pickPart("63", [.2, .95, .08, .62], paintY); }
    if (id === "18") { if (S.done.t18) return msg("Le portrait de Théophile est déjà fait (carte 7)."); return pickPart("18", [.35, .97, .06, .5], paintTheo); }
    if (id === "90") { if (S.done.l90) return msg("L'oiseau est déjà apparu : la Palette sait maintenant changer l'inclinaison d'un tableau."); return lightPuzzle(); }
    if (id === "73") { if (S.done.g73) return msg("Le jardin a déjà livré son secret (carte 37)."); return gardenPuzzle(); }
    if (id === "76") { if (S.done.sig) return msg("Vous avez déjà découvert la vraie signature (carte 86)."); return pickPart("76", [.04, .96, .27, .80], paintSig); }
    msg("L'application ne permet pas de peindre cette carte. Ce n'est pas une pénalité.");
  };
  const msg = t => { $("#pMsg").innerHTML = `<p class="note">${esc(t)}</p>`; };
  $("#pForm").onsubmit = e => { e.preventDefault(); choose($("#pIn").value); };
  $$("[data-p]").forEach(b => b.onclick = () => choose(b.dataset.p));
}
function pickPart(id, box, next) {
  openModal(`<div class="machine-head"><span class="dot"></span><h2>Palette · carte ${esc(id)}</h2></div><p>Quelle partie voulez-vous peindre ? Cliquez sur l'image.</p>
    <div class="pick-area" id="pick"><img src="${imgOf(id)}" alt="Carte ${esc(id)}"></div>`);
  $("#pick").onclick = e => {
    const r = e.currentTarget.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    if (x >= box[0] && x <= box[1] && y >= box[2] && y <= box[3]) next();
    else { closeModal(); penalty("Mauvaise partie sélectionnée dans la Palette."); }
  };
}
function palette() { return S.unlocked.red ? ["bleu", "jaune", "rouge"] : ["bleu", "jaune"]; }
async function paintStudio({ title, src, crop, zones, check, onWin, failMsg, intro, tilt }) {
  const cols = palette(); const assign = {}; let tiltA = 0;
  openModal(`<div class="machine-head"><span class="dot"></span><h2>${esc(title)}</h2></div><p class="muted">${esc(intro)}</p>
    <div class="paint-wrap"><div class="pc-box${tilt ? " tiltable" : ""}"><canvas id="pc" class="paint-canvas"></canvas></div><div>
      ${zones.map(z => `<div class="zone-row"><span class="zl">${esc(z.label)}</span><button class="sw orig on" data-z="${z.key}" data-c="" title="Couleur d'origine"></button>${cols.map(c => `<button class="sw" style="background:${COL[c]}" data-z="${z.key}" data-c="${c}" title="${c}"></button>`).join("")}</div>`).join("")}
      ${tilt ? `<div class="zone-row tilt-row"><label class="zl" for="tiltR">Inclinaison</label><span class="tl">À plat</span><input type="range" id="tiltR" min="0" max="100" step="0.5" value="0"><span class="tl">Rasante</span></div>` : ""}
      ${!S.unlocked.red ? `<p class="small muted">Pas de rouge dans votre nécessaire pour l'instant.</p>` : ""}
      <button class="btn btn-gold" id="pv">Valider</button></div></div>`);
  const tr = $("#tiltR"); if (tr) tr.oninput = () => { tiltA = tiltAngle(+tr.value); $("#pc").style.transform = tiltTransform(tiltA); };
  const img = await loadImg(src); const cv = $("#pc"); if (!cv) return;
  const [sx, sy, sw, sh] = crop(img); const w = cv.width = Math.round(sw), h = cv.height = Math.round(sh);
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h); const base = ctx.getImageData(0, 0, w, h);
  // masques de zone (niveaux de gris, bords adoucis), recadrés comme l'image
  const off = document.createElement("canvas"); off.width = w; off.height = h; const octx = off.getContext("2d", { willReadFrequently: true });
  const masks = {};
  for (const z of zones) {
    const m = await loadImg(z.mask); octx.clearRect(0, 0, w, h); octx.drawImage(m, sx * m.width / img.width, sy * m.height / img.height, sw * m.width / img.width, sh * m.height / img.height, 0, 0, w, h);
    const d = octx.getImageData(0, 0, w, h).data, a = new Float32Array(w * h); for (let k = 0; k < a.length; k++) a[k] = d[k * 4] / 255; masks[z.key] = a;
  }
  const rgb = hex => [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16) / 255);
  const toHsl = ([r, g, b]) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; if (mx === mn) return [0, 0, l]; const d = mx - mn, s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); const hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [hh / 6, s, l]; };
  const hue2 = (p, q, t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  const fromHsl = (hh, s, l) => { if (!s) return [l, l, l]; const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; return [hue2(p, q, hh + 1 / 3), hue2(p, q, hh), hue2(p, q, hh - 1 / 3)]; };
  const draw = () => {
    const out = new ImageData(new Uint8ClampedArray(base.data), w, h), d = out.data;
    const active = zones.filter(z => assign[z.key]).map(z => { const [th, ts, tl] = toHsl(rgb(COL[assign[z.key]])); return { m: masks[z.key], th, ts, tl, amt: z.amount || .92 }; });
    if (active.length) for (let k = 0, p = 0; k < w * h; k++, p += 4) {
      let r = d[p] / 255, g = d[p + 1] / 255, b = d[p + 2] / 255;
      for (const z of active) {
        const m = z.m[k]; if (m < .01) continue;
        // on garde la lumière et le modelé du tableau ; on remplace la teinte, la saturation suit la couleur choisie
        const [, s0, l0] = toHsl([r, g, b]);
        const l = Math.min(1, Math.max(0, l0 * .78 + z.tl * .22)), s = Math.min(1, z.ts * (.7 + .3 * Math.min(1, s0 * 2)));
        const [nr, ng, nb] = fromHsl(z.th, s, l), a = m * z.amt;
        r = r * (1 - a) + nr * a; g = g * (1 - a) + ng * a; b = b * (1 - a) + nb * a;
      }
      d[p] = r * 255; d[p + 1] = g * 255; d[p + 2] = b * 255;
    }
    ctx.putImageData(out, 0, 0);
  };
  draw();
  $$(".sw").forEach(b => b.onclick = () => { assign[b.dataset.z] = b.dataset.c || null; $$(`.sw[data-z="${b.dataset.z}"]`).forEach(x => x.classList.toggle("on", x === b)); draw(); });
  $("#pv").onclick = () => { if (check(assign, tiltA)) { closeModal(); onWin(); } else { closeModal(); penalty(failMsg); } };
}
function paintY() {
  paintStudio({ title: "Palette · autoportrait", src: "assets/portraitY.png", crop: i => [0, 0, i.width, i.height],
    intro: "Choisissez une couleur pour chaque partie du tableau, puis validez. Pensez à ce qui plaît à Théophile.",
    zones: [{ key: "fond", label: "Fond", mask: "assets/masks/Y_fond.png" }, { key: "veste", label: "Veste", mask: "assets/masks/Y_veste.png" },
            { key: "barbe", label: "Cheveux et barbe", mask: "assets/masks/Y_barbe.png" }, { key: "visage", label: "Visage", mask: "assets/masks/Y_visage.png", amount: .8 }],
    check: a => Object.values(a).filter(c => c === "bleu").length >= 3,
    failMsg: "Théophile n'est pas convaincu par ce tableau.",
    onWin: () => { commit(s => { s.done.Y = true; }); grant("18", "Palette"); } });
}
/* v1.9 : la signature de la carte 76. Les couleurs ne révèlent rien ; une fois l'oiseau (90) réussi,
   la Palette peut changer l'inclinaison : rasante, la toile laisse lire « Vincent », et Valider donne la carte 86. */
/* Inclinaison au curseur : la course ralentit vers la fin (plus de précision aux angles rasants).
   La vue est agrandie progressivement pour que la toile, écrasée, reste lisible. « Vincent » se lit à partir de 78° environ. */
const TILT_MAX = 89;
const tiltAngle = v => TILT_MAX * (1 - (1 - v / 100) ** 2);
const tiltTransform = a => { const k = a / 87.6; return `scaleY(${(1 + .7 * k ** 6).toFixed(3)}) rotateX(${a.toFixed(2)}deg) scale(${(1 + 1.3 * k ** 4).toFixed(3)})`; };
const TILT_OK = [78, 89];
function paintSig() {
  paintStudio({ title: "Palette · la signature", src: imgOf("76"), crop: () => [10, 220, 500, 500], tilt: !!S.unlocked.tilt,
    intro: S.unlocked.tilt ? "Repeignez la signature ou la toile… ou changez l'inclinaison du tableau." : "Repeignez la signature ou la toile, puis validez.",
    zones: [{ key: "sig", label: "Signature", mask: "assets/masks/76_sig.png" }, { key: "toile", label: "Toile", mask: "assets/masks/76_toile.png", amount: .6 }],
    check: (a, t) => t >= TILT_OK[0] && t <= TILT_OK[1], failMsg: "Vous ne remarquez rien de nouveau sur cette signature.",
    onWin: () => { commit(s => { s.done.sig = true; }); grant("86", "Palette"); } });
}
function paintTheo() {
  paintStudio({ title: "Palette · portrait de Théophile", src: "assets/theophile.png", crop: i => [0, 0, i.width * .62, i.height],
    intro: "Théophile veut un portrait flatteur, avec un meilleur teint.",
    zones: [{ key: "costume", label: "Costume", mask: "assets/masks/T_costume.png" }, { key: "barbe", label: "Cheveux et barbe", mask: "assets/masks/T_barbe.png" },
            { key: "teint", label: "Teint du visage", mask: "assets/masks/T_teint.png", amount: .5 }],
    check: a => a.teint === "rouge",
    failMsg: "Théophile se trouve toujours aussi pâle.",
    onWin: () => { commit(s => { s.done.t18 = true; }); grant("7", "Palette"); } });
}
/* lumière (carte 90) : la feuille est découpée dans la carte, son ombre suit la lampe.
   Lampe en bas à droite : l'ombre monte vers le haut à gauche et forme l'oiseau avec le bec et l'œil dessinés. */
const LEAF90 = { x: 150, y: 440, w: 346, h: 338, W: 520, H: 894, dx: -130, dy: -235 };
function lightPuzzle() {
  let pos = 4; const L = LEAF90, pc = (v, t) => (v / t * 100) + "%";
  openModal(`<div class="machine-head"><span class="dot"></span><h2>Palette · carte 90</h2></div>
    <p class="muted">Cette fois, impossible de changer les couleurs. Mais on peut déplacer la lumière, qui projette l'ombre de la feuille. Touchez une case pour y placer la lampe.</p>
    <div class="light-stage" id="ls">
      <img class="ls-card" src="${imgOf("90")}" alt="Carte 90">
      <div class="ls-shadow" id="lsShadow" style="left:${pc(L.x, L.W)};top:${pc(L.y, L.H)};width:${pc(L.w, L.W)};height:${pc(L.h, L.H)}"></div>
      <img class="ls-leaf" src="assets/feuille90.png" alt="" style="left:${pc(L.x, L.W)};top:${pc(L.y, L.H)};width:${pc(L.w, L.W)};height:${pc(L.h, L.H)}">
      <div class="light-grid">${Array.from({ length: 9 }, (_, i) => `<button data-l="${i}" aria-label="Lampe position ${i + 1}"></button>`).join("")}</div></div>
    <p style="text-align:center"><button class="btn btn-gold" id="lv">Valider</button></p>`);
  const upd = () => {
    const r = Math.floor(pos / 3), c = pos % 3, sh = $("#lsShadow");
    // la lampe éclaire depuis sa case : l'ombre part à l'opposé
    const dx = (c - 1) * L.dx, dy = (r - 1) * L.dy;
    sh.style.opacity = pos === 4 ? "0" : "1";
    sh.style.transform = `translate(${dx / L.w * 100}%, ${dy / L.h * 100}%)`;
    $$("[data-l]").forEach(b => { b.classList.toggle("on", +b.dataset.l === pos); b.textContent = +b.dataset.l === pos ? "💡" : ""; });
  };
  $$("[data-l]").forEach(b => b.onclick = () => { pos = +b.dataset.l; upd(); }); upd();
  $("#lv").onclick = () => {
    if (pos === 8) {
      commit(s => { s.done.l90 = true; });
      $$("[data-l]").forEach(b => b.disabled = true); $("#lv").disabled = true;
      toast("Bien placé : l'ombre de la feuille dessine un oiseau.");
      commit(s => { s.unlocked.tilt = true; }, "a fait apparaître l'oiseau : la Palette peut maintenant changer l'inclinaison d'un tableau.");
      setTimeout(() => openModal(`<div class="machine-head"><span class="dot"></span><h2>Un oiseau apparaît !</h2></div>
        <p>Alice sourit : « Vous avez l'œil. Sous le bon angle, tout se révèle… »</p>
        <div class="note">Nouveau : la <b>Palette</b> permet maintenant de changer l'<b>inclinaison</b> d'un tableau.</div>`), 1200);
    } else { closeModal(); penalty("L'ombre ne forme rien de reconnaissable."); }
  };
}
/* jardin (carte 73) : disposition générée par tools/jardin73.py (garden.js) ; le poème fait apparaître 37 */
const GARDEN = window.GARDEN73;
const ORIG = { tulipe: "rouge", or: "or", pensee: "violet", rose: "rose", blanche: "blanc" };
const GOAL = { rose: "incolore", or: "or" }; // fleurs hors chiffres (v1.7 : rouge → jaune, blanc → jaune, rose → incolore, jaune → violet) ; les chiffres finissent en violet
function gardenPuzzle() {
  const cur = GARDEN.fl.map(f => ORIG[f.t]); let sel = null;
  const pal = ["bleu", "rouge", "vert", "jaune", "or", "violet", "blanc", "noir", "incolore"];
  const NAME = { or: "dorées", jaune: "jaunes", rouge: "rouges", bleu: "bleues", vert: "vertes", violet: "violettes", blanc: "blanches", noir: "noires", rose: "roses" };
  openModal(`<div class="machine-head"><span class="dot"></span><h2>Palette · le jardin (73)</h2></div>
    <p class="muted">Touchez une fleur : toutes les fleurs de la même couleur sont sélectionnées. Choisissez ensuite leur nouvelle couleur. Les consignes sont peut-être écrites quelque part…</p>
    <div class="paint-wrap"><div class="garden" id="gd" style="aspect-ratio:${GARDEN.cols}/${GARDEN.rows}"></div><div>
      <p><b>Sélection :</b> <span id="gsel">aucune</span></p>
      <div class="pal">${pal.map(c => `<button class="sw${c === "incolore" ? " orig" : ""}" data-gc="${c}" title="${c === "or" ? "doré" : c}" style="${c === "incolore" ? "" : "background:" + COL[c]}"></button>`).join("")}</div>
      <p class="small muted">Le dernier bouton rend les fleurs incolores.</p>
      <div class="btn-row"><button class="btn ghost" id="greset">Recommencer</button><button class="btn btn-gold" id="gv">Valider</button></div></div></div>`);
  const draw = () => {
    $("#gd").innerHTML = GARDEN.bushes.map(([x, y]) => `<img class="bush" src="assets/f_buisson.png" alt="" style="left:${x * 100}%;top:${y * 100}%">`).join("") +
      GARDEN.fl.map((f, i) => {
        const col = cur[i], tint = col !== ORIG[f.t] && col !== "incolore";
        return `<button class="fl${col === "incolore" ? " ghost" : ""}${sel === col && col !== "incolore" ? " sel" : ""}" data-f="${i}" style="left:${f.x * 100}%;top:${f.y * 100}%;--m:url(assets/f_${f.t}.png)" aria-label="Fleur ${col}"><img src="assets/f_${f.t}.png" alt="">${tint ? `<span class="tint" style="background:${COL[col]}"></span>` : ""}</button>`;
      }).join("");
    $("#gsel").textContent = sel ? `fleurs ${NAME[sel] || sel}` : "aucune";
    $$("[data-f]").forEach(b => b.onclick = () => { const c = cur[+b.dataset.f]; if (c === "incolore") return; sel = c; draw(); });
  };
  draw();
  $$("[data-gc]").forEach(b => b.onclick = () => { if (!sel) { toast("Touchez d'abord une fleur."); return; } const to = b.dataset.gc; cur.forEach((c, i) => { if (c === sel) cur[i] = to; }); sel = to === "incolore" ? null : to; draw(); });
  $("#greset").onclick = () => { GARDEN.fl.forEach((f, i) => cur[i] = ORIG[f.t]); sel = null; draw(); };
  $("#gv").onclick = () => {
    const win = GARDEN.fl.every((f, i) => f.d ? cur[i] === "violet" : cur[i] === GOAL[f.t]);
    if (win) {
      commit(s => { s.done.g73 = true; });
      sel = null; draw();
      $("#gv").replaceWith(Object.assign(document.createElement("button"), { className: "btn btn-gold", textContent: "Le nombre 37 apparaît ! Prendre la carte 37", onclick: () => grant("37", "Palette") }));
      $("#greset").remove();
      toast("En fouillant ce parterre, vous découvrez quelque chose…");
    } else { closeModal(); penalty("Le jardin ne révèle rien."); }
  };
}

/* ---------------- machine : Cuisine ---------------- */
function openCook() {
  if (S.inPlay.includes("5") || S.discard.includes("5")) { openModal(`<h2>Cuisine</h2><p>Vous avez déjà fabriqué votre peinture rouge.</p>`); return; }
  const ING = [["curcuma", "Curcuma"], ["chou", "Chou rouge"], ["eau", "Eau"], ["spatule", "Spatule"], ["betterave", "Betterave"], ["sel", "Sel"], ["bicarbonate", "Bicarbonate de soude"], ["passoire", "Passoire"], ["vinaigre", "Vinaigre blanc"], ["feu", "Allumer le feu"]];
  const imgFor = k => k === "bicarbonate" ? "sel.jpg" : k + (["spatule"].includes(k) ? ".png" : ".jpg");
  const on = new Set();
  openModal(`<div class="machine-head"><span class="dot"></span><h2>Cuisine · la marmite</h2></div>
    <p class="muted">Sélectionnez ce que vous mettez dans la marmite et les ustensiles utilisés, puis faites cuire.</p>
    <div class="ingredients">${ING.map(([k, l]) => `<button class="ing" data-i="${k}"><img src="assets/${imgFor(k)}" alt="">${esc(l)}</button>`).join("")}</div>
    <div class="pot"><img src="assets/marmite.png" alt="Marmite"><button class="btn btn-gold" id="cookGo">Faire cuire</button><button class="btn ghost" id="cookReset">Vider la marmite</button></div>`);
  $$(".ing").forEach(b => b.onclick = () => { const k = b.dataset.i; on.has(k) ? on.delete(k) : on.add(k); b.classList.toggle("on", on.has(k)); });
  $("#cookReset").onclick = () => { on.clear(); $$(".ing").forEach(b => b.classList.remove("on")); };
  $("#cookGo").onclick = () => {
    const need = ["betterave", "eau", "sel", "vinaigre", "passoire", "feu"];
    const ok = need.every(k => on.has(k)) && [...on].every(k => need.includes(k) || k === "spatule");
    closeModal();
    if (ok) { toast("La marmite frémit… l'eau devient rouge !"); grant("5", "Cuisine"); }
    else penalty("La mixture ne donne rien de bon.");
  };
}

/* ---------------- machine : Piano ---------------- */
const NOTE_FR = ["Do", "Ré", "Mi", "Fa", "Sol", "La", "Si"];
const MELODY = [[9], [4, 3], [8, 9], [6], [4, 5]]; // indices diatoniques depuis Do4 (tolérance d'une note là où le canard est entre deux lignes)
let actx = null;
function beep(midi) {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain();
    o.type = "triangle"; o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12); g.gain.setValueAtTime(.25, actx.currentTime); g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + 1.1);
    o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + 1.2); } catch {}
}
function openPiano() {
  if (S.inPlay.includes("D") || S.discard.includes("D")) { openModal(`<h2>Piano</h2><p>Vous avez déjà joué la mélodie.</p>`); return; }
  const played = []; const whites = []; const WM = [0, 2, 4, 5, 7, 9, 11];
  for (let i = 0; i < 15; i++) whites.push({ idx: i, midi: 60 + Math.floor(i / 7) * 12 + WM[i % 7] });
  openModal(`<div class="machine-head"><span class="dot"></span><h2>Piano</h2></div>
    <p class="muted">Quand on appuie sur une touche, la note s'affiche sur la portée.</p>
    <svg class="staff" id="staff" viewBox="0 0 560 120" role="img" aria-label="Portée"></svg>
    <div class="piano" id="piano" style="width:${15 * 40}px;max-width:100%">${whites.map(w => `<div class="key" data-k="${w.idx}" data-m="${w.midi}">${NOTE_FR[w.idx % 7]}</div>`).join("")}
      ${whites.filter(w => ![2, 6].includes(w.idx % 7) && w.idx < 14).map(w => `<div class="key black" data-m="${w.midi + 1}" data-k="-1" style="left:${(w.idx + 1) * 40 - 13}px"></div>`).join("")}</div>
    <div class="btn-row" style="margin-top:10px"><button class="btn ghost" id="pClear">Effacer</button></div>`);
  const drawStaff = () => {
    const step = 7, e4 = 86; let s = "";
    for (let l = 0; l < 5; l++) s += `<line x1="10" x2="550" y1="${e4 - l * 2 * step}" y2="${e4 - l * 2 * step}" stroke="#333" stroke-width="1.2"/>`;
    s += `<text x="14" y="${e4 + 8}" font-size="62" fill="#333" font-family="serif">𝄞</text>`;
    played.slice(-8).forEach((p, i) => {
      const x = 90 + i * 56;
      if (p.idx < 0) { s += `<text x="${x - 6}" y="${e4 - 30}" font-size="22" fill="#a33">♯</text>`; return; }
      const y = e4 - (p.idx - 2) * step;
      if (p.idx <= 0) s += `<line x1="${x - 14}" x2="${x + 14}" y1="${e4 + 2 * step}" y2="${e4 + 2 * step}" stroke="#333"/>`;
      if (p.idx >= 12) s += `<line x1="${x - 14}" x2="${x + 14}" y1="${e4 - 10 * step - 2 * step * 0}" y2="${e4 - 10 * step}" stroke="#333"/>`;
      if (p.idx >= 14) s += `<line x1="${x - 14}" x2="${x + 14}" y1="${e4 - 12 * step}" y2="${e4 - 12 * step}" stroke="#333"/>`;
      s += `<ellipse cx="${x}" cy="${y}" rx="8" ry="6" fill="#1b1405" transform="rotate(-18 ${x} ${y})"/><line x1="${x + 7}" x2="${x + 7}" y1="${y}" y2="${y - 34}" stroke="#1b1405" stroke-width="1.6"/>`;
    });
    $("#staff").innerHTML = s;
  };
  drawStaff();
  $$("#piano .key").forEach(k => k.onpointerdown = () => {
    beep(+k.dataset.m); k.classList.add("hit"); setTimeout(() => k.classList.remove("hit"), 180);
    played.push({ idx: +k.dataset.k }); drawStaff();
    const last = played.slice(-5);
    if (last.length === 5 && last.every((p, i) => MELODY[i].includes(p.idx))) {
      setTimeout(() => { closeModal(); toast("Les canards s'envolent en musique… L'ami de Madame de Beaumont applaudit !"); grant("D", "Piano"); }, 700);
    }
  });
  $("#pClear").onclick = () => { played.length = 0; drawStaff(); };
}

/* ---------------- zone de jeu : table partagée ----------------
   Chaque carte en jeu a une place (s.table[id] = {x, y, r, f, z}) ; sans place enregistrée, elle est rangée
   automatiquement dans la première case libre. Glisser = déplacer (pour tout le monde), ⟳ = pivoter,
   ⇆ = retourner. Les dos des pénalités (énigme finale) sont des pièces "p:0"…"p:7". */
const BW = 1000, CWD = 150, CHT = 258, SX = 164, SY = 272, PAD = 12;
let lastDrag = 0, boardScale = 1;
const isPiece = k => k.startsWith("p:");
const sizeOf = k => isPiece(k) ? [150, 199] : LAND.has(k) ? [CHT, CWD] : [CWD, CHT];
const spanOf = k => { const [w, h] = sizeOf(k); return [Math.max(1, Math.ceil((w + 14) / SX)), Math.max(1, Math.ceil((h + 14) / SY))]; };
function boardLayout() {
  const cols = Math.floor((BW - PAD) / SX), pos = {}, used = new Set();
  const slotOf = (x, y) => Math.max(0, Math.round((y - PAD) / SY)) * cols + Math.max(0, Math.min(cols - 1, Math.round((x - PAD) / SX)));
  const keys = S.inPlay.concat(Object.keys(S.table).filter(isPiece));
  const cells = (n, k) => { const [sx, sy] = spanOf(k), out = []; for (let dy = 0; dy < sy; dy++) for (let dx = 0; dx < sx; dx++) out.push(n + dy * cols + dx); return out; };
  keys.forEach(k => { const p = S.table[k]; if (p) { pos[k] = p; if (!isPiece(k)) cells(slotOf(p.x, p.y), k).forEach(c => used.add(c)); } });
  S.inPlay.forEach(k => {
    if (pos[k]) return;
    const [sx] = spanOf(k); let n = 0;
    while ((n % cols) + sx > cols || cells(n, k).some(c => used.has(c))) n++;
    pos[k] = { x: PAD + (n % cols) * SX, y: PAD + Math.floor(n / cols) * SY, r: 0, f: 0, z: 1 };
    cells(n, k).forEach(c => used.add(c));
  });
  return { keys, pos };
}
/* Une carte à poser lâchée près d'un lieu du plan s'aimante : son viseur se centre sur le lieu (v1.9). */
function snapToPlan(k, x, y, p, pos) { // plan de Paris en deux cartes (13 et 14) : la carte posée s'aimante au lieu le plus proche
  if (!PLAN || !C[k] || !C[k].overlay || (p.r || 0) % 360 || p.f) return null;
  const vx = PLAN.visor[0] * CWD / 520, vy = PLAN.visor[1] * CHT / 896;
  let best = null, bd = 34;
  for (const id in PLAN.cards) {
    const P = pos[id]; if (!P || (P.r || 0) % 360 || P.f) continue;
    for (const [px, py] of PLAN.cards[id]) {
      const lx = P.x + px * CWD / 520, ly = P.y + py * CHT / 896;
      const dd = Math.hypot(x + vx - lx, y + vy - ly);
      if (dd < bd) { bd = dd; best = [Math.round(lx - vx), Math.round(ly - vy)]; }
    }
  }
  return best;
}
function renderBoard(added) {
  const wrap = $("#boardWrap"), b = $("#board"); if (!b) return;
  const { keys, pos } = boardLayout();
  let h = 300;
  b.innerHTML = keys.map(k => {
    const p = pos[k], [w, hh] = sizeOf(k), piece = isPiece(k);
    h = Math.max(h, p.y + Math.max(w, hh) + PAD);
    const src = piece ? `assets/piece${k.slice(2)}.jpg` : p.f ? "assets/dos.jpg" : imgOf(k);
    return `<div class="tcard${piece ? " piece" : ""}${added.includes(k) ? " new" : ""}${selecting && selected.has(k) ? " selected" : ""}" ${piece ? `data-key="${k}"` : `data-id="${esc(k)}"`} data-k="${esc(k)}"
      style="left:${p.x}px;top:${p.y}px;width:${w}px;height:${hh}px;z-index:${p.z || 1};transform:rotate(${p.r || 0}deg)" ${piece ? "" : `role="button" tabindex="0" aria-label="Carte ${esc(label(k))} : ${esc(C[k]?.title || "")}"`}>
      <img src="${src}" alt="" draggable="false">
      <span class="tools"><button data-rot="${esc(k)}" title="Pivoter" aria-label="Pivoter">⟳</button>${piece ? "" : `<button data-flip="${esc(k)}" title="Retourner" aria-label="Retourner">⇆</button>`}</span></div>`;
  }).join("") || `<p class="empty" style="padding:20px">Aucune carte en jeu.</p>`;
  const avail = wrap.clientWidth || BW;
  boardScale = Math.min(1.2, Math.max(.62, avail / BW));
  b.style.transform = `scale(${boardScale})`; b.style.height = h + "px";
  $("#boardSizer").style.height = h * boardScale + "px";
  b.style.width = BW + "px"; $("#boardSizer").style.width = BW * boardScale + "px";
  $$(".tcard", b).forEach(el => {
    el.onpointerdown = e => {
      if (e.target.closest(".tools") || e.button > 0) return;
      const k = el.dataset.k, p = pos[k], sx = e.clientX, sy = e.clientY; let moving = false;
      try { el.setPointerCapture(e.pointerId); } catch {}
      el.onpointermove = ev => {
        const dx = (ev.clientX - sx) / boardScale, dy = (ev.clientY - sy) / boardScale;
        if (!moving && Math.abs(dx) + Math.abs(dy) < 6) return;
        moving = true; el.classList.add("dragging");
        el.style.left = p.x + dx + "px"; el.style.top = p.y + dy + "px";
      };
      el.onpointerup = ev => {
        el.onpointermove = el.onpointerup = null; el.classList.remove("dragging");
        if (!moving) return;
        lastDrag = Date.now();
        let x = Math.round(Math.max(-40, Math.min(BW - 60, p.x + (ev.clientX - sx) / boardScale)));
        let y = Math.round(Math.max(-40, p.y + (ev.clientY - sy) / boardScale));
        const snap = snapToPlan(k, x, y, p, pos); if (snap) { x = snap[0]; y = snap[1]; }
        const z = Math.max(1, ...Object.values(S.table).map(v => v.z || 1)) + 1;
        // on fige la place des autres cartes : sinon celle qu'on vient de poser les ferait sauter ailleurs (ex. le plan)
        commit(s => { for (const q in pos) if (q !== k && !isPiece(q) && !s.table[q] && s.inPlay.includes(q)) s.table[q] = { ...pos[q] }; s.table[k] = { x, y, r: p.r || 0, f: p.f || 0, z }; });
      };
    };
  });
  const upd = (k, fn) => { const p = boardLayout().pos[k]; commit(s => { s.table[k] = fn({ x: p.x, y: p.y, r: p.r || 0, f: p.f || 0, z: p.z || 1 }); }); };
  $$("[data-rot]", b).forEach(x => x.onclick = e => { e.stopPropagation(); upd(x.dataset.rot, p => ({ ...p, r: (p.r + 90) % 360 })); });
  $$("[data-flip]", b).forEach(x => x.onclick = e => { e.stopPropagation(); upd(x.dataset.flip, p => ({ ...p, f: p.f ? 0 : 1 })); });
}
window.addEventListener("resize", () => S && renderBoard([]));
$("#tidyBtn").onclick = () => { if (!S) return; commit(s => { Object.keys(s.table).forEach(k => { if (!isPiece(k)) delete s.table[k]; }); }, "a rangé les cartes."); };
/* v1.9 : la Pioche. Toutes les cartes du jeu pas encore révélées, face cachée (la carte de fin reste cachée).
   À l'énigme finale (carte 86 en jeu), il n'y reste que les Pénalités : on les prend une par une, sans pénalité,
   et leur dos (une pièce "p:i") arrive sur la table. Les Pénalités déjà reçues se retournent depuis la Défausse. */
const pieceOf = id => G.penaltyIds.indexOf(id);
const finale = () => S.inPlay.some(x => C[x] && C[x].final);
const byLabel = (a, b) => { const na = /^\d+$/.test(a), nb = /^\d+$/.test(b); return na && nb ? a - b : na ? -1 : nb ? 1 : a.localeCompare(b); };
function deckIds() {
  return Object.keys(C).filter(id => id !== "0" && !C[id].end && !has(id) && !S.discard.includes(id) && !S.penalties.includes(id)
    && !(pieceOf(id) >= 0 && S.table["p:" + pieceOf(id)])).sort(byLabel);
}
function placeBack(id) {
  const k = "p:" + pieceOf(id); if (S.table[k]) return;
  const { pos } = boardLayout();
  const bottom = Math.max(PAD, ...Object.entries(pos).filter(([q]) => !isPiece(q)).map(([, p]) => p.y + CHT));
  const n = Object.keys(S.table).filter(isPiece).length;
  commit(s => { s.table[k] = { x: PAD + (n % 5) * 190, y: bottom + 30 + Math.floor(n / 5) * 230, r: [0, 90, 180, 270][Math.floor(Math.random() * 4)], f: 0, z: 50 + n }; },
    `a retourné la carte Pénalité ${id} : son dos est sur la table.`);
  toast(`Le dos de la carte ${id} est sur la table (${n + 1} sur ${G.penaltyIds.length}). Déplacez les pièces et faites-les pivoter (⟳) pour les assembler.`);
}

/* ---------------- victoire ---------------- */
function showVictory() {
  const r = remaining(), pen = S.penalties.length, hints = S.hints;
  let stars = 5; if (r < 0) stars -= 2; stars -= Math.min(2, Math.floor(hints / 4)); stars -= Math.min(1, Math.floor(S.penaltyMs / PEN_MS / 4)); stars = Math.max(1, stars);
  openModal(`<div class="victory"><p class="eyebrow">Fin de l'aventure</p><h2>Vous êtes un artiste accompli !</h2>
    <div class="stars">${"★".repeat(stars)}${"☆".repeat(5 - stars)}</div>
    <img src="${imgOf("2")}" alt="Carte 2" style="max-height:52vh;border-radius:12px">
    <div class="stats"><div><b>${fmt(elapsed())}</b><span class="muted small">temps de jeu</span></div><div><b>${fmt(r)}</b><span class="muted small">temps restant</span></div>
    <div><b>${Math.round(S.penaltyMs / PEN_MS)}</b><span class="muted small">pénalités</span></div><div><b>${hints}</b><span class="muted small">indices</span></div></div>
    <p>Merci d'avoir testé ce prototype ! Un avis, un bug, une énigme trop dure ?</p>
    <button class="btn btn-gold" data-open="feedback">Laisser un commentaire</button> <button class="btn ghost" id="newGame">Nouvelle partie</button></div>`);
  $("#newGame").onclick = () => { commit(s => { Object.assign(s, fresh(), { v: s.v }); }, "a recommencé une nouvelle partie."); closeModal(); showIntro(); };
}

/* ---------------- règles ---------------- */
function showRules() {
  openModal(`<div class="rules"><p class="eyebrow">Règles</p><h2>Comment jouer</h2>
  <p>Peintre à Paris est un escape game coopératif : toute l'équipe gagne ou perd ensemble. Vous avez <b>${G.durationMin} minutes</b> pour finir l'aventure.</p>
  <h3>Les cartes</h3><ul>
  <li>Quand un <b>numéro ou une lettre</b> est visible sur une carte en jeu, tapez-le dans « Prendre la carte ».</li>
  <li>Certaines lettres sont cachées dans les images : observez bien les formes.</li>
  <li><b>Objets rouges</b> et <b>objets bleus</b> se combinent : additionnez leurs numéros (bouton « Combiner », ou tapez directement la somme). Les <b>modificateurs bleus</b> (+5, +6, +10…) s'additionnent de la même façon.</li>
  <li>Les <b>machines</b> (en vert) s'utilisent dans l'application : Palette, Cuisine, Piano.</li>
  <li><b>Se déplacer dans Paris</b> : posez sur le plan de Paris (carte 13) la carte qui vous mène quelque part, son viseur rond sur le lieu. Les rues visibles dans les fentes forment le numéro de la carte à prendre.</li>
  <li>Les cartes devenues inutiles sont <b>défaussées automatiquement</b>.</li></ul>
  <h3>Pénalités</h3><ul><li>Une mauvaise combinaison ou une erreur dans une machine coûte <b>${G.penaltyMin} minutes</b>. Les cartes Pénalité reçues sont conservées dans l'onglet Défausse… elles pourraient servir.</li>
  <li>L'onglet <b>Pioche</b> montre, face cachée, toutes les cartes que vous n'avez pas encore révélées.</li></ul>
  <h3>Jouer à plusieurs</h3><ul><li>Partagez le code ou le lien de la partie (bouton « Partie » en haut). Chacun voit les mêmes cartes, à la même place, et le même chrono.</li>
  <li>Les cartes en jeu sont sur une table partagée : glissez-les pour les déplacer, les rapprocher ou les superposer, ⟳ pour les pivoter, ⇆ pour les retourner. Touchez une carte pour l'agrandir.</li></ul>
  <h3>Indices</h3><ul><li>Bloqués ? Le bouton « Indice » donne un coup de pouce, puis la solution. Ils comptent dans le score final.</li></ul></div>`);
}

/* ---------------- commentaires (formulaire Google) ---------------- */
function showFeedback() {
  const back = viewing; // avis donné depuis une carte : on la note et on y revient ensuite
  const f = G.feedback, ready = f.formAction && f.entries.commentaire;
  const ctx = (S ? `Partie ${room} · temps ${fmt(elapsed())} · restant ${fmt(remaining())} · cartes en jeu : ${S.inPlay.join(", ")} · défausse : ${S.discard.length} · pénalités : ${S.penalties.join(", ") || "aucune"} · indices : ${S.hints} · joueurs : ${players.size || 1}` : "Accueil").slice(0, 1500);
  const pre = new URLSearchParams({ usp: "pp_url" });
  pre.set(f.entries.jeu, G.title); pre.set(f.entries.version, G.version); pre.set(f.entries.pseudo, myName || ""); pre.set(f.entries.contexte, ctx);
  openModal(`<p class="eyebrow">Donner un avis · ${esc(G.version)}</p><h2>Aidez-nous à améliorer le jeu</h2>
    <p class="muted">Bug, énigme trop dure ou trop facile, idée… Envoyez-en autant que vous voulez, à tout moment.</p>
    <form id="fbForm" class="form-grid">
      <label for="fbName">Pseudo<input id="fbName" value="${esc(myName)}" maxlength="40"></label>
      <label for="fbType">Type<select id="fbType">${f.types.map(t => `<option>${esc(t)}</option>`).join("")}</select></label>
      <label for="fbCard">Carte ou moment concerné (facultatif)<input id="fbCard" placeholder="ex. carte 73, la Palette" maxlength="80" value="${back ? "carte " + esc(label(back)) : ""}"></label>
      <label for="fbText">Commentaire<textarea id="fbText" rows="5" required></textarea></label>
      <p class="small muted">Ajouté automatiquement : jeu, version et état de la partie (${esc(ctx.slice(0, 140))}…)</p>
      <div class="btn-row"><button class="btn btn-gold" type="submit">Envoyer</button>${back ? `<button class="btn" type="button" id="fbBack">Revenir à la carte ${esc(label(back))}</button>` : ""}${f.formViewUrl ? `<a class="btn ghost" href="${esc(f.formViewUrl + "?" + pre)}" target="_blank" rel="noopener">Ouvrir le formulaire Google</a>` : ""}</div>
    </form>`, back ? () => setTimeout(() => { if ($("#modal").hidden && S && has(back)) showCard(back); }, 60) : undefined);
  if (back) $("#fbBack").onclick = closeModal;
  $("#fbForm").onsubmit = async e => {
    e.preventDefault();
    const text = $("#fbText").value.trim(); if (!text) return;
    if (!ready) { toast("Le formulaire n'est pas encore relié. Votre commentaire n'a pas été envoyé.", true); return; }
    const card = $("#fbCard").value.trim();
    const body = new URLSearchParams();
    body.set(f.entries.jeu, G.title);
    body.set(f.entries.version, G.version);
    body.set(f.entries.pseudo, $("#fbName").value.trim() || "Anonyme");
    body.set(f.entries.type, $("#fbType").value);
    body.set(f.entries.commentaire, (card ? `[${card}] ` : "") + text);
    body.set(f.entries.contexte, ctx);
    try { await fetch(f.formAction, { method: "POST", mode: "no-cors", body }); closeModal(); toast("Merci ! Commentaire envoyé."); }
    catch { toast("Envoi impossible (connexion ?). Réessayez dans un instant.", true); }
  };
}

/* ---------------- utilitaires d'affichage ---------------- */
function toast(t, bad) { const el = document.createElement("div"); el.className = "toast" + (bad ? " bad" : ""); el.textContent = t; $("#toasts").appendChild(el); setTimeout(() => el.remove(), 4200); }
function flash() { const f = $("#flash"); f.hidden = false; f.style.animation = "none"; void f.offsetWidth; f.style.animation = ""; setTimeout(() => f.hidden = true, 1200); }

// petite API de débogage pour les auteurs
window.PAP = { get state() { return S; }, take: id => take(norm(id)), grant };
})();
