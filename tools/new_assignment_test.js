/* "New assignment" notifications: the Final Exam Review is the first new assignment; older ones are already seen.
   Tags show on the campus bulletin board, the class Assignments button, the bulletin page and the card;
   opening the assignment clears them, and that sticks after a reload. Adding a new assignment lights it up. */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/', SHOTS = process.env.SHOTS || '/tmp';
let fail = 0; const out = [];
const check = (n, ok, info) => { out.push((ok ? 'PASS ' : 'FAIL ') + n + (info !== undefined ? '  ' + JSON.stringify(info) : '')); if (!ok) fail++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } });
  await ctx.route('**/town/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.TOWN_FIREBASE = null;' }));
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  /* an existing student: saved before this feature, enrolled in Econ Honors only */
  await p.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1');
    localStorage.clear(); localStorage.setItem('smiths.save', JSON.stringify({name:'Ana', myCourses:['econ-h'], lang:'en', langChosen:true, avatar:{}})); } });
  await p.goto(BASE + 'index.html'); await p.waitForFunction(() => window.ASSIGN_READY && typeof render === 'function'); await sleep(400);
  /* clear any fixed-position splash so screenshots show the hub */
  await p.evaluate(() => { try { hideTitle(); } catch(e){} }); await sleep(600);
  await p.evaluate(() => [...document.querySelectorAll('#whatsnew,.modal,[role=dialog]')].forEach(e => e.remove()));
  await p.evaluate(() => { TAB = 'campus'; S.campusView = 'map'; render(); }); await sleep(200);
  const st = await p.evaluate(() => ({news:newAssigns().map(a => a.title + '|' + a.pack), flag:(document.querySelector('.bld .newflag') || {}).textContent || '', seeded:Object.keys(S.aSeen || {}).length, total:ASSIGNMENTS.length}));
  check('only the Final Exam Review is new (older assignments count as seen)', st.news.length === 1 && st.news[0] === 'Final Exam Review|econ-h' && st.seeded === st.total - 4, st);
  check('campus Assignments board shows "🆕 New assignment"', /New assignment/.test(st.flag), st.flag);
  const due = await p.evaluate(() => { const c = document.querySelector('.duecard.isnew'); return c ? c.innerText : ''; });
  check('the bulletin strip lists it first with a NEW chip', /NEW/.test(due) && /Final Exam Review/.test(due), due);
  await sleep(1200); await p.screenshot({ path: SHOTS + '/new_campus.png', fullPage: true });
  /* list view too */
  await p.evaluate(() => { S.campusView = 'list'; render(); }); await sleep(100);
  check('list view shows it too', await p.evaluate(() => /New assignment/.test(document.querySelector('.listview').innerText)));
  /* class page button */
  await p.evaluate(() => { TAB = 'pack:econ-h'; render(); }); await sleep(200);
  const btn = await p.evaluate(() => { const b = [...document.querySelectorAll('.bigbtn')].find(x => /Assignments/.test(x.innerText)); return b ? b.innerText : ''; });
  check('Econ Honors "Assignments" button says "New assignment"', /New assignment/.test(btn), btn.replace(/\n/g, ' '));
  await p.screenshot({ path: SHOTS + '/new_class.png' });
  /* the bulletin page */
  await p.evaluate(() => { TAB = 'assignments'; render(); }); await sleep(200);
  const pg = await p.evaluate(() => ({h:document.querySelector('h1').innerText, cards:[...document.querySelectorAll('.panel.isnew')].map(c => c.innerText.split('\n').slice(0, 2).join(' '))}));
  check('Assignments page: header tag + the Final Review card marked NEW (one card)', /New assignment/.test(pg.h) && pg.cards.length === 1 && /Final Exam Review/.test(pg.cards[0]), pg);
  await p.screenshot({ path: SHOTS + '/new_page.png', fullPage: true });
  /* open it: tags clear */
  await p.evaluate(() => [...document.querySelectorAll('.panel.isnew .btn.primary')][0].click()); await sleep(300);
  check('opening it goes to the Final Review', await p.evaluate(() => TAB === 'final'));
  await p.evaluate(() => { TAB = 'campus'; S.campusView = 'map'; render(); }); await sleep(150);
  check('after opening, the tag is gone', await p.evaluate(() => !document.querySelector('.newflag') && !document.querySelector('.duecard.isnew') && newAssigns().length === 0));
  await p.reload(); await p.waitForFunction(() => window.ASSIGN_READY); await sleep(300);
  check('…and stays gone after a reload', await p.evaluate(() => newAssigns().length === 0 && !!S.aSeen));
  /* teacher adds a new assignment later: it lights up automatically */
  await p.evaluate(() => { ASSIGNMENTS.push({pack:'econ-h', unit:'eh-u2', tab:'final', title:'Brand New Lab', icon:'🧪', color:'#c00', tag:{en:'Unit 2 Lab', es:'Lab'}, blurb:{en:'x', es:'x'}}); TAB = 'campus'; render(); }); await sleep(150);
  check('a newly added assignment shows "New assignment" with no extra setup', await p.evaluate(() => /New assignment/.test((document.querySelector('.newflag') || {}).textContent || '')));
  await p.evaluate(() => { TAB = 'pack:econ-h'; render(); }); await sleep(150);
  check('…including on its unit\'s Assignments button', await p.evaluate(() => [...document.querySelectorAll('.bigbtn')].filter(b => /New assignment/.test(b.innerText)).length >= 2));
  await p.evaluate(() => { S.lang = 'es'; TAB = 'campus'; render(); }); await sleep(150);
  check('Spanish: "Tarea nueva"', await p.evaluate(() => /Tarea nueva/.test((document.querySelector('.newflag') || {}).textContent || '')));
  check('no page errors', errs.length === 0, errs);
  console.log(out.join('\n')); await b.close(); process.exit(fail ? 1 : 0);
})();
