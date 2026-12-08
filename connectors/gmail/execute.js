// Executor for Gmail (id: gmail). Runs only from the server, only after the
// owner approves it on the dashboard. Sends through Gmail's SMTP with
// GMAIL_USER and GMAIL_APP_PASSWORD:
// - send_reply: one plain-text reply to an Inbox email;
// - send_email_post: an Email post to the customers who agreed to updates,
//   one email each (nobody sees the other addresses), with a STOP line.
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

// Gmail allows about 500 emails a day from one account.
const MAX_POST_RECIPIENTS = 300;
const STOP_LINE = 'Reply STOP to stop getting these emails.';

async function sendEmailPost(payload, { transportFactory } = {}) {
  const to = Array.isArray(payload.to) ? [...new Set(payload.to.map((e) => String(e).trim().toLowerCase()))] : [];
  if (!to.length) throw new Error('Nobody to send it to: no customer with an email has agreed to updates.');
  if (to.length > MAX_POST_RECIPIENTS) throw new Error(`Gmail sends about 500 emails a day, so one post goes to at most ${MAX_POST_RECIPIENTS} people. Pick a smaller group.`);
  if (to.some((e) => !EMAIL_RE.test(e))) throw new Error('One of the addresses is not a valid email.');
  const subject = String(payload.subject || '').trim();
  if (!subject || subject.length > 200) throw new Error('The email needs a subject (up to 200 characters).');
  let text = String(payload.text || '').trim();
  if (!text || text.length > 20000) throw new Error('The email is missing or too long.');
  if (/\[NEED:/i.test(text)) throw new Error('The email still has a [NEED: ...] gap.');
  if (!/reply stop|unsubscribe/i.test(text)) text = `${text}\n\n${STOP_LINE}`;
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) throw new Error('Gmail is not set up.');
  const transport = (transportFactory || nodemailer.createTransport)({ host: 'smtp.gmail.com', port: 465, secure: true, pool: true, maxConnections: 1, auth: { user, pass } });
  let sent = 0;
  const failed = [];
  for (const address of to) {
    try {
      // eslint-disable-next-line no-await-in-loop
      await transport.sendMail({ from: user, to: address, subject, text, headers: { 'List-Unsubscribe': `<mailto:${user}?subject=STOP>` } });
      sent += 1;
    } catch (err) {
      failed.push(address);
    }
  }
  if (transport.close) transport.close();
  if (!sent) throw new Error(`Gmail did not send it to anyone (${failed.length} tried).`);
  return `Email sent to ${sent} of ${to.length} customer${to.length === 1 ? '' : 's'}.${failed.length ? ` Not sent to: ${failed.slice(0, 5).join(', ')}${failed.length > 5 ? '…' : ''}.` : ''}`;
}

const ACTIONS = { send_reply: sendReply, send_email_post: sendEmailPost };

module.exports = {
  actions: Object.keys(ACTIONS),
  async run(action, opts) {
    const fn = ACTIONS[action.action];
    if (!fn) throw new Error(`This app can't run "${action.action}".`);
    return fn(action.payload, opts);
  },
};
