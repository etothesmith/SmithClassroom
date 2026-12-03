/* "Opening the Town…" stuck: the cloud SDK download stalls. (1) a stalled first download is retried and the Town opens;
   (2) if every download stalls, the student sees "having trouble connecting" with a Fix it button. */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/';
const results = []; let fail = 0;
const check = (n, ok, info) => { results.push((ok ? 'PASS ' : 'FAIL ') + n + (info !== undefined ? '  ' + JSON.stringify(info) : '')); if (!ok) fail++; };
/* stand-in SDK: announces itself; CloudStore can't run on it, so the Town falls back to practice mode, which proves TOWN_NET resolved */
const FAKE = 'window.FBSDK = {}; window.dispatchEvent(new Event("fbsdk-ready"));';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  async function run(stallAll){
    const ctx = await b.newContext({ serviceWorkers: 'block' });
    let n = 0;
    await ctx.route('**/vendor/firebase-bundle.js*', async r => { n++; if (stallAll || n === 1) return; /* never answer: a stalled download */ r.fulfill({ contentType:'text/javascript', body:FAKE }); });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(BASE + 'index.html', { waitUntil:'domcontentloaded' }); await p.waitForFunction(() => !!window.TOWN_NET, null, { polling: 250, timeout: 20000 });
    await p.evaluate(() => { document.querySelectorAll('body *').forEach(e => { if (/CHOOSE YOUR/i.test(e.textContent) && getComputedStyle(e).position === 'fixed') e.remove(); }); try { go('town'); } catch(e){} });
    return {ctx, p, errs, tries:() => n};
  }
  let t = await run(false);
  check('Town shows "Opening the Town…" while the download is stalled', await t.p.evaluate(() => /Opening the Town/.test(document.body.innerText)));
  const opened = await t.p.waitForFunction(() => !document.getElementById('townOpening'), null, { polling: 250, timeout: 20000 }).then(() => true).catch(() => false);
  check('a stalled download is retried and the Town opens', opened, {downloads:t.tries()});
  await t.ctx.close();
  t = await run(true);
  const stuck = await t.p.waitForFunction(() => /trouble connecting/.test(document.body.innerText), null, { polling: 500, timeout: 60000 }).then(() => true).catch(() => false);
  check('if it never loads: "having trouble connecting" + Fix it button', stuck && await t.p.evaluate(() => !!document.querySelector('#townStuck button')), {downloads:t.tries()});
  check('never silently dropped into practice mode', await t.p.evaluate(() => !!document.getElementById('townOpening')));
  check('no page errors', t.errs.length === 0, t.errs.slice(0, 3));
  await t.ctx.close();
  console.log(results.join('\n')); await b.close(); process.exit(fail ? 1 : 0);
})();
