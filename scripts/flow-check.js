// The main flow in a real browser (19 Dec 2026), on a look-only copy
// (PREVIEW=1), so nothing is written, posted or sent:
//   New post → pick a tile → pick an app → type what it is about → Write my
//   draft (the copy refuses it and the page must say so) → Posts → open a
//   post → its steps → its Post button → Settings tabs → Messages buttons.
// It fails on any script error, a missing part, or a step that does not
// open. Needs Playwright, which is not a package of this project:
// PLAYWRIGHT is the path to it (as for scripts/eval-pages.js).
//
// Usage: PREVIEW=1 PORT=3100 node server.js   (in another window), then
//        PLAYWRIGHT=<folder> npm run check:flow [-- http://127.0.0.1:3100]
const assert = require('assert');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');

const base = process.argv[2] || 'http://127.0.0.1:3100';
let passed = 0;
let failed = 0;
async function step(name, fn) {
  try { await fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { failed += 1; console.log(`FAIL ${name}\n     ${String(err.message).split('\n')[0]}`); }
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(8000);

  await step('the dashboard opens on AP Hair', async () => {
    await page.goto(`${base}/#/`);
    await page.waitForSelector('#view');
    const pick = page.locator('#view').getByText('AP Hair', { exact: true }).first();
    if (await pick.count()) { await pick.click(); await page.waitForTimeout(1200); }
    await page.waitForFunction(() => document.querySelector('#view').innerText.trim().length > 40);
  });

  await step('New post: a tile opens the form', async () => {
    // :visible: the phones' tab bar holds a hidden New post button too.
    await page.locator('[data-new-post]:visible').first().click();
    await page.locator('.np-tile').first().click();
    await page.waitForSelector('.np-form');
  });

  await step('New post: pick an app and say what it is about', async () => {
    const app = page.locator('.np-app[aria-pressed="false"]').first();
    if (!(await page.locator('.np-app[aria-pressed="true"]').count())) await app.click();
    assert.ok(await page.locator('.np-app[aria-pressed="true"]').count(), 'an app is picked');
    const other = page.locator('#np-other');
    if (await other.isVisible()) await other.fill('Argan hair oil for dry ends');
    else await page.locator('.np-item').first().click();
  });

  await step('Write my draft: the look-only copy refuses it and says so', async () => {
    await page.locator('#np-go').click();
    await page.waitForFunction(() => /look-only|nothing can be changed|installed on your own computer/i.test(document.body.innerText), null, { timeout: 8000 });
    await page.keyboard.press('Escape');
  });

  await step('Posts: a post opens with its steps', async () => {
    await page.goto(`${base}/#/posts`);
    await page.waitForSelector('.post-card .post-row');
    const card = page.locator('.post-card').first();
    if ((await card.locator('.post-row').getAttribute('aria-expanded')) !== 'true') await card.locator('.post-row').click();
    await card.locator('.post-steps').waitFor();
    assert.ok(await card.locator('.post-steps > *').count() >= 2, 'the steps are there');
  });

  await step('Post: a ready post shows its Post button', async () => {
    const go = page.locator('.post-card .po-go').first();
    if (!(await go.count())) { console.log('     (no post is ready to go out; skipped)'); return; }
    assert.ok(await go.isVisible(), 'the Post button shows');
  });

  await step('Settings: four tabs, each opens its cards', async () => {
    await page.goto(`${base}/#/settings`);
    await page.waitForSelector('.set-tabs [role="tab"]');
    const tabs = await page.locator('.set-tabs [role="tab"]').allInnerTexts();
    assert.deepStrictEqual(tabs.map((t) => t.trim()), ['Business', 'Messages', 'Ads and videos', 'Apps and team']);
    for (const [tab, card] of [['messages', '#settings-auto'], ['ads', '#settings-ads'], ['apps', '#settings-apps'], ['business', '#settings-backup']]) {
      await page.locator(`.set-tabs [data-tab="${tab}"]`).click();
      await page.locator(card).waitFor({ state: 'visible' });
    }
  });

  await step('Messages: one menu row, the app buttons along the top', async () => {
    await page.goto(`${base}/#/inbox`);
    await page.waitForSelector('.ib-apps .ib-app');
    assert.ok(await page.locator('.ib-apps .ib-app').count() >= 5); // Overview, WhatsApp, Instagram, Messenger, Gmail (LinkedIn taken out 23 Dec 2026)
  });

  await step('no script errors on the way', async () => {
    assert.deepStrictEqual(errors, []);
  });

  await browser.close();
  console.log(`\n${passed} passed${failed ? `, ${failed} FAILED` : ''}`);
  process.exitCode = failed ? 1 : 0;
})();
