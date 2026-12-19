// Messages: Inbox, AI auto-reply, test chat and the message webhooks: routes moved out of server.js on 20 Dec 2026, one file per
// area (an express.Router mounted where they were, so their order is the same).
// Shared state comes in `d`, read when a request arrives.
const express = require('express');
const AUTO = require('../auto-reply');
const CUST = require('../customers');
const RANGES = require('../ranges');
const SLA = require('../sla');
const WHATSAPP_HOOK = require('../connectors/whatsapp/webhook');
const { gmailAct } = require('../connectors/gmail/act');
const { parseReply } = require('../inbox');
const { replyBrief } = require('../inbox');
const { writeSafe } = require('../safe-write');

module.exports = function messagesRoutes(d) {
  const router = express.Router();

  /* ---------- Inbox ---------- */
  // Messages people sent the business (inbox.js), each with a reply drafted by
  // reply-and-route. Replies go out only through the Outbox.
  function inboxBusiness(req, res) {
    const raw = req.method === 'GET' ? req.query.client : (req.body || {}).clientName;
    const business = typeof raw === 'string' ? raw : '';
    if (!d.isKnownBusiness(business)) { res.status(400).json({ error: 'Unknown business.' }); return null; }
    return business;
  }

  // A reply waiting in the Outbox moves the message on once it is decided.
  function syncInboxReplies(business) {
    for (const m of d.INBOX.list(business)) {
      if (m.status !== 'waiting' || !m.actionId) continue;
      const a = d.ACTIONS.read(m.actionId);
      if (!a) continue;
      if (a.status === 'done') d.INBOX.update(business, m.id, { status: 'replied' });
      else if (['rejected', 'expired', 'failed'].includes(a.status)) d.INBOX.update(business, m.id, { status: 'drafted' });
    }
  }

  // WhatsApp Cloud API webhook (connectors/whatsapp/webhook.js). Meta calls it
  // through the owner's tunnel. Only signed bodies are read; messages go into
  // the Inbox of each business WhatsApp messages is switched on for.
  router.get('/webhooks/whatsapp', (req, res) => {
    const challenge = WHATSAPP_HOOK.verify(req.query, process.env.WHATSAPP_VERIFY_TOKEN);
    if (challenge === null) return res.sendStatus(403);
    res.type('text/plain').send(challenge);
  });

  router.post('/webhooks/whatsapp', (req, res) => {
    if (!WHATSAPP_HOOK.checkSignature(req.body, req.get('x-hub-signature-256'), process.env.WHATSAPP_APP_SECRET)) {
      d.logLine('connectors.log', `${new Date().toISOString()} whatsapp-webhook refused (bad or missing signature)`);
      return res.sendStatus(401);
    }
    let body;
    try { body = JSON.parse(req.body.toString('utf8')); } catch (err) { return res.sendStatus(400); }
    // Meta expects a quick 200; the work below is small and synchronous.
    res.sendStatus(200);
    const ownNumber = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
    const messages = WHATSAPP_HOOK.parse(body).filter((m) => !ownNumber || m.phoneNumberId === ownNumber);
    if (!messages.length) return;
    const businesses = [''].concat(d.listClients()).filter((b) => d.whatsappOn(b));
    for (const b of businesses) {
      let added = 0;
      for (const m of messages) {
        const got = d.INBOX.add(b, { source: 'whatsapp', channel: 'WhatsApp', ...m });
        if (got.added) { added += 1; d.autoReplySoon(b, got.message); }
        // "STOP": on this business's do-not-send list.
        if (CUST.isStop(m.text) && d.CUSTOMERS.stopFrom(b, { phone: m.replyTo })) d.logLine('connectors.log', `${new Date().toISOString()} customer-stop ${b || 'root'} whatsapp`);
      }
      if (added) d.syncCustomers(b);
      d.logLine('connectors.log', `${new Date().toISOString()} whatsapp-webhook ${b || 'root'} received=${messages.length} added=${added}`);
    }
  });

  router.get('/inbox', (req, res) => {
    const business = inboxBusiness(req, res);
    if (business === null) return;
    syncInboxReplies(business);
    d.syncCustomers(business);
    // A message saying they paid or ordered is marked, with its customer, so
    // the Inbox can show "Says they paid" and take the amount (19 Dec 2026).
    const messages = d.INBOX.list(business).map((m) => (m.source !== 'comment' && CUST.PAID_RE.test(String(m.text || ''))
      ? { ...m, paid: true, customerKey: d.CUSTOMERS.keyFor(business, m) } : m));
    res.json({ messages, gmail: d.gmailOn(business), gmailReady: d.CONNECTORS.list(business).some((a) => a.id === 'gmail' && a.status === 'ready') });
  });

  // Inbox overview: waiting, late, on time and the typical reply against the
  // owner's standard, for the dates picked (sla.js; dates as in ranges.js).
  router.get('/inbox/sla', (req, res) => {
    const business = inboxBusiness(req, res);
    if (business === null) return;
    const { period = 'last_7', since, until } = req.query;
    const range = RANGES.resolveRange({ period, since, until }, new Date(), { periods: RANGES.DASHBOARD_PERIODS });
    if (range.error) return res.status(400).json({ error: range.error });
    const from = RANGES.parseDate(range.since).getTime();
    const to = RANGES.addDays(RANGES.parseDate(range.until), 1).getTime();
    const sla = d.readBusinessType(business).sla;
    const sum = SLA.summary(d.INBOX.list(business), sla, { now: Date.now(), from, to });
    // "Says they paid" on a waiting message (19 Dec 2026).
    sum.queue = sum.queue.map((r) => (CUST.PAID_RE.test(r.text) ? { ...r, paid: true } : r));
    res.json({ range, ...sum });
  });

  // The Gmail icons on an email: star, read or unread, archive, back to the
  // inbox, add or take off a label, in the real Gmail. Run by the server on a
  // person's click only, logged with who did it; never by a skill or model.
  // Delete stays inside Marketing OS.
  router.post('/inbox/:id/gmail', async (req, res) => {
    if (!d.fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
    const business = inboxBusiness(req, res);
    if (business === null) return;
    if (d.PREVIEW) return res.status(403).json({ error: 'This is a look-only copy.' });
    if (!d.gmailOn(business)) return res.status(400).json({ error: 'Switch Gmail on for this business first, in Settings → Connected apps.' });
    const m = d.INBOX.get(business, String(req.params.id));
    if (!m || m.source !== 'gmail') return res.status(400).json({ error: 'That is not an email from Gmail.' });
    const { action, label } = req.body || {};
    try {
      const out = await gmailAct({ user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD, messageId: m.externalId, action, label });
      const labels = Array.isArray(m.labels) ? m.labels : [];
      const change = {
        star: { starred: true }, unstar: { starred: false }, read: { read: true }, unread: { read: false },
        archive: { archived: true }, inbox: { archived: false },
        label: { labels: [...labels, out.label] }, unlabel: { labels: labels.filter((l) => l !== out.label) },
      }[action];
      const message = d.INBOX.update(business, m.id, change);
      const named = out.label ? ` "${out.label}"` : '';
      d.logLine('connectors.log', `${new Date().toISOString()} gmail-${action} ${business || 'root'} ${m.id}${named} by ${d.who(req)}`);
      res.json({ message });
    } catch (err) {
      d.logLine('errors.log', `[${new Date().toISOString()}] [gmail ${action}] ${err.message}`);
      const msg = /auth|credentials|login/i.test(err.message || '') ? 'Gmail refused the sign-in. Check the Gmail address and App password in Settings → Connected apps.' : err.message;
      res.status(/cannot be found|Unknown|Type a label/.test(err.message) ? 400 : 502).json({ error: msg });
    }
  });
  router.post('/inbox/check-gmail', async (req, res) => {
    const business = inboxBusiness(req, res);
    if (business === null) return;
    if (!d.gmailOn(business)) return res.status(400).json({ error: 'Switch Gmail on for this business first, in Settings → Connected apps.' });
    // At most once a minute per business: Gmail limits how often it can be asked.
    if (Date.now() - (d.gmailChecked[business] || 0) < 60 * 1000) return res.json({ added: 0, skipped: true });
    d.gmailChecked[business] = Date.now();
    try {
      res.json(await d.readGmailInto(business));
    } catch (err) {
      d.gmailChecked[business] = 0;
      d.logLine('errors.log', `[${new Date().toISOString()}] [gmail read] ${err.message}`);
      const msg = /auth|credentials|login/i.test(err.message || '') ? 'Gmail refused the sign-in. Check the Gmail address and App password in Settings → Connected apps.' : `Could not read Gmail: ${err.message}`;
      res.status(502).json({ error: msg });
    }
  });

  // Prepares the email reply as an Outbox item. It goes out only when the
  // owner approves it there; the model never sends.
  router.post('/inbox/:id/send', (req, res) => {
    if (!d.fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can prepare a reply.' });
    const business = inboxBusiness(req, res);
    if (business === null) return;
    const m = d.INBOX.get(business, req.params.id);
    if (!m) return res.status(404).json({ error: 'Message not found.' });
    if (!['gmail', 'whatsapp', 'instagram', 'messenger'].includes(m.source) || !m.replyTo) return res.status(400).json({ error: 'Only messages read from Gmail, WhatsApp, Instagram or Messenger can be answered from here. Copy the reply instead.' });
    const appOn = m.source === 'gmail' ? d.gmailOn(business) : m.source === 'whatsapp' ? d.whatsappOn(business) : d.metaDmOn(business);
    if (!appOn) return res.status(400).json({ error: `Switch ${m.source === 'gmail' ? 'Gmail' : m.source === 'whatsapp' ? 'WhatsApp messages' : 'Instagram and Messenger messages'} on for this business first.` });
    const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
    if (!text) return res.status(400).json({ error: 'The reply is empty.' });
    if (text.length > (m.source === 'whatsapp' ? 4096 : 8000)) return res.status(400).json({ error: 'The reply is too long.' });
    if (/\[NEED:/i.test(text)) return res.status(400).json({ error: 'Fill in every [NEED: ...] gap first.' });
    if (m.source === 'instagram' || m.source === 'messenger') {
      const appName = m.source === 'instagram' ? 'Instagram' : 'Messenger';
      if (Date.now() - Date.parse(m.receivedAt) > 24 * 3600 * 1000) return res.status(400).json({ error: `More than 24 hours since their message: ${appName} only allows a reply in the app itself now.` });
      if (text.length > 1000) return res.status(400).json({ error: `${appName} takes at most 1,000 characters.` });
      const action = d.ACTIONS.propose({
        business, skill: 'reply-and-route', connector: 'meta-dm', action: 'send_reply',
        summary: `${appName} reply to ${m.from}`.slice(0, 200), preview: `To: ${m.from} on ${appName}\n\n${text}`,
        payload: { to: m.replyTo, text, receivedAt: m.receivedAt, app: m.source }, source: 'owner', draft: m.draft || '',
      });
      d.INBOX.update(business, m.id, { status: 'waiting', actionId: action.id });
      return res.json({ action: d.actionView(d.ACTIONS.claim(action.id, d.who(req)) || action) });
    }
    if (m.source === 'whatsapp') {
      if (Date.now() - Date.parse(m.receivedAt) > 24 * 3600 * 1000) return res.status(400).json({ error: 'More than 24 hours since their message: WhatsApp only allows a reply from WhatsApp itself now.' });
      const action = d.ACTIONS.propose({
        business,
        skill: 'reply-and-route',
        connector: 'whatsapp',
        action: 'send_reply',
        summary: `WhatsApp reply to ${m.from}`.slice(0, 200),
        preview: `To: ${m.from}\n\n${text}`,
        payload: { to: m.replyTo, text, receivedAt: m.receivedAt },
        source: 'owner',
        draft: m.draft || '',
      });
      d.INBOX.update(business, m.id, { status: 'waiting', actionId: action.id });
      return res.json({ action: d.actionView(d.ACTIONS.claim(action.id, d.who(req)) || action) });
    }
    const action = d.ACTIONS.propose({
      business,
      skill: 'reply-and-route',
      connector: 'gmail',
      action: 'send_reply',
      summary: `Email reply to ${m.replyTo}${m.subject ? `: ${m.subject}` : ''}`.slice(0, 200),
      preview: `To: ${m.replyTo}\nSubject: ${m.subject ? (/^re:/i.test(m.subject) ? m.subject : `Re: ${m.subject}`) : 'Re: your message'}\n\n${text}`,
      payload: { to: m.replyTo, subject: m.subject, text, inReplyTo: m.externalId, references: m.references || m.externalId },
      source: 'owner',
      draft: m.draft || '',
    });
    d.INBOX.update(business, m.id, { status: 'waiting', actionId: action.id });
    res.json({ action: d.actionView(d.ACTIONS.claim(action.id, d.who(req)) || action) });
  });

  // The owner pastes a message they got anywhere (a DM, a call, a form).
  router.post('/inbox', (req, res) => {
    const business = inboxBusiness(req, res);
    if (business === null) return;
    const { from, channel, subject, text } = req.body || {};
    try {
      const { message } = d.INBOX.add(business, { source: 'paste', from, channel, subject, text });
      d.syncCustomers(business);
      res.json({ message });
    } catch (err) { res.status(400).json({ error: err.message }); }
  });

  router.post('/inbox/:id/reply', (req, res) => {
    const business = inboxBusiness(req, res);
    if (business === null) return;
    const message = d.INBOX.get(business, req.params.id);
    if (!message) return res.status(404).json({ error: 'Message not found.' });
    const topics = d.DASH.topicsOf(business);
    d.runSkill({ skillName: 'reply-and-route', brief: replyBrief(message, topics.topics), clientName: business }, (err, result) => {
      if (err) return res.status(err.status || 500).json({ error: err.error });
      const parsed = parseReply(result.output);
      // The same run picks the message's topic for Insights → Customers; a
      // topic the owner already set is kept.
      if (parsed.topic && topics.topics.length && !topics.tags[`m:${message.id}`]) d.DASH.setTag(business, `m:${message.id}`, parsed.topic);
      const updated = d.INBOX.update(business, message.id, {
        status: 'drafted', draft: result.filename || '', type: parsed.type, urgency: parsed.urgency, handler: parsed.handler,
      });
      res.json({ message: updated, output: result.output, reply: parsed.reply, filename: result.filename });
    });
  });

  router.post('/inbox/:id/status', (req, res) => {
    const business = inboxBusiness(req, res);
    if (business === null) return;
    try {
      const message = d.INBOX.update(business, req.params.id, { status: (req.body || {}).status });
      d.syncCustomers(business);
      res.json({ message });
    } catch (err) { res.status(400).json({ error: err.message }); }
  });

  // How far the customer got and where they found the business (funnel.js).
  // The same goes on their line in Customers when the message is from someone
  // on the list (same email or number).
  router.post('/inbox/:id/lead', (req, res) => {
    const business = inboxBusiness(req, res);
    if (business === null) return;
    const body = req.body || {};
    const changes = {};
    if (typeof body.stage === 'string') changes.stage = body.stage;
    if (typeof body.found === 'string') changes.found = body.found;
    if (!Object.keys(changes).length) return res.status(400).json({ error: 'Nothing to change.' });
    try {
      const message = d.INBOX.update(business, req.params.id, changes);
      const key = d.CUSTOMERS.keyFor(business, message);
      if (key) d.CUSTOMERS.update(business, key, changes);
      res.json({ message, customer: key || '' });
    } catch (err) { res.status(400).json({ error: err.message }); }
  });

  router.post('/inbox/:id/delete', (req, res) => {
    const business = inboxBusiness(req, res);
    if (business === null) return;
    try {
      d.INBOX.remove(business, req.params.id);
      res.json({ ok: true });
    } catch (err) { res.status(404).json({ error: err.message }); }
  });

  router.get('/auto-reply', (req, res) => {
    const business = inboxBusiness(req, res);
    if (business === null) return;
    res.json({ apps: d.autoReplyConf(business), ready: { gmail: d.gmailOn(business), whatsapp: d.whatsappOn(business), instagram: d.metaDmOn(business), messenger: d.metaDmOn(business) }, paused: d.actionsPaused() });
  });
  // Owner only (team.js): one switch per app.
  router.put('/business-auto-reply', (req, res) => {
    const { clientName, app: which, on } = req.body || {};
    const business = typeof clientName === 'string' ? clientName : '';
    if (!d.isKnownBusiness(business)) return res.status(400).json({ error: 'Unknown business.' });
    if (!AUTO.APPS.includes(which)) return res.status(400).json({ error: 'Unknown app.' });
    if (d.PREVIEW) return res.status(403).json({ error: 'This is a look-only copy.' });
    const value = { ...d.readBusinessFile(business), autoReply: { ...d.autoReplyConf(business), [which]: on === true } };
    if (!value.type) value.type = 'shop';
    writeSafe(d.businessTypePath(business), `${JSON.stringify(value, null, 2)}\n`);
    d.logLine('actions.log', JSON.stringify({ time: new Date().toISOString(), event: `auto-reply ${on === true ? 'on' : 'off'}`, business: business || 'marketing-os', summary: `Auto-reply on ${which} switched ${on === true ? 'on' : 'off'}`, by: d.who(req) }));
    res.json({ apps: d.autoReplyConf(business) });
  });

  // Was the AI's reply right? Wrong: the right answer is saved to the Library
  // as a standard answer, so the same question gets it next time.
  router.post('/inbox/:id/auto-verdict', (req, res) => {
    const business = inboxBusiness(req, res);
    if (business === null) return;
    const m = d.INBOX.get(business, String(req.params.id));
    if (!m || !m.auto || !m.auto.text) return res.status(404).json({ error: 'No AI reply on this message.' });
    const { right, answer } = req.body || {};
    const text = String(answer || '').trim();
    if (right !== true && !text) return res.status(400).json({ error: 'Type the right answer, so it is saved for next time.' });
    try {
      if (right !== true) d.LIBRARY.add(business, 'answers', { question: (m.understood || m.text).slice(0, 200), answer: text });
      const message = d.INBOX.update(business, m.id, { auto: { verdict: right === true ? 'right' : 'wrong', verdictBy: d.who(req) } });
      d.logLine('actions.log', JSON.stringify({ time: new Date().toISOString(), event: `ai reply ${right === true ? 'right' : 'wrong'}`, business: business || 'marketing-os', summary: `AI reply to ${m.from || 'a customer'}`, by: d.who(req) }));
      res.json({ message, saved: right !== true });
    } catch (err) { res.status(400).json({ error: err.message }); }
  });

  // A person takes the chat from AI (AI stays quiet), or gives it back.
  router.post('/inbox/:id/handoff', (req, res) => {
    const business = inboxBusiness(req, res);
    if (business === null) return;
    const m = d.INBOX.get(business, String(req.params.id));
    if (!m) return res.status(404).json({ error: 'Message not found.' });
    res.json({ chat: d.AUTO_REPLY.setHandoff(business, m, (req.body || {}).person === true) });
  });

  // The test chat: type as a customer and see what AI would answer, in any
  // language. Nothing leaves this computer; it always answers (no switch).
  router.get('/test-chat', (req, res) => {
    const business = inboxBusiness(req, res);
    if (business === null) return;
    res.json({ messages: d.INBOX.list(business, { test: true }).filter((m) => m.source === 'test').reverse() });
  });
  router.post('/test-chat', async (req, res) => {
    const business = inboxBusiness(req, res);
    if (business === null) return;
    const { text, from } = req.body || {};
    const name = String(from || 'Test customer').trim().slice(0, 40) || 'Test customer';
    if (!String(text || '').trim()) return res.status(400).json({ error: 'Type a message first.' });
    try {
      const { message } = d.INBOX.add(business, { source: 'test', channel: 'Test chat', from: name, replyTo: `test-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, text });
      const done = await d.AUTO_REPLY.handle(business, message.id, { test: true });
      res.json({ message: done });
    } catch (err) { res.status(400).json({ error: err.message }); }
  });
  router.post('/test-chat/clear', (req, res) => {
    const business = inboxBusiness(req, res);
    if (business === null) return;
    for (const m of d.INBOX.list(business, { test: true }).filter((x) => x.source === 'test')) d.INBOX.remove(business, m.id);
    d.AUTO_REPLY.clearTests(business);
    res.json({ ok: true });
  });

  // Instagram and Messenger messages, and comments on the Page's and
  // Instagram's posts (connectors/meta-dm/webhook.js): signed bodies only.
  const META_HOOK = require('../connectors/meta-dm/webhook');
  router.get('/webhooks/meta', (req, res) => {
    const challenge = META_HOOK.verify(req.query, process.env.META_VERIFY_TOKEN);
    if (challenge === null) return res.sendStatus(403);
    res.type('text/plain').send(challenge);
  });
  router.post('/webhooks/meta', (req, res) => {
    if (!META_HOOK.checkSignature(req.body, req.get('x-hub-signature-256'), process.env.META_APP_SECRET)) {
      d.logLine('connectors.log', `${new Date().toISOString()} meta-webhook refused (bad or missing signature)`);
      return res.sendStatus(401);
    }
    let body;
    try { body = JSON.parse(req.body.toString('utf8')); } catch (err) { return res.sendStatus(400); }
    res.sendStatus(200);
    const items = META_HOOK.parse(body);
    if (!items.length) return;
    // Each message goes to the business whose Page or Instagram account got it.
    for (const b of [''].concat(d.listClients()).filter((x) => d.metaDmOn(x))) {
      const creds = d.SCHEDULER.credsFor(b);
      if (!creds) continue;
      let added = 0;
      for (const it of items.filter((x) => x.accountId === creds.pageId || x.accountId === creds.igUserId)) {
        const { accountId, ...m } = it;
        const got = d.INBOX.add(b, m);
        if (got.added) { added += 1; d.autoReplySoon(b, got.message); }
      }
      if (added) d.syncCustomers(b);
      d.logLine('connectors.log', `${new Date().toISOString()} meta-webhook ${b || 'root'} received=${items.length} added=${added}`);
    }
  });

  return router;
};
