/* No certificate below 70%: hub (game certs, review certs, unit exams), assignment games, and the standalone games load cleanly */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/';
const results = []; let fail = 0;
const check = (n, ok, info) => { results.push((ok ? 'PASS ' : 'FAIL ') + n + (info !== undefined ? '  ' + JSON.stringify(info) : '')); if (!ok) fail++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1366, height: 800 } });
  await ctx.route('**/town/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.TOWN_FIREBASE = null;' }));
  const errs = [];
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push('hub: ' + e.message));
  await p.goto(BASE + 'index.html'); await p.waitForFunction(() => typeof addGameCert === 'function' && typeof askReviewCert === 'function');
  const r = await p.evaluate(() => { S.certs = []; const u = ALL_UNITS ? null : null;
    return { low:addGameCert('ev:t1', 'Test', 'ap-econ', 60), none:addGameCert('ev:t2', 'Test', 'ap-econ', undefined), ok:addGameCert('ev:t3', 'Test', 'ap-econ', 85), n:S.certs.length }; }).catch(async () => p.evaluate(() => { S.certs = [];
    return { low:addGameCert('ev:t1', 'Test', 'ap-econ', 60), none:addGameCert('ev:t2', 'Test', 'ap-econ', undefined), ok:addGameCert('ev:t3', 'Test', 'ap-econ', 85), n:S.certs.length }; }));
  check('game certificates: 60% and missing scores are refused, 85% is issued', !r.low && !r.none && r.ok && r.n === 1, r);
  const up = await p.evaluate(() => { const c0 = S.certs.find(c => c.src === 'ev:t3').code; const lower = addGameCert('ev:t3', 'Test', 'ap-econ', 75); const higher = addGameCert('ev:t3', 'Test', 'ap-econ', 95);
    const c = S.certs.find(c => c.src === 'ev:t3'); return {lower, higher, score:c.score, n:S.certs.length, kept:(c.prevCodes || []).includes(c0)}; });
  check('a higher redo score upgrades the game certificate; a lower one doesn\'t', !up.lower && up.higher && up.score === 95 && up.n === 1 && up.kept, up);
  const uid = await p.evaluate(() => { for (const pk of allPacks()) for (const u of (pk.units || [])) if (u.id) return u.id; return null; });
  const rv = await p.evaluate(uid => { const box = document.getElementById('certAsk'); box.classList.add('hidden');
    askReviewCert(uid, 'Flashcards', 55); const low = !box.classList.contains('hidden');
    makeReviewCert(uid, 'Flashcards', 55); const lowMade = S.certs.some(c => c.kind === 'review');
    askReviewCert(uid, 'Flashcards', 90); const hi = !box.classList.contains('hidden'); box.classList.add('hidden');
    return {low, lowMade, hi}; }, uid);
  check('review certificates: not offered or made at 55%, offered at 90%', !rv.low && !rv.lowMade && rv.hi, rv);
  const ex = await p.evaluate(uid => { const old = S.cfg.examPass; S.cfg.examPass = 50; const v = examPass(); S.cfg.examPass = old;
    const n0 = S.certs.length; try { makeCert(uid, 65, false, 'exam'); } catch(e){} return {pass:v, made:S.certs.length - n0}; }, uid);
  check('unit exam pass mark can\'t go below 70%, and makeCert refuses 65%', ex.pass === 70 && ex.made === 0, ex);
  /* assignment game: finish with a low score */
  const ag = await ctx.newPage(); ag.on('pageerror', e => errs.push('ag: ' + e.message));
  await ag.goto(BASE + 'ag.html?g=data_desk'); await ag.waitForTimeout(800);
  const agTxt = await ag.evaluate(() => { const k = Object.keys(localStorage).find(k => k.startsWith('ag.')); return document.body.innerText.slice(0, 60); });
  check('assignment game page loads', agTxt.length > 0, agTxt);
  const agLow = await ag.evaluate(() => { const k = 'ag.data_desk'; const st = JSON.parse(localStorage.getItem(k) || '{}'); st.v = 1; st.stage = 'done'; st.score = 50; st.first = st.first || {}; st.boss = st.boss || {n:0, right:0, i:0}; localStorage.setItem(k, JSON.stringify(st)); location.reload(); }).then(() => ag.waitForTimeout(900)).then(() => ag.evaluate(() => document.body.innerText));
  check('assignment game at 50%: no certificate, play again instead', /certificate takes/i.test(agLow) && !/Certificate of Completion/i.test(agLow), agLow.slice(0, 120));
  const agHi = await ag.evaluate(() => { const k = 'ag.data_desk'; const st = JSON.parse(localStorage.getItem(k)); st.score = 80; localStorage.setItem(k, JSON.stringify(st)); location.reload(); }).then(() => ag.waitForTimeout(900)).then(() => ag.evaluate(() => document.body.innerText));
  check('assignment game at 80%: certificate shows', /Certificate of Completion/i.test(agHi), agHi.slice(0, 120));
  /* standalone pages parse and load without errors */
  for (const f of ['money_moves.html', 'counsel_ii.html', 'frq_writing_lab.html', 'econ_market_structures_assignment.html', 'cfe_review_quest.html', 'marginal_mastermind.html']) {
    const q = await ctx.newPage(); const e2 = []; q.on('pageerror', e => e2.push(e.message));
    await q.goto(BASE + f); await q.waitForTimeout(2500);
    check(f + ' loads with no errors', e2.length === 0, e2.slice(0, 2)); await q.close();
  }
  check('no hub errors', errs.length === 0, errs.slice(0, 4));
  console.log(results.join('\n')); await b.close(); process.exit(fail ? 1 : 0);
})();
