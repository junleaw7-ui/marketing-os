// Executor for Instagram and Messenger replies (id: meta-dm). Runs only from
// the server: after a person's Approve, or when the auto-reply rules let an
// AI reply go out (auto-reply.js). Sends one text reply through the Page.
//
// Meta allows a free reply only within 24 hours of the person's last message
// (the standard messaging window); after that, answer in the app itself.
// Instagram replies go through the Page linked to the Instagram account.
const WINDOW_MS = 24 * 3600 * 1000;
const GRAPH = 'https://graph.facebook.com/v21.0';

async function sendReply(payload, { creds, fetchImpl = globalThis.fetch, now = Date.now() } = {}) {
  const to = String(payload.to || '');
  if (!/^\d{5,25}$/.test(to)) throw new Error('No one to reply to.');
  const text = String(payload.text || '');
  if (!text.trim() || text.length > 1000) throw new Error('Reply missing or too long (Instagram and Messenger take 1,000 characters).');
  if (/\[NEED:/i.test(text)) throw new Error('The reply still has a [NEED: ...] gap.');
  const last = Date.parse(payload.receivedAt || '');
  if (!last || now - last > WINDOW_MS) throw new Error('More than 24 hours since their last message: Meta only allows a reply in the app itself now.');
  if (!creds || !creds.pageId || !creds.token) throw new Error('This business has no Facebook Page key: Instagram and Messenger replies are not set up.');
  const res = await fetchImpl(`${GRAPH}/${encodeURIComponent(creds.pageId)}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${creds.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ recipient: { id: to }, messaging_type: 'RESPONSE', message: { text } }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Meta refused it: ${(data.error && data.error.message) || res.status}`);
  return `${payload.app === 'instagram' ? 'Instagram' : 'Messenger'} reply sent.`;
}

const ACTIONS = { send_reply: sendReply };

module.exports = {
  actions: Object.keys(ACTIONS),
  async run(action, opts) {
    const fn = ACTIONS[action.action];
    if (!fn) throw new Error(`This app can't run "${action.action}".`);
    return fn(action.payload, opts);
  },
};
