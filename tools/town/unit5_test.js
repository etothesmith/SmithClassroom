/* Policy Pros (AP Macro Unit 5): pop-up, map place, a full section, re-teach, final exam, rewards, teacher panel (practice mode) */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/', SHOTS = process.env.SHOTS || '/tmp';
const results = []; let fail = 0;
const check = (n, ok, info) => { results.push((ok ? 'PASS ' : 'FAIL ') + n + (info !== undefined ? '  ' + JSON.stringify(info) : '')); if (!ok) fail++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* one driver step inside the game: dismiss a re-teach, answer (right or wrong), or press the next enabled button */
const STEP = wrong => {
  const q = window.PP_CUR, rt = document.querySelector('.rt #rtok');
  if (rt) { const key = document.querySelector('.rt .tb[data-k="key"]:not(:disabled)'); if (key) { key.click(); return 'teachback'; }
    if (!rt.disabled) { rt.click(); return 'reteach'; } return 'wait'; }
  const live = [...document.querySelectorAll('.q .opt:not(:disabled)')], inp = document.querySelector('.q input:not(:disabled)');
  if (q && (live.length || inp)) {
    if (q.t === 'num') { inp.value = wrong ? String(q.a + 999) : String(q.a); document.querySelector('.q .sub').click(); return wrong ? 'num-' : 'num+'; }
    const pick = q.t === 'mc' ? live.find(b => (+b.dataset.i === q.a) !== !!wrong) : live.find(b => (b.dataset.k === q.a) !== !!wrong);
    pick.click(); return wrong ? 'ans-' : 'ans+';
  }
  const card = document.querySelector('.stud .tb[data-k="key"]:not(:disabled)'); if (card) { card.click(); return 'teachback'; }
  for (const id of ['acc', 'nx', 'again', 'go', 're']) { const b = document.getElementById(id); if (b && !b.disabled) { b.click(); return id; } }
  return 'wait';
};
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1366, height: 800 } });
  await ctx.route('**/town/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.TOWN_FIREBASE = null;' }));
  const errs = [];
  async function page(name){ const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.on('dialog', d => d.accept());
    await p.addInitScript(() => { try { if (!localStorage.getItem('town.admTab')) localStorage.setItem('town.admTab', 'all'); localStorage.setItem('pp.fast', '1'); } catch(e){} Object.defineProperty(window, 'TOWN_FX', {configurable:true, get(){ return (k, d) => d; }, set(){} }); });
    await p.goto(BASE + 'index.html'); await p.waitForFunction(() => window.U5TOWN && TOWN.net, null, { timeout: 20000 });
    await p.evaluate(() => { document.querySelectorAll('body *').forEach(e => { if (/CHOOSE YOUR/i.test(e.textContent) && getComputedStyle(e).position === 'fixed') e.remove(); }); S.v2seen = '2.0'; }); return p; }
  const T = await page('teacher'); await T.evaluate(() => { localStorage.removeItem('town.db'); });
  const code = await T.evaluate(async () => { await TOWN.net.teacherSignIn('t@t.test'); return (await TOWN.net.createClass('AP Macro 2nd Period')).code; });
  const A = await page('Ana');
  await A.evaluate(async code => { S.myCourses = []; const r = await TOWN.net.join(code, 'Ana', 'Q', '1234'); if (r.ok) await TOWN.boot(); go('town'); }, code);
  await A.waitForTimeout(2600);
  /* the daily to-do and the job reminder come first; close them and the Unit 5 pop-up follows */
  for (let i = 0; i < 12 && !(await A.evaluate(() => !!document.getElementById('u5Pop'))); i++) { await A.evaluate(() => { try { townCloseCard(); } catch(e){} const w = document.getElementById('whatsnew'); w && w.remove(); }); await A.waitForTimeout(800); }
  check('AP Macro class: the Unit 5 pop-up appears', await A.evaluate(() => !!document.getElementById('u5Pop')));
  await A.screenshot({ path: SHOTS + '/u5_popup.png' });
  check('the Town banner shows Unit 5', await A.evaluate(() => !!document.querySelector('.u5ban')));
  await A.evaluate(() => u5PopClose());
  check('"Later" hides the pop-up for today', await A.evaluate(() => { U5TOWN.pop(); return !document.getElementById('u5Pop'); }));
  await A.evaluate(() => w2Go(null)); await A.waitForTimeout(400);
  check('Policy Office is on the map (Study zone) with a NEW badge', await A.evaluate(() => /Policy Office/.test(document.body.innerText) && !!document.querySelector('.u5b')));
  await A.evaluate(() => w2Go('policy')); await A.waitForTimeout(400);
  await A.screenshot({ path: SHOTS + '/u5_place.png', fullPage: true });

  /* open the game */
  await A.evaluate(() => u5Open()); await A.waitForTimeout(1200);
  const fr = () => A.frames().find(f => /policy_pros\.html/.test(f.url()));
  check('the overlay opens the game with the student name', await fr().evaluate(() => /^Ana/.test(PP.state.name) && /Section 1/.test(document.body.innerText)));
  await A.screenshot({ path: SHOTS + '/u5_ladder.png' });
  check('section 2 is locked until section 1 is done', await fr().evaluate(() => document.querySelectorAll('.rung.lock').length === 6));
  await fr().evaluate(() => PP.open('c1')); await A.waitForTimeout(300);
  await A.screenshot({ path: SHOTS + '/u5_offer.png' });
  /* drive: training with one wrong practice answer */
  let log = [], wrongOnce = true, shot = {};
  for (let i = 0; i < 400; i++) {
    const st = await fr().evaluate(() => { const c = PP.state.ch.c1; return c ? c.st + ':' + c.pg : 'none'; });
    if (st.startsWith('train:1') && !shot.train) { shot.train = 1; await sleep(150); await A.screenshot({ path: SHOTS + '/u5_training.png', fullPage: true }); }
    if (st.startsWith('shift')) break;
    const wrong = /^train:[123]/.test(st) && wrongOnce && await fr().evaluate(() => !!document.querySelector('#tq .opt:not(:disabled)'));
    if (wrong) wrongOnce = false;
    log.push(await fr().evaluate(STEP, wrong)); await sleep(40);
  }
  check('training: a wrong practice answer means re-read and try again', log.includes('again'), log.filter(x => x !== 'wait'));
  check('training finishes into the shift', await fr().evaluate(() => PP.state.ch.c1.st === 'shift'));
  /* shift: every miss → re-teach, then a new question on that skill */
  let misses = 0, sawReteach = false;
  for (let i = 0; i < 800; i++) {
    const st = await fr().evaluate(() => PP.state.ch.c1.st);
    if (st !== 'shift') break;
    const sk = await fr().evaluate(() => (window.PP_CUR || {}).s);
    const wrong = misses < 2 && sk === 'monetary' && await fr().evaluate(() => !!document.querySelector('.q .opt:not(:disabled), .q input:not(:disabled)'));
    if (wrong) misses++;
    const r = await fr().evaluate(STEP, wrong);
    if (r === 'reteach') sawReteach = true;
    if (!shot.shift && /ans|num/.test(r)) { shot.shift = 1; await sleep(1100); await A.screenshot({ path: SHOTS + '/u5_shift.png', fullPage: true }); }
    if (!shot.rt && await fr().evaluate(() => !!document.querySelector('.rt'))) { shot.rt = 1; await sleep(400); await A.screenshot({ path: SHOTS + '/u5_reteach.png' }); }
    await sleep(40);
  }
  const sh = await fr().evaluate(() => PP.state.ch.c1.sh);
  check('shift ends at 14 right with 2+ per skill (3 on a missed skill)', sh.r >= 14 && Object.entries(sh.k).every(([s, k]) => k[0] >= ((sh.need || {})[s] || 2)) && sh.k.monetary[0] >= 3, {r:sh.r, k:sh.k, need:sh.need});
  check('a miss triggers a re-teach', sawReteach && sh.need.monetary === 3, sh.need);
  /* review + promotion */
  for (let i = 0; i < 200; i++) {
    const st = await fr().evaluate(() => PP.state.ch.c1.st); if (st === 'done') break;
    if (st === 'review' && !shot.rv) { shot.rv = 1; await sleep(200); await A.screenshot({ path: SHOTS + '/u5_review.png', fullPage: true }); }
    const r = await fr().evaluate(STEP, false); if (r === 'nx' && (await fr().evaluate(() => PP.state.ch.c1.st)) === 'done') break; await sleep(40);
  }
  const c1 = await fr().evaluate(() => PP.state.ch.c1);
  check('section 1 promoted with a code and accuracy', c1.st === 'done' && /^U51-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(c1.code) && c1.acc > 0 && c1.acc < 100, {code:c1.code, acc:c1.acc});
  await A.screenshot({ path: SHOTS + '/u5_promo.png' });
  const tw = await A.evaluate(() => ({u5:!!TOWN.town().u5, done:TOWN.town().u5.ch.c1.st, ob:JSON.parse(localStorage.getItem('world.outbox') || '[]').map(e => e.id)}));
  check('progress is saved in the town save', tw.u5 && tw.done === 'done', tw);
  const sc1 = await A.evaluate(() => { const c = (S.certs || []).find(c => c.src === 'ev:u5_c1'); return c ? c.score : null; });
  const promoCert = await fr().evaluate(() => !!document.getElementById('cert') && !!document.getElementById('dl'));
  check('section 1 gives its own certificate (promotion screen + Trophy Hall)', (c1.acc >= 70 ? sc1 === c1.acc && promoCert : sc1 === null && !promoCert), {acc:c1.acc, sc1, promoCert});
  await fr().evaluate(() => PP.home()); await sleep(150);
  check('the ladder has a Certificate button for a finished section', await fr().evaluate(() => /Certificate/.test(document.querySelectorAll('.rung')[0].innerText)) === (c1.acc >= 70));
  /* rewards: Smithbucks once */
  const pay = await A.evaluate(() => { const t0 = S.tokens; U5BRIDGE.pay('c1', 15, 'x'); return S.tokens - t0; });
  check('section Smithbucks are paid only once', pay === 0, pay);
  /* redo section 1 for a higher score: lessons again, later sections stay open, best score kept */
  const drive = async id => { for (let i = 0; i < 900; i++) { const st = await fr().evaluate(id => PP.state.ch[id].st, id); if (st === 'done') return; await fr().evaluate(STEP, false); await sleep(30); } };
  await fr().evaluate(() => PP.redo('c1')); await sleep(200);
  const rd = await fr().evaluate(() => ({st:PP.state.ch.c1.st, best:PP.state.ch.c1.best, c2open:/Start/.test([...document.querySelectorAll('.rung')][1]?.innerText || 'x')}));
  await fr().evaluate(() => PP.home()); await sleep(150);
  const lad = await fr().evaluate(() => { const r = [...document.querySelectorAll('.rung')]; return {s1:r[0].innerText, s2:r[1].className}; });
  check('redo restarts the lessons and keeps the best score', rd.st === 'train' && rd.best && rd.best.acc === c1.acc, rd);
  check('while redoing, section 2 stays unlocked', /Continue redo/.test(lad.s1) && /now/.test(lad.s2), lad);
  await A.screenshot({ path: SHOTS + '/u5_redo_ladder.png' });
  await fr().evaluate(() => PP.open('c1')); await drive('c1');
  const up = await fr().evaluate(() => PP.state.ch.c1);
  check('a better redo raises the score and gives a new code', up.acc === 100 && up.code !== c1.code && up.redo && up.redo.up, {acc:up.acc, code:up.code, redo:up.redo});
  await sleep(300);
  check('the better redo upgrades the Trophy Hall certificate to 100%', await A.evaluate(() => { const c = (S.certs || []).filter(c => c.src === 'ev:u5_c1'); return c.length === 1 && c[0].score === 100; }));
  /* below 70%: no certificate, a redo offer instead */
  const low = await fr().evaluate(() => { const st = PP.state; st.ch.c2 = {st:'review', pg:3, tr:[], sh:{r:14, w:10, k:{srpc:[4,3], srshift:[4,3], lrpc:[3,2], link:[3,2]}, seen:[], miss:[], rt:{}, n:24, streak:0, best:2, ty:9}, rv:{sk:['srpc'], i:1, used:[]}}; PP.open('c2'); return {acc:st.ch.c2.acc, cert:!!document.getElementById('cert'), offer:/Certificates need/.test(document.body.innerText)}; });
  await sleep(300);
  check('a section under 70% gets no certificate and offers a redo', low.acc < 70 && !low.cert && low.offer && await A.evaluate(() => !(S.certs || []).some(c => c.src === 'ev:u5_c2')), low);
  await fr().evaluate(() => { const st = PP.state; delete st.ch.c2; st.certSent && delete st.certSent.c2; PP.home(); });
  await fr().evaluate(() => { PP.redo('c1'); PP.state.ch.c1.best.acc = 100; PP.state.ch.c1.best.code = 'U51-KEEP-0000'; PP.open('c1'); });
  await drive('c1');
  const keep = await fr().evaluate(() => PP.state.ch.c1);
  check('a redo that isn\'t better keeps the old best', keep.acc === 100 && keep.code === 'U51-KEEP-0000' && keep.redo && !keep.redo.up, {acc:keep.acc, code:keep.code});
  /* jump to the final: mark the other desks done */
  await fr().evaluate(() => { ['c2','c3','c4','c5','c6'].forEach((id, i) => PP.state.ch[id] = {st:'done', acc:90, stars:3, code:'U5' + (i + 2) + '-TEST-0000'}); PP.home(); });
  check('the ladder shows the exam unlocked', await fr().evaluate(() => document.querySelectorAll('.rung.done').length === 6 && document.querySelectorAll('.rung.now').length === 1));
  await fr().evaluate(() => PP.open('final')); await sleep(200);
  /* first try: fail on purpose (miss 6) → study session → retake → pass */
  let n = 0;
  for (let i = 0; i < 400; i++) {
    const F = await fr().evaluate(() => PP.state.fin); if (F.st === 'study') break;
    const answering = await fr().evaluate(() => !!document.querySelector('.q .opt:not(:disabled), .q input:not(:disabled)'));
    const r = await fr().evaluate(STEP, answering && n < 6); if (answering && /ans|num/.test(r)) n++; await sleep(30);
  }
  check('a failing exam leads to a study session', await fr().evaluate(() => PP.state.fin.st === 'study' && PP.state.fin.study.length > 0));
  await A.screenshot({ path: SHOTS + '/u5_study.png', fullPage: true });
  for (let i = 0; i < 400; i++) { const F = await fr().evaluate(() => PP.state.fin); if (F.st === 'done') break; await fr().evaluate(STEP, false); await sleep(30); }
  const fin = await fr().evaluate(() => PP.state.fin);
  check('retake passes: Chief Economist with a code', fin.st === 'done' && fin.score === 20 && fin.tries === 2 && /^U57-/.test(fin.code), fin);
  await sleep(500); await A.screenshot({ path: SHOTS + '/u5_cert.png' });
  const ob = await A.evaluate(() => { const box = JSON.parse(localStorage.getItem('world.outbox') || '[]'); return {left:box.map(e => e.type + ':' + e.id), cert:(S.certs || []).some(c => c.src === 'ev:u5_final')}; });
  check('the hub gets the Trophy Hall certificate', ob.cert, ob);
  /* retake the final after passing: a worse score doesn't replace 20/20 */
  const finCode = fin.code;
  await fr().evaluate(() => PP.redo('final')); await sleep(150);
  check('retaking the exam keeps the section unlocked and done', await fr().evaluate(() => PP.state.fin.st === 'exam' && PP.state.fin.prev && PP.state.fin.prev.score === 20));
  let m2 = 0;
  for (let i = 0; i < 400; i++) { const F = await fr().evaluate(() => PP.state.fin); if (F.st === 'done') break;
    const answering = await fr().evaluate(() => !!document.querySelector('.q .opt:not(:disabled), .q input:not(:disabled)'));
    const r = await fr().evaluate(STEP, answering && m2 < 3); if (answering && /ans|num/.test(r)) m2++; await sleep(30); }
  const fin2 = await fr().evaluate(() => PP.state.fin);
  check('a lower retake keeps the 20/20 certificate', fin2.st === 'done' && fin2.score === 20 && fin2.code === finCode && fin2.retake && fin2.retake.now === 17, {score:fin2.score, retake:fin2.retake});
  check('the exam is 20 questions from all six sections', await fr().evaluate(() => { const o = PP.state.fin.cur.order; return o.length === 20 && new Set(o.map(x => x.split('.')[0])).size === 6; }));
  /* close and check town */
  await fr().evaluate(() => { setTimeout(() => document.getElementById('closeBtn').click(), 50); }); await A.waitForTimeout(500);
  check('Back to town closes the overlay', await A.evaluate(() => !document.getElementById('u5Overlay')));
  check('finished students no longer see the banner', await A.evaluate(() => { TOWN.paintTown(); return !document.querySelector('.u5ban'); }));
  await A.evaluate(() => TOWN.publishNow && TOWN.publishNow()); await A.waitForTimeout(1500);
  /* teacher panel */
  await T.evaluate(() => { TEACHER_OK = true; townTab('admin'); }); await T.waitForTimeout(2500);
  const tp = await T.evaluate(() => { const b = document.getElementById('u5T'); return b ? b.innerText : null; });
  check('teacher sees Unit 5 progress', tp && /Ana/.test(tp) && /7\/7/.test(tp) && /20\/20/.test(tp), tp);
  await T.evaluate(() => { const b = document.getElementById('u5T'); b && b.scrollIntoView(); }); await T.screenshot({ path: SHOTS + '/u5_teacher.png' });
  /* non-AP class sees no pop-up */
  const B2 = await page('Gov');
  const code2 = await T.evaluate(async () => (await TOWN.net.createClass('US Gov 4th')).code);
  await B2.evaluate(async code => { S.myCourses = ['us-gov']; const r = await TOWN.net.join(code, 'Gil', 'G', '1234'); if (r.ok) await TOWN.boot(); go('town'); }, code2);
  await B2.waitForTimeout(6000);
  check('non-AP students get no pop-up or banner', await B2.evaluate(() => !document.getElementById('u5Pop') && !document.querySelector('.u5ban')));
  /* hub card */
  check('hub assignment card exists for AP Econ', await A.evaluate(() => typeof ASSIGNMENTS !== 'undefined' && ASSIGNMENTS.some(a => a.title === 'Policy Pros: Unit 5')));
  check('no page errors', errs.length === 0, errs.slice(0, 5));
  console.log(results.join('\n')); await b.close(); process.exit(fail ? 1 : 0);
})();
