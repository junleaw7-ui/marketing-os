// WhatsApp: webhook verification, Meta's signature check, message parsing,
// and the reply sender's checks, against a fake Graph API (nothing is sent).
// Run: npm run test:whatsapp
const assert = require('assert');
const crypto = require('crypto');
const { verify, checkSignature, parse } = require('../connectors/whatsapp/webhook');
const wa = require('../connectors/whatsapp/execute');

let passed = 0;
async function test(name, fn) {
  try { await fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.message}`); process.exitCode = 1; }
}
const SECRET = 'test-app-secret';
const sign = (raw, secret = SECRET) => `sha256=${crypto.createHmac('sha256', secret).update(raw).digest('hex')}`;
// The shape Meta sends for an incoming text message.
const sample = (msg) => ({
  object: 'whatsapp_business_account',
  entry: [{ id: 'WABA', changes: [{ field: 'messages', value: {
    messaging_product: 'whatsapp',
    metadata: { display_phone_number: '15550001111', phone_number_id: 'PNID1' },
    contacts: [{ profile: { name: 'Aina' }, wa_id: '60123456789' }],
    messages: [msg],
  } }] }],
});

(async () => {
  await test('verification answers the challenge only with the right phrase', () => {
    const q = { 'hub.mode': 'subscribe', 'hub.verify_token': 'my phrase', 'hub.challenge': '12345' };
    assert.strictEqual(verify(q, 'my phrase'), '12345');
    assert.strictEqual(verify({ ...q, 'hub.verify_token': 'wrong' }, 'my phrase'), null);
    assert.strictEqual(verify(q, ''), null);
  });

  await test('only bodies signed with the app secret are accepted', () => {
    const raw = Buffer.from(JSON.stringify(sample({ id: 'wamid.1', from: '60123456789', timestamp: '1796300000', type: 'text', text: { body: 'Hi' } })));
    assert.ok(checkSignature(raw, sign(raw), SECRET));
    assert.ok(!checkSignature(raw, sign(raw, 'other-secret'), SECRET));
    assert.ok(!checkSignature(Buffer.from(`${raw} `), sign(raw), SECRET));
    assert.ok(!checkSignature(raw, '', SECRET));
    assert.ok(!checkSignature(raw, sign(raw), ''));
  });

  await test('a text message becomes one Inbox message with name and number', () => {
    const [m] = parse(sample({ id: 'wamid.1', from: '60123456789', timestamp: '1796300000', type: 'text', text: { body: 'Can COD?' } }));
    assert.strictEqual(m.text, 'Can COD?');
    assert.strictEqual(m.from, 'Aina (+60123456789)');
    assert.strictEqual(m.replyTo, '60123456789');
    assert.strictEqual(m.externalId, 'wamid.1');
    assert.strictEqual(m.phoneNumberId, 'PNID1');
    assert.strictEqual(m.receivedAt, new Date(1796300000 * 1000).toISOString());
  });

  await test('photos are named, status updates and other objects are skipped', () => {
    const [p] = parse(sample({ id: 'wamid.2', from: '60123456789', timestamp: '1', type: 'image', image: { caption: 'this one?' } }));
    assert.match(p.text, /^\[Photo sent, open WhatsApp to see it\] this one\?$/);
    const status = sample({});
    status.entry[0].changes[0].value = { statuses: [{ id: 'wamid.1', status: 'read' }] };
    assert.deepStrictEqual(parse(status), []);
    assert.deepStrictEqual(parse({ object: 'page', entry: [] }), []);
  });

  process.env.WHATSAPP_TOKEN = 'token';
  process.env.WHATSAPP_PHONE_NUMBER_ID = 'PNID1';
  const now = Date.parse('2026-12-04T10:00:00Z');
  const recent = new Date(now - 3600 * 1000).toISOString();
  let sent = null;
  const fakeFetch = async (url, opts) => { sent = { url, body: JSON.parse(opts.body), auth: opts.headers.Authorization }; return { ok: true, json: async () => ({ messages: [{ id: 'wamid.out' }] }) }; };

  await test('a reply within 24 hours is sent as a plain text message', async () => {
    const out = await wa.run({ action: 'send_reply', payload: { to: '60123456789', text: 'Yes, COD in Ipoh.', receivedAt: recent } }, { fetchImpl: fakeFetch, now });
    assert.match(out, /sent to \+60123456789/);
    assert.match(sent.url, /\/PNID1\/messages$/);
    assert.deepStrictEqual(sent.body.text, { preview_url: false, body: 'Yes, COD in Ipoh.' });
    assert.strictEqual(sent.auth, 'Bearer token');
  });

  await test('after 24 hours, with a gap, or to a bad number, nothing is sent', async () => {
    sent = null;
    const old = new Date(now - 25 * 3600 * 1000).toISOString();
    await assert.rejects(wa.run({ action: 'send_reply', payload: { to: '60123456789', text: 'Hi', receivedAt: old } }, { fetchImpl: fakeFetch, now }), /24 hours/);
    await assert.rejects(wa.run({ action: 'send_reply', payload: { to: '60123456789', text: 'RM[NEED: price]', receivedAt: recent } }, { fetchImpl: fakeFetch, now }), /gap/);
    await assert.rejects(wa.run({ action: 'send_reply', payload: { to: '+60 12', text: 'Hi', receivedAt: recent } }, { fetchImpl: fakeFetch, now }), /valid WhatsApp number/);
    assert.strictEqual(sent, null);
  });

  console.log(`\n${passed} passed`);
})();
