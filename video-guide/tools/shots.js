const { chromium } = require('C:/Users/USER/.claude/skills/gstack/node_modules/playwright');
const OUT = 'C:/Users/USER/marketing-os-video/public/shots/';
const B = 'http://127.0.0.1:3100/';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { try { localStorage.setItem('theme', 'light'); } catch (e) {} });
  const snap = async (n) => { await p.mouse.move(0, 400); await p.waitForTimeout(400); await p.screenshot({ path: OUT + n + '.jpg', type: 'jpeg', quality: 88 }); console.log(n); };
  await p.goto(B); await p.waitForTimeout(2500);
  await p.locator('#view').getByText('AP Hair', { exact: true }).first().click(); await p.waitForTimeout(3000);
  for (const [r, n] of [['#/', 'home'], ['#/calendar', 'calendar'], ['#/inbox?app=whatsapp', 'whatsapp'], ['#/customers', 'customers'], ['#/insights?tab=numbers', 'insights'], ['#/insights?tab=competitors', 'competitors'], ['#/results', 'ads']]) {
    await p.goto(B + r); await p.waitForTimeout(3500); await snap(n);
  }
  await p.goto(B + '#/posts'); await p.waitForTimeout(3000);
  await p.getByText('Christmas gift: scalp brush and mini comb').first().click(); await p.waitForTimeout(2500);
  await snap('post');
  await p.mouse.wheel(0, 500); await p.waitForTimeout(1200); await snap('post2');
  await p.goto(B + '#/'); await p.waitForTimeout(3000);
  await p.getByRole('button', { name: /New post/ }).first().click(); await p.waitForTimeout(2500);
  await snap('newpost');
  await b.close();
})();
