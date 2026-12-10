// The energy poured by holding the mood: press, hold, let go, drag, give.  node test/energy.js  (pictures in test/shots/energy-*.png)
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const URL = 'file://' + path.join(__dirname, '..', 'docs', 'index.html');
const ST = { lang: 'both', birth: '1995-06-15', btime: '08:30', btz: '8', gender: 'f', R: {}, opened: null, hintSwipe: true, hintPic: true, hintHold: true, hintBead: true }; // a made-up birthday
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'America/New_York' }), page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.addInitScript("window.__TS_NOW = new Date('2026-12-10T19:30:00').getTime(); if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s','1'); localStorage.setItem('todays-sign-v5', " + JSON.stringify(JSON.stringify(ST)) + "); }");
  await page.goto(URL); await page.waitForFunction('window.__TS2 && window.__TS2.layout()'); await page.waitForFunction('window.__TS2.V.boot >= 3', null, { timeout: 30000 });
  await page.evaluate('window.__TS2.V.duty = null; window.__TS2.askMood()'); await page.waitForTimeout(900);
  const ok = await page.evaluate('(() => { const b = window.__TS2.layout().mood.ok; return [b.x + b.w / 2, b.y + b.h / 2]; })()');
  const shot = (n) => page.screenshot({ path: path.join(OUT, 'energy-' + n + '.png') });
  const ev = (s) => page.evaluate(s);
  await shot('0-ask');
  await page.mouse.click(ok[0], ok[1]); await page.waitForTimeout(300); await shot('1-tapped');
  console.log('after a tap: energy', await ev('window.__TS2.V.mood.energy'), 'armed', await ev('window.__TS2.V.mood.armed'));
  await page.mouse.move(ok[0], ok[1]); await page.mouse.down();
  for (const ms of [400, 500, 600]) { await page.waitForTimeout(ms); await shot('2-pour-' + ms); }
  await page.mouse.up(); await page.waitForTimeout(200); await shot('3-let-go');
  console.log('after holding 1.5 s: energy', (await ev('window.__TS2.V.mood.energy')).toFixed(2));
  await page.mouse.move(ok[0], ok[1] - 120); await page.mouse.down(); await page.mouse.move(ok[0], ok[1] - 170, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(200); await shot('4-dragged-up');
  console.log('dragged up 50px: energy', (await ev('window.__TS2.V.mood.energy')).toFixed(2), 'mood still', await ev('window.__TS2.V.mood.to'));
  const moods = ['low', 'tired', 'calm', 'great', 'celebrating', 'restless'];
  for (let i = 0; i < 6; i++) { await ev('(() => { const m = window.__TS2.V.mood; m.to = m.pos = ' + i + '; m.energy = 0.62; })()'); await page.waitForTimeout(500); await shot('5-' + moods[i]); }
  await page.mouse.click(ok[0], ok[1]); await page.waitForTimeout(2500);
  console.log('given:', await ev('JSON.stringify(window.__TS2.S.opened)'));
  console.log('card energy:', await ev('JSON.stringify(window.__TS2.D.card && window.__TS2.D.card.energy && { level: window.__TS2.D.card.energy.level, over: window.__TS2.D.card.energy.over })'));
  console.log('reasons:', await ev('JSON.stringify(["go","eat","drink"].map(k => window.__TS2.D.rows[k] && window.__TS2.D.rows[k].rz))'));
  console.log('errors:', errs);
  await b.close();
})();
