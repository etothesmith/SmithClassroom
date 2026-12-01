/* =============================================================================
   SMITHTOPIA — Policy Pros: AP Macroeconomics Unit 5 (town/unit5.js)
   Map tile 🏛️ Policy Office (Study zone) opens policy_pros.html in a full-screen
   overlay. The game is a seven-section career (Treasury Analyst → Chief
   Economist), one section per sitting, modeled on Money Moves:
   offer → training → shift (14 right) → review → promotion.

   • Progress lives in the town save (town().u5) so it follows the student.
   • Rewards: each section pays Smithbucks here (once) and coins + XP in the
     hub through world.outbox; the final exam adds a Trophy Hall certificate.
   • AP Econ students get a pop-up (once a day until they finish) and a banner.
     Teacher control (Learning tab): who sees the pop-up, and class progress.
   ========================================================================== */
(function(){
"use strict";
const T = window.TOWN, W = window.WORLD2; if (!T || !T.CIV || !W) return;
const {EXT} = T, V = T.CIV;
const {E, W2, SESS, CLS, day} = V;
const DESKS = [["c1","🏛️","Treasury Analyst"],["c2","📉","Fed Economist"],["c3","💵","Money Desk Manager"],["c4","🧾","Budget Analyst"],
               ["c5","📈","Bond Market Trader"],["c6","🚀","Growth Commissioner"],["final","🎓","Chief Economist (exam)"]];

const u5 = () => T.town().u5 || null;
/* a section being redone for a higher score still counts (its best score is kept) */
const doneDesk = (s, id) => !!s && (id === "final" ? !!s.fin && (s.fin.st === "done" || !!s.fin.prev) : !!(s.ch && s.ch[id] && (s.ch[id].st === "done" || s.ch[id].best)));
const deskAcc = (s, id) => { const c = s.ch[id]; return c.st === "done" ? c.acc : (c.best || {}).acc; };
const nDone = s => DESKS.filter(([id]) => doneDesk(s, id)).length;
const nextDesk = s => DESKS.find(([id]) => !doneDesk(s, id)) || null;
const finished = () => doneDesk(u5(), "final");
const stageOf = s => { const nx = nextDesk(s); if (!nx) return "done"; const c = nx[0] === "final" ? s && s.fin : s && s.ch && s.ch[nx[0]]; return (c && c.st) || "offer"; };

/* who is an AP Macro student: their chosen courses, or the class name */
function isAP(){
  const mode = (CLS() || {}).u5Pop || "auto";
  if (mode === "off") return false; if (mode === "all") return true;
  const mine = (typeof S !== "undefined" && S && S.myCourses) || [];
  return mine.includes("ap-econ") || /macro|ap\s*econ/i.test((CLS() || {}).name || "");
}

/* ---------------------------------------------------------------- bridge used by policy_pros.html */
let saveT = null;
window.U5BRIDGE = {
  load(){ const s = u5(); return s ? JSON.parse(JSON.stringify(s)) : null; },
  save(st){ if (!SESS()) return; T.town().u5 = st; clearTimeout(saveT); saveT = setTimeout(() => T.persist(), 600); },
  name(){ return (SESS() && SESS().name) || ""; },
  pay(key, n, label){ if (!SESS()) return; T.once("u5pay:" + key, () => { T.coins(n | 0); T.toast(`🏛️ ${label}: +💵${n | 0} Smithbucks`); }); T.persist(); },
  close(){ u5Close(); }
};

/* ---------------------------------------------------------------- overlay */
window.u5Open = function(sec){
  u5Close(true); closePop();
  const box = document.createElement("div"); box.id = "u5Overlay";
  box.innerHTML = `<iframe src="policy_pros.html${sec ? "?open=" + encodeURIComponent(sec) : ""}" title="Policy Pros: AP Macro Unit 5"></iframe>`;
  document.body.appendChild(box); document.body.classList.add("u5open");
  const fr = box.querySelector("iframe"); fr.addEventListener("load", () => { try { fr.focus(); } catch(e){} });
};
window.u5Close = function(silent){
  const box = document.getElementById("u5Overlay"); if (!box) return;
  clearTimeout(saveT); try { T.persist(); } catch(e){}
  box.remove(); document.body.classList.remove("u5open");
  if (!silent) { try { T.paintSub(); } catch(e){} }
};
document.addEventListener("keydown", e => { if (e.key === "Escape" && document.getElementById("u5Overlay")) u5Close(); });

/* ---------------------------------------------------------------- the pop-up for AP students */
function closePop(){ const p = document.getElementById("u5Pop"); if (p) p.remove(); }
window.u5PopClose = function(){ const t = T.town(); t.u5pop = day(); T.persist(); closePop(); };
function pop(){
  if (!SESS() || !isAP() || finished() || document.getElementById("u5Pop") || document.getElementById("u5Overlay")) return;
  if (T.town().u5pop === day()) return;
  const card = document.getElementById("certAsk");   // the job reminder (or another card) goes first
  if (window._jobPopPending || (card && !card.classList.contains("hidden")) || document.getElementById("gamesPop")) { setTimeout(pop, 2000); return; }
  const s = u5(), n = nDone(s), nx = nextDesk(s), started = n > 0 || (s && Object.keys(s.ch || {}).length);
  T.town().u5pop = day(); T.persist();   /* shown today: once a day is enough */
  const el = document.createElement("div"); el.id = "u5Pop"; el.className = "u5pop";
  el.innerHTML = `<div class="u5card" role="dialog" aria-modal="true" aria-labelledby="u5h">
    <div class="u5top">📈 AP Macroeconomics</div>
    <h2 id="u5h">${started ? `Keep going: Section ${n + 1} of 7` : "New assignment: Unit 5 Policy Pros"}</h2>
    <p>${started ? `You've finished <b>${n}</b> of 7 sections. Next up: <b>${E(nx ? nx[2] : "")}</b>.` : "Work your way up the Smithtopia Policy Office, from Treasury Analyst to Chief Economist, while you learn Unit 5."}</p>
    <ol class="u5steps">
      <li><b>Do one section at a time.</b> Each one takes about 15–20 minutes and saves automatically.</li>
      <li><b>Read the training</b>, then answer the check-yourself question.</li>
      <li><b>Work your shift:</b> get 14 right. Miss an idea twice and you'll get a quick re-teach.</li>
      <li><b>Pass the review</b> to get promoted: Smithbucks, coins, XP, and a section code.</li>
      <li>After Section 6, pass the <b>Chief Economist exam</b> (16 of 20) for a Trophy Hall certificate.</li>
    </ol>
    <p class="u5find">Find it any time: <b>Map → Study → 🏛️ Policy Office</b>.</p>
    <div class="u5btns"><button class="btn primary" onclick="u5Open()">${started ? "▶ Continue" : "▶ Start Section 1"}</button><button class="btn ghost" onclick="u5PopClose()">Later</button></div></div>`;
  document.body.appendChild(el);
}
EXT.onSession.push(() => setTimeout(pop, 1800));

/* banner on the Town page (and the jump from the hub's assignment card) */
EXT.banner.push(() => {
  try { if (localStorage.getItem("u5.go")) { localStorage.removeItem("u5.go"); setTimeout(() => { try { w2Go("policy"); u5Open(); } catch(e){} }, 300); } } catch(e){}
  if (!SESS() || !isAP() || finished()) return "";
  const s = u5(), n = nDone(s), nx = nextDesk(s);
  return `<section class="panel jban u5ban"><b>📈 AP Macro Unit 5 · Policy Pros: ${n}/7 sections done${nx ? ` · next: ${E(nx[2])}` : ""}</b><button class="btn primary" onclick="u5Open()">${n ? "Continue" : "Start"}</button></section>`;
});

/* ---------------------------------------------------------------- the map place */
W.MORE.places.push({k:"policy", e:"🏛️", l:["Policy Office","Oficina de Políticas"], d:["AP Macro Unit 5: Policy Pros","AP Macro Unidad 5: Policy Pros"]});
(EXT.mapBadge = EXT.mapBadge || []).push(k => { if (k !== "policy" || !SESS()) return ""; const n = nDone(u5());
  return n >= 7 ? `<i class="khire u5b">🎓</i>` : isAP() ? `<i class="khire u5b">${n ? `${n}/7` : "NEW"}</i>` : ""; });
W.MORE.views.policy = (el, back) => {
  const s = u5(), n = nDone(s), nx = nextDesk(s);
  const st = {offer:"Job offer", train:"Training", shift:"On shift", review:"Performance review", promo:"Promotion"}[stageOf(s)] || "";
  el.innerHTML = `${back}<section class="panel raised ehead"><span class="tie big">🏛️</span><div><div class="eyebrow">🏛️ Policy Office</div><h2>Policy Pros: AP Macro Unit 5</h2>
    <p class="muted" style="margin:0">Long-run consequences of stabilization policies. Seven sections, one at a time.</p></div></section>
    <section class="panel"><div class="u5prog">${DESKS.map(([id, e, l], i) => { const d = doneDesk(s, id), cur = nx && nx[0] === id;
      return `<div class="u5row ${d ? "d" : cur ? "c" : ""}"><span>${d ? "✅" : cur ? e : "🔒"}</span><b>${i + 1}. ${E(l)}</b>${d ? `<small>${id === "final" ? `${s.fin.st === "done" ? s.fin.score : (s.fin.prev || {}).score}/20` : `${deskAcc(s, id)}%`}</small>` : cur && st && st !== "Job offer" ? `<small>▶ ${E(st)}</small>` : ""}</div>`; }).join("")}</div>
      <p style="margin:12px 0 0"><button class="btn primary" onclick="u5Open()">${n >= 7 ? "📖 Review notes and certificate" : n ? `▶ Continue Section ${n + 1}` : "▶ Start Section 1"}</button></p>
      <p class="muted" style="font-size:13px;margin:8px 0 0">Each section pays 💵15 Smithbucks the first time you finish it. The Chief Economist exam pays 💵40 and a Trophy Hall certificate.</p></section>`;
};

/* ---------------------------------------------------------------- teacher */
EXT.pubExtra.push(() => { const s = u5(); if (!s) return {}; const nx = nextDesk(s);
  const accs = DESKS.slice(0, 6).filter(([id]) => doneDesk(s, id)).map(([id]) => deskAcc(s, id)).filter(a => a != null);
  return {u5:{n:nDone(s), next:nx ? nx[0] : "", st:stageOf(s), acc:accs.length ? Math.round(accs.reduce((a, b) => a + b, 0) / accs.length) : null,
    fin:s.fin && s.fin.st === "done" ? s.fin.score : s.fin && s.fin.prev ? s.fin.prev.score : null, tries:(s.fin && s.fin.tries) | 0, rv:s.rvh && s.rvh.n ? {n:s.rvh.n, best:s.rvh.best | 0} : null}}; });
EXT.adminPanels.push({tab:"learning",
  html: c => `<section class="panel tadm"><div class="eyebrow">📈 ${W2("AP Macro Unit 5: Policy Pros","AP Macro Unidad 5: Policy Pros")}</div>
    <label class="cform">${W2("Show the Unit 5 pop-up and banner to","Mostrar el aviso de la Unidad 5 a")}
      <select onchange="townSet('u5Pop', this.value)">${[["auto", W2("AP Macro students (automatic)","Estudiantes de AP Macro (automático)")], ["all", W2("Everyone in this class","Todos en esta clase")], ["off", W2("Nobody (hide it)","Nadie (ocultar)")]]
        .map(([v, l]) => `<option value="${v}" ${(c.u5Pop || "auto") === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
    <div id="u5T" class="muted" style="font-size:13px">${W2("Loading…","Cargando…")}</div></section>`,
  after: async c => { const box = document.getElementById("u5T"); if (!box) return;
    try { const pubs = (await T.net.store.list(`classes/${c.id}/pub`)).filter(p => p.u5 && (p.u5.n || p.u5.st !== "offer"));
      if (!pubs.length) { box.textContent = W2("No one has started yet. The game is on the Map → Study → 🏛️ Policy Office.", "Nadie ha empezado aún. El juego está en Mapa → Estudio → 🏛️ Oficina de Políticas."); return; }
      pubs.sort((a, b) => (b.u5.n - a.u5.n) || String(a.name).localeCompare(String(b.name)));
      const lbl = {offer:"offer", train:"training", shift:"on shift", review:"review", promo:"promotion", exam:"exam", study:"studying", done:"done"};
      box.innerHTML = `<table class="u5tab"><tr><th>${W2("Student","Estudiante")}</th><th>${W2("Sections","Secciones")}</th><th>${W2("Now","Ahora")}</th><th>${W2("Avg accuracy","Precisión")}</th><th>${W2("Exam","Examen")}</th><th title="${W2("Review Center quizzes taken · best score","Cuestionarios de repaso · mejor puntaje")}">${W2("Review","Repaso")}</th></tr>
        ${pubs.map(p => `<tr><td>${E(p.name)}</td><td><b>${p.u5.n}/7</b></td><td>${p.u5.next ? `${E(DESKS.find(d => d[0] === p.u5.next)[2].split(" (")[0])} · ${lbl[p.u5.st] || ""}` : "🎓"}</td><td>${p.u5.acc != null ? p.u5.acc + "%" : "—"}</td><td>${p.u5.fin != null ? `${p.u5.fin}/20` : p.u5.tries ? `${p.u5.tries} ${W2("tries","intentos")}` : "—"}</td><td>${p.u5.rv ? `${p.u5.rv.n}× · ${W2("best","mejor")} ${p.u5.rv.best}/10` : "—"}</td></tr>`).join("")}</table>`;
    } catch(e){ box.textContent = ""; } }});

/* the Unit 5 pop-up is still due today (other pop-ups wait for it) */
const due = () => !!SESS() && isAP() && !finished() && T.town().u5pop !== day();
window.U5TOWN = {isAP, pop, due, nDone:() => nDone(u5()), DESKS};
})();
