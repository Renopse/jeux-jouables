/* Moteur Unlock « Peintre à Paris » — multijoueur sans compte via un relais MQTT public. */
(() => {
"use strict";
const G = window.GAME, C = G.cards;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rid = (n = 6) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join("");
const LAND = new Set(["V", "72", "71"]);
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
const imgOf = id => `cards/${id}.jpg`;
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
function needName() { myName = nameInput.value.trim().slice(0, 24); if (!myName) { nameInput.focus(); toast("Indiquez un prénom ou pseudo pour que les autres vous reconnaissent.", true); return false; } store.set("pap.name", myName); return true; }
$("#createBtn").onclick = () => { if (!needName()) return; enter(rid(5).toUpperCase(), true); };
$("#joinBtn").onclick = () => { if (!needName()) return; const c = $("#codeInput").value.trim().toUpperCase().replace(/[^A-Z0-9]/g, ""); if (c.length < 4) { toast("Entrez le code donné par l'hôte (5 caractères).", true); return; } enter(c, false); };
const hashCode = location.hash.replace("#", "").toUpperCase().replace(/[^A-Z0-9]/g, "");
if (hashCode.length >= 4) { $("#codeInput").value = hashCode; if (myName) setTimeout(() => enter(hashCode, false), 50); }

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
  // grille
  const grid = $("#cardGrid");
  grid.innerHTML = S.inPlay.map(id => tile(id, added.includes(id))).join("") || `<p class="empty">Aucune carte en jeu.</p>`;
  $("#countTable").textContent = S.inPlay.length;
  $("#discardGrid").innerHTML = S.discard.map(id => tile(id, false)).join("") || `<p class="empty">Rien pour l'instant.</p>`;
  $("#penGrid").innerHTML = S.penalties.map(id => tile(id, false)).join("") || `<p class="empty">Aucune, bravo !</p>`;
  $("#countDiscard").textContent = S.discard.length + S.penalties.length;
  $("#penCount").textContent = S.penalties.length ? `(${S.penalties.length} × ${G.penaltyMin} min)` : "";
  // machines
  const m = [];
  if (S.unlocked.paint) m.push(`<button class="btn machine-btn" data-machine="paint">🎨 Palette</button>`);
  if (has("66")) m.push(`<button class="btn machine-btn" data-machine="cook">🍲 Cuisine</button>`);
  if (has("42")) m.push(`<button class="btn machine-btn" data-machine="piano">🎹 Piano</button>`);
  $("#machines").innerHTML = m.join("");
  $("#piecesBtn").hidden = !(has("88") || S.finishedAt);
  // journal
  $("#log").innerHTML = S.log.slice().reverse().map(l => `<li><time>${fmt(l.t)}</time><b>${esc(l.w)}</b> ${esc(l.m)}</li>`).join("") || `<li class="empty">Le journal de la partie s'affichera ici.</li>`;
  renderAtelier(); renderTimer(); renderPlayers();
  // notifications des autres joueurs
  if (!firstRender) {
    S.log.forEach(l => { if (!seenLog.has(l.id)) { seenLog.add(l.id); if (!mine) toast(`${l.w} ${l.m}`); } });
    if (prevS && S.penaltyMs > prevS.penaltyMs) flash();
    if (prevS && !prevS.finishedAt && S.finishedAt) setTimeout(showVictory, 400);
    if (prevS && !prevS.startedAt && S.startedAt && !mine) closeModal();
    if (prevS && prevS.startedAt && !S.startedAt && !mine) showIntro();
  } else { S.log.forEach(l => seenLog.add(l.id)); firstRender = false; }
  if (selecting) $$(".card-tile").forEach(t => t.classList.toggle("selected", selected.has(t.dataset.id)));
}
function tile(id, isNew) {
  return `<button class="card-tile${LAND.has(id) ? " landscape" : ""}${isNew ? " new" : ""}" data-id="${esc(id)}" aria-label="Carte ${esc(label(id))} : ${esc(C[id]?.title || "")}"><img loading="lazy" src="${imgOf(id)}" alt=""><span class="badge">${esc(label(id))}</span></button>`;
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
  if (t && t.classList.contains("card-tile")) {
    const id = t.dataset.id;
    if (selecting && S.inPlay.includes(id)) { selected.has(id) ? selected.delete(id) : selected.add(id); render(); updateCombineBar(); return; }
    showCard(id); return;
  }
  const o = e.target.closest("[data-open]");
  if (o) { const k = o.dataset.open; if (k === "rules") showRules(); if (k === "hint") showHintPicker(); if (k === "feedback") showFeedback(); return; }
  const mc = e.target.closest("[data-machine]");
  if (mc) { if (!guardStarted()) return; ({ paint: openPaint, cook: openCook, piano: openPiano })[mc.dataset.machine](); }
});
$$(".tab").forEach(b => b.onclick = () => { tab = b.dataset.tab; $$(".tab").forEach(x => x.classList.toggle("active", x === b)); $$(".panel").forEach(p => p.hidden = p.id !== "tab-" + tab); if (tab === "atelier") renderAtelier(); });
$("#pauseBtn").onclick = () => { if (!S.startedAt || S.finishedAt) return; commit(s => { if (s.pausedAt) { s.pausedMs += Date.now() - s.pausedAt; s.pausedAt = null; } else s.pausedAt = Date.now(); }, S.pausedAt ? "a relancé le chrono." : "a mis la partie en pause."); };

