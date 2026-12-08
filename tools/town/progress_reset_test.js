/* Progress resets (Dec 2026, "the sheriff in 4th period lost their progress"):
   A. Job progress: on slow Wi-Fi the class document (where the job list lives) arrives after the
      0.6 s job check, so the Marshal was "fired" then "re-hired" with 0 shifts. Class doc delayed 3 s here.
   B. (guard) A computer used before must not push its older copy over newer progress saved on another computer.
   Practice-mode store; "cloud" simulated by flipping NET.mode like account_test.js.
     python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/town/progress_reset_test.js */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/';
const results = []; let fail = 0;
const check = (n, ok, info) => { results.push((ok ? 'PASS ' : 'FAIL ') + n + (info !== undefined ? '  ' + JSON.stringify(info) : '')); if (!ok) fail++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } });
  await ctx.route('**/town/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.TOWN_FIREBASE = null;' }));
  await ctx.route(/firebaseio|googleapis|gstatic/, r => r.abort());
  /* test hooks: slow class document and/or "cloud" mode, applied the moment the town's network layer is created */
  await ctx.addInitScript(() => {
    let v; Object.defineProperty(window, 'TOWN_NET', { configurable: true, get(){ return v; }, set(p){
      v = Promise.resolve(p).then(net => {
        if (localStorage.getItem('test.cloud') === '1') net.mode = 'cloud';
        if (localStorage.getItem('test.slowClass') === '1' && !net.__slow) { net.__slow = 1; const w = net.watchClass;
          net.watchClass = cb => { let live = true; const un = w(c => setTimeout(() => live && cb(c), 3000)); return () => { live = false; un && un(); }; }; }
        return net; }); } });
    window.__toasts = []; const t = setInterval(() => { if (typeof window.toast === 'function' && !window.toast.__w) { const o = window.toast;
      window.toast = function(m){ window.__toasts.push(String(m)); return o.apply(this, arguments); }; window.toast.__w = 1; } }, 5);
  });
  const errs = [];
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  const ready = async () => { await p.waitForFunction(() => window.TOWN && TOWN.net && window.CAREERS, null, { timeout: 20000 });
    await p.evaluate(() => document.querySelectorAll('body *').forEach(e => { if (/CHOOSE YOUR/i.test(e.textContent) && getComputedStyle(e).position === 'fixed') e.remove(); })); };
  await p.goto(BASE + 'index.html'); await ready();
  const ids = await p.evaluate(async () => { localStorage.clear(); TEACHER_OK = true; await TOWN.net.teacherSignIn('t@t.t'); const r = await TOWN.net.createClass('P4');
    await TOWN.net.teacherSignOut(); TEACHER_OK = false;
    S.xp = 400; S.name = 'Sam'; save(); const j = await TOWN.net.join(r.code, 'Sam', 'S', '1357'); await TOWN.boot(); return {code:r.code, cid:TOWN.session.cid, sid:TOWN.session.sid}; });
  /* Coach Smith hires Sam as Town Marshal */
  await p.evaluate(async ({cid, sid}) => { await TOWN.net.setClass(cid, {staff:{marshal:[sid]}, staffNames:{[sid]:'Sam S.'}}); }, ids);
  await p.waitForFunction(() => CAREERS.car().job === 'marshal', null, { timeout: 8000 });
  await p.evaluate(() => { const k = CAREERS.car(); k.shifts = 12; k.cases = 4; TOWN.persist ? TOWN.persist() : save(); save(); });
  const lv0 = await p.evaluate(() => CAREERS.levelOf(CAREERS.car())[1]);
  check('setup: Sam is the Town Marshal with 12 shifts, 4 cases (Associate)', lv0 === 'Associate', lv0);

  /* A. next class period on slow Wi-Fi: the class document takes 3 s to arrive */
  await p.evaluate(() => localStorage.setItem('test.slowClass', '1'));
  await p.reload(); await ready(); await sleep(5000);
  const a = await p.evaluate(() => { const k = CAREERS.car(); return {job:k.job, shifts:k.shifts, cases:k.cases, lvl:CAREERS.levelOf(k)[1], hist:k.hist.filter(h => h.job === 'marshal').length}; });
  check('slow class load: still the Marshal with all 12 shifts and 4 cases', a.job === 'marshal' && a.shifts === 12 && a.cases === 4 && a.lvl === 'Associate' && a.hist === 0, a);
  await p.evaluate(() => localStorage.removeItem('test.slowClass'));

  /* A2. someone already hit by the old bug: their old numbers sit in career history and come back */
  await p.evaluate(() => { const k = CAREERS.car(); k.hist.push({job:'marshal', shifts:12, cases:4, until:Date.now() - 5000}); k.shifts = 1; k.cases = 0; save(); });
  await p.reload(); await ready(); await sleep(2500);
  const a2 = await p.evaluate(() => { const k = CAREERS.car(); return {shifts:k.shifts, cases:k.cases, hist:k.hist.filter(h => h.job === 'marshal').length, toast:(document.body.innerText.match(/progress was restored[^\n]*/) || window.__toasts.filter(t => /restored/i.test(t)))[0] || ''}; });
  check('a Marshal reset by the old bug gets the lost shifts back (12 + 1 = 13)', a2.shifts === 13 && a2.cases === 4 && a2.hist === 0 && /restored/.test(a2.toast), a2);

  /* B. two computers. This computer syncs with the account, then a newer save arrives from another computer. */
  await p.evaluate(() => localStorage.setItem('test.cloud', '1'));
  await p.reload(); await ready(); await sleep(1500);
  await p.evaluate(async () => { save(); await TOWN.net.pushSave(JSON.stringify({s:JSON.parse(JSON.stringify(S)), extra:{}})); });
  await sleep(300);
  /* re-push through the town so this computer records what it synced */
  await p.evaluate(async () => { S.tokens = 5; save(); }); await sleep(4800);
  /* this computer goes quiet with its older copy (xp 400), then the student plays at home: the account gets xp 2500 */
  await p.evaluate(() => { TOWN.net.mode = 'local';   /* this computer is off now: it can't push anything */
    S.lastDay = '2000-01-01'; S.xp = 400; S.tokens = 5; localStorage.setItem('smiths.save', JSON.stringify(S)); });
  await p.evaluate(async () => { await sleep0(); const s = JSON.parse(JSON.stringify(S)); s.xp = 2500; s.tokens = 77; s.savedAt = Date.now();
    await TOWN.net.pushSave(JSON.stringify({s, extra:{}})); function sleep0(){ return new Promise(r => setTimeout(r, 1200)); } });
  /* next day, back on this computer: the hub saves on load (daily streak) before the account answers */
  await p.reload(); await ready(); await sleep(2500);
  const bres = await p.evaluate(() => ({xp:S.xp, tokens:S.tokens}));
  check('newer progress from another computer is loaded, not overwritten by this older copy', bres.xp === 2500 && bres.tokens === 77, bres);
  /* and this computer's own newer work still wins when nothing came from elsewhere */
  await p.evaluate(() => { S.xp = 2600; save(); }); await sleep(4800);
  await p.reload(); await ready(); await sleep(2500);
  check('this computer\'s own latest work is kept', await p.evaluate(() => S.xp) === 2600);

  check('no page errors', errs.length === 0, errs.slice(0, 3));
  console.log(results.join('\n')); await b.close(); process.exit(fail ? 1 : 0);
})();
