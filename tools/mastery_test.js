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
  check('home shows the 4-step road to exam ready, starting with the Quick Check, and skills per unit', /road to exam ready/i.test(h0) && /Quick Check/.test(h0) && /Fix-It List/.test(h0) && /Pass the Ready Check/.test(h0) && (await p.evaluate(() => document.querySelector('.step.now .num').textContent)) === '1' && (await p.evaluate(() => document.querySelectorAll('.unit .sk').length)) >= 12);

  /* the 25-minute button sends a new student to the Quick Check first */
  await p.evaluate(() => FR.start()); await sleep(50);
  check('25-minute review starts with the Quick Check when there is no plan yet', /Let's find out what you already know/i.test(await p.evaluate(() => document.body.innerText)) && !(await p.evaluate(() => FR.session)));

  await p.evaluate(() => FR.check()); await sleep(30);
  const q = await p.evaluate(() => FR.quick.list.map(x => x.uid + '.' + x.t));
  check('Quick Check covers every skill (2 per skill in a 12-skill course)', q.length === 24 && new Set(q).size === 12, {n:q.length, skills:new Set(q).size});
  await p.click('#qcgo'); await sleep(30);
  check('first Quick Check asks how ready the student feels (5 faces)', await p.evaluate(() => document.querySelectorAll('.face').length === 5));
  await p.click('.face[data-v="2"]'); await sleep(30);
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
  /* every question in the visit is on that skill; levels climb ★ → ★★ → ★★★; 3 right in a row masters it */
  const asked = [], levels = [];
  for (let i = 0; i < 3; i++) {
    await p.waitForSelector('.opt:not([disabled])');
    levels.push(await p.evaluate(() => (document.querySelector('.lv') || {}).className || ''));
    asked.push(await p.evaluate(() => { const id = FR.session.asked[FR.session.asked.length - 1]; const u = PACKS.flatMap(p => p.units).find(u => u.items.some(x => x.id === id)); return u.id; }));
    await p.evaluate(() => { const id = FR.session.asked[FR.session.asked.length - 1]; const it = PACKS.flatMap(p => p.units).flatMap(u => u.items).find(x => x.id === id); [...document.querySelectorAll('.opt')].find(b => +b.dataset.i === it.a).click(); });
    await sleep(30);
    if (i < 2) await p.click('#nx');
  }
  const m = await p.evaluate(() => ({t:document.body.innerText, st:FR.state.sk}));
  check('questions climb the levels: warm-up → apply it → exam level', /lv1/.test(levels[0]) && /lv2/.test(levels[1]) && /lv3/.test(levels[2]), levels);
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
  check('home: step 1 done, skills mastered shown, retake and skill map offered', /skills mastered/i.test(h1) && /Retake/i.test(h1) && /See my skill map/i.test(h1) && (await p.evaluate(() => document.querySelector('.step .num').textContent)) === '✓');

  /* 🔧 Fix-It List: the questions missed on the Quick Check come back with hints + explanations; right answers come off */
  const fx0 = await p.evaluate(() => document.querySelectorAll('.step')[2].innerText);
  await p.evaluate(() => FR.fix()); await sleep(30);
  const fixN = await p.evaluate(() => FR.drill && FR.drill.items.length);
  check('Fix-It List holds the missed questions (with hints)', fixN >= 1 && /Fix \d/.test(fx0) && await p.evaluate(() => !!document.getElementById('dhb')), {fixN, fx0:fx0.slice(0, 60)});
  for (let i = 0; i < fixN; i++) {
    await p.waitForSelector('.opt:not([disabled])');
    await p.evaluate(() => { const id = FR.drill.items[FR.drill.i].id; const it = PACKS.flatMap(p => p.units).flatMap(u => u.items).find(x => x.id === id); [...document.querySelectorAll('.opt')].find(b => +b.dataset.i === it.a).click(); });
    await sleep(30); await p.evaluate(() => { const b = document.getElementById('dnx'); b && b.click(); }); await sleep(30);
  }
  const fxEnd = await p.evaluate(() => document.body.innerText);
  check('fixing them empties the list ("every mistake is now something you know")', /Your list is empty/i.test(fxEnd), fxEnd.slice(0, 120));

  /* 🎓 Ready Check: fail on one unit → told what to review; pass → Exam Ready certificate + XP once */
  const runReady = async (missUnit) => {
    await p.evaluate(() => FR.ready()); await sleep(30); await p.click('#rgo');
    const n = await p.evaluate(() => FR.drill.items.length);
    for (let i = 0; i < n; i++) {
      await p.waitForSelector('.opt:not([disabled])');
      await p.evaluate(mu => { const id = FR.drill.items[FR.drill.i].id; const u = PACKS.flatMap(p => p.units).find(u => u.items.some(x => x.id === id)); const it = u.items.find(x => x.id === id);
        [...document.querySelectorAll('.opt')].find(b => (+b.dataset.i === it.a) !== (u.id === mu)).click(); }, missUnit);
      await sleep(60);
    }
    await p.waitForSelector('.face'); await p.click('.face[data-v="5"]'); await sleep(40);
    return {n, t:await p.evaluate(() => document.body.innerText), ob:await p.evaluate(() => JSON.parse(localStorage.getItem('world.outbox') || '[]'))};
  };
  await p.evaluate(() => localStorage.removeItem('world.outbox'));
  const r1 = await runReady('eh-u3');
  check('Ready Check: one exam-level question per skill, no hints', r1.n === 24);
  check('miss a whole unit → "Almost there", that unit flagged, no certificate', /Almost there/i.test(r1.t) && /Review these/i.test(r1.t) && !r1.ob.some(e => e.type === 'cert'), r1.t.slice(0, 160));
  const r2 = await runReady('');
  check('pass → "You\'re exam ready!", certificate + 250 XP, "what you can do now" and test-day plan', /You're exam ready/i.test(r2.t) && r2.ob.some(e => e.type === 'cert' && e.id === 'final_ready_econ-h' && e.score === 100) && r2.ob.filter(e => e.type === 'award' && e.id === 'final_ready_econ-h').length === 1 && /What you can do now/i.test(r2.t) && /test-day game plan/i.test(r2.t));
  check('confidence before → after is shown (😕 → 😎)', /😕 → 😎/.test(r2.t));
  await p.screenshot({ path: SHOTS + '/fr_ready.png', fullPage: true });
  const r3 = await runReady('');
  check('the Exam Ready XP is paid only once', r3.ob.filter(e => e.type === 'award' && e.id === 'final_ready_econ-h').length === 1);
  await p.evaluate(() => FR.home()); await sleep(30);
  check('home celebrates: "You\'re exam ready!" on the road card', /You're exam ready/i.test(await p.evaluate(() => document.querySelector('.road').innerText)));
  await p.screenshot({ path: SHOTS + '/fr_home_ready.png', fullPage: true });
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
