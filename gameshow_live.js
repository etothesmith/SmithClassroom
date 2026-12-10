/* ============================================================================
   gameshow_live.js — Smith's Challenge on phones and laptops (Dec 2026)

   The board on the smartboard is the host. Students join from any phone or
   laptop with a 4-letter room code (Game Show building → Join, or ?show=CODE).
   The game deals everyone into random teams, rotates who's up for each team
   (their avatar shows on the board), turns that student's device into the
   buzzer and answer pad, and whoever answers correctly picks the next clue
   from their own device. Every board control still works, so Coach Smith
   can override anything from the smartboard.

   Realtime Database, path show/{ROOM}:
     meta {host, status, at}          host only
     st   board state for devices      host only
     clk  {s, ph, t} clock ticks       host only
     teams {uid: teamIndex}           host only
     players/{uid} {name, av, at}     each student writes their own
     buzz/{uid} {s, at}               a buzz for clue/steal number s
     ans/{uid}  {s, i}                the chosen answer
     pick/{uid} {s, ci, ri}           the next clue, from the picker
   Inside Smith's Classroom it rides the town's Firebase connection (the same
   one the plaza and Smackdown use); in practice mode it falls back to a
   same-computer channel so it can be tested in two tabs.
   ========================================================================== */
(function(){
"use strict";
const W = (en, es) => S.lang === "es" ? es : en;
const LIVE = window.LIVE = {room:null, host:false, T:null, me:null, players:{}, teamOf:{}, heads:{}, seq:0, subs:[],
  st:null, clk:null, meta:null, joined:false, err:"", lastSt:"", seenBuzz:{}, seenAns:{}, seenPick:{}, pendingBuzz:null, code:""};

/* ---------------------------------------------------------------- transport */
function localTransport(){
  const bc = ("BroadcastChannel" in window) ? new BroadcastChannel("show-local") : null, tree = {}, subs = [], leaves = [];
  let uid = sessionStorage.getItem("show.uid"); if (!uid) { uid = "u" + Math.random().toString(36).slice(2, 10); sessionStorage.setItem("show.uid", uid); }
  const get = p => p.split("/").reduce((o, k) => o == null ? undefined : o[k], tree);
  /* store like the Realtime Database does: empty lists/objects and nulls simply don't exist */
  const clean = v => { if (v == null) return null; if (Array.isArray(v)) { const a = v.map(clean); return a.length && a.some(x => x != null) ? a : null; }
    if (typeof v === "object") { const o = {}; Object.entries(v).forEach(([k, x]) => { const c = clean(x); if (c != null) o[k] = c; }); return Object.keys(o).length ? o : null; } return v; };
  const put = (p, v) => { v = clean(v === undefined ? null : JSON.parse(JSON.stringify(v))); const ks = p.split("/"); let o = tree; for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null || typeof o[ks[i]] !== "object") o[ks[i]] = {}; o = o[ks[i]]; }
    if (v == null) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = JSON.parse(JSON.stringify(v)); };
  const notify = p => subs.slice().forEach(s => { if (p === s.p || p.startsWith(s.p + "/") || s.p.startsWith(p + "/")) { const v = get(s.p); s.cb(v == null ? null : JSON.parse(JSON.stringify(v))); } });
  const apply = m => { if (m.op === "set") put(m.p, m.v); else if (m.op === "update") Object.entries(m.v).forEach(([k, v]) => put(m.p + "/" + k, v)); else if (m.op === "remove") put(m.p, null);
    else if (m.op === "sync") { Object.keys(m.tree).forEach(k => { if (!(k in tree)) tree[k] = m.tree[k]; }); subs.forEach(s => { const v = get(s.p); s.cb(v == null ? null : v); }); return; } notify(m.p); };
  if (bc) bc.onmessage = e => { const m = e.data; if (m.op === "hello") { bc.postMessage({op:"sync", tree}); return; } apply(m); };
  if (bc) bc.postMessage({op:"hello"});
  addEventListener("pagehide", () => leaves.forEach(p => { apply({op:"remove", p}); if (bc) bc.postMessage({op:"remove", p}); }));
  const send = m => { apply(m); if (bc) bc.postMessage(m); return Promise.resolve(); };
  return {kind:"local", auth:async () => uid, uid:() => uid, set:(p, v) => send({op:"set", p, v}), update:(p, v) => send({op:"update", p, v}), remove:p => send({op:"remove", p}),
    get:p => new Promise(res => setTimeout(() => { const v = get(p); res(v == null ? null : JSON.parse(JSON.stringify(v))); }, 60)),
    onLeave:p => { leaves.push(p); return Promise.resolve(); },
    watch:(p, cb) => { const s = {p, cb}; subs.push(s); setTimeout(() => { const v = get(p); cb(v == null ? null : v); }, 0); return () => { const i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1); }; }};
}
function transport(){
  try { const st = window.TOWN && TOWN.net && TOWN.net.store;
    if (st && st.rt && st.rt.usable && st.rt.usable()) { const rt = st.rt, P = p => "show/" + p;
      return {kind:"cloud", auth:async () => st.uid() || await st.studentAuth(), uid:() => st.uid(),
        set:(p, v) => rt.set(P(p), v), update:(p, v) => rt.update(P(p), v), remove:p => rt.remove(P(p)), onLeave:p => rt.onLeave(P(p)),
        get:p => new Promise(res => { let un = null, done = false; un = rt.watch(P(p), v => { if (done) return; done = true; res(v); setTimeout(() => un && un(), 0); }); }),
        watch:(p, cb) => rt.watch(P(p), cb)}; } } catch(e){ console.warn("gameshow live", e); }
  return localTransport();
}
const T = () => LIVE.T || (LIVE.T = transport());
const unsubAll = () => { LIVE.subs.forEach(u => { try { u && u(); } catch(e){} }); LIVE.subs = []; };
const JEO_ = () => (typeof JEO !== "undefined" ? JEO : null);
const dev = () => !!(JEO_() && JEO.buzz === "devices");

