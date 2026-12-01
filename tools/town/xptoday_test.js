/* "Earn 20/50 XP today" jobs count XP for a brand-new student (start of 0 XP) */
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext(); await ctx.route('**/town/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.TOWN_FIREBASE = null;' }));
  const T = await ctx.newPage(); await T.goto('http://localhost:8765/index.html'); await T.waitForFunction(() => window.TOWN && TOWN.net);
  await T.evaluate(() => localStorage.clear());
  const code = await T.evaluate(async () => { await TOWN.net.teacherSignIn('t@t.test'); return (await TOWN.net.createClass('P1')).code; });
  const A = await ctx.newPage(); const errs = []; A.on('pageerror', e => errs.push(e.message)); await A.goto('http://localhost:8765/index.html'); await A.waitForFunction(() => window.TOWN && TOWN.net);
  const r = await A.evaluate(async code => { S.xp = 0; const r = await TOWN.net.join(code, 'Zoe', 'K', '1234'); if (r.ok) await TOWN.boot(); await new Promise(x => setTimeout(x, 800));
    const j = TOWN.CIV.civ().jobs; j.picks = ['study', 'study50', 'answer10']; j.xp0 = 0; S.xp = 0;
    const before = TOWN.CIV.xpToday(); award(30, 0); const after = TOWN.CIV.xpToday(); const C = window.CIVIC;
    return {before, after, studyDone:C.jobDone('study'), study50:C.jobDone('study50'), todo:TODAY.items().filter(i => /XP/.test(i.t)).map(i => i.t)}; }, code);
  console.log(JSON.stringify(r), errs); await b.close(); process.exit(r.before === 0 && r.after === 30 && r.studyDone && !r.study50 && r.todo.some(t => /30 XP/.test(t)) ? 0 : 1); })();
