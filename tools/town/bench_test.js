/* Two judges on the bench (practice mode): small-claims cases and contested citations need both judges to agree.
   Each judge studies and votes; a split shows both votes and a bench conference; a ruling issues only when the votes match. */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/', SHOTS = process.env.SHOTS || '/tmp';
const results = []; let fail = 0;
const check = (n, ok, info) => { results.push((ok ? 'PASS ' : 'FAIL ') + n + (info !== undefined ? '  ' + JSON.stringify(info) : '')); if (!ok) fail++; };
const solve = p => p.evaluate(() => { let guard = 40; while (window._carW && guard--) { const st = window._carW; carAns(st.order.indexOf(st.q.a)); if (st.got >= st.need) carFinish(); else carNext(); } });
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route('**/town/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.TOWN_FIREBASE = null;' }));
  const errs = [];
  async function page(name){ const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message));
    await p.addInitScript(() => { try { if (!localStorage.getItem('town.admTab')) localStorage.setItem('town.admTab', 'all'); } catch(e){} Object.defineProperty(window, 'TOWN_FX', {configurable:true, get(){ return (k, d) => d; }, set(){} }); });
    await p.goto(BASE + 'index.html'); await p.waitForFunction(() => window.JUSTICE && window.CAREERS && TOWN.net, null, { timeout: 20000 });
    await p.evaluate(() => { document.querySelectorAll('body *').forEach(e => { if (/CHOOSE YOUR/i.test(e.textContent) && getComputedStyle(e).position === 'fixed') e.remove(); }); S.v2seen = '2.0'; }); return p; }
  const T = await page('teacher'); await T.evaluate(() => { localStorage.removeItem('town.db'); });
  const {code, cid} = await T.evaluate(async () => { await TOWN.net.teacherSignIn('t@t.test'); const r = await TOWN.net.createClass('3rd Period'); return {code:r.code, cid:r.cid}; });
  async function student(first){ const p = await page(first);
    await p.evaluate(async ([code, first]) => { S.tokens = 100; S.xp = 300; const r = await TOWN.net.join(code, first, 'Q', '1234'); if (r.ok) await TOWN.boot(); go('town'); }, [code, first]);
    await p.waitForTimeout(1300); await p.evaluate(() => { townCloseCard(); const w = document.getElementById('whatsnew'); w && w.remove(); }); return p; }
  const A = await student('Ana'), B = await student('Ben'), Cc = await student('Cy');
  const sid = p => p.evaluate(() => TOWN.CIV.SESS().sid);
  const [a, bb, c] = [await sid(A), await sid(B), await sid(Cc)];
  check('the Courthouse has 2 judge seats', await A.evaluate(() => TOWN.CAR.CAREERS.judge.seats === 2));
  await T.evaluate(async ([cid, a, b]) => { await TOWN.net.setClass(cid, {staff:{judge:[a, b]}, staffNames:{[a]:'Ana Q.', [b]:'Ben Q.'}}); }, [cid, a, bb]);
  await A.waitForTimeout(2500);
  const claim = () => T.evaluate(async cid => (await TOWN.net.store.list(`classes/${cid}/cases`)).filter(x => x.kind === 'claim').sort((x, y) => y.at - x.at)[0], cid);

  /* Cy files a small-claims case */
  await Cc.evaluate(async () => { carRequest('claim'); await carReq2('claim', 'trade'); }); await A.waitForTimeout(1500);
  let k = await claim();
  check('a small-claims case is filed', k && k.status === 'open', k && k.status);
  const pay0 = await A.evaluate(() => S.tokens), payB0 = await B.evaluate(() => S.tokens);

  /* Ana studies and votes for the plaintiff: not a ruling yet */
  await A.evaluate(() => { carGo('judge'); }); await A.waitForTimeout(400);
  const row = await A.evaluate(() => [...document.querySelectorAll('.cjob')].map(r => r.textContent).join('|'));
  check('the judges see the case with a vote count and "Study & vote"', /0\/2/.test(row) && /Study & vote/.test(row), row.slice(0, 160));
  await A.evaluate(id => carCase(id), k.id); await solve(A); await A.waitForTimeout(300);
  check('after studying, the vote sheet says both judges must agree', await A.evaluate(() => /one of two judges/.test(document.getElementById('certAsk').textContent)));
  await A.evaluate(id => carDecide(id, 'plaintiff'), k.id); await A.waitForTimeout(1500);
  k = await claim();
  check('one vote doesn\'t rule: the case stays open', k.status === 'open' && k.votes[a] === 'plaintiff' && !k.result, {st:k.status, v:k.votes});
  check('the other judge is told it\'s their turn', await B.evaluate(() => Object.keys((S.town.applied || {})).some(x => x.startsWith('benchv:'))));

  /* Ben disagrees: split */
  await B.evaluate(() => { carGo('judge'); }); await B.waitForTimeout(400);
  await B.evaluate(id => carCase(id), k.id); await solve(B); await B.waitForTimeout(300);
  await B.evaluate(id => carDecide(id, 'dismiss'), k.id); await B.waitForTimeout(1500);
  k = await claim();
  const split = await B.evaluate(() => { const t = document.getElementById('certAsk').textContent; return {warn:/Split decision/.test(t), conf:/Bench conference/.test(t), both:/Ana Q\./.test(t) && /Ben Q\./.test(t)}; });
  check('a split keeps the case open and shows both votes + the bench conference', k.status === 'open' && !k.result && split.warn && split.conf && split.both, split);
  await B.screenshot({ path: SHOTS + '/bench_split.png' });
  /* Ben explains; Ana reads it on the bench */
  await B.evaluate(async id => { document.getElementById('kNote').value = 'The trade receipt shows Cy got what was promised.'; await carNote(id); }, k.id); await A.waitForTimeout(1500);
  await A.evaluate(id => { townCloseCard(); carCase(id); }, k.id); await A.waitForTimeout(300);
  check('Ana opens the bench and reads Ben\'s note', await A.evaluate(() => /trade receipt/.test(document.getElementById('certAsk').textContent)));
  check('a bad word in a note is blocked', await A.evaluate(async id => { document.getElementById('kNote').value = 'this is shit'; await carNote(id); return /isn't allowed/.test(document.getElementById('kNoteErr').textContent); }, k.id));
  await A.evaluate(async id => { document.getElementById('kNote').value = 'Fair point. I will change my vote.'; await carNote(id); }, k.id);
  /* Ana changes her vote: now they agree */
  await A.evaluate(id => carVote(id, 'dismiss'), k.id); await A.waitForTimeout(2000);
  k = await claim();
  check('matching votes issue the ruling, signed by both judges', k.status === 'done' && k.result === 'dismiss' && /Ana Q\. & Ben Q\./.test(k.workerName), {st:k.status, r:k.result, w:k.workerName});
  await B.waitForTimeout(1500);
  const pays = {ana:(await A.evaluate(() => S.tokens)) - pay0, ben:(await B.evaluate(() => S.tokens)) - payB0};
  check('both judges get paid once', pays.ana > 0 && pays.ben > 0, pays);
  await Cc.waitForTimeout(800);
  check('the person who filed is told the court ruled', await Cc.evaluate(id => !!(S.town.applied || {})['case:' + id], k.id));

  /* contested citation: both judges vote in the Court tab */
  const cit = await T.evaluate(async ([cid, c]) => TOWN.net.store.add(`classes/${cid}/citations`, {to:c, toName:'Cy Q.', by:'t', byName:'Coach Smith', law:'litter', why:'Wrappers by the fountain', fine:2, status:'contested', week:'w', at:Date.now(), upd:Date.now()}), [cid, c]);
  await A.waitForTimeout(1500);
  await A.evaluate(id => jsRule(id, true), cit); await A.waitForTimeout(800);
  await B.evaluate(id => jsRule(id, false), cit); await B.waitForTimeout(1200);
  let ct = await A.evaluate(id => JUSTICE.cites.find(x => x.id === id), cit);
  check('a split on a contested citation keeps it contested', ct.status === 'contested' && !ct.ruled, {st:ct.status, v:ct.votes});
  await B.evaluate(() => { townCloseCard(); jsView('court'); w2Go('justice'); }); await B.waitForTimeout(600);
  check('the Court tab shows both votes, the split, and the conference box', await B.evaluate(() => { const t = document.body.innerText; return /Split decision/.test(t) && /Ana Q\./.test(t) && !!document.querySelector('.jsbench .knote input'); }));
  await B.screenshot({ path: SHOTS + '/bench_citation.png', fullPage: true });
  await B.evaluate(id => jsRule(id, true), cit); await B.waitForTimeout(1500);
  ct = await A.evaluate(id => JUSTICE.cites.find(x => x.id === id), cit);
  check('matching votes uphold the citation (fine stands), signed by both', ct.status === 'open' && ct.ruled === 'upheld' && /Ana Q\. & Ben Q\./.test(ct.ruledBy), {st:ct.status, r:ct.ruled, by:ct.ruledBy});

  /* one judge hired: rules alone */
  await T.evaluate(async ([cid, a]) => { await TOWN.net.setClass(cid, {staff:{judge:[a]}, staffNames:{[a]:'Ana Q.'}}); }, [cid, a]);
  await A.waitForTimeout(2000);
  await Cc.evaluate(async () => { carRequest('claim'); await carReq2('claim', 'price'); }); await A.waitForTimeout(1500);
  k = await claim();
  await A.evaluate(id => { townCloseCard(); carCase(id); }, k.id); await solve(A); await A.evaluate(id => carDecide(id, 'plaintiff'), k.id); await A.waitForTimeout(1500);
  k = await claim();
  check('with only one judge hired, that judge rules alone', k.status === 'done' && k.result === 'plaintiff', {st:k.status, r:k.result});
  check('no page errors', errs.length === 0, errs.slice(0, 4));
  console.log(results.join('\n')); await b.close(); process.exit(fail ? 1 : 0);
})();
