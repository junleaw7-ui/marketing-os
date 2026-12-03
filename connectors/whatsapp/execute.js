// Executor for WhatsApp messages (id: whatsapp). Runs only from the server,
// only after the owner approves the reply on the Outbox page. Sends one
// text reply through the WhatsApp Cloud API.
//
// WhatsApp allows a free-form reply only within 24 hours of the customer's
// last message; after that only an approved template may be sent, so the
// reply is refused here and the owner answers in WhatsApp itself.
const WINDOW_MS = 24 * 3600 * 1000;
const GRAPH = 'https://graph.facebook.com/v21.0';

async function sendReply(payload, { fetchImpl = globalThis.fetch, now = Date.now() } = {}) {
  // Check the payload again; the proposal step is not trusted on its own.
  const to = String(payload.to || '');
  if (!/^\d{8,15}$/.test(to)) throw new Error('No valid WhatsApp number to reply to.');
  const text = String(payload.text || '');
  if (!text.trim() || text.length > 4096) throw new Error('Reply missing or too long.');
  if (/\[NEED:/i.test(text)) throw new Error('The reply still has a [NEED: ...] gap.');
  const last = Date.parse(payload.receivedAt || '');
  if (!last || now - last > WINDOW_MS) throw new Error('More than 24 hours since their last message: WhatsApp only allows a reply in WhatsApp itself or with an approved template now.');
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneId) throw new Error('WhatsApp is not set up.');
  const res = await fetchImpl(`${GRAPH}/${encodeURIComponent(phoneId)}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', recipient_type: 'individual', to, type: 'text', text: { preview_url: false, body: text } }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`WhatsApp refused it: ${(data.error && data.error.message) || res.status}`);
  return `WhatsApp reply sent to +${to}.`;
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
