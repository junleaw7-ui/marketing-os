// Page check (17 Dec 2026): every page of a look-only copy (PREVIEW=1), at
// computer and phone size: axe-core WCAG 2 A/AA checks, pages wider than the
// screen, script errors, and the time until the page's content is there.
// Needs Playwright and axe-core, which are not packages of this project:
// PLAYWRIGHT and AXE are paths to them. Nothing is clicked or changed.
//
// Usage: PLAYWRIGHT=<folder> AXE=<axe.min.js> node scripts/eval-pages.js http://127.0.0.1:3100 <out folder>
const fs = require('fs');
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT);

const [base, out] = process.argv.slice(2);
const axe = fs.readFileSync(process.env.AXE, 'utf8');
const SIZES = { computer: { width: 1280, height: 800 }, phone: { width: 390, height: 844 } };

(async () => {
  fs.mkdirSync(path.join(out, 'pages'), { recursive: true });
  const browser = await chromium.launch();
  const rows = [];
  for (const [size, viewport] of Object.entries(SIZES)) {
    const page = await browser.newPage({ viewport, isMobile: size === 'phone', hasTouch: size === 'phone' });
    if (process.env.THEME) await page.addInitScript((t) => { try { localStorage.setItem('theme', t); } catch (e) { /* about:blank */ } }, process.env.THEME);
    let errors = [];
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 160)));
    await page.goto(`${base}/#/`); await page.waitForTimeout(2000);
    const pick = page.locator('#view').getByText('AP Hair', { exact: true }).first();
    if (await pick.count()) { await pick.click(); await page.waitForTimeout(1500); }
    const links = await page.$$eval('a[href^="#/"], a[href^="/#/"]', (as) => [...new Set(as.map((a) => a.getAttribute('href').replace(/^\//, '')))]);
    const routes = [...new Set(['#/', ...(process.env.ROUTES || '').split(',').filter(Boolean), ...links])].filter((r) => !/open=|new/.test(r));
    for (const r of routes) {
      errors = [];
      await page.goto('about:blank');
      const t = Date.now();
      await page.goto(`${base}/${r}`);
      await page.waitForFunction(() => { const v = document.querySelector('#view'); return v && v.innerText.trim().length > 40 && !/^\s*Loading/i.test(v.innerText); }, null, { timeout: 20000 }).catch(() => errors.push('no content in 20 s'));
      const ms = Date.now() - t;
      await page.waitForTimeout(1800);
      await page.evaluate(axe);
      const res = await page.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }));
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      const name = (r.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'home');
      await page.screenshot({ path: path.join(out, 'pages', `${size}-${name}.jpg`), type: 'jpeg', quality: 60 });
      const title = await page.evaluate(() => (document.querySelector('#view h1') || {}).innerText || '');
      rows.push({ size, route: r, title, ms, wide: Math.max(0, wide), errors, passes: res.passes.length, violations: res.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, help: v.help, where: v.nodes.slice(0, 40).map((x) => ({ at: x.target.join(' '), why: (x.any[0] || x.all[0] || {}).message || '' })) })) });
      console.log(`${size} ${r} "${title}" ${ms}ms wide ${Math.max(0, wide)} ${res.violations.map((v) => `${v.id}:${v.nodes.length}`).join(' ') || 'clean'}${errors.length ? ` ERR ${errors.join('|')}` : ''}`);
    }
    await page.close();
  }
  fs.writeFileSync(path.join(out, 'pages.json'), JSON.stringify(rows, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
