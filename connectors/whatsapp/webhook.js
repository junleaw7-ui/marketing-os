// WhatsApp Cloud API webhook: Meta calls the dashboard when someone messages
// the business number. Server only: no skill gets it.
//
// GET  verifies the webhook once (hub.verify_token must match
//      WHATSAPP_VERIFY_TOKEN, a phrase the owner made up).
// POST carries messages. Each POST must be signed by Meta with the app
//      secret (X-Hub-Signature-256: sha256=<HMAC of the raw body>);
//      anything unsigned or wrongly signed is dropped.
const crypto = require('crypto');

function verify(query, verifyToken) {
  if (!verifyToken) return null;
  const mode = query['hub.mode'];
  const token = String(query['hub.verify_token'] || '');
  const challenge = query['hub.challenge'];
  if (mode !== 'subscribe' || !challenge) return null;
  const a = Buffer.from(token);
  const b = Buffer.from(verifyToken);
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? String(challenge) : null;
}

function checkSignature(rawBody, header, appSecret) {
  if (!appSecret || !Buffer.isBuffer(rawBody)) return false;
  const m = /^sha256=([a-f0-9]{64})$/i.exec(String(header || ''));
  if (!m) return false;
  const expected = crypto.createHmac('sha256', appSecret).update(rawBody).digest();
  const given = Buffer.from(m[1], 'hex');
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
}

// Text of one incoming message; other kinds are named so the owner knows
// to open WhatsApp for them.
function messageText(msg) {
  switch (msg.type) {
    case 'text': return (msg.text && msg.text.body) || '';
    case 'image': case 'video': case 'document':
      return `[${msg.type === 'image' ? 'Photo' : msg.type === 'video' ? 'Video' : 'File'} sent, open WhatsApp to see it]${msg[msg.type] && msg[msg.type].caption ? ` ${msg[msg.type].caption}` : ''}`;
    case 'audio': return '[Voice message, open WhatsApp to listen]';
    case 'location': return '[Location shared]';
    case 'button': return (msg.button && msg.button.text) || '';
    case 'interactive': {
      const i = msg.interactive || {};
      return (i.button_reply && i.button_reply.title) || (i.list_reply && i.list_reply.title) || '';
    }
    default: return '';
  }
}

// Messages in one webhook body: [{ phoneNumberId, externalId, from, replyTo, text, receivedAt }].
// Status updates (sent, delivered, read) carry no message and are skipped.
function parse(body) {
  const out = [];
  if (!body || body.object !== 'whatsapp_business_account') return out;
  for (const entry of body.entry || []) {
    for (const change of entry.changes || []) {
      if (change.field !== 'messages') continue;
      const v = change.value || {};
      const names = Object.fromEntries((v.contacts || []).map((c) => [c.wa_id, c.profile && c.profile.name]));
      for (const msg of v.messages || []) {
        const text = messageText(msg).trim();
        if (!text || !msg.from || !msg.id) continue;
        const name = names[msg.from];
        out.push({
          phoneNumberId: (v.metadata && v.metadata.phone_number_id) || '',
          externalId: msg.id,
          from: name ? `${name} (+${msg.from})` : `+${msg.from}`,
          replyTo: msg.from,
          text,
          receivedAt: new Date(Number(msg.timestamp || 0) * 1000 || Date.now()).toISOString(),
        });
      }
    }
  }
  return out;
}

module.exports = { verify, checkSignature, parse };
