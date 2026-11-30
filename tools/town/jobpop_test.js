/* login job reminder: shows on every login without a job, links to each job and the jobs list; daily for job holders */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/', SHOTS = process.env.SHOTS || '/tmp';
const results = []; let fail = 0;
const check = (n, ok, info) => { results.push((ok ? 'PASS ' : 'FAIL ') + n + (info !== undefined ? '  ' + JSON.stringify(info) : '')); if (!ok) fail++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1366, height: 800 } });
  await ctx.route('**/town/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.TOWN_FIREBASE = null;' }));
  const errs = [];
  async function page(name){ const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message));
    await p.goto(BASE + 'index.html'); await p.waitForFunction(() => window.CAREERS && TOWN.net, null, { timeout: 20000 });
    await p.evaluate(() => { document.querySelectorAll('body *').forEach(e => { if (/CHOOSE YOUR/i.test(e.textContent) && getComputedStyle(e).position === 'fixed') e.remove(); }); S.v2seen = '2.0'; }); return p; }
  const T = await page('teacher'); await T.evaluate(() => localStorage.removeItem('town.db'));
  const code = await T.evaluate(async () => { await TOWN.net.teacherSignIn('t@t.test'); return (await TOWN.net.createClass('AP Macro 1st')).code; });
  const A = await page('Ana');
  await A.evaluate(async code => { const r = await TOWN.net.join(code, 'Ana', 'Q', '1234'); if (r.ok) await TOWN.boot(); }, code);
  await A.waitForTimeout(2600);
  check('the daily to-do card shows first', await A.evaluate(() => /TO-DO/i.test(document.getElementById('certAsk').innerText)));
  await A.evaluate(() => townCloseCard()); await A.waitForTimeout(1600);
  const card = await A.evaluate(() => { const b = document.getElementById('certAsk'); return {open:b && !b.classList.contains('hidden'), txt:b ? b.innerText : '', jobs:b ? b.querySelectorAll('.kopen button').length : 0, all:b ? /See all the jobs/.test(b.innerText) : false}; });
  check('login without a job: the apply reminder pops up', card.open && /Apply for a job/.test(card.txt), card.txt.slice(0, 80));
  check('it links to every open job and to the full jobs list', card.jobs >= 10 && card.all, {jobs:card.jobs});
  check('the Unit 5 pop-up waits its turn', await A.evaluate(() => !document.getElementById('u5Pop')));
  await A.screenshot({ path: SHOTS + '/jobpop.png' });
  await A.evaluate(() => [...document.querySelectorAll('#certAsk .kopen button')][0].click()); await A.waitForTimeout(900);
  const where = await A.evaluate(() => ({tt:TOWN.tt, apply:!!document.querySelector('button[onclick^="carApply"]')}));
  check('a job button opens that job with an Apply button', where.tt === 'downtown' && where.apply, where);
  await A.waitForTimeout(2600);
  check('then the Unit 5 pop-up shows', await A.evaluate(() => !!document.getElementById('u5Pop')));
  await A.evaluate(() => u5PopClose());
  /* same visit: no repeat; new login (new page = new visit): shows again */
  await A.evaluate(() => { TOWN.boot && 0; }); 
  const again = await A.evaluate(async () => { document.getElementById('certAsk').classList.add('hidden'); await TOWN.boot(); await new Promise(r => setTimeout(r, 2200)); return /Apply for a job/.test(document.getElementById('certAsk').innerText) && !document.getElementById('certAsk').classList.contains('hidden'); });
  check('not repeated in the same visit', !again);
  const A2 = await page('Ana again'); await A2.evaluate(() => sessionStorage.clear()); await A2.reload(); await A2.waitForFunction(() => window.CAREERS && TOWN.net); await A2.waitForTimeout(3000); if (await A2.evaluate(() => /TO-DO/i.test(document.getElementById('certAsk').innerText))) { await A2.evaluate(() => townCloseCard()); await A2.waitForTimeout(1600); }
  const nx = await A2.evaluate(() => { const b = document.getElementById('certAsk'); return {open:b && !b.classList.contains('hidden'), t:b.innerText.slice(0, 60), sess:!!TOWN.CIV.SESS()}; });
  check('shows again on the next login', nx.open && /Apply for a job/.test(nx.t), nx);
  check('no page errors', errs.length === 0, errs.slice(0, 5));
  console.log(results.join('\n')); await b.close(); process.exit(fail ? 1 : 0);
})();
