// Gmail actions from the Inbox (15 Dec 2026, the owner's choice): star,
// read or unread, archive (back to the inbox too) and labels change the real
// Gmail. Server only, and only on a person's click on the dashboard: no skill
// or model gets this. Deleting stays inside Marketing OS and never touches
// Gmail. Signs in with the same GMAIL_USER and App Password as read.js; the
// one message is found by its Message-ID.
const { ImapFlow } = require('imapflow');

const ACTIONS = ['star', 'unstar', 'read', 'unread', 'archive', 'inbox', 'label', 'unlabel'];
const ALL_MAIL = '[Gmail]/All Mail';
// A label a person types: letters, numbers, spaces and - _ / . only.
const cleanLabel = (s) => String(s || '').replace(/[^\p{L}\p{N} _\-/.]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 60);

async function gmailAct({ user, pass, messageId, action, label = '', host = 'imap.gmail.com', port = 993, makeClient } = {}) {
  if (!user || !pass) throw new Error('Gmail is not set up: add GMAIL_USER and GMAIL_APP_PASSWORD to .env.');
  if (!ACTIONS.includes(action)) throw new Error('Unknown Gmail action.');
  if (!messageId || messageId.startsWith('uid:')) throw new Error('This email cannot be found in Gmail any more.');
  const name = cleanLabel(label);
  if ((action === 'label' || action === 'unlabel') && !name) throw new Error('Type a label name.');
  const client = makeClient ? makeClient() : new ImapFlow({ host, port, secure: true, auth: { user, pass }, logger: false });
  await client.connect();
  try {
    // All Mail holds every message, archived or not; the inbox is a label.
    // Its name follows Gmail's language, so it is found by its use.
    const boxes = await client.list().catch(() => []);
    const all = (boxes || []).find((b) => b.specialUse === '\\All');
    await client.mailboxOpen(all ? all.path : ALL_MAIL);
    const uids = await client.search({ header: { 'message-id': messageId } }, { uid: true });
    if (!uids || !uids.length) throw new Error('This email cannot be found in Gmail any more.');
    const range = uids.join(',');
    const opts = { uid: true };
    if (action === 'star') await client.messageFlagsAdd(range, ['\\Flagged'], opts);
    if (action === 'unstar') await client.messageFlagsRemove(range, ['\\Flagged'], opts);
    if (action === 'read') await client.messageFlagsAdd(range, ['\\Seen'], opts);
    if (action === 'unread') await client.messageFlagsRemove(range, ['\\Seen'], opts);
    if (action === 'archive') await client.messageFlagsRemove(range, ['\\Inbox'], { ...opts, useLabels: true });
    if (action === 'inbox') await client.messageFlagsAdd(range, ['\\Inbox'], { ...opts, useLabels: true });
    if (action === 'label') await client.messageFlagsAdd(range, [name], { ...opts, useLabels: true });
    if (action === 'unlabel') await client.messageFlagsRemove(range, [name], { ...opts, useLabels: true });
    return { ok: true, action, label: name, count: uids.length };
  } finally {
    await client.logout().catch(() => {});
  }
}

module.exports = { gmailAct, ACTIONS, cleanLabel };
