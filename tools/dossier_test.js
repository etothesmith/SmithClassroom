/* Budget Research Dossier (Coach Smith's Google Site, hosted locally): loads with no CDN, math, charts, autosave, XP on complete export, hub card next to the budget project */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/', SHOTS = process.env.SHOTS || '/tmp';
const results = []; let fail = 0;
const check = (n, ok, info) => { results.push((ok ? 'PASS ' : 'FAIL ') + n + (info !== undefined ? '  ' + JSON.stringify(info) : '')); if (!ok) fail++; };
const W = n => Array.from({length:n}, (_, i) => 'word' + i).join(' ');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
  await ctx.route('**/town/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.TOWN_FIREBASE = null;' }));
  const external = [];
  await ctx.route(/^https?:\/\/(?!localhost)/, r => { external.push(r.request().url()); r.abort(); });   // school network: nothing outside loads
  const errs = [];
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
  await p.goto(BASE + 'budget_dossier.html'); await p.waitForTimeout(600);
  check('no outside requests (Tailwind + Chart.js are local)', external.length === 0, external.slice(0, 3));
  check('Tailwind styles apply', await p.evaluate(() => getComputedStyle(document.querySelector('header')).backgroundColor === 'rgb(15, 23, 42)'));
  check('only stage 1 shows', await p.evaluate(() => !document.getElementById('stage-1').classList.contains('hidden') && document.getElementById('stage-2').classList.contains('hidden')));
  /* $55,000 → fed tax (2024 brackets) 40400 taxable → 1160 + 28800*.12 = 4616/yr = 384.67/mo */
  check('federal tax math', await p.evaluate(() => document.getElementById('dispFedTax').textContent) === '-$384.67');
  await p.fill('#inputGrossSalary', '64000');
  check('recalculates on input', await p.evaluate(() => document.getElementById('kpiGrossAnnual').textContent) === '$64,000.00');
  /* stage 6 charts */
  await p.click('[data-step="6"]'); await p.waitForTimeout(500);
  check('both charts draw', await p.evaluate(() => !!(Chart.getChart('chartExpenses') && Chart.getChart('chart503020'))));
  /* export before finishing → no XP */
  await p.click('#btnPrintDossier'); await p.waitForTimeout(400);
  let st = await p.evaluate(() => ({ printed: window.__printed, paid: !!JSON.parse(localStorage.getItem('budgetDossier.v1') || '{}').paid }));
  check('export works but no XP when unfinished', st.printed === 1 && !st.paid, st);
  /* finish the work */
  await p.fill('#metaStudentName', 'Test Student');
  await p.evaluate(([a, c]) => { ['respQ1','respQ2','respQ3','respQ4','respQ5','respQ6'].forEach(id => { const el = document.getElementById(id); el.value = a; el.dispatchEvent(new Event('input')); });
    const s = document.getElementById('respSynthesis'); s.value = c; s.dispatchEvent(new Event('input')); }, [W(80), W(160)]);
  await p.click('#btnQuickPrint'); await p.waitForTimeout(400);
  await p.click('#btnQuickPrint'); await p.waitForTimeout(400);
  st = await p.evaluate(() => ({ printed: window.__printed, paid: !!JSON.parse(localStorage.getItem('budgetDossier.v1') || '{}').paid,
    ob: JSON.parse(localStorage.getItem('world.outbox') || '[]').filter(e => e.id === 'budget_dossier').length }));
  check('complete export pays XP once', st.printed === 3 && st.paid && st.ob === 1, st);
  check('print copy has the student answers', await p.evaluate(() => document.getElementById('printSynthesis').textContent.split(' ').length === 160));
  await p.emulateMedia({ media: 'print' }); await p.screenshot({ path: SHOTS + '/dossier_print.png', fullPage: true }); await p.emulateMedia({ media: 'screen' });
  await p.reload(); await p.waitForTimeout(500);
  check('work autosaves and reloads', await p.evaluate(() => document.getElementById('metaStudentName').value === 'Test Student' && document.getElementById('inputGrossSalary').value === '64000'));
  /* hub card next to the budget project */
  const h = await ctx.newPage(); h.on('pageerror', e => errs.push('hub: ' + e.message));
  await h.goto(BASE + 'index.html'); await h.waitForFunction(() => typeof ASSIGNMENTS !== 'undefined');
  const cards = await h.evaluate(() => { const i = ASSIGNMENTS.findIndex(a => a.tab === 'budget'), a = ASSIGNMENTS[i + 1]; return a && {tab:a.tab, pack:a.pack, unit:a.unit, done:a.done(), budget:!!ASSIGNMENTS[i]}; });
  check('Econ Honors Unit 4 card right after the budget project (both kept)', cards && cards.tab === 'dossier' && cards.pack === 'econ-h' && cards.unit === 'eh-u4' && cards.budget && cards.done, cards);
  await h.evaluate(() => { TAB = 'dossier'; render(); }); await h.waitForTimeout(1500);
  check('opens inside Smith\'s Classroom', await h.evaluate(() => !!document.querySelector('iframe[src="budget_dossier.html"]')));
  await h.screenshot({ path: SHOTS + '/dossier_hub.png' });
  check('no page errors', errs.length === 0, errs.slice(0, 4));
  console.log(results.join('\n')); await b.close(); process.exit(fail ? 1 : 0);
})();