function guardStarted() { if (!S.startedAt) { showIntro(); return false; } if (S.pausedAt) { toast("La partie est en pause : relancez le chrono (▶).", true); return false; } return true; }

/* ---------------- prendre / combiner ---------------- */
function norm(x) { x = String(x).trim().toUpperCase(); if (x === "I") return "i"; if (x === "0" || x === "00") return "0"; return x.replace(/^0+(?=\d)/, ""); }
function cond(id) { const h = G.hidden[id]; if (!h) return false; if (h.all) return h.all.every(has); if (h.any) return h.any.some(has); return false; }
function comboOK(id, sel) { return G.combos.some(c => c.gives === id && c.needs.every(n => (sel ? sel.includes(n) : has(n)))); }
function evaluate(id) {
  if (G.virtualPenalties[id] && comboOK(id)) return "vpen";
  const c = C[id]; if (!c) return "no";
  if (has(id)) return "have";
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
    if (!s.inPlay.includes(id)) s.inPlay.push(id);
    (c.discards || []).forEach(d => { const i = s.inPlay.indexOf(d); if (i >= 0) { s.inPlay.splice(i, 1); if (!s.discard.includes(d)) s.discard.push(d); } delete s.table["c:" + d]; });
    if (c.unlock) s.unlocked[c.unlock] = true;
    if (id === "98") s.unlocked.red = true;
    if (c.end) s.finishedAt = Date.now();
  }, `a révélé la carte ${label(id)}${how ? " (" + how + ")" : ""} — ${c.title}.`);
  if (c.end) return; // l'écran de victoire est ouvert par render()
  showCard(id, true);
}
function virtualPenalty(id) {
  commit(s => { s.penaltyMs += PEN_MS; }, `a tenté ${id} : pénalité de ${G.penaltyMin} minutes.`);
  openModal(`<div class="pen-banner">PÉNALITÉ · −${G.penaltyMin} min</div><p style="margin-top:12px">${esc(G.virtualPenalties[id])}</p>`);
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
    openModal(`<h2>Boutique : que voulez-vous acheter ?</h2><p class="muted">Chaque article porte un modificateur bleu.</p><div class="btn-row">${C["77"].mods.map(m => `<button class="btn" data-mod="${m.v}">${esc(m.l)} <b>+${m.v}</b></button>`).join("")}</div>`);
    $$("[data-mod]").forEach(b => b.onclick = () => go(+b.dataset.mod));
  } else go(0);
};

