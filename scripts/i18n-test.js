// Dashboard language (public/i18n.js): every phrase has Malay and Chinese,
// no English phrase is listed twice with different words, every menu label
// is there, and so are the words of the newest screens (add a new screen's
// buttons and headings to MUST below when you add them to i18n.js).
// Run: npm run test:i18n
const assert = require('assert');
const fs = require('fs');
const path = require('path');

let passed = 0;
function test(name, fn) {
  try { fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.message}`); process.exitCode = 1; }
}
const pub = (f) => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8');
const src = pub('i18n.js');
const from = src.indexOf('const PHRASES = [');
const to = src.indexOf('\n  ];', from);
// eslint-disable-next-line no-eval
const PHRASES = eval(src.slice(from + 'const PHRASES = '.length, to + 4));
const HAVE = new Map();
PHRASES.forEach((p) => { if (!HAVE.has(p[0])) HAVE.set(p[0], p); });

// The words of the screens built on 19 Dec 2026.
const MUST = [
  'Settings', 'Business', 'Messages', 'Ads and videos', 'Apps and team', 'Connected apps', 'AI keys', 'Connect', 'Change keys',
  'Not connected', 'Save and check', 'Save changes', 'Saving…', 'About this system', 'Auto-reply', 'Switch it on', 'Reply standard',
  'Pause all sending', 'Sending and posting', 'Daily backup', 'Team', 'Top customers', 'Add a purchase', 'Due to buy again',
  'Purchases', 'Who bought', 'Order number', 'Says they paid · counted as a purchase', 'Add the amount', 'Sent by AI', 'Was this right?',
  'Give back to AI', 'Ask the owner', 'Not this time', 'Sent back', 'Ask AI', 'Ask AI what else', 'Fits your business?', 'Careful',
  'Rows to fix', 'This row had nothing in it.', 'Needs a reply', 'Typical reply', 'Replied on time',
  'answered on time', 'Try again', 'Loading the calendar…', 'Bought (people in Customers)', 'Drafts',
  'Pick the place', 'Pick the person', 'Pick the mood and light', 'Pick how your product is shown', 'Let the AI pick', 'Check it now',
  'You post it', 'Copy and open TikTok', 'Copy and open Xiaohongshu', 'Did you post it on TikTok?', 'Did you post it on Xiaohongshu?', 'Yes, posted', 'Copy and open WhatsApp', 'Did you send it on WhatsApp?', 'Yes, sent', 'Not yet', 'Still in Ready to post.',
];

test('every phrase has English, Malay and Chinese', () => {
  const bad = PHRASES.filter((p) => !Array.isArray(p) || p.length !== 3 || p.some((x) => typeof x !== 'string' || !x.trim()));
  assert.deepStrictEqual(bad, []);
});

test('no English phrase is listed twice with different words', () => {
  const clash = PHRASES.filter((p) => { const h = HAVE.get(p[0]); return h !== p && (h[1] !== p[1] || h[2] !== p[2]); }).map((p) => p[0]);
  assert.deepStrictEqual(clash, []);
});

test('every menu label is translated', () => {
  const labels = [...new Set([...pub('shell.js').matchAll(/label: '([^']+)'/g)].map((m) => m[1]))];
  assert.ok(labels.length >= 15, 'menu labels found');
  assert.deepStrictEqual(labels.filter((l) => !HAVE.has(l)), []);
});

test('the newest screens are translated', () => {
  assert.deepStrictEqual(MUST.filter((l) => !HAVE.has(l)), []);
});

test('each Settings tab name is translated', () => {
  const tabs = [...pub('settings-view.js').matchAll(/\['[a-z]+', '([^']+)'\]/g)].map((m) => m[1]);
  assert.ok(tabs.includes('Apps and team'));
  assert.deepStrictEqual(tabs.filter((l) => !HAVE.has(l)), []);
});

console.log(`\n${passed} passed`);
