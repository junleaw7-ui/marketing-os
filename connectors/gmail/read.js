// Gmail reader for the Inbox. Server only: no skill gets it.
//
// Read-only by design: the mailbox is opened with EXAMINE (readOnly), and
// messages are fetched with BODY.PEEK, so nothing is marked read, moved,
// labelled or deleted. Signs in with GMAIL_USER and a Google App Password
// (GMAIL_APP_PASSWORD) from .env.
const { ImapFlow } = require('imapflow');
const { simpleParser } = require('mailparser');

const DAY = 24 * 3600 * 1000;

// Mail people wrote, not newsletters, receipts or notifications.
function isAutomated(parsed, own) {
  const from = ((parsed.from && parsed.from.value && parsed.from.value[0]) || {}).address || '';
  if (!from || from.toLowerCase() === own.toLowerCase()) return true;
  if (/(^|[._-])(no-?reply|do-?not-?reply|notifications?|mailer-daemon|bounce)/i.test(from)) return true;
  const h = parsed.headers;
  if (h.has('list-unsubscribe') || h.has('list-id')) return true;
  const auto = String(h.get('auto-submitted') || '');
  if (auto && auto !== 'no') return true;
  const prec = String(h.get('precedence') || '');
  return /bulk|list|junk/i.test(prec);
}

// The new part of an email: drops quoted earlier messages and signatures
// separators, so the Inbox shows what this person actually wrote.
function newText(text) {
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
  const out = [];
  for (const line of lines) {
    if (/^On .+wrote:\s*$/i.test(line) || /^-{2,}\s*Original Message\s*-{2,}/i.test(line) || /^From:\s.+/i.test(line) && out.length) break;
    if (/^>/.test(line)) continue;
    if (/^--\s*$/.test(line)) break;
    out.push(line);
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

async function readRecent({ user, pass, days = 7, max = 25, host = 'imap.gmail.com', port = 993 } = {}) {
  if (!user || !pass) throw new Error('Gmail is not set up: add GMAIL_USER and GMAIL_APP_PASSWORD to .env.');
  const client = new ImapFlow({ host, port, secure: true, auth: { user, pass }, logger: false });
  await client.connect();
  const found = [];
  try {
    await client.mailboxOpen('INBOX', { readOnly: true });
    const uids = await client.search({ since: new Date(Date.now() - days * DAY) }, { uid: true });
    const latest = (uids || []).slice(-max);
    if (latest.length) {
      for await (const msg of client.fetch(latest, { uid: true, source: true }, { uid: true })) {
        if (!msg.source || msg.source.length > 5 * 1024 * 1024) continue;
        const parsed = await simpleParser(msg.source);
        if (isAutomated(parsed, user)) continue;
        const sender = parsed.from.value[0];
        const replyTo = ((parsed.replyTo && parsed.replyTo.value && parsed.replyTo.value[0]) || sender).address;
        const text = newText(parsed.text || '');
        if (!text) continue;
        found.push({
          externalId: parsed.messageId || `uid:${msg.uid}`,
          from: sender.name ? `${sender.name} <${sender.address}>` : sender.address,
          replyTo,
          subject: parsed.subject || '',
          text,
          receivedAt: (parsed.date || new Date()).toISOString(),
          references: [...(Array.isArray(parsed.references) ? parsed.references : parsed.references ? [parsed.references] : []), parsed.messageId].filter(Boolean).join(' '),
        });
      }
    }
  } finally {
    await client.logout().catch(() => {});
  }
  return found;
}

module.exports = { readRecent, newText, isAutomated };
