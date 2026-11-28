// Tests for the ad results maths (ads.js) and the Meta Ads read
// (connectors/meta-gateway/ads-fetch.js), without a real ad account:
// the sample ad account for the maths, and a fake Graph API server on
// 127.0.0.1 for the request. Run: npm run test:ads
const http = require('http');
const assert = require('assert');

const ads = require('../ads');
const sample = require('../connectors/sample-data/ads-sample.json');

let passed = 0;
const test = async (name, fn) => {
  try { await fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.message}`); process.exitCode = 1; }
};

(async () => {
  const camps = sample.this_month.map(ads.normaliseCampaign);
  const byName = (n) => camps.find((c) => c.name.startsWith(n));

  await test('goal comes from the objective (views, visits, chats, sales)', () => {
    assert.strictEqual(byName('Christmas').goal, 'sales');
    assert.strictEqual(byName('Shopee').goal, 'traffic');
    assert.strictEqual(byName('Behind').goal, 'views');
    assert.strictEqual(byName('Ask us').goal, 'chats');
    assert.strictEqual(ads.goalOf({ objective: 'MESSAGES' }), 'chats');
    assert.strictEqual(ads.goalOf({ objective: 'LEAD_GENERATION' }), 'leads');
  });

  await test('results, cost per result and ROAS are worked out exactly', () => {
    const c = byName('Christmas');
    assert.strictEqual(c.results, 19);
    assert.strictEqual(c.revenue, 1102.5);
    assert.strictEqual(c.roas, 4.44); // 1102.50 / 248.40
    assert.strictEqual(c.costPerResult, 13.07); // 248.40 / 19
    assert.strictEqual(byName('Behind').costPerResult, 4.4); // 54.60 / 12,400 × 1,000
    assert.strictEqual(byName('Shopee').costPerResult, 0.27); // 96.20 / 351
  });

  await test('a views or visits campaign never gets a ROAS', () => {
    assert.strictEqual(byName('Behind').roas, null);
    assert.strictEqual(byName('Shopee').roas, null);
  });

  const targets = { roas: 3, costPer: { traffic: 0.4, chats: 3, views: 5 } };
  await test('verdicts follow the written rules', () => {
    assert.strictEqual(ads.verdict(byName('Christmas'), targets, 28).status, 'good');
    assert.strictEqual(ads.verdict(byName('Restock'), targets, 28).status, 'wait'); // 2 orders < 5
    assert.ok(ads.verdict(byName('Restock'), targets, 28).flags.some((f) => f.code === 'tiring')); // frequency 3.95
    assert.strictEqual(ads.verdict(byName('New tote'), targets, 28).status, 'wait'); // RM 42.30 < RM 50, no orders
    assert.strictEqual(ads.verdict({ ...byName('New tote'), spend: 60 }, targets, 28).status, 'bad');
    assert.strictEqual(ads.verdict(byName('Christmas'), {}, 28).status, 'none'); // no target: no verdict
    assert.strictEqual(ads.verdict({ ...byName('Christmas'), roas: 0.8 }, targets, 28).label, 'Losing money');
    assert.strictEqual(ads.verdict({ ...byName('Shopee'), costPerResult: 0.6 }, targets, 28).label, 'Over target');
  });

  await test('raise advice is capped at 20% and gives the daily RM', () => {
    const v = ads.verdict(byName('Christmas'), targets, 28);
    assert.ok(/up to 20%/.test(v.reason) && /RM 8\.87 → RM 10\.65/.test(v.reason), v.reason);
  });

  await test('pacing against the monthly budget', () => {
    const p = ads.pacing(541.3, 600, new Date(2026, 10, 28), 28);
    assert.deepStrictEqual([p.expected, p.status, p.projected], [560, 'on', 579.96]);
    assert.strictEqual(ads.pacing(541.3, 0), null);
  });

  await test('budget suggestion shows its maths and never promises', () => {
    const g = ads.byGoal(camps);
    const chats = ads.suggestBudget(g, 'chats', 30);
    assert.strictEqual(chats.budget, 81.3);
    assert.ok(/not|better or worse/i.test(chats.maths));
    assert.strictEqual(ads.suggestBudget(g, 'sales', 3000).budget, 879.77); // 3000 / 3.41
    assert.strictEqual(ads.suggestBudget(g, 'leads', 10).budget, 46.1); // 10 × (64.50 / 14 = 4.61)
    assert.strictEqual(ads.suggestBudget({}, 'leads', 10).budget, null); // no history: suggests a small test
  });

  const now = new Date(2026, 10, 29); // 29 Nov 2026
  await test('date ranges: months, quarters, custom, and their limits', () => {
    const r = (q) => ads.resolveRange(q, now);
    assert.deepStrictEqual([r({ period: 'this_month' }).since, r({ period: 'this_month' }).until, r({ period: 'this_month' }).days], ['2026-11-01', '2026-11-29', 29]);
    assert.deepStrictEqual([r({ period: 'last_month' }).since, r({ period: 'last_month' }).until], ['2026-10-01', '2026-10-31']);
    assert.deepStrictEqual([r({ period: 'this_quarter' }).since, r({ period: 'this_quarter' }).days], ['2026-10-01', 60]);
    assert.deepStrictEqual([r({ period: 'last_quarter' }).since, r({ period: 'last_quarter' }).until], ['2026-07-01', '2026-09-30']);
    assert.strictEqual(r({ period: 'custom', since: '2026-11-10', until: '2026-11-20' }).label, '10–20 Nov 2026');
    assert.strictEqual(r({ period: 'custom', since: '2026-11-20', until: '2026-12-31' }).until, '2026-11-29'); // never past today
    assert.ok(r({ period: 'custom', since: '2026-11-20', until: '2026-11-10' }).error);
    assert.ok(r({ period: 'custom', since: '2026-02-30', until: '2026-03-01' }).error); // not a real date
    assert.ok(r({ period: 'custom', since: '2023-01-01', until: '2023-02-01' }).error); // older than 37 months
  });

  await test('compare: same days of the month before, or the days just before', () => {
    const c = (q) => ads.resolveCompare(ads.resolveRange(q, now), q, now);
    assert.deepStrictEqual([c({ period: 'this_month' }).since, c({ period: 'this_month' }).until], ['2026-10-01', '2026-10-29']);
    assert.deepStrictEqual([c({ period: 'last_month' }).since, c({ period: 'last_month' }).until], ['2026-09-01', '2026-09-30']);
    assert.deepStrictEqual([c({ period: 'this_quarter' }).since, c({ period: 'this_quarter' }).until], ['2026-07-01', '2026-08-29']);
    assert.deepStrictEqual([c({ period: 'custom', since: '2026-11-10', until: '2026-11-20' }).since, c({ period: 'custom', since: '2026-11-10', until: '2026-11-20' }).until], ['2026-10-30', '2026-11-09']);
    assert.strictEqual(c({ period: 'this_month', compare: 'none' }), null);
    assert.strictEqual(c({ period: 'this_month', compare: 'custom', cSince: '2025-11-01', cUntil: '2025-11-29' }).label, '1–29 Nov 2025');
    assert.ok(c({ period: 'this_month', compare: 'custom' }).error);
  });

  await test('sample account: a whole month is exact, ranges split and merge', () => {
    const month = ads.sampleRows(sample, '2026-11-01', '2026-11-29', now);
    assert.deepStrictEqual(month, sample.this_month); // unchanged rows, same figures
    const a = ads.sampleRows(sample, '2026-11-01', '2026-11-14', now), b = ads.sampleRows(sample, '2026-11-15', '2026-11-29', now);
    const spend = (rows) => rows.reduce((t, x) => t + Number(x.spend), 0);
    assert.ok(Math.abs(spend(a) + spend(b) - spend(month)) < 0.05, 'two halves add up to the month');
    const quarter = ads.sampleRows(sample, '2026-10-01', '2026-11-29', now).map(ads.normaliseCampaign);
    const wa = quarter.filter((x) => x.name === 'Ask us on WhatsApp');
    assert.strictEqual(wa.length, 1); // same campaign ID in both months: one row
    assert.strictEqual(wa[0].spend, 68); // 38.00 + 30.00
    assert.strictEqual(wa[0].results, 21); // 14 + 7 chats
  });

  await test('totals: total sales, leads from lead and chat campaigns, CPL and CTR', () => {
    const t = ads.summarise(camps, [{ week: '2026-11-09', amount: 300 }, { week: '2026-10-20', amount: 999 }], { since: '2026-11-01', until: '2026-11-29' });
    assert.strictEqual(t.spend, 605.8);
    assert.strictEqual(t.totalSales, 1500.5); // 1,200.50 Meta tracked + 300 entered in range
    assert.strictEqual(t.roas, 2.48);
    assert.strictEqual(t.leads, 28); // 14 form leads + 14 chats
    assert.strictEqual(t.leadCost, 102.5); // 64.50 + 38.00
    assert.strictEqual(t.cpl, 3.66);
    assert.strictEqual(t.ctr, Math.round((t.clicks / t.impressions) * 10000) / 100);
  });

  await test('campaign checks without targets: against the others with the same goal', () => {
    const ctx = { goals: ads.byGoal(camps), prevGoals: ads.byGoal(sample.last_month.map(ads.normaliseCampaign)), ctr: 1.57, days: 29, best: ads.bestByGoal(camps) };
    const check = (n) => ads.assess(byName(n), ctx);
    assert.strictEqual(check('Christmas').status, 'good'); // ROAS 4.44 against the other sales campaigns
    assert.strictEqual(check('Restock').status, 'warn'); // too early, but tiring
    assert.ok(check('Restock').flags.some((f) => f.code === 'tiring'));
    assert.strictEqual(check('Ask us').status, 'good'); // RM 2.71 a chat against RM 4.29 last month
    assert.ok(/compare range/.test(check('Ask us').why));
    assert.strictEqual(ads.assess({ ...byName('New tote'), spend: 60, impressions: 500 }, ctx).status, 'bad'); // RM 60, no orders
    assert.strictEqual(ads.assess({ ...byName('Christmas'), roas: 0.8, revenue: 198.72 }, ctx).label, 'Losing money');
    assert.ok(/raise its budget by up to 20%/.test(check('Christmas').todo));
    assert.ok(!/a day/.test(ads.assess(byName('Christmas'), { ...ctx, days: 60 }).todo)); // no daily RM over a quarter
  });

  await test('Meta read: GET only, the right fields, token never in errors', async () => {
    const seen = [];
    const server = http.createServer((req, res) => {
      seen.push({ method: req.method, url: new URL(req.url, 'http://x') });
      res.setHeader('Content-Type', 'application/json');
      if (seen.length === 1) return res.end(JSON.stringify({ data: sample.this_month }));
      res.statusCode = 400;
      return res.end(JSON.stringify({ error: { message: 'Invalid token TESTTOKEN123' } }));
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    process.env.META_GRAPH_BASE = `http://127.0.0.1:${server.address().port}`;
    process.env.META_ADS_ACCESS_TOKEN = 'TESTTOKEN123';
    process.env.META_AD_ACCOUNT_ID = 'act_1234567890';
    delete require.cache[require.resolve('../connectors/meta-gateway/ads-fetch')];
    const fetchAds = require('../connectors/meta-gateway/ads-fetch');
    const rows = await fetchAds.adsInsights({ preset: 'this_month' });
    assert.strictEqual(rows.length, sample.this_month.length);
    const u = seen[0].url;
    assert.strictEqual(seen[0].method, 'GET');
    assert.ok(u.pathname.endsWith('/act_1234567890/insights'), u.pathname);
    for (const f of ['objective', 'frequency', 'action_values', 'purchase_roas', 'ctr', 'cpm']) assert.ok(u.searchParams.get('fields').includes(f), `missing field ${f}`);
    await assert.rejects(fetchAds.adsInsights({ preset: 'this_month' }), (err) => !err.message.includes('TESTTOKEN123') && /\[token\]/.test(err.message));
    await assert.rejects(fetchAds.adsInsights({ preset: 'lifetime' }), /date_preset/);
    seen.length = 0;
    server.removeAllListeners('request');
    server.on('request', (req, res) => { seen.push(new URL(req.url, 'http://x')); res.setHeader('Content-Type', 'application/json'); res.end('{"data":[]}'); });
    await fetchAds.adsInsights({ since: '2026-10-01', until: '2026-11-29' });
    assert.deepStrictEqual(JSON.parse(seen[0].searchParams.get('time_range')), { since: '2026-10-01', until: '2026-11-29' });
    assert.strictEqual(seen[0].searchParams.get('date_preset'), null);
    await assert.rejects(fetchAds.adsInsights({ since: '2026-11-29', until: '2026-10-01' }), /since first/);
    server.close();
  });

  console.log(`\n${passed} passed${process.exitCode ? ', some FAILED' : ''}.`);
})();


