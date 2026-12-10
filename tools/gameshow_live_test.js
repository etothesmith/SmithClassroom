/* Smith's Challenge live: a smartboard host + 3 student devices (separate pages; practice mode uses a
   same-computer channel instead of Firebase). Random teams, rotating "up" player with avatar on the
   board, buzz + answer from the device, and the student who answers right picks the next clue.
     python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/gameshow_live_test.js */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/', SHOTS = process.env.SHOTS || '/tmp';
let fail = 0; const out = [];
const check = (n, ok, info) => { out.push((ok ? 'PASS ' : 'FAIL ') + n + (info !== undefined ? '  ' + JSON.stringify(info) : '')); if (!ok) fail++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route('**/town/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.TOWN_FIREBASE = null;' }));
  const errs = [];
  const open = async (name, init, vp) => { const p = await ctx.newPage(); if (vp) await p.setViewportSize(vp); p.on('pageerror', e => errs.push(name + ': ' + e.message));
    await p.addInitScript(s => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', 1); localStorage.setItem('smiths.save', JSON.stringify(s)); } }, init);
    await p.goto(BASE + 'index.html'); await p.waitForFunction(() => window.LIVE && typeof viewGameShow === 'function' && window.ASSIGN_READY, null, {timeout:90000});
    await p.evaluate(() => { try { hideTitle(); } catch(e){} document.querySelectorAll('#whatsnew').forEach(e => e.remove()); }); await sleep(300); return p; };
  const H = await open('board', {name:'Coach', lang:'en', langChosen:true});
  await H.evaluate(() => { TEACHER_OK = true; go('gameshow'); JEO.tables = 2; JEO.tRead = 2; JEO.tBuzz = 20; JEO.tAnswer = 10; JEO.buzz = 'devices'; viewGameShow(); });
  const setup = await H.evaluate(() => [...document.querySelectorAll('.btn')].some(b => /Phones & laptops/.test(b.textContent) && b.classList.contains('primary')));
  check('setup offers "📱 Phones & laptops"', setup);
  await H.evaluate(() => jeoGoNames()); await H.waitForFunction(() => LIVE.room); await sleep(200);
  const code = await H.evaluate(() => LIVE.room);
  check('lobby shows a 4-letter room code', /^[A-Z]{4}$/.test(code) && await H.evaluate(c => document.querySelector('.lvcode').textContent === c, code), code);
  /* three students join from their own devices */
  const names = ['Maya', 'Leo', 'Ana'], P = [];
  for (let i = 0; i < 3; i++) {
    const p = await open(names[i], {name:names[i], lang:'en', langChosen:true, avatar:null}, {width:400, height:840});
    await p.evaluate(i => { S.avatar = avStarter(i + 2); save(); go('showbuzz'); }, i); await sleep(100);
    await sleep(600); await p.evaluate(() => document.querySelectorAll('#whatsnew').forEach(e => e.remove()));
    await p.fill('#lvCode', code); await p.click('#lvGo'); await sleep(300); P.push(p);
  }
  await sleep(500);
  const lob = await H.evaluate(() => ({n:Object.keys(LIVE.players).length, imgs:document.querySelectorAll('.lvgrid img.lvav').length}));
  check('board lobby lists all 3 students with avatars', lob.n === 3 && lob.imgs === 3, lob);
  check('a student sees "You\'re in!"', /You're in!/.test(await P[0].evaluate(() => document.body.innerText)));
  await H.evaluate(() => document.querySelectorAll('#whatsnew').forEach(e => e.remove())); await H.screenshot({ path: SHOTS + '/live_lobby.png' });
  /* random teams */
  await H.evaluate(() => LIVE_deal()); await sleep(400);
  const teams = await H.evaluate(() => JEO.teams.map(t => Object.keys(LIVE.teamOf).filter(u => LIVE.teamOf[u] === t.i).length));
  check('random teams: 3 students into 2 teams (2 + 1)', teams.sort().join() === '1,2', teams);
  const onTeam = await Promise.all(P.map(p => p.evaluate(() => (document.querySelector('.lvteamname') || {}).textContent || '')));
  check('each device shows its team', onTeam.every(t => /You're on Team [12]/.test(t)), onTeam);
  await P[0].screenshot({ path: SHOTS + '/live_phone_wait.png' });
  /* categories and start */
  await H.evaluate(() => { JEO.stage = 'topics'; viewGameShow(); JEO.topics = allTopics().filter(t => t.pack === allTopics()[0].pack).slice(0, 5); jeoStart(); JEO.stage = 'board'; viewGameShow(); });
  await sleep(400); await H.evaluate(() => { const sk = [...document.querySelectorAll('button')].find(b => /^Skip/.test(b.textContent.trim())); if (sk) sk.click(); JEO.stage = 'board'; viewGameShow(); });
  await sleep(500);
  const uidOf = async p => p.evaluate(() => LIVE.me);
  const U = await Promise.all(P.map(uidOf)), byUid = Object.fromEntries(U.map((u, i) => [u, P[i]]));
  const pk = await H.evaluate(() => LIVE.st.picker);
  const ctl = await H.evaluate(() => ({t:document.querySelector('.jeoctl .ctltext').innerText, img:!!document.querySelector('.jeoctl .ctltext img.lvav'), up:document.querySelectorAll('.jeoscores .lvup img.lvav').length}));
  check('board names the student who picks, with their avatar, and shows who\'s up per team', !!pk && ctl.img && /picks the next clue/.test(ctl.t) && ctl.up === 2, ctl);
  await H.evaluate(() => document.querySelectorAll('#whatsnew').forEach(e => e.remove())); await H.screenshot({ path: SHOTS + '/live_board.png' });
  const pp = byUid[pk];
  check('only the picker\'s device shows the board to choose from', await pp.evaluate(() => document.querySelectorAll('.lvcell:not([disabled])').length === 25)
    && (await Promise.all(P.filter(p => p !== pp).map(p => p.evaluate(() => /is picking the next clue/.test(document.body.innerText))))).every(Boolean));
  await pp.screenshot({ path: SHOTS + '/live_phone_pick.png' });
  /* picker chooses $400 in category 2 from their phone */
  await pp.evaluate(() => LIVE_pick(1, 1)); await sleep(400);
  const opened = await H.evaluate(() => ({stage:JEO.stage, ci:JEO.cur && JEO.cur.ci, ri:JEO.cur && JEO.cur.ri}));
  check('the pick on the phone opens that clue on the board', opened.stage === 'clue' && opened.ci === 1 && opened.ri === 1, opened);
  await sleep(2600);   /* read time */
  const ups = await H.evaluate(() => JEO.teams.map(t => t.upUid));
  const buzzers = await Promise.all(P.map(p => p.evaluate(() => !!document.querySelector('.lvbuzz'))));
  check('BUZZ shows only on the devices of the players who are up', U.every((u, i) => buzzers[i] === ups.includes(u)), {ups, buzzers});
  const upP = byUid[ups[0]];
  await upP.screenshot({ path: SHOTS + '/live_phone_buzz.png' });
  await upP.evaluate(() => LIVE_buzz()); await sleep(400);
  const bz = await H.evaluate(() => ({ph:JEO.cur.phase, b:JEO.cur.buzzed, by:JEO.cur.buzzerUid, card:!!document.querySelector('.lvanswering img.lvav'), name:(document.querySelector('.lvanswering .whosupname') || {}).textContent}));
  check('the buzz lands on the board: that team, that student, avatar + name shown', bz.ph === 'answer' && bz.b === 0 && bz.by === ups[0] && bz.card, bz);
  await H.evaluate(() => document.querySelectorAll('#whatsnew').forEach(e => e.remove())); await H.screenshot({ path: SHOTS + '/live_answering.png' });
  const opts = await upP.evaluate(() => document.querySelectorAll('.lvopt:not([disabled])').length);
  const others = await Promise.all(P.filter(p => p !== upP).map(p => p.evaluate(() => document.querySelectorAll('.lvopt:not([disabled])').length)));
  check('only the buzzer\'s device can tap an answer', opts === 4 && others.every(n => n === 0), {opts, others});
  await upP.screenshot({ path: SHOTS + '/live_phone_answer.png' });
  /* answer correctly from the phone */
  const a = await H.evaluate(() => JEO.cur.clue.a); await upP.evaluate(a => LIVE_answer(a), a); await sleep(5200);
  const res = await H.evaluate(() => ({rev:JEO.cur.revealed, score:JEO.teams[0].score, picker:JEO.pickerUid}));
  check('right answer: points to the team, and that student becomes the picker', res.rev && res.score === 400 && res.picker === ups[0], res);
  await H.evaluate(() => {}); check('their phone says "You got it! You pick the next clue."', /You pick the next clue/.test(await upP.evaluate(() => document.body.innerText)));
  check('the board shows "Back to the board in …"', await H.evaluate(() => /Back to the board in/.test((document.querySelector('.lvauto') || {}).textContent || '')));
  await sleep(7500);
  check('…and goes back to the board on its own', await H.evaluate(() => JEO.stage === 'board'));
  const nxt = await H.evaluate(() => ({p:LIVE.st.picker, t:document.querySelector('.jeoctl .ctltext').innerText}));
  check('back on the board, the student who got it right picks next', nxt.p === ups[0], nxt);
  check('…and their device shows the pick grid again', await upP.evaluate(() => document.querySelectorAll('.lvcell:not([disabled])').length === 24));
  /* a miss opens the steal for the other team's player who's up */
  await upP.evaluate(() => LIVE_pick(0, 0)); await sleep(2700);
  const ups2 = await H.evaluate(() => JEO.teams.map(t => t.upUid));
  const p0 = byUid[ups2[0]]; await p0.evaluate(() => LIVE_buzz()); await sleep(300);
  const wrongI = await H.evaluate(() => (JEO.cur.clue.a + 1) % 4); await p0.evaluate(i => LIVE_answer(i), wrongI); await sleep(4800);
  const st = await H.evaluate(() => ({ph:JEO.cur.phase, lock0:JEO.teams[0].lock}));
  const p1 = byUid[ups2[1]];
  const stealBtn = await p1.evaluate(() => !!document.querySelector('.lvbuzz'));
  check('a miss: that team is locked out and the other team\'s player gets the steal buzzer', st.ph === 'steal' && st.lock0 && stealBtn, {st, stealBtn});
  await p1.evaluate(() => LIVE_buzz()); await sleep(300);
  const a2 = await H.evaluate(() => JEO.cur.clue.a); await p1.evaluate(a => LIVE_answer(a), a2); await sleep(5000);
  const r2 = await H.evaluate(() => ({picker:JEO.pickerUid, control:JEO.control, s1:JEO.teams[1].score}));
  check('the steal answered right: that student picks next for their team', r2.picker === ups2[1] && r2.control === 1 && r2.s1 > 0, r2);
  await H.evaluate(() => LIVE_stay()); await sleep(8000);
  check('"Stay here" keeps the clue up', await H.evaluate(() => JEO.stage === 'clue'));
  /* teacher override still works from the smartboard */
  await H.evaluate(() => jeoBackToBoard()); await sleep(300);
  await H.evaluate(() => { const c = [...document.querySelectorAll('.jeocell:not([disabled])')][0]; c.click(); }); await sleep(300);
  check('Coach Smith can still open clues from the board', await H.evaluate(() => JEO.stage === 'clue'));
  /* Spanish on a device */
  await P[2].evaluate(() => { S.lang = 'es'; viewShowBuzz(); });
  check('device in Spanish', /Lean|Léela|timbres|está contestando|tiene el turno/.test(await P[2].evaluate(() => document.body.innerText)));
  /* quitting closes the room for everyone */
  await H.evaluate(() => { window.confirm = () => true; jeoQuit(); }); await sleep(400);
  check('quitting ends the game on every device', await P[0].evaluate(() => /The game has ended/.test(document.body.innerText)));
  check('no page errors', errs.length === 0, errs.slice(0, 4));
  console.log(out.join('\n')); await b.close(); process.exit(fail ? 1 : 0);
})();
