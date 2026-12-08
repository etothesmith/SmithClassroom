/* Final Exam Review: every unit has reminders + hints for every question; the 25-minute session walks every unit,
   hints/50-50 work, missed questions come back, a full session at 70%+ pays a certificate + XP once a day;
   Game Show Warm-up runs on Smith's Challenge rules; Must-Know sheet; Spanish; hub cards + game-show prep link. */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/', SHOTS = process.env.SHOTS || '/tmp';
const results = []; let fail = 0;
const check = (n, ok, info) => { results.push((ok ? 'PASS ' : 'FAIL ') + n + (info !== undefined ? '  ' + JSON.stringify(info) : '')); if (!ok) fail++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } });
  await ctx.route('**/town/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.TOWN_FIREBASE = null;' }));
  const errs = [];
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('fr.fast', '1'); } catch(e){} });

  /* ---- coverage: every unit of every course has reminders, and every question gets a real hint */
  await p.goto(BASE + 'final_review.html'); await p.waitForFunction(() => window.FR);
  const cov = await p.evaluate(() => { const out = {}; const D = window.FINAL_REVIEW;
    Object.keys(D.courses).forEach(pid => { const pk = PACKS.find(x => x.id === pid); if (!pk) { out[pid] = 'no pack'; return; }
      pk.units.forEach(u => { const r = D.units[u.id]; if (u.id === 'gov-u6' && r) return;   /* scenarios: hinted by keyword across Gov units 1–5 */ const mc = u.items.filter(i => i.type === 'mcq');
        if (!r || r.must.length < 4) out[u.id] = 'few reminders';
        else { const noTopic = mc.filter(i => i.topic && !r.hints[i.topic]).length; if (noTopic) out[u.id] = noTopic + ' topics without a hint';
          if (r.must.some(m => !m[0] || !m[1])) out[u.id] = 'missing a translation'; } }); });
    return out; });
  check('every unit in all 4 courses has must-know reminders (EN+ES) and a hint for every topic', Object.keys(cov).length === 0, cov);

  const tcov = await p.evaluate(() => { const bad = {}; PACKS.filter(p => window.FINAL_REVIEW.courses[p.id]).forEach(p => p.units.forEach(u => { const c = (window.FINAL_TEACH || {})[u.id] || [];
      if (c.length < 3) bad[u.id] = c.length + ' cards'; else if (c.some(x => x.length !== 3 || x.some(y => !y[0] || !y[1]))) bad[u.id] = 'incomplete card'; })); return bad; });
  check('⚡ Quick Teach: every unit has 3+ cards with a fun example (EN+ES)', Object.keys(tcov).length === 0, tcov);

  /* ---- home */
  await p.goto(BASE + 'final_review.html?pack=ap-econ&name=Ana%20Q'); await p.waitForFunction(() => window.FR);
  const home = await p.evaluate(() => ({units:document.querySelectorAll('.unit').length, t:document.body.innerText}));
  check('home: 6 AP Macro units with AP weights, 25-minute review, warm-up and sheet', home.units === 6 && /AP exam weight: 20–30%/.test(home.t) && /25-Minute Review/.test(home.t) && /Game Show Warm-up/.test(home.t) && /Must-Know Sheet/.test(home.t), {units:home.units});
  await p.screenshot({ path: SHOTS + '/fr_home.png', fullPage: true });

  /* ---- ⚡ Quick Teach */
  await p.evaluate(() => FR.teach()); await sleep(80);
  check('Quick Teach menu lists every unit', await p.evaluate(() => document.querySelectorAll('.grid .btn').length === 6 && /Teach me every unit/.test(document.body.innerText)));
  await p.evaluate(() => FR.teach('ap-m1', true)); await sleep(80);
  const tc = await p.evaluate(() => ({big:document.querySelector('.teach .big').textContent, fun:document.querySelector('.fun').textContent, dots:document.querySelectorAll('.dots i').length}));
  check('a teach card: title, idea and a 🎉 fun example', /Opportunity cost/.test(tc.big) && /lawn-mowing/.test(tc.fun) && tc.dots === 4, tc);
  await p.screenshot({ path: SHOTS + '/fr_teach.png' });
  for (let i = 0; i < 4; i++) { await p.click('#qtn'); await sleep(40); }
  check('after the cards: a 2-question quick check with a hint', await p.evaluate(() => /Quick check 1\/2/i.test(document.body.innerText) && !!document.getElementById('qhb')));
  for (let i = 0; i < 2; i++) { await p.evaluate(() => { const q = document.querySelector('.q').textContent; const it = PACKS.flatMap(x => x.units).flatMap(u => u.items).find(i => i.q.en === q);
      [...document.querySelectorAll('.opt')].find(b => +b.dataset.i === it.a).click(); }); await sleep(40); await p.evaluate(() => FR._qc()); await sleep(40); }
  const td = await p.evaluate(() => ({t:document.body.innerText, taught:!!FR.state.taught['ap-m1']}));
  check('unit marked taught, with "Next unit" to keep going', td.taught && /2\/2/.test(td.t) && /Next unit: Macro Unit 2/.test(td.t), {taught:td.taught});
  await p.evaluate(() => [...document.querySelectorAll('button')].find(b => /Next unit/.test(b.textContent)).click()); await sleep(60);
  check('"Next unit" opens unit 2\'s lesson', await p.evaluate(() => /Indicators/i.test(document.body.innerText) && !!document.querySelector('.teach')));
  await p.evaluate(() => FR.home()); await sleep(40);
  check('home shows Quick Teach progress', await p.evaluate(() => /1\/6 units taught/.test(document.body.innerText)));

  /* ---- session: with no Quick Check yet, the review sends the student to it first */
  await p.evaluate(() => FR.start()); await sleep(80);
  check('no plan yet → the 25-minute review starts with the Quick Check', await p.evaluate(() => !FR.session && !!FR.quick));
  /* (the Quick Check itself is covered by tools/mastery_test.js) pretend it was taken with nothing found yet */
  await p.evaluate(() => { FR.state.diag['ap-econ'] = {at:Date.now(), day:'2026-12-07', n:0, ok:0, acc:0}; FR.home(); });
  /* ---- session: focus-skill card → questions, hint, 50/50 */
  await p.evaluate(() => FR.start()); await sleep(150);
  const rem = await p.evaluate(() => ({skill:FR.session.skill, unit:FR.session.unit, key:/Key idea/.test(document.body.innerText), must:document.querySelectorAll('.remember li').length}));
  check('session opens on a focus skill with its key idea and a must-know', !!rem.skill && rem.key && rem.must >= 1, rem);
  await p.screenshot({ path: SHOTS + '/fr_remember.png' });
  await p.click('#go'); await sleep(100);
  await p.click('#hb'); await sleep(50);
  const hint = await p.evaluate(() => (document.querySelector('.hintbox') || {}).textContent || '');
  check('💡 Hint shows a real hint', hint.length > 30, hint.slice(0, 80));
  await p.click('#fb5'); await sleep(50);
  check('✂️ 50/50 removes two wrong answers', await p.evaluate(() => document.querySelectorAll('.opt.gone').length === 2 && !document.querySelector('.opt.gone[data-i]') === false));
  await p.screenshot({ path: SHOTS + '/fr_question.png' });
  /* miss it on purpose */
  const missed = await p.evaluate(() => { const q = document.querySelector('.q').textContent; const it = PACKS.flatMap(x => x.units).flatMap(u => u.items).find(i => i.q.en === q);
    const w = [...document.querySelectorAll('.opt:not(.gone)')].find(b => +b.dataset.i !== it.a); w.click(); return it.id; });
  await sleep(150);
  const fb = await p.evaluate(() => ({no:!!document.querySelector('.fb.no'), rem:/Remember/.test((document.querySelector('#res .remember') || {}).textContent || ''), back:/come back/.test(document.body.innerText)}));
  check('a miss shows the right answer, a matching reminder, and "this will come back"', fb.no && fb.rem && fb.back, fb);
  await p.screenshot({ path: SHOTS + '/fr_miss.png', fullPage: true });
  /* answer the next ones right until the missed one returns */
  const answerRight = () => p.evaluate(() => { const q = document.querySelector('.q'); if (!q) { const g = document.getElementById('go'); if (g && !g.disabled) { g.click(); return 'remember'; } return 'wait'; }
    const nx = document.getElementById('nx'); if (nx) { if (!nx.disabled) nx.click(); return 'next'; }
    const it = PACKS.flatMap(x => x.units).flatMap(u => u.items).find(i => i.q.en === q.textContent || (i.q.es === q.textContent));
    const ok = [...document.querySelectorAll('.opt')].find(b => +b.dataset.i === it.a); ok.click(); return document.querySelector('.again') ? 'again:' + it.id : 'ok'; });
  let cameBack = false, steps = 0;
  while (steps++ < 60) { const r = await answerRight(); if (r === 'again:' + missed) { cameBack = true; break; } await sleep(r === 'wait' ? 120 : 30); }
  check('the missed question comes back later in the session, labelled "Back again"', cameBack);
  const units = await p.evaluate(() => Object.keys(FR.session.perSkill).length);
  check('the session moves on through the skills (up to 3 questions each)', units >= 2, units);
  /* run out the clock, answering right */
  await p.evaluate(() => FR._tick(9999));
  for (let i = 0; i < 20; i++) { const r = await answerRight(); if (await p.evaluate(() => /25 minutes done/.test(document.body.innerText))) break; await sleep(60); }
  const end = await p.evaluate(() => ({t:document.body.innerText, s:FR.state.sessions.slice(-1)[0], ob:JSON.parse(localStorage.getItem('world.outbox') || '[]')}));
  check('25 minutes done: summary with accuracy, per-unit table and "focus next time"', /25 minutes done/.test(end.t) && /Next time, focus on/.test(end.t) && end.s && end.s.full, {acc:end.s && end.s.acc});
  check('70%+ full session → certificate (Trophy Hall) + 150 XP', end.ob.some(e => e.type === 'cert' && e.id === 'final_review_ap-econ' && e.score >= 70) && end.ob.filter(e => e.type === 'award' && /^final_review_ap-econ_/.test(e.id)).length === 1, end.ob.map(e => e.type + ':' + e.id));
  await p.screenshot({ path: SHOTS + '/fr_done.png', fullPage: true });
  /* a second session the same day: certificate can improve, but no second XP */
  await p.evaluate(() => FR.start()); await sleep(100);
  for (let i = 0; i < 12 && await p.evaluate(() => FR.session && FR.session.n < 3); i++) { await answerRight(); await sleep(60); }
  await p.evaluate(() => FR._tick(9999));
  for (let i = 0; i < 20; i++) { await answerRight(); if (await p.evaluate(() => /25 minutes done/.test(document.body.innerText))) break; await sleep(60); }
  check('the daily XP is paid only once per day', await p.evaluate(() => JSON.parse(localStorage.getItem('world.outbox') || '[]').filter(e => e.type === 'award').length === 1 && /already earned/.test(document.body.innerText)));
  check('home shows mastery from the sessions', await p.evaluate(() => { FR.home(); return [...document.querySelectorAll('.pill')].some(x => /Building|locked/.test(x.textContent)); }));

  /* ---- a low-score session: no certificate */
  await p.evaluate(() => { localStorage.removeItem('world.outbox'); FR.start(); }); await sleep(100); await p.evaluate(() => document.getElementById('go').click()); await sleep(50);
  for (let i = 0; i < 4; i++) { await p.evaluate(() => { const nx = document.getElementById('nx'); if (nx) return; const q = document.querySelector('.q'); if (!q) { const g = document.getElementById('go'); g && g.click(); return; }
      const it = PACKS.flatMap(x => x.units).flatMap(u => u.items).find(i => i.q.en === q.textContent); [...document.querySelectorAll('.opt')].find(b => +b.dataset.i !== it.a).click(); });
    await sleep(120); await p.evaluate(() => { const nx = document.getElementById('nx'); if (nx) { nx.disabled = false; nx.click(); } }); await sleep(80); }
  await p.evaluate(() => FR._tick(9999)); await sleep(50);
  for (let i = 0; i < 6; i++) { await p.evaluate(() => { const q = document.querySelector('.q'); const nx = document.getElementById('nx'); if (nx) { nx.disabled = false; nx.click(); return; } if (!q) { const g = document.getElementById('go'); g && g.click(); return; }
      const it = PACKS.flatMap(x => x.units).flatMap(u => u.items).find(i => i.q.en === q.textContent); [...document.querySelectorAll('.opt')].find(b => +b.dataset.i !== it.a).click(); }); await sleep(100); if (await p.evaluate(() => /25 minutes done/.test(document.body.innerText))) break; }
  check('under 70%: no certificate, told what it takes', await p.evaluate(() => !JSON.parse(localStorage.getItem('world.outbox') || '[]').some(e => e.type === 'cert') && /You need 70%/.test(document.body.innerText)));

  /* ---- Game Show Warm-up */
  await p.evaluate(() => FR.warm()); await sleep(100);
  const board = await p.evaluate(() => ({tiles:document.querySelectorAll('.tile').length, heads:document.querySelectorAll('.board .h').length, rules:/How Tuesday's game show works/.test(document.body.innerText)}));
  check('warm-up board: 6 categories × 4 values + Tuesday rules', board.tiles === 24 && board.heads === 6 && board.rules, board);
  await p.screenshot({ path: SHOTS + '/fr_board.png', fullPage: true });
  /* pick a normal tile: options hidden while reading, then shown */
  const sp = await p.evaluate(() => FR.game.special);
  const pickTile = async () => p.evaluate(sp => { const tiles = [...document.querySelectorAll('.tile:not(:disabled)')]; const n = document.querySelectorAll('.board .h').length;
    const t = tiles.find(t => { const idx = [...document.querySelectorAll('.tile')].indexOf(t); return !(idx % n === sp[0] && Math.floor(idx / n) === sp[1]); }) || tiles[0]; t.click(); }, sp);
  await pickTile(); await sleep(80);
  check('3-second read: answers hidden at first', await p.evaluate(() => getComputedStyle(document.getElementById('gopts')).visibility === 'hidden'));
  await sleep(1300);
  check('then the answers appear', await p.evaluate(() => getComputedStyle(document.getElementById('gopts')).visibility === 'visible'));
  await p.evaluate(() => { const q = document.querySelector('.q').textContent; const it = PACKS.flatMap(x => x.units).flatMap(u => u.items).find(i => i.q.en === q); [...document.querySelectorAll('#gopts .opt')].find(b => +b.dataset.i === it.a).click(); });
  await sleep(100);
  check('a right answer scores the tile value', await p.evaluate(() => FR.game.score > 0 && FR.game.ok === 1));
  /* the Smith's Special asks for a wager first */
  await p.evaluate(() => document.getElementById('gnx').click()); await sleep(50);
  await p.evaluate(sp => { const n = document.querySelectorAll('.board .h').length; document.querySelectorAll('.tile')[sp[1] * n + sp[0]].click(); }, sp); await sleep(80);
  check("a hidden ⭐ Smith's Special asks for a wager before the clue", await p.evaluate(() => /Smith's Special/.test(document.body.innerText) && !!document.getElementById('wg')));
  await p.evaluate(() => document.getElementById('wgo').click()); await sleep(1300);
  await p.evaluate(() => { const q = document.querySelector('.q').textContent; const it = PACKS.flatMap(x => x.units).flatMap(u => u.items).find(i => i.q.en === q); [...document.querySelectorAll('#gopts .opt')].find(b => +b.dataset.i === it.a).click(); });
  await sleep(80); await p.evaluate(() => document.getElementById('gnx').click());
  /* play out the board quickly */
  for (let k = 0; k < 20; k++) {
    if (!(await p.evaluate(() => !!document.querySelector('.tile:not(:disabled)')))) break;
    await p.evaluate(() => { document.querySelector('.tile:not(:disabled)').click(); }); await sleep(60);
    if (await p.evaluate(() => !!document.getElementById('wgo'))) await p.evaluate(() => document.getElementById('wgo').click());
    await sleep(1250);
    await p.evaluate(() => { const q = document.querySelector('.q'); if (!q) return; const it = PACKS.flatMap(x => x.units).flatMap(u => u.items).find(i => i.q.en === q.textContent); const b = [...document.querySelectorAll('#gopts .opt')].find(b => +b.dataset.i === it.a); b && !b.disabled && b.click(); });
    await sleep(60); await p.evaluate(() => { const g = document.getElementById('gnx'); g && g.click(); }); await sleep(60);
  }
  const fin = await p.evaluate(() => /Final Smith/i.test(document.body.innerText));
  if (!fin) console.log('DEBUG', await p.evaluate(() => JSON.stringify({n:FR.game && FR.game.n, t:document.body.innerText.slice(0, 200)})));
  check('after 16 clues: Final Smith wager on your weakest unit', fin);
  await p.evaluate(() => document.getElementById('fgo').click()); await sleep(1300);
  await p.evaluate(() => { const q = document.querySelector('.q'); const it = PACKS.flatMap(x => x.units).flatMap(u => u.items).find(i => i.q.en === q.textContent); [...document.querySelectorAll('#gopts .opt')].find(b => +b.dataset.i === it.a).click(); });
  await sleep(400); await p.evaluate(() => document.getElementById('gnx').click()); await sleep(100);
  check('final score + personal best saved', await p.evaluate(() => /personal best/.test(document.body.innerText) && FR.state.warm['ap-econ'] > 0));

  /* ---- sheet + Spanish */
  await p.evaluate(() => FR.sheet()); await sleep(80);
  check('Must-Know Sheet lists every unit (with fun examples) + test-day reminders', await p.evaluate(() => document.querySelectorAll('.sheet h3').length === 7 && /Fun examples/.test(document.body.innerText)));
  await p.evaluate(() => FR.lang('es')); await p.evaluate(() => FR.sheet()); await sleep(50);
  check('Spanish toggle switches the reminders', await p.evaluate(() => /Costo de oportunidad/.test(document.body.innerText)));
  await p.evaluate(() => FR.lang('en'));

  /* ---- the other courses load */
  for (const [pid, n] of [['econ-h', 4], ['us-gov', 6], ['ap-gov', 5]]) {
    await p.evaluate(pid => FR.course(pid), pid); await sleep(60);
    check(`${pid}: ${n} units on the home screen`, await p.evaluate(n => document.querySelectorAll('.unit').length === n, n));
  }
  await p.evaluate(() => { FR.course('us-gov'); FR.state.diag['us-gov'] = {at:Date.now(), day:'2026-12-07', n:0, ok:0, acc:0}; FR.start(); }); await sleep(80);
  await p.evaluate(() => { const g = document.getElementById('go'); g && g.click(); }); await sleep(80);
  check('Gov Honors questions get hints too (incl. untagged ones)', await p.evaluate(() => { document.getElementById('hb').click(); return (document.querySelector('.hintbox') || {}).textContent.length > 30; }));

  /* ---- the hub */
  const h = await ctx.newPage(); h.on('pageerror', e => errs.push('hub: ' + e.message));
  await h.goto(BASE + 'index.html'); await h.waitForFunction(() => typeof ASSIGNMENTS !== 'undefined');
  const cards = await h.evaluate(() => ASSIGNMENTS.filter(a => a.tab === 'final').map(a => a.pack));
  check('a Final Exam Review card for all four courses', ['econ-h','us-gov','ap-econ','ap-gov'].every(x => cards.includes(x)), cards);
  await h.evaluate(() => { document.querySelectorAll('body *').forEach(e => { if (/CHOOSE YOUR/i.test(e.textContent) && getComputedStyle(e).position === 'fixed') e.remove(); }); ASSIGN_PACK = 'us-gov'; TAB = 'final'; render(); }); await sleep(800);
  check('opens inside Smith\'s Classroom for the right class', await h.evaluate(() => { const f = document.querySelector('iframe'); return !!f && /final_review\.html\?pack=us-gov/.test(f.getAttribute('src')); }));
  await h.evaluate(() => { TAB = 'showprep'; render(); }); await sleep(300);
  check('"Study for the game show" links to the Final Review for each class', await h.evaluate(() => /Final exam week/i.test(document.body.innerText) && [...document.querySelectorAll('button')].filter(b => /TAB='final'/.test(b.getAttribute('onclick') || '')).length === 4));
  check('no page errors', errs.length === 0, errs.slice(0, 4));
  console.log(results.join('\n')); await b.close(); process.exit(fail ? 1 : 0);
})();
