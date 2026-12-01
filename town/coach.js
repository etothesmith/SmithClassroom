/* =============================================================================
   SMITHTOPIA — Coach mode (town/coach.js)
   The teacher walks the Town as Coach Smith (his own sprite, a crown and a gold
   name tag), with none of the student work: no to-dos, jobs, bills or saves.

   What Coach Smith can do
   • Walk into every house (no knocking) and leave his stamp; see what's inside.
   • Tap a student: teleport them, spotlight them, give them a crate or
     Smithbucks, mute or unmute them, or walk into their house.
   • ⚡ Powers tab: a megaphone across every screen, chaos on the plaza
     (earthquake, disco, lights out, tiny or giant town, upside down, chicken
     stampede, "come here!"), money rain, a pop quiz for everyone online,
     weather on demand (even snow in Orlando), market boom or crash, crate
     drop, freeze the Town, chat on/off.
   Every effect is a field on the class doc (chaos / poke / spot) with an id and
   an end time; each student's screen plays it once. Nothing changes a
   student's saved work except the gifts it names.
   ========================================================================== */
(function(){
"use strict";
const T = window.TOWN; if (!T || !T.CIV) return;
const {EXT} = T, V = T.CIV, {E, W2} = V;
const L = a => S.lang === "es" ? a[1] : a[0];
const now = () => Date.now();
const coach = () => T.coach;
const stu = () => T.session;                      /* a student session (null in Coach mode) */
const cls = () => T.cls || {};
const setCls = patch => T.net.setClass(coach().cid, patch).catch(e => T.toast(e.message || String(e)));
const id = () => now().toString(36) + Math.random().toString(36).slice(2, 5);

/* ---------------------------------------------------------------- the effects */
const CHAOS = {
  quake:  {e:"🌋", l:["Earthquake","Terremoto"], d:["Shakes every screen and scatters everyone across the plaza.","Sacude todas las pantallas y dispersa a todos."], secs:4},
  disco:  {e:"🪩", l:["Disco party","Fiesta disco"], d:["Lights, colors and everybody dances.","Luces, colores y todos bailan."], secs:30},
  dark:   {e:"🔦", l:["Lights out","Apagón"], d:["The plaza goes dark. Everyone has a flashlight.","La plaza se oscurece. Todos tienen linterna."], secs:40},
  tiny:   {e:"🐜", l:["Tiny town","Pueblo diminuto"], d:["Everyone shrinks.","Todos se encogen."], secs:40},
  giant:  {e:"🦖", l:["Giants","Gigantes"], d:["Everyone grows huge.","Todos se vuelven gigantes."], secs:40},
  flip:   {e:"🙃", l:["Upside down","De cabeza"], d:["The plaza flips over.","La plaza se voltea."], secs:20},
  chicken:{e:"🐔", l:["Chicken stampede","Estampida de gallinas"], d:["Chickens run wild across the plaza.","Gallinas corriendo por toda la plaza."], secs:30},
  summon: {e:"🧲", l:["Come here!","¡Vengan aquí!"], d:["Everyone on the plaza walks to Coach Smith.","Todos en la plaza caminan hacia Coach Smith."], secs:8},
  rain:   {e:"💸", l:["Money rain","Lluvia de dinero"], d:["Smithbucks fall from the sky: everyone online gets some.","Caen Smithbucks del cielo: todos los conectados reciben."], secs:12},
  quiz:   {e:"⚡", l:["Pop quiz!","¡Examen sorpresa!"], d:["Everyone online gets one question. Right answer: +2 Smithbucks.","Todos reciben una pregunta. Correcta: +2 Smithbucks."], secs:45}
};
const WEATHER = {sunny:["☀️","Sunny","Soleado"], rain:["🌧️","Rain","Lluvia"], storm:["⛈️","Thunderstorm","Tormenta"], snow:["❄️","Snow in Orlando","Nieve en Orlando"]};

let FX = {};                                       /* active effects on this screen: name -> end time */
const on = k => !!(FX[k] && FX[k] > now());
const fxState = () => { const pl = T.plaza; if (!pl) return; pl.fx = {scale:on("tiny") ? 0.55 : on("giant") ? 1.7 : 1}; };
setInterval(fxState, 500);

/* megaphone banner, any screen */
function megaphone(text, secs){
  let el = document.getElementById("coachMega"); if (!el) { el = document.createElement("div"); el.id = "coachMega"; document.body.appendChild(el); }
  el.innerHTML = `<img src="assets/smith_point.png" alt=""><div><small>📣 ${W2("Coach Smith says","Coach Smith dice")}</small><b>${E(text)}</b></div><button aria-label="close" onclick="this.parentNode.remove()">✕</button>`;
  el.className = "show"; clearTimeout(el._t); el._t = setTimeout(() => el.remove(), (secs || 14) * 1000);
}
function shake(){ document.body.classList.remove("tquake"); void document.body.offsetWidth; document.body.classList.add("tquake"); setTimeout(() => document.body.classList.remove("tquake"), 2600); }
function coinsFall(secs){
  const box = document.createElement("div"); box.className = "tcoinrain"; box.setAttribute("aria-hidden", "true");
  box.innerHTML = Array.from({length:40}, (_, i) => `<i style="left:${Math.random() * 100}%;animation-delay:${(Math.random() * secs * .6).toFixed(2)}s;animation-duration:${(2 + Math.random() * 2).toFixed(2)}s">${i % 3 ? "💵" : "🪙"}</i>`).join("");
  document.body.appendChild(box); setTimeout(() => box.remove(), secs * 1000 + 3000);
}
function walkMe(x, y){ const pl = T.plaza; if (!pl) return; pl.me.tx = Math.max(260, Math.min(935, x)); pl.me.ty = Math.max(235, Math.min(528, y)); pl.send && pl.send(); }

/* every client (students and Coach) plays each effect once, while it's live */
EXT.chaos.push((was, c) => {
  if (!c) return;
  const x = c.chaos;
  if (x && x.id && x.until > now() && !(was && was.chaos && was.chaos.id === x.id) && !played(x.id)) {
    const k = x.k, end = x.until; FX[k] = end;
    if (k === "mega") megaphone(x.text || "", Math.round((end - now()) / 1000));
    else if (k === "quake") { shake(); if (stu()) walkMe(280 + Math.random() * 640, 240 + Math.random() * 280); }
    else if (k === "summon") { if (stu()) walkMe((x.x || 600) + (Math.random() * 120 - 60), (x.y || 420) + (Math.random() * 60 - 30)); }
    else if (k === "disco") { const pl = T.plaza; if (pl && stu()) { pl.myEmote = "dance"; pl.myEmoteAt = now(); pl.send && pl.send({emote:"dance", emoteAt:now()}); } }
    else if (k === "rain") { coinsFall(12); if (stu()) T.once("chaos:" + x.id, () => { T.coins(Math.max(1, Math.min(10, x.n | 0))); T.persist();
        T.toast(W2(`💸 Money rain! Coach Smith dropped ${x.n} Smithbucks on you.`, `💸 ¡Lluvia de dinero! Coach Smith te dio ${x.n} Smithbucks.`)); }); }
    else if (k === "quiz") { if (stu() && window.WORLD2 && WORLD2.ask && !document.querySelector("#certAsk:not(.hidden)")) T.once("chaos:" + x.id, () =>
        WORLD2.ask({e:"⚡", title:W2("Coach Smith's pop quiz!","¡Examen sorpresa de Coach Smith!"), sub:W2("Right answer: +2 Smithbucks","Respuesta correcta: +2 Smithbucks"), timer:30, subj:"any"},
          ok => { if (ok) { T.coins(2); T.persist(); T.toast(W2("⚡ Correct! +2 Smithbucks from Coach Smith.","⚡ ¡Correcto! +2 Smithbucks de Coach Smith.")); } })); }
    else if (k === "wx") FX.wx = end, FX.wxKind = x.wx;
  }
  /* things aimed at one student */
  const p = c.poke, me = stu();
  if (p && p.id && me && p.to === me.sid && p.until > now() && !played(p.id)) {
    if (p.k === "tele") { walkMe(p.x, p.y); const pl = T.plaza; if (pl) { pl.me.x = pl.me.tx; pl.me.y = pl.me.ty; } T.toast(W2("✨ Coach Smith teleported you!","✨ ¡Coach Smith te teletransportó!")); }
    if (p.k === "bonus") T.once("poke:" + p.id, () => { T.coins(Math.max(1, Math.min(25, p.n | 0))); T.persist(); T.toast(W2(`🎁 Coach Smith gave you ${p.n} Smithbucks!`, `🎁 ¡Coach Smith te dio ${p.n} Smithbucks!`)); });
    if (p.k === "boo") { shake(); T.toast(W2("👻 BOO! Coach Smith is watching…","👻 ¡BU! Coach Smith te está viendo…")); }
  }
  if (c.chaos === null && was && was.chaos) FX = {};
});
const PLAYED = new Set(); const played = k => { if (PLAYED.has(k)) return true; PLAYED.add(k); return false; };

/* weather on demand: the plaza's own weather follows the Coach while it lasts */
if (window.TODAY && TODAY.weather) { const base = TODAY.weather; TODAY.weather = () => on("wx") ? FX.wxKind : base(); }

/* drawing on the plaza */
const CHICKENS = Array.from({length:9}, (_, i) => ({x:-60 - i * 90, y:250 + (i * 37) % 260, v:120 + (i * 29) % 90}));
const SNOW = Array.from({length:120}, (_, i) => ({x:(i * 83) % 960, y:(i * 47) % 540, s:1.5 + (i % 4)}));
EXT.plazaFront.push(cx => {
  const t = performance.now();
  if (on("wx") && FX.wxKind === "snow") { cx.fillStyle = "rgba(230,240,255,.25)"; cx.fillRect(0, 0, 960, 540); cx.fillStyle = "#fff";
    SNOW.forEach(f => { const y = (f.y + t * 0.04 * f.s) % 560 - 10, x = (f.x + Math.sin(t / 900 + f.y) * 20) % 960; cx.beginPath(); cx.arc(x, y, f.s, 0, Math.PI * 2); cx.fill(); }); }
  if (on("chicken")) { cx.font = "34px sans-serif"; cx.textAlign = "center";
    CHICKENS.forEach((c, i) => { const span = 1200, x = ((c.x + t / 1000 * c.v) % span + span) % span - 120; cx.fillText(i % 4 ? "🐔" : "🐓", x, c.y + Math.sin(t / 120 + i) * 6); }); }
  if (on("disco")) { const hue = (t / 6) % 360; cx.fillStyle = `hsla(${hue},90%,55%,.22)`; cx.fillRect(0, 0, 960, 540);
    for (let i = 0; i < 6; i++) { const a = t / 700 + i; cx.fillStyle = `hsla(${(hue + i * 60) % 360},95%,60%,.35)`; cx.beginPath(); cx.moveTo(480, 0); cx.lineTo(480 + Math.cos(a) * 900, 540); cx.lineTo(480 + Math.cos(a + .18) * 900, 540); cx.fill(); }
    cx.font = "54px sans-serif"; cx.textAlign = "center"; cx.fillText("🪩", 480, 70); }
  if (on("dark")) { const pl = T.plaza; if (pl) { cx.save(); cx.fillStyle = "rgba(4,6,20,.93)";
      cx.beginPath(); cx.rect(0, 0, 960, 540);
      const spots = [pl.me].concat(Object.values(pl.others)); spots.forEach(o => { cx.moveTo(o.x + 70, o.y - 50); cx.arc(o.x, o.y - 50, 70, 0, Math.PI * 2, true); });
      cx.fill("evenodd"); cx.restore(); } }
});
/* upside down: flip the canvas itself */
setInterval(() => { const cv = document.getElementById("plz"); if (cv) cv.classList.toggle("tflip", on("flip")); }, 400);
/* a spotlighted student gets a star in their name tag */
EXT.nameTag.push(sid => { const s = cls().spot; return s && s.sid === sid && s.until > now() ? "🌟" : ""; });

/* ---------------------------------------------------------------- Coach's controls */
window.coachDo = function(k, a){
  if (!coach()) return; const c = cls(), t = now();
  if (CHAOS[k]) { const x = CHAOS[k], pl = T.plaza;
    return setCls({chaos:{id:id(), k, at:t, until:t + x.secs * 1000, ...(k === "summon" && pl ? {x:Math.round(pl.me.x), y:Math.round(pl.me.y)} : {}), ...(k === "rain" ? {n:Math.max(1, Math.min(10, +a || 3))} : {})}}); }
  if (k === "mega") { const box = document.getElementById("cMega"), text = String(a != null ? a : box ? box.value : "").trim().slice(0, 140); if (!text) return;
    if (box) box.value = ""; return setCls({chaos:{id:id(), k:"mega", text, at:t, until:t + 15000}}); }
  if (k === "wx") return setCls({chaos:{id:id(), k:"wx", wx:a, at:t, until:t + 10 * 60e3}});
  if (k === "stop") { FX = {}; return setCls({chaos:null}); }
  if (k === "freeze") return setCls({frozen:!c.frozen});
  if (k === "chat") return setCls({chatOn:c.chatOn === false});
  if (k === "crates") return setCls({gift:{id:id(), to:"all", crates:1}});
  if (k === "stim") return setCls({stimulus:{id:id(), coins:Math.max(1, Math.min(25, +a || 5))}});
  if (k === "boom" || k === "recession" || k === "normal") return setCls({econ:{...(c.econ || {}), mood:k === "normal" ? null : k, moodAt:t}});
};
window.coachPoke = function(sid, k, n){
  if (!coach()) return; const t = now(), pl = T.plaza;
  if (k === "tele") return setCls({poke:{id:id(), k, to:sid, x:pl ? Math.round(pl.me.x + 40) : 480, y:pl ? Math.round(pl.me.y + 10) : 380, until:t + 20000}}).then(() => T.toast(W2("✨ Teleported next to you.","✨ Teletransportado a tu lado.")));
  if (k === "bonus") return setCls({poke:{id:id(), k, to:sid, n:n || 5, until:t + 10 * 60e3}}).then(() => T.toast(W2(`🎁 Sent ${n || 5} Smithbucks.`, `🎁 Enviados ${n || 5} Smithbucks.`)));
  if (k === "boo") return setCls({poke:{id:id(), k, to:sid, until:t + 20000}});
  if (k === "crate") return setCls({gift:{id:id(), to:sid, crates:1}}).then(() => T.toast(W2("🎁 Crate sent.","🎁 Caja enviada.")));
  if (k === "spot") return setCls({spot:{sid, until:t + 10 * 60e3}}).then(() => T.toast(W2("🌟 Spotlight on for 10 minutes.","🌟 Destacado por 10 minutos.")));
  if (k === "mute") { const m = {...(cls().muted || {})}; if (m[sid]) delete m[sid]; else m[sid] = true; return setCls({muted:m}); }
};
EXT.coachCard.push((sid, p) => { const muted = cls().muted && cls().muted[sid];
  return `<button class="btn primary" onclick="townCloseCard();coachPoke('${sid}','tele')">✨ ${W2("Teleport next to me","Traer a mi lado")}</button>
    <button class="btn" onclick="townCloseCard();coachPoke('${sid}','spot')">🌟 ${W2("Spotlight","Destacar")}</button>
    <button class="btn" onclick="townCloseCard();coachPoke('${sid}','bonus',5)">💵 ${W2("Give 5 Smithbucks","Dar 5 Smithbucks")}</button>
    <button class="btn" onclick="townCloseCard();coachPoke('${sid}','crate')">🎁 ${W2("Give a crate","Dar una caja")}</button>
    <button class="btn" onclick="townCloseCard();coachPoke('${sid}','boo')">👻 ${W2("Scare them","Asustar")}</button>
    <button class="btn ${muted ? "primary" : ""}" onclick="townCloseCard();coachPoke('${sid}','mute')">${muted ? "🔊 " + W2("Unmute","Quitar silencio") : "🔇 " + W2("Mute chat","Silenciar")}</button>`; });
/* inside any house: who lives here, what's on the shelf, and the Coach's stamp */
EXT.coachHouse.push((sid, p) => {
  const shelf = (p.shelf || []).slice(0, 24), door = {knock:W2("Knock first","Tocar primero"), open:W2("Open house","Casa abierta"), closed:W2("Do Not Disturb","No molestar")}[p.door || "knock"];
  return `<section class="panel tcoachhouse"><div class="eyebrow">🦸 ${W2("Coach's inspection","Inspección del Coach")}</div>
    <p>${W2(`Level ${p.lvl || 1} · Front door: ${door} · You walked right in.`, `Nivel ${p.lvl || 1} · Puerta: ${door} · Entraste sin tocar.`)}</p>
    ${shelf.length ? `<div class="tcoachshelf">${shelf.map(i => `<span title="${E(T.itemName ? T.itemName(i) : i)}">${T.itemArt ? T.itemArt(i, 40) : "📦"}</span>`).join("")}</div>` : `<p class="muted">${W2("Nothing on the shelf.","Nada en el estante.")}</p>`}
    <p style="margin:10px 0 0"><button class="btn" onclick="coachPoke('${sid}','bonus',5)">💵 ${W2("Leave 5 Smithbucks","Dejar 5 Smithbucks")}</button>
      <button class="btn" onclick="coachPoke('${sid}','crate')">🎁 ${W2("Leave a crate","Dejar una caja")}</button>
      <button class="btn" onclick="coachPoke('${sid}','boo')">👻 ${W2("Boo!","¡Bu!")}</button></p>
    <p class="muted" style="font-size:12px;margin:6px 0 0">${W2("Stickers you leave show up as Coach Smith.","Las calcomanías que dejes aparecen como Coach Smith.")}</p></section>`; });

/* the Powers tab */
EXT.coachTabs.push({key:"powers", icon:"⚡", label:() => W2("Coach powers","Poderes"), paint:el => {
  const c = cls(), x = c.chaos && c.chaos.until > now() ? c.chaos : null, mood = c.econ && c.econ.mood;
  const live = x ? `${x.k === "mega" ? "📣" : x.k === "wx" ? (WEATHER[x.wx] || ["🌦️"])[0] : (CHAOS[x.k] || {}).e || "⚡"} ${x.k === "mega" ? E(x.text) : x.k === "wx" ? L((WEATHER[x.wx] || [0, "", ""]).slice(1)) : L((CHAOS[x.k] || {l:["",""]}).l)}` : "";
  el.innerHTML = `${live ? `<section class="panel jban"><b>⚡ ${W2("Happening now","Pasando ahora")}: ${live}</b><button class="btn" onclick="coachDo('stop')">🛑 ${W2("Stop","Detener")}</button></section>` : ""}
  <section class="panel"><div class="eyebrow">📣 ${W2("Megaphone: shows on every student's screen","Megáfono: aparece en la pantalla de todos")}</div>
    <div class="cform"><input id="cMega" maxlength="140" placeholder="${W2("e.g. Everyone to the fountain! Bell work in 2 minutes.","p. ej., ¡Todos a la fuente!")}" onkeydown="if(event.key==='Enter')coachDo('mega')">
    <button class="btn primary" onclick="coachDo('mega')">📣 ${W2("Announce","Anunciar")}</button></div></section>
  <section class="panel"><div class="eyebrow">🌪️ ${W2("Cause chaos","Causa caos")}</div><div class="tcoachgrid">
    ${Object.entries(CHAOS).map(([k, v]) => `<button onclick="coachDo('${k}'${k === "rain" ? ",3" : ""})"><span>${v.e}</span><b>${E(L(v.l))}</b><small>${E(L(v.d))}${v.secs > 10 ? ` · ${v.secs}s` : ""}</small></button>`).join("")}</div></section>
  <section class="panel"><div class="eyebrow">🌦️ ${W2("Weather (10 minutes)","Clima (10 minutos)")}</div><div class="seg">${Object.entries(WEATHER).map(([k, w]) => `<button onclick="coachDo('wx','${k}')">${w[0]} ${L(w.slice(1))}</button>`).join("")}</div></section>
  <section class="panel"><div class="eyebrow">💹 ${W2("Economy","Economía")}</div><div class="seg">
    <button aria-pressed="${mood === "boom"}" onclick="coachDo('boom')">🐂 ${W2("Boom","Auge")}</button><button aria-pressed="${mood === "recession"}" onclick="coachDo('recession')">🐻 ${W2("Crash","Caída")}</button><button aria-pressed="${!mood}" onclick="coachDo('normal')">➖ ${W2("Normal","Normal")}</button></div>
    <p style="margin:10px 0 0"><button class="btn" onclick="coachDo('stim',5)">💵 ${W2("Stimulus: +5 to everyone","Estímulo: +5 a todos")}</button> <button class="btn" onclick="coachDo('crates')">🎁 ${W2("Crate drop for everyone","Caja para todos")}</button></p>
    <p class="muted" style="font-size:12px;margin:6px 0 0">${W2("Stimulus and crates reach everyone, even students who sign in later. Money rain only reaches who's online now.","El estímulo y las cajas llegan a todos. La lluvia de dinero solo a quienes están conectados.")}</p></section>
  <section class="panel"><div class="eyebrow">🧑‍🏫 ${W2("Class control","Control de la clase")}</div><div class="seg">
    <button aria-pressed="${!!c.frozen}" onclick="coachDo('freeze')">🧊 ${c.frozen ? W2("Unfreeze the Town","Descongelar") : W2("Freeze the Town","Congelar el pueblo")}</button>
    <button aria-pressed="${c.chatOn === false}" onclick="coachDo('chat')">${c.chatOn === false ? "💬 " + W2("Turn chat on","Activar chat") : "🔇 " + W2("Turn chat off","Apagar chat")}</button></div>
    <p class="muted" style="font-size:12px;margin:6px 0 0">${W2("Tip: tap any student on the plaza to teleport, spotlight, reward or mute them.","Toca a un estudiante en la plaza para traerlo, destacarlo, premiarlo o silenciarlo.")}</p></section>`;
}});
/* repaint the Powers tab when the class doc changes */
EXT.chaos.push(() => { if (coach() && T.tt === "powers" && T.isTown()) T.paintSub(); });

/* ---------------------------------------------------------------- the way in: teacher panel */
EXT.adminPanels.push({tab:"overview", html: c => `<section class="panel tadm tcoachin"><div class="eyebrow">🦸 ${W2("Coach mode","Modo Coach")}</div>
  <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><img src="assets/smith_cheer.png" alt="" style="height:96px;image-rendering:pixelated">
  <div style="flex:1;min-width:220px"><b>${W2("Walk into Smithtopia as Coach Smith","Entra a Smithtopia como Coach Smith")}</b>
    <p class="muted" style="margin:4px 0 8px">${W2("Students see you on the plaza with a crown. Walk into any house, teleport students, cause chaos, change the weather, drop money.","Los estudiantes te ven en la plaza con corona. Entra a cualquier casa, teletransporta, causa caos, cambia el clima, reparte dinero.")}</p>
    <button class="btn primary" onclick="townCoach('${c.id}')">🦸 ${W2(`Enter ${c.name || "this class"} as Coach Smith`, `Entrar a ${c.name || "esta clase"} como Coach Smith`)}</button></div></div></section>`});

window.COACH = {CHAOS, WEATHER, get fx(){ return FX; }};
})();
