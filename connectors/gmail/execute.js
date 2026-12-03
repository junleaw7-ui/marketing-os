// Executor for Gmail (id: gmail). Runs only from the server, only after the
// owner approves the reply on the Outbox page. Sends one plain-text email
// reply through Gmail's SMTP with GMAIL_USER and GMAIL_APP_PASSWORD.
const nodemailer = require('nodemailer');

const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

async function sendReply(payload) {
  // Check the payload again; the proposal step is not trusted on its own.
  if (!EMAIL_RE.test(String(payload.to || ''))) throw new Error('No valid address to reply to.');
  const text = String(payload.text || '');
  if (!text.trim() || text.length > 8000) throw new Error('Reply missing or too long.');
  if (/\[NEED:/i.test(text)) throw new Error('The reply still has a [NEED: ...] gap.');
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) throw new Error('Gmail is not set up.');
  const transport = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user, pass } });
  const subject = String(payload.subject || '').trim();
  const info = await transport.sendMail({
    from: user,
    to: payload.to,
    subject: subject ? (/^re:/i.test(subject) ? subject : `Re: ${subject}`) : 'Re: your message',
    text,
    inReplyTo: payload.inReplyTo || undefined,
    references: payload.references || undefined,
  });
  return `Email sent to ${payload.to}${info && info.messageId ? ` (${info.messageId})` : ''}.`;
}

const ACTIONS = { send_reply: sendReply };

module.exports = {
  actions: Object.keys(ACTIONS),
  async run(action) {
    const fn = ACTIONS[action.action];
    if (!fn) throw new Error(`This app can't run "${action.action}".`);
    return fn(action.payload);
  },
};