/* ---------------- modale ---------------- */
function openModal(html, onClose) { $("#modalBody").innerHTML = html; $("#modal").hidden = false; $("#modal")._onClose = onClose; $("#modalClose").focus(); }
function closeModal() { const m = $("#modal"); if (m.hidden) return; m.hidden = true; $("#modalBody").innerHTML = ""; const f = m._onClose; m._onClose = null; if (f) f(); }
$("#modalClose").onclick = closeModal;
$("#modal").addEventListener("click", e => { if (e.target.id === "modal") closeModal(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

function showCard(id, fresh) {
  const c = C[id]; if (!c) return;
  const inPlay = has(id), pen = c.color === "pen";
  const mods = c.mods ? `<div class="note"><b>Modificateurs bleus :</b><br>${c.mods.map(m => `${esc(m.l)} → <b>+${m.v}</b>`).join("<br>")}</div>` : "";
  const modTxt = c.mod ? `<div class="note">Modificateur bleu : <b>+${c.mod}</b></div>` : "";
  const shows = (c.shows || []).length ? `<p class="small muted">Numéros visibles : ${c.shows.map(label).join(", ")}</p>` : "";
  const disc = (c.discards || []).length && fresh ? `<p class="small muted">Défaussées automatiquement : ${c.discards.map(label).join(", ")}</p>` : "";
  openModal(`
    ${pen && fresh ? `<div class="pen-banner">PÉNALITÉ · −${G.penaltyMin} minutes</div><br>` : ""}
    <div class="card-view${LAND.has(id) ? " land" : ""}">
      <div class="card-big"><img id="bigImg" src="${imgOf(id)}" alt="Carte ${esc(label(id))}"></div>
      <div class="card-side">
        <p class="eyebrow">Carte ${esc(label(id))}${fresh && !pen ? " · nouvelle" : ""}</p>
        <h2>${esc(c.title)}</h2>
        ${pen ? `<p>${esc(c.text)}</p>` : ""}
        ${mods}${modTxt}${shows}${disc}
        ${c.unlock === "paint" ? `<div class="note">La machine <b>Palette</b> est disponible dans la barre d'actions.</div>` : ""}
        ${c.unlock === "cook" ? `<div class="note">La machine <b>Cuisine</b> est disponible dans la barre d'actions.</div>` : ""}
        ${c.unlock === "piano" ? `<div class="note">La machine <b>Piano</b> est disponible dans la barre d'actions.</div>` : ""}
        ${c.final ? `<div class="note">Dans l'Atelier, le bouton <b>Rassembler les pénalités</b> réunit le dos de toutes les cartes Pénalité.</div>` : ""}
        <div class="btn-row">
          ${inPlay ? `<button class="btn" id="toAtelier">Placer dans l'atelier</button>` : ""}
          ${inPlay && hintOf(id) ? `<button class="btn" id="hintThis">Indice</button>` : ""}
          ${id === "91" ? `<button class="btn" id="tiltBtn">Incliner</button><button class="btn" id="rotBtn">Pivoter</button>` : ""}
          ${inPlay && id !== "0" ? `<button class="btn ghost" id="discardBtn">Défausser</button>` : ""}
          ${S.discard.includes(id) ? `<button class="btn" id="backBtn">Remettre en jeu</button>` : ""}
        </div>
      </div>
    </div>`);
  const on = (s, f) => { const el = $(s); if (el) el.onclick = f; };
  on("#toAtelier", () => { placeInAtelier("c:" + id); closeModal(); $$(".tab")[1].click(); });
  on("#hintThis", () => showHint(id));
  on("#tiltBtn", () => $("#bigImg").classList.toggle("tilt"));
  on("#rotBtn", () => $("#bigImg").classList.toggle("rot90"));
  on("#discardBtn", () => { commit(s => { s.inPlay = s.inPlay.filter(x => x !== id); s.discard.push(id); delete s.table["c:" + id]; }, `a défaussé la carte ${label(id)}.`); closeModal(); });
  on("#backBtn", () => { commit(s => { s.discard = s.discard.filter(x => x !== id); s.inPlay.push(id); }, `a remis la carte ${label(id)} en jeu.`); closeModal(); });
}

function showIntro() {
  if (S.startedAt) return;
  openModal(`<div class="card-view"><div class="card-big"><img src="${imgOf("0")}" alt="Carte d'introduction"></div>
    <div class="card-side"><p class="eyebrow">Introduction</p><h2>Paris, années 1880</h2>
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
    <form id="pForm" class="take"><input id="pIn" maxlength="3" placeholder="N° / lettre" autocapitalize="characters"><button class="btn btn-gold">Choisir</button></form>
    <div class="quick-cards">${S.inPlay.map(id => `<button class="btn" data-p="${esc(id)}">${esc(label(id))}</button>`).join("")}</div>
    <div id="pMsg"></div>`);
  const choose = raw => {
    const id = norm(raw);
    if (!has(id)) { $("#pMsg").innerHTML = `<p class="note">La carte ${esc(label(id))} n'est pas en jeu.</p>`; return; }
    if (id === "Y") { if (S.done.Y) return msg("Vous avez déjà peint cet autoportrait (carte 18)."); return pickPart("Y", [.3, .9, .08, .5], paintY); }
    if (id === "18") { if (S.done.t18) return msg("Le portrait de Théophile est déjà fait (carte 7)."); return pickPart("18", [.35, .97, .06, .5], paintTheo); }
    if (id === "90") { if (S.done.l90) return msg("Exercice déjà réussi (carte 89)."); return lightPuzzle(); }
    if (id === "73") { if (S.done.g73) return msg("Le jardin a déjà livré son secret (carte 37)."); return gardenPuzzle(); }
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
async function paintStudio({ title, src, crop, zones, check, onWin, failMsg, intro }) {
  const cols = palette(); const assign = {};
  openModal(`<div class="machine-head"><span class="dot"></span><h2>${esc(title)}</h2></div><p class="muted">${esc(intro)}</p>
    <div class="paint-wrap"><canvas id="pc"></canvas><div>
      ${zones.map(z => `<div class="zone-row"><span class="zl">${esc(z.label)}</span><button class="sw orig on" data-z="${z.key}" data-c="" title="Couleur d'origine"></button>${cols.map(c => `<button class="sw" style="background:${COL[c]}" data-z="${z.key}" data-c="${c}" title="${c}"></button>`).join("")}</div>`).join("")}
      ${!S.unlocked.red ? `<p class="small muted">Pas de rouge dans votre nécessaire pour l'instant.</p>` : ""}
      <button class="btn btn-gold" id="pv">Valider</button></div></div>`);
  const img = await loadImg(src); const cv = $("#pc"); if (!cv) return;
  const [sx, sy, sw, sh] = crop(img); cv.width = Math.round(sw); cv.height = Math.round(sh);
  const draw = () => {
    const ctx = cv.getContext("2d"), w = cv.width, h = cv.height;
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.clearRect(0, 0, w, h); ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    zones.forEach(z => { const c = assign[z.key]; if (!c) return; ctx.save(); ctx.beginPath(); z.path(ctx, w, h); ctx.clip(); ctx.globalCompositeOperation = "color"; ctx.globalAlpha = .8; ctx.fillStyle = COL[c]; ctx.fillRect(0, 0, w, h); ctx.restore(); });
    ctx.globalCompositeOperation = "destination-in"; ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h); ctx.globalCompositeOperation = "source-over";
  };
  draw();
  $$(".sw").forEach(b => b.onclick = () => { assign[b.dataset.z] = b.dataset.c || null; $$(`.sw[data-z="${b.dataset.z}"]`).forEach(x => x.classList.toggle("on", x === b)); draw(); });
  $("#pv").onclick = () => { if (check(assign)) { closeModal(); onWin(); } else { closeModal(); penalty(failMsg); } };
}
const ell = (cx, cy, rx, ry) => (ctx, w, h) => ctx.ellipse(cx * w, cy * h, rx * w, ry * h, 0, 0, Math.PI * 2);
const rect = (x0, y0, x1, y1) => (ctx, w, h) => ctx.rect(x0 * w, y0 * h, (x1 - x0) * w, (y1 - y0) * h);
function paintY() {
  paintStudio({ title: "Palette · autoportrait", src: "assets/portraitY.png", crop: i => [0, 0, i.width, i.height],
    intro: "Choisissez une couleur pour chaque partie du tableau, puis validez. Pensez à ce qui plaît à Théophile.",
    zones: [{ key: "fond", label: "Fond", path: rect(0, 0, 1, 1) }, { key: "veste", label: "Veste", path: rect(.05, .6, .95, .82) },
            { key: "barbe", label: "Cheveux et barbe", path: ell(.5, .41, .24, .2) }, { key: "visage", label: "Visage", path: ell(.5, .37, .15, .1) }],
    check: a => Object.values(a).filter(c => c === "bleu").length >= 3,
    failMsg: "Théophile n'est pas convaincu par ce tableau.",
    onWin: () => { commit(s => { s.done.Y = true; }); grant("18", "Palette"); } });
}
function paintTheo() {
  paintStudio({ title: "Palette · portrait de Théophile", src: "assets/theophile.png", crop: i => [0, 0, i.width * .62, i.height],
    intro: "Théophile veut un portrait flatteur, avec un meilleur teint.",
    zones: [{ key: "costume", label: "Costume", path: rect(0, .36, 1, 1) }, { key: "barbe", label: "Cheveux et barbe", path: ell(.3, .25, .2, .13) },
            { key: "teint", label: "Teint du visage", path: ell(.28, .19, .1, .06) }],
    check: a => a.teint === "rouge",
    failMsg: "Théophile se trouve toujours aussi pâle.",
    onWin: () => { commit(s => { s.done.t18 = true; }); grant("7", "Palette"); } });
}
function lightPuzzle() {
  let pos = 4;
  openModal(`<div class="machine-head"><span class="dot"></span><h2>Palette · carte 90</h2></div>
    <p class="muted">Cette fois, impossible de changer les couleurs. Mais on peut déplacer la lumière, qui projette l'ombre de la feuille. Cliquez pour placer la lampe.</p>
    <div class="light-stage" id="ls"><img id="leaf" src="assets/feuille.png" alt="Feuille jaune">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M14 13 Q20 12 27 19" stroke="#111" stroke-width="1" fill="none"/><circle cx="29" cy="22" r="1.6" fill="none" stroke="#111" stroke-width=".7"/><circle cx="29" cy="22" r=".6" fill="#111"/></svg>
      <div class="light-grid">${Array.from({ length: 9 }, (_, i) => `<button data-l="${i}" aria-label="Lampe position ${i + 1}">${i === 4 ? "🔦" : ""}</button>`).join("")}</div></div>
    <p style="text-align:center"><button class="btn btn-gold" id="lv">Valider</button></p>`);
  const upd = () => {
    const r = Math.floor(pos / 3), c = pos % 3; const dx = (1 - c) * 34, dy = (1 - r) * 40;
    $("#leaf").style.filter = pos === 4 ? "none" : `drop-shadow(${dx}px ${dy}px 3px rgba(70,80,120,.55))`;
    $$("[data-l]").forEach(b => { b.classList.toggle("on", +b.dataset.l === pos); b.textContent = +b.dataset.l === pos ? "🔦" : ""; });
  };
  $$("[data-l]").forEach(b => b.onclick = () => { pos = +b.dataset.l; upd(); }); upd();
  $("#lv").onclick = () => {
    if (pos === 8) {
      commit(s => { s.done.l90 = true; });
      openModal(`<h2>Bien placé !</h2><p>L'ombre de la feuille permet de reconstituer une image.</p><img src="assets/oiseau.jpg" alt="Oiseau formé par l'ombre" style="max-height:50vh;border-radius:10px"><p><button class="btn btn-gold" id="go89">Prendre la carte 89</button></p>`);
      $("#go89").onclick = () => grant("89", "Palette");
    } else { closeModal(); penalty("L'ombre ne forme rien de reconnaissable."); }
  };
}
/* jardin : la disposition fait apparaître 37 une fois le poème appliqué */
const GARDEN = (() => {
  const D3 = ["11110", "00001", "00001", "01110", "00001", "00001", "11110"], D7 = ["11111", "00001", "00010", "00100", "01000", "01000", "01000"];
  let seed = 73; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const fl = [], bushes = [[.12, .08], [.86, .1], [.5, .9], [.1, .82], [.88, .78], [.5, .2]];
  const inDigit = (r, c) => { const rr = r - 5; if (rr < 0 || rr > 6) return false; if (c >= 1 && c <= 5) return D3[rr][c - 1] === "1"; if (c >= 7 && c <= 11) return D7[rr][c - 7] === "1"; return false; };
  for (let r = 1; r < 16; r++) for (let c = 0; c < 13; c++) {
    const x = (c + .5) / 13, y = (r + .5) / 17;
    if (bushes.some(([bx, by]) => Math.abs(bx - x) < .07 && Math.abs(by - y) < .05)) continue;
    if (inDigit(r, c)) { const k = rnd(); fl.push({ x, y, t: k < .4 ? "tulipe" : k < .75 ? "or" : "pensee", d: 1 }); }
    else if (rnd() < .5) { const k = rnd(); fl.push({ x: x + (rnd() - .5) * .03, y: y + (rnd() - .5) * .02, t: k < .6 ? "rose" : "blanche", d: 0 }); }
  }
  return { fl, bushes };
})();
const ORIG = { tulipe: "rouge", or: "or", pensee: "violet", rose: "rose", blanche: "blanc" };
function gardenPuzzle() {
  const cur = GARDEN.fl.map(f => ORIG[f.t]); let sel = null;
  const pal = ["bleu", "rouge", "vert", "or", "violet", "blanc", "noir", "incolore"];
  openModal(`<div class="machine-head"><span class="dot"></span><h2>Palette · le jardin (73)</h2></div>
    <p class="muted">Touchez une fleur : toutes les fleurs de la même couleur sont sélectionnées. Choisissez ensuite leur nouvelle couleur. Les consignes sont peut-être écrites quelque part…</p>
    <div class="paint-wrap"><div class="garden" id="gd"></div><div>
      <p><b>Sélection :</b> <span id="gsel">aucune</span></p>
      <div class="pal">${pal.map(c => `<button class="sw${c === "incolore" ? " orig" : ""}" data-gc="${c}" title="${c}" style="${c === "incolore" ? "" : "background:" + COL[c]}"></button>`).join("")}</div>
      <p class="small muted">Le dernier bouton rend les fleurs incolores.</p>
      <div class="btn-row"><button class="btn ghost" id="greset">Recommencer</button><button class="btn btn-gold" id="gv">Valider</button></div></div></div>`);
  const draw = () => {
    $("#gd").innerHTML = GARDEN.bushes.map(([x, y]) => `<img class="bush" src="assets/f_buisson.png" alt="" style="left:${x * 100}%;top:${y * 100}%">`).join("") +
      GARDEN.fl.map((f, i) => {
        const col = cur[i], tint = col !== ORIG[f.t] && col !== "incolore";
        return `<button class="fl${col === "incolore" ? " ghost" : ""}${sel === col && col !== "incolore" ? " sel" : ""}" data-f="${i}" style="left:${f.x * 100}%;top:${f.y * 100}%;--m:url(assets/f_${f.t}.png)" aria-label="Fleur ${col}"><img src="assets/f_${f.t}.png" alt="">${tint ? `<span class="tint" style="background:${COL[col]}"></span>` : ""}</button>`;
      }).join("");
    $("#gsel").textContent = sel ? `fleurs ${sel === "or" ? "dorées" : sel}` : "aucune";
    $$("[data-f]").forEach(b => b.onclick = () => { const c = cur[+b.dataset.f]; if (c === "incolore") return; sel = c; draw(); });
  };
  draw();
  $$("[data-gc]").forEach(b => b.onclick = () => { if (!sel) { toast("Touchez d'abord une fleur."); return; } const to = b.dataset.gc; cur.forEach((c, i) => { if (c === sel) cur[i] = to; }); sel = to === "incolore" ? null : to; draw(); });
  $("#greset").onclick = () => { GARDEN.fl.forEach((f, i) => cur[i] = ORIG[f.t]); sel = null; draw(); };
  $("#gv").onclick = () => {
    const win = GARDEN.fl.every((f, i) => f.d ? cur[i] === "violet" : (cur[i] === "incolore" || cur[i] === "vert"));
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

/* ---------------- atelier (table libre partagée) ---------------- */
function placeInAtelier(key) {
  const n = Object.keys(S.table).length;
  commit(s => { if (!s.table[key]) s.table[key] = { x: 40 + (n % 6) * 180, y: 30 + Math.floor(n / 6) * 270, r: 0, z: n + 1 }; });
}
$("#clearAtelier").onclick = () => commit(s => { s.table = {}; }, "a vidé l'atelier.");
$("#piecesBtn").onclick = () => {
  const order = [0, 1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - .5);
  commit(s => { order.forEach((p, i) => { s.table["p:" + p] = { x: 30 + (i % 4) * 190, y: 40 + Math.floor(i / 4) * 260 + (i % 2) * 20, r: [0, 90, 180, 270][Math.floor(Math.random() * 4)], z: 50 + i }; }); },
    "a rassemblé toutes les cartes Pénalité dans l'atelier.");
  toast("Les dos des pénalités sont dans l'atelier : assemblez-les (bouton ⟳ pour pivoter).");
};
function renderAtelier() {
  const at = $("#atelier"), wrap = $("#atelierWrap"); if (!at || !S) return;
  const sc = Math.min(1, (wrap.clientWidth || 1200) / 1200); at.style.transform = `scale(${sc})`; wrap.style.height = 760 * sc + "px";
  const keys = Object.keys(S.table).filter(k => k.startsWith("p:") || has(k.slice(2)));
  at.innerHTML = keys.length ? keys.map(k => {
    const p = S.table[k], isP = k.startsWith("p:"), id = k.slice(2);
    const src = isP ? `assets/piece${id}.jpg` : imgOf(id);
    return `<div class="piece-wrap" data-key="${esc(k)}" style="left:${p.x}px;top:${p.y}px;z-index:${p.z || 1};transform:rotate(${p.r || 0}deg)"><img class="piece${isP ? " pen-piece" : ""}${LAND.has(id) && !isP ? " land" : ""}" src="${src}" alt="${isP ? "Dos de pénalité" : "Carte " + esc(label(id))}" draggable="false"><button class="rot" data-rot="${esc(k)}" title="Pivoter">⟳</button></div>`;
  }).join("") : `<p class="empty" style="padding:24px">Ouvrez une carte et choisissez « Placer dans l'atelier » pour l'y déposer.</p>`;
  $$(".piece-wrap", at).forEach(el => {
    el.onpointerdown = e => {
      if (e.target.closest(".rot")) return;
      e.preventDefault(); el.setPointerCapture(e.pointerId);
      const k = el.dataset.key, start = { x: e.clientX, y: e.clientY, l: S.table[k].x, t: S.table[k].y };
      const topZ = Math.max(...Object.values(S.table).map(v => v.z || 1)) + 1; el.style.zIndex = topZ;
      el.onpointermove = ev => { el.style.left = start.l + (ev.clientX - start.x) / sc + "px"; el.style.top = start.t + (ev.clientY - start.y) / sc + "px"; };
      el.onpointerup = ev => { el.onpointermove = null; el.onpointerup = null;
        const x = Math.round(start.l + (ev.clientX - start.x) / sc), y = Math.round(start.t + (ev.clientY - start.y) / sc);
        if (Math.abs(x - start.l) + Math.abs(y - start.t) < 3) { if (!k.startsWith("p:")) showCard(k.slice(2)); return; }
        commit(s => { if (s.table[k]) { s.table[k].x = Math.max(-100, Math.min(1150, x)); s.table[k].y = Math.max(-100, Math.min(720, y)); s.table[k].z = topZ; } }); };
    };
  });
  $$("[data-rot]", at).forEach(b => b.onclick = e => { e.stopPropagation(); const k = b.dataset.rot; commit(s => { if (s.table[k]) s.table[k].r = ((s.table[k].r || 0) + 90) % 360; }); });
}
window.addEventListener("resize", () => renderAtelier());

/* ---------------- victoire ---------------- */
function showVictory() {
  const r = remaining(), pen = S.penalties.length, hints = S.hints;
  let stars = 5; if (r < 0) stars -= 2; stars -= Math.min(2, Math.floor(hints / 4)); stars -= Math.min(1, Math.floor(S.penaltyMs / PEN_MS / 4)); stars = Math.max(1, stars);
  openModal(`<div class="victory"><p class="eyebrow">Fin de l'aventure</p><h2>Vous êtes un artiste accompli !</h2>
    <div class="stars">${"★".repeat(stars)}${"☆".repeat(5 - stars)}</div>
    <img src="${imgOf("2")}" alt="Carte 2" style="max-height:40vh;border-radius:12px">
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
  <li>Les cartes devenues inutiles sont <b>défaussées automatiquement</b>.</li></ul>
  <h3>Pénalités</h3><ul><li>Une mauvaise combinaison ou une erreur dans une machine coûte <b>${G.penaltyMin} minutes</b>. Les cartes Pénalité sont conservées dans l'onglet Défausse… elles pourraient servir.</li></ul>
  <h3>Jouer à plusieurs</h3><ul><li>Partagez le code ou le lien de la partie (bouton « Partie » en haut). Chacun voit les mêmes cartes, le même chrono et le même Atelier.</li>
  <li>L'<b>Atelier</b> est une table libre : déplacez, superposez et faites pivoter les cartes pour résoudre les énigmes visuelles.</li></ul>
  <h3>Indices</h3><ul><li>Bloqués ? Le bouton « Indice » donne un coup de pouce, puis la solution. Ils comptent dans le score final.</li></ul></div>`);
}

/* ---------------- commentaires (formulaire Google) ---------------- */
function showFeedback() {
  const f = G.feedback, ready = f.formAction && f.entries.commentaire;
  const ctx = (S ? `Partie ${room} · temps ${fmt(elapsed())} · restant ${fmt(remaining())} · cartes en jeu : ${S.inPlay.join(", ")} · défausse : ${S.discard.length} · pénalités : ${S.penalties.join(", ") || "aucune"} · indices : ${S.hints} · joueurs : ${players.size || 1}` : "Accueil").slice(0, 1500);
  const pre = new URLSearchParams({ usp: "pp_url" });
  pre.set(f.entries.jeu, G.title); pre.set(f.entries.version, G.version); pre.set(f.entries.pseudo, myName || ""); pre.set(f.entries.contexte, ctx);
  openModal(`<p class="eyebrow">Donner un avis · ${esc(G.version)}</p><h2>Aidez-nous à améliorer le jeu</h2>
    <p class="muted">Bug, énigme trop dure ou trop facile, idée… Envoyez-en autant que vous voulez, à tout moment.</p>
    <form id="fbForm" class="form-grid">
      <label for="fbName">Pseudo<input id="fbName" value="${esc(myName)}" maxlength="40"></label>
      <label for="fbType">Type<select id="fbType">${f.types.map(t => `<option>${esc(t)}</option>`).join("")}</select></label>
      <label for="fbCard">Carte ou moment concerné (facultatif)<input id="fbCard" placeholder="ex. carte 73, la Palette" maxlength="80"></label>
      <label for="fbText">Commentaire<textarea id="fbText" rows="5" required></textarea></label>
      <p class="small muted">Ajouté automatiquement : jeu, version et état de la partie (${esc(ctx.slice(0, 140))}…)</p>
      <div class="btn-row"><button class="btn btn-gold" type="submit">Envoyer</button>${f.formViewUrl ? `<a class="btn ghost" href="${esc(f.formViewUrl + "?" + pre)}" target="_blank" rel="noopener">Ouvrir le formulaire Google</a>` : ""}</div>
    </form>`);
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
