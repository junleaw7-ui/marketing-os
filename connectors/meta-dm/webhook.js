// Instagram and Messenger messages, and comments on the business's posts,
// from Meta's webhook (19 Dec 2026). Server only: no skill gets it.
//
// GET  verifies the webhook once (hub.verify_token must match
//      META_VERIFY_TOKEN, a phrase the owner made up).
// POST is read only when Meta signed it with the app secret
//      (X-Hub-Signature-256, META_APP_SECRET); the check is the same as
//      WhatsApp's (connectors/whatsapp/webhook.js).
//
// Meta sends these only to apps in development mode for the app's own
// people (admins, testers) until the app passes Meta's review for
// pages_messaging and instagram_manage_messages.
const { verify, checkSignature } = require('../whatsapp/webhook');

// One message or comment as the Inbox wants it.
// object 'page': Messenger messages (entry.messaging) and Page comments
// (entry.changes, field 'feed', item 'comment'); object 'instagram':
// Instagram messages (entry.messaging) and comments (field 'comments').
function parse(body) {
  const out = [];
  if (!body || !Array.isArray(body.entry)) return out;
  const app = body.object === 'instagram' ? 'instagram' : body.object === 'page' ? 'messenger' : '';
  if (!app) return out;
  for (const entry of body.entry) {
    const accountId = String(entry.id || '');
    for (const ev of Array.isArray(entry.messaging) ? entry.messaging : []) {
      const msg = ev.message;
      if (!msg || msg.is_echo || !ev.sender || !ev.sender.id) continue; // our own replies come back as echoes
      if (String(ev.sender.id) === accountId) continue;
      const files = Array.isArray(msg.attachments) && msg.attachments.length ? `[${msg.attachments.length === 1 ? 'A photo or file' : `${msg.attachments.length} photos or files`} sent, open ${app === 'instagram' ? 'Instagram' : 'Messenger'} to see it]` : '';
      const text = [msg.text || '', files].filter(Boolean).join(' ');
      if (!text) continue;
      out.push({
        source: app, channel: app === 'instagram' ? 'Instagram' : 'Messenger', accountId,
        from: String(ev.sender.id), replyTo: String(ev.sender.id), text,
        externalId: String(msg.mid || `${ev.sender.id}-${ev.timestamp}`),
        receivedAt: ev.timestamp ? new Date(Number(ev.timestamp)).toISOString() : new Date().toISOString(),
      });
    }
    for (const ch of Array.isArray(entry.changes) ? entry.changes : []) {
      const v = ch.value || {};
      if (ch.field === 'feed' && v.item === 'comment' && v.verb === 'add' && v.message && !(v.from && String(v.from.id) === accountId)) {
        out.push({
          source: 'comment', channel: 'Facebook comment', accountId,
          from: (v.from && (v.from.name || v.from.id)) || 'Someone', replyTo: String(v.comment_id || ''), text: String(v.message),
          externalId: `fbc-${v.comment_id}`, receivedAt: v.created_time ? new Date(Number(v.created_time) * 1000).toISOString() : new Date().toISOString(),
          post: { id: String(v.post_id || ''), app: 'facebook' },
        });
      }
      if (ch.field === 'comments' && v.text && v.id && !(v.from && String(v.from.id) === accountId)) {
        out.push({
          source: 'comment', channel: 'Instagram comment', accountId,
          from: (v.from && (v.from.username || v.from.id)) || 'Someone', replyTo: String(v.id), text: String(v.text),
          externalId: `igc-${v.id}`, receivedAt: new Date().toISOString(),
          post: { id: String((v.media && v.media.id) || ''), app: 'instagram' },
        });
      }
    }
  }
  return out;
}

module.exports = { verify, checkSignature, parse };