/* ---------------------------------------------------------------- text + avatars */
function biTxt(o, lang){
  if (o == null) return "";
  if (typeof o === "string") { if (o.includes("|")) { const [en, es] = o.split("|"); return (lang === "es" ? es : en).trim(); } return o; }
  return (lang === "es" ? o.es : o.en) || o.en || "";
}
const NOAV = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#26314f"/><circle cx="50" cy="40" r="17" fill="#8fa0c9"/><path d="M18 88c6-20 20-28 32-28s26 8 32 28" fill="#8fa0c9"/></svg>');
function headFor(uid, av){
  if (!uid) return NOAV;
  if (LIVE.heads[uid]) return LIVE.heads[uid];
  const eq = av || (LIVE.players[uid] && LIVE.players[uid].av);
  if (eq && typeof composeAvatar === "function" && !LIVE.heads["_" + uid]) {
    LIVE.heads["_" + uid] = 1;
    composeAvatar(eq).then(r => { if (!r) return; LIVE.heads[uid] = r.head;
      document.querySelectorAll(`img[data-avu="${uid}"]`).forEach(im => im.src = r.head); }).catch(() => {});
  }
  return NOAV;
}
const avTag = (uid, px, cls) => `<img class="lvav ${cls || ""}" data-avu="${uid || ""}" src="${headFor(uid)}" alt="" style="width:${px}px;height:${px}px">`;
const pname = uid => (uid && LIVE.players[uid] && LIVE.players[uid].name) || (uid && LIVE.names && LIVE.names[uid]) || W("Someone","Alguien");

/* ================================================================ HOST (the smartboard) */
function roomCode(){ const A = "ABCDEFGHJKLMNPQRSTUVWXYZ"; let s = ""; for (let i = 0; i < 4; i++) s += A[Math.floor(Math.random() * A.length)]; return s; }
async function hostOpen(){
  if (LIVE.room && LIVE.host) return;
  LIVE.err = "";
  try {
    const uid = await T().auth(); LIVE.me = uid;
    let code = roomCode();
    for (let i = 0; i < 5; i++) { const m = await T().get(code + "/meta"); if (!m) break; code = roomCode(); }
    await T().set(code, {meta:{host:uid, status:"lobby", at:Date.now()}});
    T().onLeave(code);
    LIVE.room = code; LIVE.host = true; LIVE.players = {}; LIVE.teamOf = {}; LIVE.seq = 1; LIVE.lastSt = "";
    LIVE.seenBuzz = {}; LIVE.seenAns = {}; LIVE.seenPick = {}; LIVE.names = {};
    LIVE.subs.push(T().watch(code + "/players", v => { LIVE.players = v || {}; Object.entries(LIVE.players).forEach(([u, p]) => { LIVE.names[u] = p.name; });
      hostSeatLateJoiners(); hostRepaintLight(); }));
    LIVE.subs.push(T().watch(code + "/buzz", v => hostBuzzes(v || {})));
    LIVE.subs.push(T().watch(code + "/ans", v => hostAnswers(v || {})));
    LIVE.subs.push(T().watch(code + "/pick", v => hostPicks(v || {})));
  } catch(e){ console.error("gameshow host", e); LIVE.err = (e && (e.code || e.message)) || String(e); }
}
function hostClose(){
  if (LIVE.host && LIVE.room) T().remove(LIVE.room).catch(() => {});
  unsubAll(); Object.assign(LIVE, {room:null, host:false, players:{}, teamOf:{}, st:null, lastSt:""});
}
const online = uid => !!LIVE.players[uid];
const members = t => Object.keys(LIVE.teamOf).filter(u => LIVE.teamOf[u] === t.i);
function hostDeal(){
  const ids = Object.keys(LIVE.players).sort(() => Math.random() - 0.5), n = JEO.teams.length;
  LIVE.teamOf = {}; ids.forEach((u, k) => { LIVE.teamOf[u] = k % n; });
  JEO.teams.forEach(t => { t.turnsBy = {}; t.upUid = null; t.lastUp = null; });
  JEO.dealt = true; T().set(LIVE.room + "/teams", LIVE.teamOf);
}
/* late joiners go to the smallest team once teams exist */
function hostSeatLateJoiners(){
  if (!dev() || !JEO.dealt) return;
  let changed = false;
  Object.keys(LIVE.players).forEach(u => { if (LIVE.teamOf[u] != null) return;
    const sizes = JEO.teams.map(t => members(t).filter(online).length), min = Math.min(...sizes);
    LIVE.teamOf[u] = sizes.indexOf(min); changed = true; });
  if (changed) T().set(LIVE.room + "/teams", LIVE.teamOf);
}
/* who's up for a team: fewest turns first, never twice in a row if anyone else is there */
function pickUp(t){
  const on = members(t).filter(online); if (!on.length) return null;
  t.turnsBy = t.turnsBy || {};
  let pool = on.length > 1 ? on.filter(u => u !== t.lastUp) : on;
  const min = Math.min(...pool.map(u => t.turnsBy[u] || 0)); pool = pool.filter(u => (t.turnsBy[u] || 0) === min);
  return pool[Math.floor(Math.random() * pool.length)];
}
function upFor(t){ if (JEO.devUp === "any") return null; if (!t.upUid || !online(t.upUid) || LIVE.teamOf[t.upUid] !== t.i) t.upUid = pickUp(t); return t.upUid; }
function picker(){
  const t = JEO.teams[JEO.control || 0]; if (!t) return null;
  if (JEO.pickerUid && online(JEO.pickerUid) && LIVE.teamOf[JEO.pickerUid] === t.i) return JEO.pickerUid;
  return upFor(t) || members(t).filter(online)[0] || null;
}

