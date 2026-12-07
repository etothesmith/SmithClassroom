/* Final Review mastery loop: Quick Check → skill map/plan → 25-minute review built from missed skills →
   3 in a row masters a skill → game show warm-up built from weak units/skills. Spanish + no errors. */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/', SHOTS = process.env.SHOTS || '/tmp';
let fail = 0; const out = [];
const check = (n, ok, info) => { out.push((ok ? 'PASS ' : 'FAIL ') + n + (info !== undefined ? '  ' + JSON.stringify(info) : '')); if (!ok) fail++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('fr.fast', '1'); } catch(e){} });
  await p.goto(BASE + 'final_review.html?pack=econ-h'); await p.waitForFunction(() => window.FR);
  await p.evaluate(() => localStorage.removeItem('finalReview.v1')); await p.reload(); await p.waitForFunction(() => window.FR);

  const h0 = await p.evaluate(() => document.body.innerText);
  check('home leads with the Quick Check (step 1) and shows skills per unit', /Step 1: start here/i.test(h0) && /Take the Quick Check/i.test(h0) && (await p.evaluate(() => document.querySelectorAll('.unit .sk').length)) >= 12);

  /* the 25-minute button sends a new student to the Quick Check first */
  await p.evaluate(() => FR.start()); await sleep(50);
  check('25-minute review starts with the Quick Check when there is no plan yet', /Let's find out what you already know/i.test(await p.evaluate(() => document.body.innerText)) && !(await p.evaluate(() => FR.session)));

  await p.evaluate(() => FR.check()); await sleep(30);
  const q = await p.evaluate(() => FR.quick.list.map(x => x.uid + '.' + x.t));
  check('Quick Check covers every skill (2 per skill in a 12-skill course)', q.length === 24 && new Set(q).size === 12, {n:q.length, skills:new Set(q).size});
  await p.click('#qcgo');
  /* miss everything on Supply & demand and Credit, get the rest right */
  const WEAK = ['eh-u1.markets', 'eh-u4.credit'];
  for (let i = 0; i < 24; i++) {
    await p.waitForSelector('.opt:not([disabled])');
    const info = await p.evaluate(() => { const q = FR.quick.list[FR.quick.i]; return {k:q.uid + '.' + q.t}; });
    if (WEAK.includes(info.k)) { if (i % 2) await p.click('#idk'); else await p.evaluate(() => { const q = FR.quick.list[FR.quick.i]; const it = PACKS.flatMap(p => p.units).flatMap(u => u.items).find(x => x.id === q.id); [...document.querySelectorAll('.opt')].find(b => +b.dataset.i !== it.a).click(); }); }
    else await p.evaluate(() => { const q = FR.quick.list[FR.quick.i]; const it = PACKS.flatMap(p => p.units).flatMap(u => u.items).find(x => x.id === q.id); [...document.querySelectorAll('.opt')].find(b => +b.dataset.i === it.a).click(); });
    await sleep(60);
  }
  await p.waitForFunction(() => /Your review plan/i.test(document.body.innerText));
  const plan = await p.evaluate(() => ({html:document.body.innerHTML, t:document.body.innerText, need:document.querySelectorAll('.skrow .sk.need').length, chk:document.querySelectorAll('.skrow .sk.check').length}));
  check("plan: 20/24 = 83%, 2 skills to work on, 10 look good, start-here lists them", /<b>2 skills<\/b> to work on and <b>10<\/b>/.test(plan.html) && plan.chk === 10 && /83%/.test(plan.t) && plan.need === 2 && /Start here: (Supply & demand · Credit & borrowing|Credit & borrowing · Supply & demand)/.test(plan.t), {need:plan.need, chk:plan.chk});
  await p.screenshot({ path: SHOTS + '/fr_plan.png', fullPage: true });

  /* session: first visits target the missed skills */
  await p.evaluate(() => FR.start()); await sleep(30);
  const first = await p.evaluate(() => ({sk:FR.session.unit + '.' + FR.session.skill, t:document.body.innerText}));
  check('25-minute plan opens on a missed skill with its key idea and a fun example', WEAK.includes(first.sk) && /Focus skill/i.test(first.t) && /Key idea/i.test(first.t), first.sk);
  await p.screenshot({ path: SHOTS + '/fr_focus.png', fullPage: true });
  await p.click('#go'); await sleep(20);
  /* every question in the visit is on that skill; 3 right in a row masters it */
  const asked = [];
  for (let i = 0; i < 3; i++) {
    await p.waitForSelector('.opt:not([disabled])');
    asked.push(await p.evaluate(() => { const id = FR.session.asked[FR.session.asked.length - 1]; const u = PACKS.flatMap(p => p.units).find(u => u.items.some(x => x.id === id)); return u.id; }));
    await p.evaluate(() => { const id = FR.session.asked[FR.session.asked.length - 1]; const it = PACKS.flatMap(p => p.units).flatMap(u => u.items).find(x => x.id === id); [...document.querySelectorAll('.opt')].find(b => +b.dataset.i === it.a).click(); });
    await sleep(30);
    if (i < 2) await p.click('#nx');
  }
  const m = await p.evaluate(() => ({t:document.body.innerText, st:FR.state.sk}));
  check('3 right in a row → "Skill mastered!" and the skill turns green', /Skill mastered/i.test(m.t) && m.st[first.sk].h.slice(-3).join('') === '111' && asked.every(a => a === first.sk.split('.')[0]));
  await p.screenshot({ path: SHOTS + '/fr_mastered.png', fullPage: true });
  await p.click('#nx'); await sleep(30);
  const second = await p.evaluate(() => FR.session.unit + '.' + FR.session.skill);
  check('next visit moves on to the other missed skill', WEAK.includes(second) && second !== first.sk, second);

  /* end and check the summary */
  await p.evaluate(() => { FR.endEarly(); FR.endEarly(); }); await sleep(30);
  const end = await p.evaluate(() => document.body.innerText);
  check('summary lists skills mastered today and what to focus on next', /Mastered today/i.test(end) && /skills mastered/i.test(end) && /Next time, focus on/i.test(end));

  /* game show warm-up is built from weak units */
  await p.evaluate(() => FR.warm()); await sleep(30);
  const g = await p.evaluate(() => ({focus:FR.game.focus, units:FR.game.units, t:document.body.innerText}));
  const weakUnit = WEAK.map(k => k.split('.')[0]).find(u => u !== first.sk.split('.')[0]);
  check('warm-up board says it is built from weak spots and puts the weakest unit first', g.focus && /Built from your weak spots/i.test(g.t) && g.units[0] === weakUnit, g.units);
  /* home now shows the plan */
  await p.evaluate(() => FR.home()); await sleep(30);
  const h1 = await p.evaluate(() => document.body.innerText);
  check('home shows readiness in skills mastered and offers a retake', /skills mastered/i.test(h1) && /Retake the Quick Check/i.test(h1) && /See my plan/i.test(h1));
  /* Spanish */
  await p.evaluate(() => { FR.lang('es'); FR.check(); }); await sleep(30);
  check('Quick Check in Spanish', /Veamos lo que ya sabes/.test(await p.evaluate(() => document.body.innerText)));
  await p.evaluate(() => { FR.lang('en'); FR.home(); });
  /* every course: every skill has enough questions */
  const cov = await p.evaluate(() => { const r = {}; ['econ-h','us-gov','ap-econ','ap-gov'].forEach(pid => { FR.course(pid); r[pid] = FR.quick === null ? document.querySelectorAll('.unit .sk').length : -1; }); return r; });
  check('skills found in all four courses', cov['econ-h'] === 12 && cov['us-gov'] >= 16 && cov['ap-econ'] >= 25 && cov['ap-gov'] >= 20, cov);
  check('no page errors', errs.length === 0, errs);
  console.log(out.join('\n')); await b.close(); process.exit(fail ? 1 : 0);
})();
