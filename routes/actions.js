// Approvals: the actions waiting for a yes, the pause switch, scheduled posts and emails, approve, cancel and new time: routes moved out of server.js on 20 Dec 2026, one file per
// area (an express.Router mounted where they were, so their order is the same).
// Shared state comes in `d`, read when a request arrives.
const express = require('express');
const EMAIL_POSTS = require('../email-posts');
const fs = require('fs');
const path = require('path');

module.exports = function actionsRoutes(d) {
  const router = express.Router();

  router.get('/actions', async (req, res) => {
    const client = typeof req.query.client === 'string' ? req.query.client : '';
    if (client && !d.CLIENT_NAME_RE.test(client)) return res.status(400).json({ error: 'Invalid business.' });
    await d.syncScheduled();
    res.json({ paused: d.actionsPaused(), posting: d.SCHEDULER.status(client), actions: d.ACTIONS.list(client).map(d.actionView) });
  });
  router.get('/actions/log', (req, res) => {
    const client = typeof req.query.client === 'string' ? req.query.client : '';
    res.json(d.actionLog(client).reverse().slice(0, 100));
  });

  router.post('/actions/pause', async (req, res) => {
    if (!d.fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
    const paused = Boolean(req.body && req.body.paused);
    fs.mkdirSync(path.dirname(d.PAUSE_FILE), { recursive: true });
    if (paused) fs.writeFileSync(d.PAUSE_FILE, new Date().toISOString()); else if (fs.existsSync(d.PAUSE_FILE)) fs.unlinkSync(d.PAUSE_FILE);
    fs.appendFileSync(path.join(d.ROOT, 'logs', 'actions.log'), JSON.stringify({ time: new Date().toISOString(), event: paused ? 'paused' : 'resumed', business: 'all', by: d.who(req) }) + '\n');
    // Scheduled posts wait while paused (the publisher checks the switch);
    // on resume, anything now due goes out.
    if (!paused) d.syncScheduled();
    // Ads already running are at Meta, so they are stopped there too. Each
    // stays stopped until the owner continues it.
    let ads = { stopped: 0, failed: 0 };
    if (paused) {
      try { ads = await d.BOOSTS.pauseAll(d.who(req)); } catch (err) { ads.failed = 1; d.adLog(err.message); }
      try { const more = await d.APP_ADS.pauseAll(d.who(req)); ads.stopped += more.stopped; ads.failed += more.failed; } catch (err) { ads.failed += 1; d.adLog(err.message); }
    }
    res.json({ paused, ads });
  });

  router.get('/schedule/status', async (req, res) => {
    const business = typeof req.query.client === 'string' ? req.query.client : '';
    if (!d.isKnownBusiness(business)) return res.status(400).json({ error: 'Unknown business.' });
    // What the Page token may do (asked from Meta, kept 10 minutes), so the
    // status never says "ready" when a permission is missing.
    await d.SCHEDULER.permsFor(business).catch(() => null);
    // alwaysOn: the online copy, which posts at the time with the owner's computer off.
    // youtube: the keys are in and YouTube uploads is on, so a YouTube post
    // goes out from Marketing OS itself (23 Dec 2026).
    res.json({ ...d.SCHEDULER.status(business), email: d.emailPostStatus(business), youtube: d.APP_POSTS.ready(business, 'youtube').ready, alwaysOn: Boolean(d.ONLINE) });
  });

  router.post('/email-post/prepare', d.mediaRoute((business, body, req) => {
    const st = d.emailPostStatus(business);
    if (!st.ready) return { error: st.reason };
    const subject = String(body.subject || '').trim();
    const text = String(body.text || '').replace(/\r\n/g, '\n').trim();
    if (!subject) return { error: 'Write a subject line.' };
    if (!text) return { error: 'Write the email.' };
    const tag = typeof body.tag === 'string' ? body.tag : '';
    const people = d.CUSTOMERS.broadcastLists(business, { tag, channel: 'email' });
    if (!people.count) return { error: 'No customer with an email has agreed to updates yet. Add them in Messages → Customers.' };
    let draft = '';
    if (body.draft) {
      const m = typeof body.draft === 'string' && body.draft.match(d.HISTORY_FILENAME_RE);
      if (!m || (m[1] || '') !== business || !fs.existsSync(d.draftPath(body.draft))) return { error: 'That draft is not one of this business\'s drafts.' };
      draft = body.draft;
    }
    // Now, or at a time the owner picked (checked again when it goes).
    let at = '';
    if (body.scheduledAt) {
      const t = d.EMAIL_SCHEDULER.checkTime(body.scheduledAt);
      if (t.error) return t;
      at = t.iso;
    }
    const to = people.lists[0].map((c) => c.email);
    const action = d.ACTIONS.propose({
      business, skill: '', connector: 'gmail', action: 'send_email_post', source: 'owner', draft,
      summary: `Email to ${to.length} customer${to.length === 1 ? '' : 's'}${tag ? ` (${tag})` : ''}${at ? `, ${EMAIL_POSTS.localTime(at)}` : ', now'}`,
      preview: [`From: ${st.from}`, `To: ${to.length} customer${to.length === 1 ? '' : 's'} who agreed to updates${tag ? `, group "${tag}"` : ''} (one email each)`, `When: ${at ? EMAIL_POSTS.localTime(at) : 'now, as soon as you approve'}`, `Subject: ${subject}`, '', text, /reply stop|unsubscribe/i.test(text) ? '' : '\nReply STOP to stop getting these emails.'].join('\n').trim(),
      payload: { to, subject, text, ...(at ? { scheduledAt: at } : {}) },
    });
    return { action: d.actionView(d.ACTIONS.claim(action.id, d.who(req)) || action), left: people.left };
  }));

  router.post('/schedule/prepare', async (req, res) => {
    if (!d.fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can schedule.' });
    const { clientName, draft, text, platforms, scheduledAt, postNow, media, more, altText } = req.body || {};
    const business = typeof clientName === 'string' ? clientName : '';
    if (!d.isKnownBusiness(business)) return res.status(400).json({ error: 'Unknown business.' });
    let skill = '';
    if (draft) {
      const m = typeof draft === 'string' && draft.match(d.HISTORY_FILENAME_RE);
      if (!m || (m[1] || '') !== business || !fs.existsSync(d.draftPath(draft))) return res.status(400).json({ error: 'That draft is not one of this business\'s drafts.' });
      skill = m[2];
    }
    try {
      const out = await d.SCHEDULER.prepare({ business, skill, draft: draft || '', text, platforms, scheduledAt, postNow: postNow === true, media, more, altText });
      if (out.action) out.action = d.ACTIONS.claim(out.action.id, d.who(req)) || out.action;
      if (out.error) return res.status(out.status || 400).json({ error: out.error });
      res.json({ action: d.actionView(out.action), blockers: out.blockers, mode: out.mode, videoCheck: out.videoCheck || null });
    } catch (err) {
      d.logLine('errors.log', `[${new Date().toISOString()}] [schedule prepare] ${err.message}`);
      res.status(502).json({ error: err.message });
    }
  });

  router.post('/actions/:id/cancel', async (req, res) => {
    if (!d.fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can cancel.' });
    if (!(req.body && req.body.confirm === true)) return res.status(400).json({ error: 'Confirm first.' });
    const item = d.ACTIONS.read(req.params.id);
    if (!d.schedulerFor(item)) return res.status(404).json({ error: 'Scheduled post not found.' });
    if (!['scheduled', 'failed'].includes(item.status)) return res.status(409).json({ error: `This post is ${item.status}; it can't be cancelled.` });
    try {
      if (d.isPostOrAd(item) && d.shownRole(req) !== 'admin' && item.proposedBy !== d.who(req)) return res.status(403).json({ error: 'Only the owner or the person who made it can cancel this post.' });
      const out = await d.schedulerFor(item).cancel(item, d.who(req));
      if (out.error) return res.status(out.status || 400).json({ error: out.error });
      d.sendBack(item, req, req.body.reason);
      res.json({ action: d.actionView(d.ACTIONS.read(item.id) || out.action) });
    } catch (err) { res.status(502).json({ error: err.message }); }
  });

  router.post('/actions/:id/reschedule', async (req, res) => {
    if (!d.fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can change the time.' });
    const { scheduledAt, confirm } = req.body || {};
    if (confirm !== true) return res.status(400).json({ error: 'Confirm first.' });
    if (d.actionsPaused()) return res.status(423).json({ error: 'Sending is paused. Switch it back on in Settings first.' });
    const item = d.ACTIONS.read(req.params.id);
    if (!d.schedulerFor(item)) return res.status(404).json({ error: 'Scheduled post not found.' });
    if (!['scheduled', 'failed'].includes(item.status)) return res.status(409).json({ error: `This post is ${item.status}; its time can't be changed.` });
    try {
      const out = await d.schedulerFor(item).reschedule(item, scheduledAt, d.who(req));
      if (out.error) return res.status(out.status || 400).json({ error: out.error });
      res.json({ action: d.actionView(out.action) });
    } catch (err) { res.status(502).json({ error: err.message }); }
  });

  router.post('/actions/:id/decide', async (req, res) => {
    if (!d.fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can approve or reject.' });
    const { decision, confirm, acknowledgeWarnings, signedOff } = req.body || {};
    if (confirm !== true) return res.status(400).json({ error: 'Confirm the decision first.' });
    const item = d.ACTIONS.read(req.params.id);
    if (!item) return res.status(404).json({ error: 'Action not found.' });
    // Ads spend money: only an admin approves one (the budget is the admin's).
    if (decision === 'approve') {
      if (d.actionsPaused()) return res.status(423).json({ error: 'Sending is paused. Switch it back on in Settings first.' });
      if (d.brandCheck(item).length && acknowledgeWarnings !== true) return res.status(409).json({ error: 'Read the brand check warnings and confirm again.' });
      if (d.signOffText(item.business || '') && signedOff !== true) return res.status(409).json({ error: 'Tick the sign-off box first.' });
    }
    // Over a limit the owner set: a worker's Approve is refused; the owner's
    // is logged as over the limit. Over the month's pot nobody may (run()
    // refuses it), the owner raises the pot first.
    const overWhy = decision === 'approve' ? d.ownerOnlyWhy(item) : '';
    if (overWhy && d.shownRole(req) !== 'admin') return res.status(403).json({ error: `${overWhy} It waits in their Needs you.` });
    // A worker's post or ad: asked of the owner instead. Once asked, closing a
    // window (which rejects what it prepared) must not take it away again.
    if (decision === 'approve' && d.isPostOrAd(item) && d.shownRole(req) !== 'admin') {
      if (item.status === 'pending') d.askOwner(item, req);
      return res.status(403).json({ error: d.OWNER_APPROVES, asked: true });
    }
    // A worker may take away only what they prepared, never the owner's or
    // another worker's (24 Dec 2026).
    if (decision === 'reject' && d.isPostOrAd(item) && d.shownRole(req) !== 'admin' && item.proposedBy !== d.who(req)) return res.status(403).json({ error: 'Only the owner or the person who made it can take this away.' });
    if (decision === 'reject' && item.askedOwner && d.shownRole(req) !== 'admin') return res.status(409).json({ error: 'This waits for the owner now.' });
    // An ad in a campaign: the campaign must still be on and have its money.
    if (decision === 'approve' && (d.BOOSTS.isBoost(item) || d.APP_ADS.isAppAd(item))) {
      const camp = d.AD_CAMPAIGNS.list(item.business || '').find((c) => c.actions.includes(item.id));
      const why = camp ? d.AD_CAMPAIGNS.room(item.business || '', camp.id, Number(item.payload && item.payload.totalSen) || 0, d.allAds(item.business || ''), d.ACTIONS.list(item.business || ''), item.id) : '';
      if (why) return res.status(409).json({ error: why });
    }
    // The same post already out on that app (a second Post now, an old
    // approval still waiting): never posted twice, and this one is taken away.
    if (decision === 'approve' && item.connector === d.POSTS_CONNECTOR && item.status === 'pending' && d.SCHEDULER.alreadyOutWhy) {
      const twice = d.SCHEDULER.alreadyOutWhy(item, { waiting: true });
      if (twice) {
        await d.ACTIONS.decide(item.id, 'reject', null, 'Marketing OS');
        d.ACTIONS.mark(item.id, { result: `Taken away: ${twice}` });
        await d.SCHEDULER.discard(item).catch(() => {});
        return res.status(409).json({ error: twice });
      }
    }
    if (decision === 'approve' && item.status === 'pending' && d.APP_POSTS.isAppPost(item)) {
      const twice = d.APP_POSTS.alreadySentWhy(item);
      if (twice) {
        await d.ACTIONS.decide(item.id, 'reject', null, 'Marketing OS');
        d.ACTIONS.mark(item.id, { result: `Taken away: ${twice}` });
        return res.status(409).json({ error: twice });
      }
    }
    let executor = null;
    if (decision === 'approve' && !d.BOOSTS.isBoost(item) && !d.APP_ADS.isAppAd(item) && !d.APP_POSTS.isAppPost(item)) {
      executor = d.executorFor(item.connector);
      if (!executor || !executor.actions.includes(item.action)) return res.status(400).json({ error: `No executor for ${item.connector} / ${item.action}.` });
    }
    const by = `${decision === 'approve' && signedOff === true && d.signOffText(item.business || '') ? `${d.who(req)}, signed off` : d.who(req)}${overWhy ? ', over a limit' : ''}`;
    if (overWhy) d.ACTIONS.note(item.id, 'over a limit', { by: d.who(req), result: overWhy });
    const out = await d.ACTIONS.decide(req.params.id, decision, (a) => (d.BOOSTS.isBoost(a) ? d.BOOSTS.run(a) : d.APP_ADS.isAppAd(a) ? d.APP_ADS.run(a) : d.APP_POSTS.isAppPost(a) ? d.APP_POSTS.run(a) : EMAIL_POSTS.isEmailPost(a) ? d.EMAIL_SCHEDULER.approved(a) : a.connector === 'meta-dm' ? executor.run(a, { creds: d.SCHEDULER.credsFor(a.business || '') }) : executor.run(a)), by);
    if (out.error) return res.status(out.status || 400).json({ error: out.error });
    if (decision === 'reject') d.sendBack(item, req, req.body.reason);
    // A rejected post's saved photo is removed. An approved post that is due
    // now (Post now) goes out at once, so the answer says what happened.
    if (item.connector === d.POSTS_CONNECTOR) {
      if (decision === 'reject') await d.SCHEDULER.discard(item).catch(() => {});
      else if (out.action.status === 'scheduled' && Date.parse(out.action.payload.scheduledAt) <= Date.now() + 1000) {
        await d.SCHEDULER.tick({ id: item.id }).catch(() => {});
        return res.json({ action: d.actionView(d.ACTIONS.read(item.id) || out.action) });
      }
    }
    res.json({ action: d.actionView(out.action) });
  });

  // A worker's ad over a limit: left waiting, and the owner is told in the bell.
  router.post('/actions/:id/ask-owner', (req, res) => {
    if (!d.fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
    const item = d.ACTIONS.read(req.params.id);
    if (!item || item.status !== 'pending') return res.status(404).json({ error: 'That is no longer waiting.' });
    const why = d.ownerOnlyWhy(item);
    if (!why && !(d.isPostOrAd(item) && d.shownRole(req) !== 'admin')) return res.status(400).json({ error: 'This one fits the limits: you can approve it yourself.' });
    d.askOwner(item, req, why);
    res.json({ ok: true });
  });

  return router;
};
