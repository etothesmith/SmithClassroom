/* Coach mode: the teacher walks the Town as Coach Smith and causes (harmless) chaos — practice mode */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/', SHOTS = process.env.SHOTS || '/tmp';
const results = []; let fail = 0;
const check = (n, ok, info) => { results.push((ok ? 'PASS ' : 'FAIL ') + n + (info !== undefined ? '  ' + JSON.stringify(info) : '')); if (!ok) fail++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
  await ctx.route('**/town/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.TOWN_FIREBASE = null;' }));
  await ctx.route(/google|gstatic|firebase/, r => r.abort());
  const errs = [];
  const page = async name => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message));
    await p.addInitScript(() => { try { localStorage.setItem('town.admTab', 'all'); } catch(e){} });
    await p.goto(BASE + 'index.html'); await p.waitForFunction(() => window.TOWN && TOWN.net && window.COACH);
    await p.evaluate(() => { document.querySelectorAll('body *').forEach(e => { if (/CHOOSE YOUR/i.test(e.textContent) && getComputedStyle(e).position === 'fixed') e.remove(); }); S.v2seen = '2.0'; }); return p; };
  const T = await page('teacher'); await T.evaluate(() => localStorage.removeItem('town.db'));
  const {code, cid} = await T.evaluate(async () => { TEACHER_OK = true; await TOWN.net.teacherSignIn('t@t.test'); const r = await TOWN.net.createClass('5th Period'); return {code:r.code, cid:r.cid || r.id}; });
  const A = await page('Ana');
  await A.evaluate(async code => { const r = await TOWN.net.join(code, 'Ana', 'R', '1234'); if (r.ok) await TOWN.boot(); go('town'); }, code);
  await A.waitForTimeout(3000);
  await A.evaluate(() => { townCloseCard(); ['gamesPop','u5Pop'].forEach(i => { const e = document.getElementById(i); e && e.remove(); }); townDoor('closed'); townTab('plaza'); });
  /* teacher enters */
  await T.evaluate(() => { go('town'); townTab('admin'); }); await T.waitForTimeout(1200);
  check('teacher panel has the Coach mode entry', await T.evaluate(() => /Enter .* as Coach Smith/.test(document.body.innerText)));
  const cidT = await T.evaluate(() => TOWN.adminCid);
  await T.evaluate(cid => townCoach(cid), cidT); await T.waitForTimeout(1500);
  const st = await T.evaluate(() => ({coach:!!TOWN.coach, sess:TOWN.session, head:/Coach Smith is in town/.test(document.body.innerText), tabs:[...document.querySelectorAll('.tsub button')].map(b => b.textContent.trim())}));
  check('Coach mode: own header and only Plaza / Every house / Powers tabs; other modules see no student session', st.coach && st.sess === null && st.head && st.tabs.length === 3, st);
  await T.evaluate(() => { const pl = TOWN.plaza; pl.me.tx = 600; pl.me.ty = 420; pl.send(); }); await A.waitForTimeout(3500);
  const seen = await A.evaluate(() => { const o = TOWN.plaza && TOWN.plaza.others.coach; return o ? {coach:o.coach, name:o.name} : null; });
  check('students see Coach Smith on the plaza', seen && seen.coach && seen.name === 'Coach Smith', seen);
  check('the plaza is not flipped unless Coach flips it', await T.evaluate(() => { const c = document.getElementById('plz'); return !c.classList.contains('tflip') && getComputedStyle(c).transform === 'none'; }));
  await T.screenshot({ path: SHOTS + '/coach_plaza_teacher.png' });
  await A.evaluate(() => { townCloseCard(); townTab('plaza'); }); await A.waitForTimeout(600); await A.screenshot({ path: SHOTS + '/coach_plaza_student.png' });
  /* teleport Ana */
  await T.evaluate(() => coachPoke('ana-r', 'tele')); await A.waitForTimeout(1500);
  const me = await A.evaluate(() => ({x:Math.round(TOWN.plaza.me.x), y:Math.round(TOWN.plaza.me.y)}));
  check('teleport moves the student next to Coach', Math.abs(me.x - 640) < 5 && Math.abs(me.y - 430) < 5, me);
  /* megaphone */
  await T.evaluate(() => coachDo('mega', 'Everyone to the fountain!')); await A.waitForTimeout(1200);
  check('megaphone shows on the student screen', await A.evaluate(() => /Everyone to the fountain!/.test((document.getElementById('coachMega') || {}).innerText || '')));
  await A.evaluate(() => { townCloseCard(); townTab('plaza'); }); await A.waitForTimeout(600); await A.screenshot({ path: SHOTS + '/coach_mega.png' });
  /* money rain */
  const t0 = await A.evaluate(() => S.tokens);
  await T.evaluate(() => coachDo('rain', 3)); await A.waitForTimeout(1500);
  check('money rain pays students online (once)', (await A.evaluate(() => S.tokens)) - t0 === 3);
  /* disco + giant */
  await T.evaluate(() => coachDo('disco')); await A.waitForTimeout(1500);
  check('disco plays on the student plaza', await A.evaluate(() => COACH.fx.disco > Date.now()));
  await A.evaluate(() => { townCloseCard(); townTab('plaza'); }); await A.waitForTimeout(600); await A.screenshot({ path: SHOTS + '/coach_disco.png' });
  await T.evaluate(() => coachDo('giant')); await A.waitForTimeout(1500);
  check('giants: sprites scale up', await A.evaluate(() => TOWN.plaza.fx && TOWN.plaza.fx.scale > 1.5));
  await T.evaluate(() => coachDo('wx', 'snow')); await A.waitForTimeout(1200);
  check('snow in Orlando', await A.evaluate(() => TODAY.weather() === 'snow'));
  await A.evaluate(() => { townCloseCard(); townTab('plaza'); }); await A.waitForTimeout(600); await A.screenshot({ path: SHOTS + '/coach_snow.png' });
  await T.evaluate(() => coachDo('stop')); await A.waitForTimeout(1200);
  check('stop ends the chaos', await A.evaluate(() => TODAY.weather() !== 'snow' && !(COACH.fx.giant > Date.now())));
  /* houses: Do Not Disturb doesn't stop Coach */
  await T.evaluate(() => townVisit('ana-r')); await T.waitForTimeout(1200);
  const h = await T.evaluate(() => ({room:!!document.querySelector('.troom'), insp:/Coach's inspection/i.test(document.body.innerText), dnd:/Do Not Disturb/.test(document.body.innerText)}));
  check('Coach walks into a Do-Not-Disturb house and sees the inspection panel', h.room && h.insp && h.dnd, h);
  await T.screenshot({ path: SHOTS + '/coach_house.png', fullPage: true });
  /* powers tab */
  await T.evaluate(() => townTab('powers')); await T.waitForTimeout(700);
  check('Powers tab lists the chaos buttons', await T.evaluate(() => document.querySelectorAll('.tcoachgrid button').length === 10));
  await T.screenshot({ path: SHOTS + '/coach_powers.png', fullPage: true });
  /* freeze affects students, not Coach */
  await T.evaluate(() => coachDo('freeze')); await A.waitForTimeout(1500); await T.waitForTimeout(500);
  const fr = {stu:await A.evaluate(() => /Eyes up front/.test(document.body.innerText)), coach:await T.evaluate(() => /Coach Smith is in town/.test(document.body.innerText))};
  check('freeze pauses students while Coach keeps walking', fr.stu && fr.coach, fr);
  await T.evaluate(() => coachDo('freeze')); await A.waitForTimeout(800);
  /* student taps Coach */
  await A.evaluate(() => { TOWN.playerCard('coach'); });
  check('students who tap Coach get a Coach Smith card', await A.evaluate(() => /The Coach is walking around town/.test(document.getElementById('certAsk').innerText)));
  await A.evaluate(() => townCloseCard());
  /* exit */
  await T.evaluate(() => townCoachExit()); await T.waitForTimeout(800);
  check('exit returns to the teacher panel', await T.evaluate(() => !TOWN.coach && TOWN.tt === 'admin'));
  check('no page errors', errs.length === 0, errs.slice(0, 5));
  console.log(results.join('\n')); await b.close(); process.exit(fail ? 1 : 0);
})();
