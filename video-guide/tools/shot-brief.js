const { chromium } = require('C:/Users/USER/.claude/skills/gstack/node_modules/playwright');
const B = 'http://127.0.0.1:3100/';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { try { localStorage.setItem('theme', 'light'); } catch (e) {} });
  await p.goto(B); await p.waitForTimeout(2500);
  await p.locator('#view').getByText('AP Hair', { exact: true }).first().click(); await p.waitForTimeout(3000);
  await p.getByRole('button', { name: /New post/ }).first().click(); await p.waitForTimeout(2000);
  await p.getByText('Promote an offer or product').first().click(); await p.waitForTimeout(2500);
  await p.mouse.move(0, 400);
  await p.screenshot({ path: 'C:/Users/USER/marketing-os-video/public/shots/brief.jpg', type: 'jpeg', quality: 88 });
  const box = await p.getByRole('button', { name: /Write my draft/ }).first().boundingBox().catch(() => null);
  console.log('write my draft', JSON.stringify(box));
  await b.close();
})();
