/* "Play your classmates" pop-up: shows after the other sign-in cards, opens the Game Hall, then stops */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/', SHOTS = process.env.SHOTS || '/tmp';
const results = []; let fail = 0;
const check = (n, ok, info) => { results.push((ok ? 'PASS ' : 'FAIL ') + n + (info !== undefined ? '  ' + JSON.stringify(info) : '')); if (!ok) fail++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1366, height: 800 } });
  await ctx.route('**/town/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.TOWN_FIREBASE = null;' }));
  await ctx.route(/google|gstatic|firebase/, r => r.abort());
  const errs = [];
  const T = await ctx.newPage(); await T.goto(BASE + 'index.html'); await T.waitForFunction(() => window.TOWN && TOWN.net);
  await T.evaluate(() => localStorage.clear());
  const code = await T.evaluate(async () => { await TOWN.net.teacherSignIn('t@t.test'); return (await TOWN.net.createClass('AP Macro 5th')).code; });
  const A = await ctx.newPage(); A.on('pageerror', e => errs.push(e.message));
  await A.goto(BASE + 'index.html'); await A.waitForFunction(() => window.TOWN && TOWN.net);
  await A.evaluate(async code => { S.myCourses = []; const r = await TOWN.net.join(code, 'Lia', 'P', '1234'); if (r.ok) await TOWN.boot(); }, code);
  const order = [];
  for (let i = 0; i < 40; i++) {
    await A.waitForTimeout(700);
    const st = await A.evaluate(() => { const c = document.getElementById('certAsk'), open = c && !c.classList.contains('hidden');
      return open ? (/TO-DO/i.test(c.innerText) ? 'todo' : /Apply for a job/.test(c.innerText) ? 'job' : 'card') : document.getElementById('u5Pop') ? 'u5' : document.getElementById('gamesPop') ? 'games' : ''; });
    if (st && order[order.length - 1] !== st) order.push(st);
    if (st === 'games') break;
    if (st === 'todo' || st === 'job' || st === 'card') await A.evaluate(() => townCloseCard());
    if (st === 'u5') await A.evaluate(() => u5PopClose());
  }
  check('sign-in cards come one at a time: to-do, job reminder, Unit 5, then Game Hall', order.join(',') === 'todo,job,u5,games', order);
  const txt = await A.evaluate(() => document.getElementById('gamesPop').innerText);
  check('it lists the 7 games and how a match works', (txt.match(/Smackdown|Chess|Checkers|Blackjack|Four in a Row|Color Clash|Rock Paper Scissors/g) || []).length === 7 && /5 class questions/.test(txt), txt.slice(0, 80));
  await A.screenshot({ path: SHOTS + '/games_pop.png' });
  await A.evaluate(() => [...document.querySelectorAll('#gamesPop button')].find(b => /Open the Game Hall/.test(b.textContent)).click()); await A.waitForTimeout(900);
  check('the button opens the Game Hall', await A.evaluate(() => TOWN.tt === 'games' && !document.getElementById('gamesPop') && !!TOWN.town().gamesSeen));
  const again = await A.evaluate(async () => { TOWN.town().gamesPop = {d:'old', n:1}; GAMEHALL.gamesPop(); return !!document.getElementById('gamesPop'); });
  check('after visiting the Game Hall it does not pop up again', !again);
  const cap = await A.evaluate(async () => { const t = TOWN.town(); delete t.gamesSeen; t.gamesPop = {d:'old', n:3}; GAMEHALL.gamesPop(); return !!document.getElementById('gamesPop'); });
  check('it stops after 3 days even without a visit', !cap);
  const today = await A.evaluate(async () => { const t = TOWN.town(); t.gamesPop = {d:TOWN.CIV.day(), n:1}; GAMEHALL.gamesPop(); return !!document.getElementById('gamesPop'); });
  check('only once a day', !today);
  check('no page errors', errs.length === 0, errs.slice(0, 3));
  console.log(results.join('\n')); await b.close(); process.exit(fail ? 1 : 0);
})();
