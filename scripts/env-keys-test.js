// Settings → Connected apps → Connect (env-keys.js): only an app's own key
// names are written, the rest of .env is kept, values never come back, and
// Facebook keys of a second business get its own names.
// Run: npm run test:env-keys
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createEnvKeys } = require('../env-keys');
const { writeSafe } = require('../safe-write');

let passed = 0;
function test(name, fn) {
  try { fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.message}`); process.exitCode = 1; }
}
const CATALOG = {
  gmail: { name: 'Gmail', requiredEnv: ['GMAIL_USER', 'GMAIL_APP_PASSWORD'] },
  'meta-post': { name: 'Facebook and Instagram posting', requiredEnv: ['META_PAGE_ID', 'META_PAGE_ACCESS_TOKEN'] },
  canva: { name: 'Canva', status: 'retired', requiredEnv: ['CANVA_KEY'] },
  'web-search': { name: 'Web search' },
};
function make(text = '') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mos-envkeys-'));
  const envPath = path.join(dir, '.env');
  if (text) fs.writeFileSync(envPath, text);
  const env = {};
  const keys = createEnvKeys({ root: dir, catalog: () => CATALOG, settings: { meta: { postBusiness: '' } }, writeSafe, env, envPath });
  return { keys, env, read: () => fs.readFileSync(envPath, 'utf8') };
}

test('the fields say which keys are set, never their values', () => {
  const { keys, env } = make();
  env.GMAIL_USER = 'shop@example.com';
  const f = keys.fields('gmail', '');
  assert.deepStrictEqual(f.map((x) => [x.key, x.set, x.secret]), [['GMAIL_USER', true, false], ['GMAIL_APP_PASSWORD', false, true]]);
  assert.ok(!JSON.stringify(f).includes('shop@example.com'));
});

test('an app with no keys, a retired one or an unknown one has no Connect', () => {
  const { keys } = make();
  assert.strictEqual(keys.fields('web-search'), null);
  assert.strictEqual(keys.fields('canva'), null);
  assert.strictEqual(keys.fields('nope'), null);
  assert.ok(keys.save('canva', '', { CANVA_KEY: 'x' }).error);
});

test('saving keeps every other line and replaces the one already there', () => {
  const { keys, env, read } = make('# keys\nOTHER=1\nGMAIL_USER=old@example.com\n');
  const out = keys.save('gmail', '', { GMAIL_USER: 'new@example.com', GMAIL_APP_PASSWORD: 'abcd efgh ijkl mnop' });
  assert.ok(out.ok);
  const text = read();
  assert.ok(text.startsWith('# keys\nOTHER=1\nGMAIL_USER=new@example.com\n'));
  assert.ok(text.includes('GMAIL_APP_PASSWORD="abcd efgh ijkl mnop"'));
  assert.strictEqual((text.match(/GMAIL_USER=/g) || []).length, 1);
  assert.strictEqual(env.GMAIL_APP_PASSWORD, 'abcd efgh ijkl mnop');
});

test('a key the app does not use, or one on two lines, is refused and nothing is written', () => {
  const { keys, read } = make('OTHER=1\n');
  assert.ok(keys.save('gmail', '', { OPENAI_API_KEY: 'x' }).error);
  assert.ok(keys.save('gmail', '', { GMAIL_USER: 'a\nEVIL=1' }).error);
  assert.ok(keys.save('gmail', '', { GMAIL_USER: '   ' }).error);
  assert.strictEqual(read(), 'OTHER=1\n');
});

test('a second business gets its own Facebook key names; the posting business the plain ones', () => {
  const { keys, env, read } = make();
  keys.save('meta-post', 'idex', { META_PAGE_ID: '123', META_PAGE_ACCESS_TOKEN: 'tok' });
  assert.strictEqual(env.META_PAGE_ID_IDEX, '123');
  assert.strictEqual(env.META_PAGE_ID, undefined);
  keys.save('meta-post', '', { META_PAGE_ID: '999' });
  assert.ok(read().includes('META_PAGE_ID=999'));
  assert.strictEqual(keys.fields('meta-post', 'idex').find((f) => f.key === 'META_PAGE_ID').set, true);
});

test('Gemini is an AI key, not a connected app, and is ready once its key is set', () => {
  const { keys } = make();
  assert.strictEqual(keys.extra('')[0].status, 'needs-setup');
  keys.save('gemini', '', { GEMINI_API_KEY: 'AIza123' });
  assert.strictEqual(keys.extra('')[0].status, 'ready');
});

console.log(`\n${passed} passed`);