/* ---- the state devices draw from */
function snapshot(){
  const J = JEO_(); if (!J) return {stage:"closed"};
  const C = J.cur, clue = J.stage === "clue" && C && C.clue;
  return {stage:J.stage === "final" || J.stage === "done" ? J.stage : J.stage === "clue" ? "clue" : J.stage === "board" ? "board" : "lobby",
    seq:LIVE.seq, any:J.devUp === "any", dealt:!!J.dealt,
    teams:(J.teams || []).map(t => ({n:t.name, s:t.score, up:J.devUp === "any" ? null : (t.upUid || null), lock:!!t.lock, fr:J.frozen === t.i})),
    control:J.control || 0, picker:J.stage === "board" ? picker() : null,
    cats:J.cats ? J.cats.map(c => ({l:biTxt(c.label, "en"), le:biTxt(c.label, "es"), v:c.clues.map(cl => cl.used ? 0 : cl.value)})) : null,
    left:J.remaining || 0,
    clue:clue ? {q:biTxt(clue.q, "en"), qe:biTxt(clue.q, "es"), c:clue.c.slice(), ce:(clue.cEs || clue.c).slice(), cat:biTxt(J.cats[C.ci].label, S.lang),
      v:C.wager != null ? C.wager : clue.value, sp:!!clue.special, ph:C.phase || "", b:C.buzzed == null ? -1 : C.buzzed, by:C.buzzerUid || null,
      wr:C.wrongPicks.slice(), rev:!!C.revealed, dead:!!C.dead, pk:C.picked == null ? -1 : C.picked, cnt:!!C.counting,
      a:C.revealed ? clue.a : -1, why:C.revealed ? biTxt(clue.why, "en") : "", whye:C.revealed ? biTxt(clue.why, "es") : ""} : null};
}
function hostPublish(){
  if (!LIVE.host || !LIVE.room) return;
  const s = JSON.parse(JSON.stringify(snapshot())), j = JSON.stringify(s);
  if (j === LIVE.lastSt) return; LIVE.lastSt = j; LIVE.st = s;
  T().set(LIVE.room + "/st", s).catch(e => console.warn("show st", e));
  T().set(LIVE.room + "/meta/status", s.stage).catch(() => {});
}
function hostClock(){
  if (!LIVE.host || !LIVE.room || !JEO || !JEO.cur) return;
  T().set(LIVE.room + "/clk", {s:LIVE.seq, ph:JEO.cur.phase || "", t:Math.max(0, JEO.cur.tLeft | 0)}).catch(() => {});
}
/* ---- incoming taps */
function hostBuzzes(map){
  if (!dev() || !JEO || JEO.stage !== "clue") return;
  const C = JEO.cur; if (!C || C.revealed || C.buzzed !== null || !(C.phase === "buzz" || C.phase === "steal")) return;
  const fresh = Object.entries(map).filter(([u, b]) => b && b.s === LIVE.seq && !LIVE.seenBuzz[u + ":" + b.s]);
  fresh.forEach(([u, b]) => LIVE.seenBuzz[u + ":" + b.s] = 1);
  const ok = fresh.filter(([u]) => { const ti = LIVE.teamOf[u], t = JEO.teams[ti]; if (!t || t.lock || JEO.frozen === ti) return false;
    return JEO.devUp === "any" || upFor(t) === u; }).sort((a, b) => (a[1].at || 0) - (b[1].at || 0));
  if (!ok.length) return;
  const [u] = ok[0]; LIVE.pendingBuzz = {uid:u, team:LIVE.teamOf[u]};
  jeoBuzz(LIVE.teamOf[u]);
}
function hostAnswers(map){
  if (!dev() || !JEO || JEO.stage !== "clue") return;
  const C = JEO.cur; if (!C || C.revealed || C.counting || C.phase !== "answer" || !C.buzzerUid) return;
  const a = map[C.buzzerUid]; if (!a || a.s !== LIVE.seq || LIVE.seenAns[C.buzzerUid + ":" + a.s + ":" + a.i]) return;
  LIVE.seenAns[C.buzzerUid + ":" + a.s + ":" + a.i] = 1;
  if (C.wrongPicks.indexOf(a.i) >= 0) return;
  jeoPick(a.i);
}
function hostPicks(map){
  if (!dev() || !JEO || JEO.stage !== "board") return;
  const who = picker(); if (!who) return; const p = map[who];
  if (!p || p.s !== LIVE.seq || LIVE.seenPick[who + ":" + p.s]) return;
  const cat = JEO.cats && JEO.cats[p.ci], cl = cat && cat.clues[p.ri]; if (!cl || cl.used) return;
  LIVE.seenPick[who + ":" + p.s] = 1; sfx && sfx("tap"); jeoOpen(p.ci, p.ri);
}
/* small repaints when players come and go, without restarting clocks */
function hostRepaintLight(){
  if (!dev()) return;
  if (JEO.stage === "lobby") return lobbyView();
  if (JEO.stage === "board" || JEO.stage === "clue") { hostDecorate(); hostPublish(); }
}

