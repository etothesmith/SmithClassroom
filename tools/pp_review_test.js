/* Policy Pros relearning + review (the Money Moves model):
   every miss → re-teach (your pick, right answer, example, teach-back, forced read) → a NEW question on the same skill;
   a missed skill needs one more right answer; two misses in a row → typed calculation; Review Center quizzes, weak spots, study cards */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/', SHOTS = process.env.SHOTS || '/tmp';
const results = []; let fail = 0;
const check = (n, ok, info) => { results.push((ok ? 'PASS ' : 'FAIL ') + n + (info !== undefined ? '  ' + JSON.stringify(info) : '')); if (!ok) fail++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* answer the live question right or wrong */
const ANS = wrong => { const q = window.PP_CUR, live = [...document.querySelectorAll('.q .opt:not(:disabled)')], inp = document.querySelector('.q input:not(:disabled)');
  if (!q || !(live.length || inp)) return false;
  if (q.t === 'num') { inp.value = wrong ? String(q.a + 999) : String(q.a); document.querySelector('.q .sub').click(); return true; }
  const b = q.t === 'mc' ? live.find(b => (+b.dataset.i === q.a) !== !!wrong) : live.find(b => (b.dataset.k === q.a) !== !!wrong); b.click(); return true; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const errs = [];
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('pp.fast', '1'); } catch(e){} });
  await p.goto(BASE + 'policy_pros.html?name=Ana%20Q'); await p.waitForFunction(() => window.PP);
  const waitQ = async () => { for (let i = 0; i < 100; i++) { if (await p.evaluate(() => !!document.querySelector('.q .opt:not(:disabled), .q input:not(:disabled)'))) return true; await sleep(30); } return false; };
  const next = async () => { for (let i = 0; i < 100; i++) { const ok = await p.evaluate(() => { const b = document.getElementById('nx'); if (b && !b.disabled) { b.click(); return true; } return false; }); if (ok) return true; await sleep(30); } return false; };

  check('Review Center is locked on the ladder until Section 1 is done', await p.evaluate(() => [...document.querySelectorAll('button')].find(b => /Review Center/.test(b.textContent)).disabled));

  /* ---- shift: a miss opens the full re-teach */
  await p.evaluate(() => { PP.state.ch.c1 = {st:'shift'}; PP.open('c1'); }); await waitQ();
  const missed = await p.evaluate(() => ({s:PP_CUR.s, q:PP_CUR.q}));
  await p.evaluate(ANS, true); await sleep(200);
  const rt = await p.evaluate(() => { const r = document.querySelector('.rt'); return r && {picked:/You picked/.test(r.innerText), right:/The right answer/.test(r.innerText), ex:!!r.querySelector('.rtex'), tb:r.querySelectorAll('.tb').length, locked:document.getElementById('rtok').disabled}; });
  check('a shift miss opens the re-teach: your pick, the right answer, an example, teach-back', rt && rt.picked && rt.right && rt.ex && rt.tb === 2 && rt.locked, rt);
  await p.screenshot({ path: SHOTS + '/pp_reteach.png', fullPage: true });
  /* reload in the middle of the re-teach: it comes back */
  await p.reload(); await p.waitForFunction(() => window.PP); await p.evaluate(() => PP.open('c1')); await sleep(200);
  check('the re-teach survives a reload (no skipping it)', await p.evaluate(() => !!document.querySelector('.rt #rtok')));
  /* the myth costs time */
  await p.evaluate(() => document.querySelector('.rt .tb[data-k="myth"]').click()); await sleep(100);
  check('picking the myth: "+10 seconds", still locked', await p.evaluate(() => /\+10 seconds/.test(document.querySelector('.rt').innerText) && document.getElementById('rtok').disabled));
  await sleep(1000);
  await p.evaluate(() => document.querySelector('.rt .tb[data-k="key"]').click());
  let unlocked = false; for (let i = 0; i < 80 && !unlocked; i++) { unlocked = await p.evaluate(() => !document.getElementById('rtok').disabled); await sleep(30); }
  check('teach-back + reading time unlock "Try a new question"', unlocked);
  await p.evaluate(() => document.getElementById('rtok').click()); await waitQ();
  const after = await p.evaluate(() => ({s:PP_CUR.s, q:PP_CUR.q, need:PP.state.ch.c1.sh.need, chip:[...document.querySelectorAll('.chip')].map(c => c.textContent).join('|')}));
  check('next question: same skill, a NEW question', after.s === missed.s && after.q !== missed.q, {missed, after:{s:after.s}});
  check('a missed skill needs 3 right instead of 2', after.need[missed.s] === 3 && after.chip.includes('/3'), after);

  /* ---- two misses in a row on a skill that has a calculation version → warning + typed question */
  await p.evaluate(() => { PP.state.ch.c5 = {st:'shift'}; PP.open('c5'); });
  for (let i = 0; i < 40; i++) { await waitQ(); if (await p.evaluate(() => PP_CUR.s === 'lf' && PP_CUR.t !== 'num')) break; await p.evaluate(ANS, false); await next(); }
  const rtAgain = async () => { await p.waitForSelector('.rt .tb[data-k="key"]'); await p.evaluate(() => document.querySelector('.rt .tb[data-k="key"]').click()); for (let i = 0; i < 120; i++) { if (await p.evaluate(() => !document.getElementById('rtok').disabled)) break; await sleep(30); } await p.evaluate(() => document.getElementById('rtok').click()); await waitQ(); };
  const m1 = await p.evaluate(() => PP_CUR.q); await p.evaluate(ANS, true); await rtAgain();
  const m2 = await p.evaluate(() => ({s:PP_CUR.s, q:PP_CUR.q})); await p.evaluate(ANS, true); await sleep(150);
  const warn = await p.evaluate(() => (document.querySelector('.rtwarn') || {}).textContent || '');
  check('2 misses in a row: warning that a typed calculation is next', m2.s === 'lf' && /calculation you type/.test(warn), {m2:m2.s, warn});
  await rtAgain();
  const numLeft = await p.evaluate(([a, b]) => window.U5.CH.find(c => c.id === 'c5').qs.some(q => q.s === 'lf' && q.t === 'num' && q.q !== a && q.q !== b), [m1, m2.q]);
  check('...and the next question is a typed calculation on the same skill', await p.evaluate(n => PP_CUR.s === 'lf' && (!n || PP_CUR.t === 'num'), numLeft), {numLeft});

  /* ---- Review Center */
  await p.evaluate(() => { PP.state.ch.c1 = {st:'done', acc:80, stars:2, code:'U51-TEST-0000', sh:PP.state.ch.c1.sh}; PP.home(); });
  check('Review Center opens after Section 1', await p.evaluate(() => !([...document.querySelectorAll('button')].find(b => /Review Center/.test(b.textContent)).disabled)));
  await p.evaluate(() => PP.review()); await sleep(150);
  const rc = await p.evaluate(() => ({t:document.body.innerText, weak:document.querySelectorAll('.rvgrid .skillrow').length}));
  check('Review Center: mixed quiz, weak spots (from the shift miss), study cards', /Mixed review quiz/.test(rc.t) && /Weak spots/.test(rc.t) && /Study cards/.test(rc.t) && rc.weak >= 1, {weak:rc.weak});
  await p.screenshot({ path: SHOTS + '/pp_review_center.png', fullPage: true });
  /* quiz 1: 6 right, 4 wrong → not passed, no reward, study gate */
  await p.evaluate(() => PP.rq('mix'));
  for (let i = 0; i < 10; i++) { await waitQ(); await p.evaluate(ANS, i < 4); await next(); }
  await sleep(200);
  let st = await p.evaluate(() => ({sc:PP.state.rq.score, st:PP.state.rq.st, re:document.getElementById('re').disabled, cards:document.querySelectorAll('.stud').length, missList:document.querySelectorAll('.rtbox').length,
    paid:!!PP.state.paid.rv1}));
  check('a 6/10 quiz: not passed, no bonus, misses listed with re-teach cards, retake locked', st.sc === 6 && st.st === 'study' && st.re && st.cards >= 1 && st.missList === 4 && !st.paid, st);
  await p.screenshot({ path: SHOTS + '/pp_review_study.png', fullPage: true });
  await p.evaluate(() => document.querySelectorAll('.stud .tb[data-k="key"]').forEach(b => b.click()));
  let open = false; for (let i = 0; i < 120 && !open; i++) { open = await p.evaluate(() => !document.getElementById('re').disabled); await sleep(30); }
  check('teach back every missed idea → "Study & retake" unlocks', open);
  await p.evaluate(() => document.getElementById('re').click());
  for (let i = 0; i < 10; i++) { await waitQ(); await p.evaluate(ANS, false); await next(); }
  await sleep(200);
  st = await p.evaluate(() => ({sc:PP.state.rq.score, h:PP.state.rvh, ob:JSON.parse(localStorage.getItem('world.outbox') || '[]').filter(e => e.id === 'u5_rv1').length}));
  check('a 10/10 retake passes and pays the bonus once', st.sc === 10 && st.h.n === 2 && st.h.best === 10 && st.ob === 1, st);
  /* passing again at the same level doesn't pay again */
  await p.evaluate(() => { document.getElementById('rc').click(); PP.rq('c1'); });
  for (let i = 0; i < 10; i++) { await waitQ(); await p.evaluate(ANS, false); await next(); }
  await sleep(200);
  check('the bonus is not paid twice at the same level', await p.evaluate(() => JSON.parse(localStorage.getItem('world.outbox') || '[]').filter(e => e.id === 'u5_rv1').length === 1 && !PP.state.rq.fresh));
  /* weak-spot quiz targets missed skills */
  await p.evaluate(() => { document.getElementById('rc').click(); PP.rq('weak'); }); await waitQ();
  const wq = await p.evaluate(() => { const ids = PP.state.rq.order.map(id => id.split('.')[0]); return ids.every(c => c === 'c1'); });
  check('weak-spot quiz is built from finished sections', wq);
  /* study cards */
  await p.evaluate(() => { PP.state.rq = null; PP.cards('c1'); }); await sleep(100);
  const n = await p.evaluate(() => document.querySelectorAll('.stud').length);
  await p.evaluate(() => document.querySelectorAll('.stud .tb[data-k="key"]').forEach(b => b.click())); await sleep(50);
  check('study cards: one per skill, all checked off', n === 4 && await p.evaluate(() => /All cards checked/.test(document.getElementById('sleft').textContent)), n);
  check('no page errors', errs.length === 0, errs.slice(0, 4));
  console.log(results.join('\n')); await b.close(); process.exit(fail ? 1 : 0);
})();
