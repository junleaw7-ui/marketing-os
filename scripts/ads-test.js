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
    assert.strictEqual(ads.suggestBudget(g, 'leads', 10).budget, null); // no history: suggests a small test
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
    server.close();
  });

  console.log(`\n${passed} passed${process.exitCode ? ', some FAILED' : ''}.`);
})();