/* ---- the lobby */
function lobbyView(){
  if (!LIVE.room) { V().innerHTML = `<section class="panel raised jeohead"><h1 class="jeotitle">${W("Opening a room…","Abriendo una sala…")}</h1>
      ${LIVE.err ? `<p style="color:var(--hot)">${esc(LIVE.err)}</p><button class="btn primary" onclick="LIVE_retry()">${W("Try again","Reintentar")}</button>` : ""}</section>`;
    return; }
  const ps = Object.entries(LIVE.players), url = location.origin + location.pathname + "?show=" + LIVE.room;
  const teams = JEO.dealt ? JEO.teams.map(t => `<div class="lvteam"><div class="lvtn">${esc(t.name)} <small>${members(t).filter(online).length}</small></div>
      <div class="lvroster">${members(t).filter(online).map(u => `<span class="lvp">${avTag(u, 44)}<b>${esc(pname(u))}</b></span>`).join("")}</div></div>`).join("") : "";
  V().innerHTML = `
  <div class="eprow"><button class="btn ghost" style="padding:8px 12px;min-height:0" onclick="LIVE_back()">← ${T_.back}</button>
    <span style="flex:1"></span><span class="chip">${ps.length} ${W("joined","conectados")}</span></div>
  <section class="panel raised jeohead lvjoin">
    <div class="eyebrow" style="color:var(--gold)">📱 ${W("Join on your phone or laptop","Únete desde tu teléfono o laptop")}</div>
    <div class="lvcode">${LIVE.room}</div>
    <p class="lvhow">${W("Open <b>Smith's Classroom</b> → <b>Game Show</b> → <b>Join</b> and type this code.","Abre <b>Smith's Classroom</b> → <b>Concurso</b> → <b>Unirse</b> y escribe este código.")}<br>
      <span class="muted" style="font-size:14px">${W("or go to","o entra a")} ${esc(url)}</span></p>
  </section>
  <section class="panel">
    <div class="eyebrow">${W("In the room","En la sala")}</div>
    <div class="lvgrid">${ps.length ? ps.map(([u, p]) => `<span class="lvp">${avTag(u, 54)}<b>${esc(p.name)}</b></span>`).join("")
      : `<p class="muted">${W("Waiting for students to join…","Esperando a que se unan…")}</p>`}</div>
  </section>
  <section class="panel">
    <div class="eyebrow">${W("Who buzzes for each team","Quién toca el timbre por cada equipo")}</div>
    <div class="row" style="margin-top:8px;flex-wrap:wrap">
      <button class="btn ${JEO.devUp !== "any" ? "primary" : "ghost"}" onclick="JEO.devUp='up';lobbyView()">🔁 ${W("The player who's up (rotates)","El jugador en turno (rota)")}</button>
      <button class="btn ${JEO.devUp === "any" ? "primary" : "ghost"}" onclick="JEO.devUp='any';lobbyView()">🙋 ${W("Anyone on the team","Cualquiera del equipo")}</button></div>
    <p class="muted" style="font-size:13px;margin-top:8px">${JEO.devUp !== "any"
      ? W("Each clue, one student per team is up. Their avatar shows on the board and only their device can buzz and answer. Everyone takes a turn before anyone goes twice.","En cada pista hay un estudiante en turno por equipo. Su avatar sale en el tablero y solo su dispositivo puede tocar y contestar. Todos pasan antes de repetir.")
      : W("Any device on the team can buzz. Whoever buzzes first answers, and their avatar shows on the board.","Cualquier dispositivo del equipo puede tocar. Quien toque primero contesta y su avatar sale en el tablero.")}</p>
  </section>
  <section class="panel">
    <div class="eyebrow">${W(`${JEO.teams.length} random teams`,`${JEO.teams.length} equipos al azar`)}</div>
    ${teams ? `<div class="lvteams">${teams}</div>` : `<p class="muted">${W("When everyone is in, make the teams. Anyone who joins later goes to the smallest team.","Cuando estén todos, arma los equipos. Quien llegue tarde va al equipo más pequeño.")}</p>`}
    <div class="row" style="margin-top:12px;flex-wrap:wrap">
      <button class="btn ${JEO.dealt ? "ghost" : "primary"}" ${ps.length ? "" : "disabled"} onclick="LIVE_deal()">🎲 ${JEO.dealt ? W("Shuffle again","Mezclar otra vez") : W("Make random teams","Armar equipos al azar")}</button>
      ${JEO.dealt ? `<button class="btn primary" onclick="JEO.stage='topics';viewGameShow()">${W("Pick the categories","Elegir categorías")} →</button>` : ""}</div>
  </section>`;
  hostPublish();
}
window.LIVE_deal = () => { hostDeal(); sfx && sfx("tap"); lobbyView(); };
window.LIVE_back = () => { hostClose(); JEO.stage = "setup"; viewGameShow(); };
window.LIVE_retry = () => { hostClose(); hostOpen().then(lobbyView); lobbyView(); };
window.lobbyView = lobbyView;

/* ---- decorate the board and clue screens with avatars */
function hostDecorate(){
  if (!dev() || !JEO) return;
  const es = S.lang === "es";
  if (JEO.stage === "board") {
    const who = picker(), t = JEO.teams[JEO.control || 0], ctl = document.querySelector(".jeoctl .ctltext");
    if (ctl && t) ctl.innerHTML = `${who ? avTag(who, 64, "lvbig") : ""}<span><b>${esc(who ? pname(who) : t.name)}</b> ${who ? `<small>(${esc(t.name)})</small>` : ""}
      ${W("picks the next clue","elige la siguiente pista")}${who ? ` <small class="muted">· ${W("on their device","en su dispositivo")}</small>` : ""}</span>`;
    const rule = document.querySelector(".jeoctl .ctlrule");
    if (rule) rule.textContent = W("Answer right = you pick the next clue · Miss = the next team picks","Acierto = eliges la siguiente pista · Fallo = elige el siguiente equipo");
  }
  /* room code chip */
  const row = document.querySelector(".eprow");
  if (row && LIVE.room && !row.querySelector(".lvchip")) row.insertAdjacentHTML("beforeend", `<span class="chip lvchip">📱 ${LIVE.room} · ${Object.keys(LIVE.players).length}</span>`);
  /* team cards on the board: who's up */
  document.querySelectorAll(".jeoscores .jeoteam").forEach((el, i) => { const t = JEO.teams[i]; if (!t) return;
    el.querySelectorAll(".lvup").forEach(x => x.remove());
    const u = JEO.devUp === "any" ? null : upFor(t);
    el.insertAdjacentHTML("afterbegin", `<span class="lvup">${u ? avTag(u, 46) + `<small>${W("up","turno")}: <b>${esc(pname(u))}</b></small>` : `<small>${members(t).filter(online).length} ${W("players","jugadores")}</small>`}</span>`); });
}

