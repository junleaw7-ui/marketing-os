// Token end dates for the Apps page, against a fake Meta (no network).
// Run: npm run test:tokens
const assert = require('assert');
const { checkToken, describe, createTokenExpiry } = require('../token-expiry');

const NOW = Date.parse('2026-11-29T00:00:00Z');
const sec = (iso) => Date.parse(iso) / 1000;
let passed = 0;
async function test(name, fn) {
  try { await fn(); passed++; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.message}`); process.exitCode = 1; }
}
// A fake fetch that answers debug_token and me from a table, and records URLs.
function fakeMeta({ debug, me }) {
  const calls = [];
  const fetchFn = async (url) => {
    calls.push(url);
    const body = url.includes('/debug_token?') ? debug : me;
    return { json: async () => body };
  };
  return { fetchFn, calls };
}

(async () => {
  await test('valid token: earliest of expiry and data-access end, days left', async () => {
    const { fetchFn } = fakeMeta({ debug: { data: { is_valid: true, expires_at: 0, data_access_expires_at: sec('2027-02-26T00:00:00Z') } } });
    const s = await checkToken('T', { fetchFn, now: NOW });
    assert.deepStrictEqual(s, { works: true, until: '2027-02-26', daysLeft: 89, known: true });
    assert.strictEqual(describe('Page token', s).level, 'ok');
    assert.match(describe('Page token', s).text, /works until 2027-02-26 \(in 89 days\)/);
  });

  await test('ends within 14 days: warning', async () => {
    const { fetchFn } = fakeMeta({ debug: { data: { is_valid: true, expires_at: sec('2026-12-08T00:00:00Z'), data_access_expires_at: sec('2027-02-01T00:00:00Z') } } });
    const d = describe('Ads token', await checkToken('T', { fetchFn, now: NOW }));
    assert.strictEqual(d.level, 'warn');
    assert.match(d.text, /2026-12-08 \(in 9 days\)\. Make a new one soon\./);
  });

  await test('invalid token: bad', async () => {
    const { fetchFn } = fakeMeta({ debug: { data: { is_valid: false } } });
    const d = describe('Page token', await checkToken('T', { fetchFn, now: NOW }));
    assert.strictEqual(d.level, 'bad');
  });

  await test('token that cannot debug itself: falls back to "works", end date unknown', async () => {
    const { fetchFn, calls } = fakeMeta({ debug: { error: { code: 100 } }, me: { id: '1' } });
    const d = describe('Ads token', await checkToken('T', { fetchFn, now: NOW }));
    assert.strictEqual(d.level, 'ok');
    assert.match(d.text, /doesn't share its end date/);
    assert.strictEqual(calls.length, 2);
  });

  await test('refused token on fallback: bad', async () => {
    const { fetchFn } = fakeMeta({ debug: { error: { code: 190 } }, me: { error: { code: 190 } } });
    assert.strictEqual(describe('Ads token', await checkToken('T', { fetchFn, now: NOW })).level, 'bad');
  });

  await test('a busy Meta (rate limit) is unknown, never "stopped working"', async () => {
    const { fetchFn } = fakeMeta({ debug: { error: { code: 100 } }, me: { error: { code: 4, is_transient: true } } });
    const d = describe('Ads token', await checkToken('T', { fetchFn, now: NOW }));
    assert.strictEqual(d.level, 'unknown');
    assert.match(d.text, /busy/);
  });

  await test('an ads token that reads its ad account works, though it answers neither debug_token nor /me', async () => {
    const calls = [];
    const fetchFn = async (url) => { calls.push(url); return { json: async () => (url.includes('/act_9?') ? { id: 'act_9' } : { error: { code: 100 } }) }; };
    const d = describe('Ads token', await checkToken('T', { fetchFn, now: NOW, also: 'act_9?fields=id' }));
    assert.strictEqual(d.level, 'ok');
    assert.strictEqual(calls.length, 3);
  });

  await test('an error that is not about the token is unknown, not bad', async () => {
    const { fetchFn } = fakeMeta({ debug: { error: { code: 100 } }, me: { error: { code: 200 } } });
    assert.strictEqual(describe('Ads token', await checkToken('T', { fetchFn, now: NOW })).level, 'unknown');
  });

  await test('Meta unreachable: unknown, not bad', async () => {
    const s = await checkToken('T', { fetchFn: async () => { throw new Error('offline'); }, now: NOW });
    assert.strictEqual(describe('Page token', s).level, 'unknown');
  });

  await test('cards: only tokens that are set, never the token value', async () => {
    process.env.META_PAGE_ACCESS_TOKEN = 'SECRETPAGETOKEN';
    delete process.env.META_ADS_ACCESS_TOKEN;
    const { fetchFn } = fakeMeta({ debug: { data: { is_valid: true, expires_at: 0, data_access_expires_at: 0 } } });
    const te = createTokenExpiry({ fetchFn, nowFn: () => NOW });
    await te.refresh();
    const lines = te.forApp('meta');
    assert.strictEqual(lines.length, 1);
    assert.match(lines[0].text, /Page token: works, no end date/);
    assert.ok(!JSON.stringify(lines).includes('SECRETPAGETOKEN'));
    assert.deepStrictEqual(te.forApp('canva'), []);
  });

  console.log(`\n${passed} passed.`);
})();
