// The Chrome add-on's code (chrome-link.js) and what the add-on may touch
// (chrome-addon/manifest.json). Run: npm run test:chrome-link
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createChromeLink } = require('../chrome-link');
const { needs, OPEN } = require('../team');

let time = 1e12;
const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'chrome-')), 'chrome-link.json');
const link = createChromeLink({ file, now: () => time });

assert.deepStrictEqual(link.status(), { on: false, at: '', usedAt: '' });
assert.ok(link.check('').error, 'no code made yet: nothing gets in');
const { code } = link.newCode('Owner');
assert.match(code, /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
assert.ok(!fs.readFileSync(file, 'utf8').includes(code.replace(/-/g, '')), 'the code itself is not kept');
assert.ok(link.check(code).ok && link.check(code.toLowerCase().replace(/-/g, ' ')).ok, 'typed in small letters or without dashes');
assert.ok(link.status().usedAt);
const second = link.newCode().code;
assert.ok(link.check(code).error, 'a new code ends the old one');
assert.ok(link.check(second).ok);
for (let i = 0; i < 25; i += 1) link.check('AAAA-AAAA-AAAA');
assert.match(link.check(second).error, /Wait 10 minutes/);
time += 11 * 60 * 1000;
assert.ok(link.check(second).ok);
link.off();
assert.ok(link.check(second).error);
console.log('ok   the code: shown once, kept as a hash, one at a time, guesses slowed, can be ended');

assert.strictEqual(needs('POST', '/chrome-link/code'), 'admin');
assert.ok(OPEN.some((r) => r.test('/from-chrome/ad')) && !OPEN.some((r) => r.test('/chrome-link/code')));
console.log('ok   only the owner makes a code');

const m = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'chrome-addon', 'manifest.json'), 'utf8'));
assert.strictEqual(m.manifest_version, 3);
assert.deepStrictEqual(m.permissions, ['storage']);
assert.deepStrictEqual(m.host_permissions, ['https://*.fbcdn.net/*', 'http://127.0.0.1/*']);
assert.deepStrictEqual(m.content_scripts[0].matches, ['https://www.facebook.com/ads/library/*']);
for (const f of [m.background.service_worker, m.action.default_popup, ...m.content_scripts[0].js, ...m.content_scripts[0].css, ...Object.values(m.icons)]) assert.ok(fs.existsSync(path.join(__dirname, '..', 'chrome-addon', f)), f);
console.log('ok   the add-on runs only on Facebook Ad Library and talks only to this computer');