/* ---- hooks into the existing game show */
const _setup = window.jeoSetup;
window.jeoSetup = function(){
  _setup();
  const row = [...document.querySelectorAll(".row")].find(r => /jeoBuzz|JEO\.buzz='board'/.test(r.innerHTML) || r.querySelector("[onclick*=\"JEO.buzz='board'\"]"));
  if (!row) return;
  row.insertAdjacentHTML("beforeend", `<button class="btn ${dev() ? "primary" : "ghost"}" onclick="JEO.buzz='devices';viewGameShow()">📱 ${W("Phones & laptops","Teléfonos y laptops")}</button>`);
  if (dev()) { row.querySelectorAll(".btn").forEach(b => { if (!/devices/.test(b.getAttribute("onclick") || "")) { b.classList.remove("primary"); b.classList.add("ghost"); } });
    const help = row.nextElementSibling; if (help) help.innerHTML = W("Students join on their own phones or laptops with a room code. The game makes random teams, shows whose turn it is with their avatar, and their device is the buzzer and answer pad. Whoever gets it right picks the next clue.","Los estudiantes se unen desde su teléfono o laptop con un código. El juego arma equipos al azar, muestra con su avatar a quién le toca, y su dispositivo es el timbre y las respuestas. Quien acierta elige la siguiente pista."); }
};
const _goNames = window.jeoGoNames;
window.jeoGoNames = function(){
  _goNames();
  if (!dev()) return;
  JEO.teams.forEach((t, i) => { t.name = W("Team ", "Equipo ") + (i + 1); t.size = 0; t.turns = []; t.turnsBy = {}; });
  JEO.whosUp = false; JEO.runnersSet = true; JEO.devUp = JEO.devUp || "up"; JEO.dealt = false;
  JEO.stage = "lobby"; hostOpen().then(() => { if (JEO && JEO.stage === "lobby") lobbyView(); }); lobbyView();
};
const _view = window.viewGameShow;
window.viewGameShow = function(){
  if (JEO_() && JEO.stage === "lobby") { if (!TEACHER_OK) return go("home"); dock(); return lobbyView(); }
  if (dev()) { JEO.whosUp = false; JEO.runnersSet = true; }
  _view();
  if (dev()) { hostDecorate(); hostPublish(); autoBack(); }
};
/* after a clue ends (right answer or out the window) the board comes back by itself */
const AUTO_BACK = 7;
function autoBack(){
  const C = JEO.cur; if (JEO.stage !== "clue" || !C || !C.revealed || C.counting) return;
  if (!C.autoAt && !C.autoOff) C.autoAt = Date.now() + AUTO_BACK * 1000;
  const why = document.querySelector(".jeowhy"); if (!why || why.querySelector(".lvauto")) return;
  why.insertAdjacentHTML("beforeend", `<div class="lvauto">${C.autoOff ? W("Staying on this clue.","Quedándose en esta pista.")
    : `${W("Back to the board in","Regreso al tablero en")} <b id="lvAutoN">${Math.max(0, Math.ceil((C.autoAt - Date.now()) / 1000))}</b>s
       <button class="btn ghost" style="padding:4px 10px;min-height:0" onclick="LIVE_stay()">${W("Stay here","Quedarse")}</button>`}</div>`);
  clearInterval(LIVE.autoT);
  if (C.autoOff) return;
  LIVE.autoT = setInterval(() => {
    if (!JEO || JEO.cur !== C || JEO.stage !== "clue" || C.autoOff) { clearInterval(LIVE.autoT); return; }
    const left = Math.ceil((C.autoAt - Date.now()) / 1000), n = document.getElementById("lvAutoN"); if (n) n.textContent = Math.max(0, left);
    if (left <= 0) { clearInterval(LIVE.autoT); jeoBackToBoard(); }
  }, 250);
}
window.LIVE_stay = () => { if (JEO && JEO.cur) { JEO.cur.autoOff = true; clearInterval(LIVE.autoT); const a = document.querySelector(".lvauto"); if (a) a.textContent = W("Staying on this clue.","Quedándose en esta pista."); } };
const _topics = window.jeoTopics;
window.jeoTopics = function(){ _topics(); if (!dev()) return;
  const b = document.querySelector(".eprow .btn"); if (b) b.setAttribute("onclick", "JEO.stage='lobby';viewGameShow()"); };
const _assign = window.jeoAssignSeats;
window.jeoAssignSeats = function(force){
  if (!dev()) return _assign(force);
  JEO.teams.forEach(t => { if (force || !t.upUid || !online(t.upUid)) t.upUid = null; upFor(t); });
};
const _badge = window.seatBadge;
window.seatBadge = function(t){ if (!dev()) return _badge(t); return ""; };
const _open = window.jeoOpen;
window.jeoOpen = function(ci, ri){ if (dev()) LIVE.seq++; return _open(ci, ri); };
const _steal = window.jeoOpenSteal;
window.jeoOpenSteal = function(){ if (dev()) { LIVE.seq++; if (JEO.cur) JEO.cur.buzzerUid = null; } return _steal(); };
const _buzz = window.jeoBuzz;
window.jeoBuzz = function(i){
  if (!dev()) return _buzz(i);
  const C = JEO.cur, t = JEO.teams[i];
  if (!C || C.buzzed !== null || C.revealed || C.phase === "read" || !t || t.lock) return;
  if (JEO.frozen === i) { LIVE.pendingBuzz = null; return _buzz(i); }
  const p = LIVE.pendingBuzz; LIVE.pendingBuzz = null;
  const uid = p && p.team === i ? p.uid : (upFor(t) || members(t).filter(online)[0] || null);
  C.buzzerUid = uid;
  if (uid) { t.turnsBy = t.turnsBy || {}; t.turnsBy[uid] = (t.turnsBy[uid] || 0) + 1; t.lastUp = uid; }
  if (navigator.vibrate) try { navigator.vibrate(0); } catch(e){}
  _buzz(i);
};
const _reveal = window.jeoReveal;
window.jeoReveal = function(){
  const C = JEO.cur, ok = C && C.picked === C.clue.a, by = C && C.buzzerUid;
  _reveal();
  if (dev() && ok && by) { JEO.pickerUid = by; hostDecorate(); hostPublish(); }
};
const _out = window.jeoOutTheWindow;
window.jeoOutTheWindow = function(noBuzz){ if (dev()) JEO.pickerUid = null; return _out(noBuzz); };
const _bar = window.jeoBuzzerBar;
window.jeoBuzzerBar = function(){
  if (!dev()) return _bar();
  const C = JEO.cur, locked = C && (C.buzzed !== null || C.revealed || C.phase === "read");
  return `<div class="buzzbar">${JEO.teams.map(t => { const isB = C && C.buzzed === t.i, out = t.lock || (locked && !isB);
    const u = isB ? C.buzzerUid : (JEO.devUp === "any" ? null : upFor(t));
    return `<button class="buzzer lvbuzzer ${isB ? "won" : ""} ${out ? "out" : ""}" ${out || locked ? "disabled" : ""} onclick="jeoBuzz(${t.i})">
      ${u ? avTag(u, 58) : `<span class="bznum">${t.i + 1}</span>`}
      <span class="bzname">${esc(t.name)}</span>${u ? `<span class="lvwho">${esc(pname(u))}</span>` : ""}
      <span class="bzscore">$${t.score}</span>${out ? `<span class="bzhint">${W("locked out","bloqueado")}</span>` : ""}</button>`; }).join("")}</div>`;
};
const _whos = window.jeoWhosUpCard;
window.jeoWhosUpCard = function(){
  if (!dev()) return _whos();
  const C = JEO.cur; if (!C || C.buzzed == null || !C.buzzerUid) return "";
  const t = JEO.teams[C.buzzed];
  return `<section class="panel whosup lvanswering">${avTag(C.buzzerUid, 120, "lvbig")}
    <div class="whosupbody"><div class="eyebrow">${C.revealed ? W("Answered for","Contestó por") : W("Answering for","Contesta por")} ${esc(t.name)}</div>
    <h2 class="whosupname">${esc(pname(C.buzzerUid))}</h2>
    <p class="muted" style="margin:6px 0 0">${C.revealed ? "" : W("Choosing on their device…","Eligiendo en su dispositivo…")}</p></div></section>`;
};
const _clock = window.jeoPaintClock;
window.jeoPaintClock = function(){ _clock(); if (dev()) hostClock(); };
const _quit = window.jeoQuit;
window.jeoQuit = function(){ const had = dev(); _quit(); if (had && !JEO_()) hostClose(); };
const _done = window.jeoDone;
window.jeoDone = function(){ _done(); if (dev()) hostPublish(); };

/* ================================================================ PLAYER (phone or laptop) */
window.viewShowBuzz = function(){
  dock(); window.scrollTo(0, 0);
  if (!LIVE.joined) return joinView();
  deviceView();
};
function joinView(){
  const code = LIVE.code || (new URLSearchParams(location.search).get("show") || "").toUpperCase();
  V().innerHTML = `
  <div class="eprow"><button class="btn ghost" style="padding:8px 12px;min-height:0" onclick="go('showprep')">← ${T_.back}</button></div>
  <section class="panel raised lvdev center">
    <div class="eyebrow" style="color:var(--gold)">📱 ${W("Smith's Challenge · live","El reto de Smith · en vivo")}</div>
    <h1 class="jeotitle" style="margin:6px 0 10px">${W("Join the game show","Únete al concurso")}</h1>
    <label for="lvCode">${W("Room code on the board","Código en el tablero")}</label>
    <input id="lvCode" maxlength="4" autocomplete="off" autocapitalize="characters" value="${esc(code)}" class="lvcodein" placeholder="ABCD">
    <label for="lvName" style="margin-top:10px">${W("Your name","Tu nombre")}</label>
    <input id="lvName" maxlength="24" value="${esc(S.name || "")}" placeholder="${W("First name","Nombre")}">
    <div style="margin:12px 0">${avTag("_me", 90)}</div>
    ${LIVE.err ? `<p style="color:var(--hot);font-weight:800">${esc(LIVE.err)}</p>` : ""}
    <button class="btn primary wide big" id="lvGo" onclick="LIVE_join()">${W("Join","Unirme")} →</button>
  </section>`;
  if (S.avatar && typeof composeAvatar === "function") composeAvatar(S.avatar).then(r => { if (!r) return; LIVE.heads._me = r.head; document.querySelectorAll('img[data-avu="_me"]').forEach(i => i.src = r.head); });
  const i = document.getElementById("lvCode"); if (i) { i.oninput = () => { i.value = i.value.toUpperCase().replace(/[^A-Z]/g, ""); }; if (!code) i.focus(); }
}
window.LIVE_join = async function(){
  const code = (document.getElementById("lvCode").value || "").toUpperCase().trim(), name = (document.getElementById("lvName").value || "").trim().slice(0, 24);
  LIVE.err = ""; LIVE.code = code;
  if (!/^[A-Z]{4}$/.test(code)) { LIVE.err = W("Type the 4-letter code from the board.","Escribe el código de 4 letras del tablero."); return joinView(); }
  if (!name) { LIVE.err = W("Type your name.","Escribe tu nombre."); return joinView(); }
  const b = document.getElementById("lvGo"); if (b) { b.disabled = true; b.textContent = W("Joining…","Uniéndote…"); }
  try {
    const uid = await T().auth(); LIVE.me = uid;
    const meta = await T().get(code + "/meta");
    if (!meta) { LIVE.err = W("No game with that code. Check the board.","No hay juego con ese código. Revisa el tablero."); return joinView(); }
    if (!S.name) { S.name = name; save(); }
    LIVE.room = code; LIVE.host = false; LIVE.myName = name;
    unsubAll();
    const mine = () => { T().set(`${code}/players/${uid}`, {name, av:S.avatar || null, at:Date.now()}).catch(e => console.warn("show join", e)); T().onLeave(`${code}/players/${uid}`); };
    mine();
    LIVE.subs.push(T().watch(`${code}/players`, v => { LIVE.players = v || {}; LIVE.names = LIVE.names || {}; Object.entries(LIVE.players).forEach(([u, p]) => LIVE.names[u] = p.name);
      if (LIVE.joined && !LIVE.players[uid] && LIVE.room === code) mine();   /* came back after a phone nap */ deviceRepaint(); }));
    LIVE.subs.push(T().watch(`${code}/teams`, v => { LIVE.teamOf = v || {}; deviceRepaint(); }));
    LIVE.subs.push(T().watch(`${code}/st`, v => { LIVE.st = v; deviceRepaint(); }));
    LIVE.subs.push(T().watch(`${code}/clk`, v => { LIVE.clk = v; paintDevClock(); }));
    LIVE.subs.push(T().watch(`${code}/meta`, v => { LIVE.meta = v; if (!v && LIVE.joined && LIVE.room === code) { LIVE.ended = true; deviceRepaint(); } }));
    LIVE.joined = true; LIVE.ended = false; LIVE.lastSent = {}; sfx && sfx("tap");
    deviceView();
  } catch(e){ console.error("show join", e); LIVE.err = W("Couldn't join: ","No se pudo unir: ") + ((e && (e.code || e.message)) || e); joinView(); }
};
window.LIVE_leave = function(){ if (LIVE.room && LIVE.me && !LIVE.host) T().remove(`${LIVE.room}/players/${LIVE.me}`).catch(() => {});
  unsubAll(); Object.assign(LIVE, {joined:false, room:null, st:null, clk:null, teamOf:{}, players:{}}); go("showprep"); };
let _rp = 0;
function deviceRepaint(){ if (TAB !== "showbuzz" || !LIVE.joined) return; cancelAnimationFrame(_rp); _rp = requestAnimationFrame(deviceView); }
function paintDevClock(){
  const el = document.getElementById("lvClock"), c = LIVE.clk, st = LIVE.st;
  if (!el || !c || !st || !st.clue || c.s !== st.seq) return;
  el.textContent = c.t; el.classList.toggle("hot", c.t <= 5);
}
function send(kind, v){ if (!LIVE.room || !LIVE.me) return; T().set(`${LIVE.room}/${kind}/${LIVE.me}`, v).catch(e => console.warn("show " + kind, e)); }
window.LIVE_buzz = function(){
  const st = LIVE.st; if (!st || !st.clue) return;
  send("buzz", {s:st.seq, at:Date.now()}); LIVE.lastSent.buzz = st.seq;
  if (navigator.vibrate) try { navigator.vibrate(60); } catch(e){}
  sfx && sfx("jeoBuzzIn"); deviceView();
};
window.LIVE_answer = function(i){ const st = LIVE.st; if (!st || !st.clue) return; send("ans", {s:st.seq, i}); LIVE.lastSent.ans = st.seq + ":" + i; deviceView(); };
window.LIVE_pick = function(ci, ri){ const st = LIVE.st; if (!st) return; send("pick", {s:st.seq, ci, ri}); LIVE.lastSent.pick = st.seq; sfx && sfx("tap"); deviceView(); };

function fillSt(st){
  if (!st) return st;
  st.teams = st.teams || []; st.teams.forEach((t, i) => { if (!t) st.teams[i] = {n:"", s:0}; else t.s = t.s || 0; });
  if (st.cats) st.cats.forEach(c => { c.v = c.v || []; });
  if (st.clue) { const c = st.clue; c.wr = c.wr || []; c.c = c.c || []; c.ce = c.ce || c.c; c.b = c.b == null ? -1 : c.b; c.pk = c.pk == null ? -1 : c.pk; c.a = c.a == null ? -1 : c.a; c.v = c.v || 0; }
  return st;
}
function deviceView(){
  if (TAB !== "showbuzz") return;
  const st = fillSt(LIVE.st), me = LIVE.me, es = S.lang === "es", my = LIVE.teamOf[me], team = st && st.teams && st.teams[my];
  const top = `<div class="eprow lvtop"><button class="btn ghost" style="padding:6px 10px;min-height:0" onclick="LIVE_leave()">${W("Leave","Salir")}</button>
    <span style="flex:1"></span>${avTag(me, 34, "", S.avatar)}<b>${esc(LIVE.myName || S.name || "")}</b>
    ${team ? `<span class="chip on">${esc(team.n)} · $${team.s}</span>` : ""}<span class="chip">📱 ${LIVE.room}</span></div>`;
  if (!LIVE.heads[me] && S.avatar) headFor(me, S.avatar);
  let body = "";
  if (LIVE.ended) body = `<section class="panel center"><h2>${W("The game has ended","El juego terminó")}</h2><p class="muted">${W("Thanks for playing!","¡Gracias por jugar!")}</p>
    <button class="btn primary" onclick="LIVE_leave()">${W("Done","Listo")}</button></section>`;
  else if (!st || st.stage === "lobby" || !st.dealt || my == null) {
    const mates = my != null ? Object.keys(LIVE.teamOf).filter(u => LIVE.teamOf[u] === my && LIVE.players[u]) : [];
    body = `<section class="panel center lvwait">${avTag(me, 120, "lvbig")}<h2>${W("You're in!","¡Estás dentro!")}</h2>
      ${my != null && team ? `<p class="lvteamname">${W("You're on","Estás en")} <b>${esc(team.n)}</b></p>
        <div class="lvroster" style="justify-content:center">${mates.map(u => `<span class="lvp">${avTag(u, 40)}<b>${esc(pname(u))}</b></span>`).join("")}</div>
        <p class="muted">${W("Coach Smith is picking the categories…","Coach Smith está eligiendo las categorías…")}</p>`
      : `<p class="muted">${W("Waiting for Coach Smith to make the teams…","Esperando a que Coach Smith arme los equipos…")}</p>`}</section>`;
  }
  else if (st.stage === "board") {
    const pickMe = st.picker === me && LIVE.lastSent.pick !== st.seq;
    body = pickMe ? `<section class="panel raised lvdev"><div class="eyebrow" style="color:var(--gold)">⭐ ${W("Your pick!","¡Tú eliges!")}</div>
        <h2 style="margin:4px 0 10px">${W("Choose the next clue","Elige la siguiente pista")}</h2>
        <div class="lvboard">${(st.cats || []).map((c, ci) => `<div class="lvcol"><div class="lvcat">${esc(es ? c.le || c.l : c.l)}</div>
          ${c.v.map((v, ri) => `<button class="lvcell" ${v ? "" : "disabled"} onclick="LIVE_pick(${ci},${ri})">${v ? "$" + v : ""}</button>`).join("")}</div>`).join("")}</div></section>`
      : `<section class="panel center lvwait">${st.picker ? avTag(st.picker, 96, "lvbig") : ""}
        <h2>${st.picker === me ? W("Opening your clue…","Abriendo tu pista…") : st.picker ? esc(pname(st.picker)) + " " + W("is picking the next clue","está eligiendo la siguiente pista") : W("Next clue coming up","Ya viene la siguiente pista")}</h2>
        ${team && team.up && team.up !== me ? `<p class="muted">${W("Up next for your team:","Turno de tu equipo:")} <b>${esc(pname(team.up))}</b></p>` : ""}
        ${team && team.up === me ? `<p class="lvyouup">🔔 ${W("You're up for your team! Get ready to buzz.","¡Te toca por tu equipo! Prepárate para tocar.")}</p>` : ""}
        ${st.any ? `<p class="lvyouup">🔔 ${W("Anyone can buzz. Be fast!","Cualquiera puede tocar. ¡Sé rápido!")}</p>` : ""}</section>`;
    body += scoresHTML(st, my);
  }
  else if (st.stage === "clue" && st.clue) {
    const c = st.clue, q = es ? c.qe || c.q : c.q, ch = es ? c.ce || c.c : c.c, t = st.teams[my] || {};
    const canBuzz = !c.rev && c.b < 0 && (c.ph === "buzz" || c.ph === "steal") && !t.lock && !t.fr && (st.any || t.up === me) && LIVE.lastSent.buzz !== st.seq;
    const iAnswer = c.by === me && c.ph === "answer" && !c.rev && !c.cnt;
    const opts = `<div class="lvopts">${ch.map((x, i) => { const cls = c.rev ? (i === c.a ? "right" : (i === c.pk || c.wr.indexOf(i) >= 0 ? "wrong" : "")) : (c.wr.indexOf(i) >= 0 ? "wrong" : (c.pk === i && c.cnt ? "sel" : ""));
      return `<button class="jeoopt lvopt ${cls}" ${iAnswer && c.wr.indexOf(i) < 0 && LIVE.lastSent.ans !== st.seq + ":" + i ? "" : "disabled"} onclick="LIVE_answer(${i})"><span class="jeoletter">${"ABCD"[i]}</span>${esc(x)}</button>`; }).join("")}</div>`;
    let action = "";
    if (c.rev) { const ok = c.pk === c.a && !c.dead, mine = c.by === me;
      action = `<div class="lvresult ${ok ? "ok" : "no"}">${c.dead ? W("Out the window — nobody got it","Por la ventana — nadie la acertó") : ok ? (mine ? "✅ " + W("You got it! You pick the next clue.","¡Correcto! Tú eliges la siguiente pista.") : "✅ " + esc(pname(c.by)) + " " + W("got it","acertó")) : "❌ " + W("Not quite","Incorrecto")}</div>
        ${(es ? c.whye : c.why) ? `<p class="muted" style="margin-top:6px">${esc(es ? c.whye || c.why : c.why)}</p>` : ""}`; }
    else if (c.ph === "read") action = `<div class="lvstatus">👀 ${W("Read it… buzzers open soon","Léela… pronto se abren los timbres")}</div>`;
    else if (canBuzz) action = `<button class="lvbuzz" onclick="LIVE_buzz()" ontouchstart="">${W("BUZZ","¡TIMBRE!")}</button>`;
    else if (c.b < 0 && LIVE.lastSent.buzz === st.seq) action = `<div class="lvstatus">🔔 ${W("Buzzed! Waiting…","¡Tocaste! Esperando…")}</div>`;
    else if (c.b < 0 && (t.lock || t.fr)) action = `<div class="lvstatus">🔒 ${t.fr ? W("Your team is frozen this clue","Tu equipo está congelado") : W("Your team is locked out","Tu equipo está bloqueado")}</div>`;
    else if (c.b < 0 && !st.any && t.up && t.up !== me) action = `<div class="lvstatus">${avTag(t.up, 40)} ${esc(pname(t.up))} ${W("is up for your team","tiene el turno de tu equipo")}</div>`;
    else if (iAnswer) action = `<div class="lvstatus hot">⏱ ${W("Your answer! Tap it below.","¡Tu respuesta! Tócala abajo.")}</div>`;
    else if (c.by) action = `<div class="lvstatus">${avTag(c.by, 40)} ${esc(pname(c.by))} ${c.cnt ? W("locked in an answer…","eligió una respuesta…") : W("is answering","está contestando")} <small>(${esc((st.teams[c.b] || {}).n || "")})</small></div>`;
    body = `<section class="panel raised lvdev"><div class="lvcluehead"><span class="chip">${esc(c.cat)}</span><span class="chip warn">$${c.v}</span>${c.sp ? `<span class="chip on">★</span>` : ""}
        <span style="flex:1"></span>${!c.rev ? `<span id="lvClock" class="lvclock">${LIVE.clk && LIVE.clk.s === st.seq ? LIVE.clk.t : ""}</span>` : ""}</div>
      <p class="lvq">${esc(q)}</p>${iAnswer ? "" : action}${opts}${iAnswer ? action : ""}</section>` + scoresHTML(st, my);
  }
  else if (st.stage === "final") body = `<section class="panel center lvwait"><h2>🏁 ${W("Final round!","¡Ronda final!")}</h2><p class="muted">${W("Watch the board.","Mira el tablero.")}</p></section>` + scoresHTML(st, my);
  else if (st.stage === "done") body = `<section class="panel center lvwait"><h2>🏆 ${W("Game over!","¡Fin del juego!")}</h2></section>` + scoresHTML(st, my);
  V().innerHTML = top + body;
}
function scoresHTML(st, my){
  const lead = Math.max(...st.teams.map(t => t.s));
  return `<div class="lvscores">${st.teams.map((t, i) => `<div class="lvsc ${i === my ? "mine" : ""} ${t.s === lead && lead > 0 ? "lead" : ""}"><b>${esc(t.n)}</b><span>$${t.s}</span></div>`).join("")}</div>`;
}

/* ---------------------------------------------------------------- join entry points */
const _prep = window.viewShowPrep;
window.viewShowPrep = function(){
  _prep();
  const v = V(); if (!v) return;
  v.insertAdjacentHTML("afterbegin", `<section class="panel raised lvjoincard">
    <div><div class="eyebrow" style="color:var(--gold)">📱 ${W("Live game show","Concurso en vivo")}</div>
    <h2 style="margin:4px 0">${W("Playing Smith's Challenge in class?","¿Juegan El reto de Smith en clase?")}</h2>
    <p class="muted" style="margin:0">${W("Join with the code on the board. Your phone or laptop becomes your buzzer.","Únete con el código del tablero. Tu teléfono o laptop será tu timbre.")}</p></div>
    <button class="btn primary big" onclick="go('showbuzz')">📱 ${W("Join","Unirme")}</button></section>`);
};
/* ?show=ABCD opens the join screen with the code filled in */
const qs = new URLSearchParams(location.search).get("show");
if (qs) { LIVE.code = qs.toUpperCase().slice(0, 4); setTimeout(() => { try { if (typeof hideTitle === "function") hideTitle(); } catch(e){} go("showbuzz"); }, 400); }
})();
