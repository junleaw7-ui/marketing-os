// Home and the bell: Activity, notices, menu counts and Needs you: routes moved out of server.js on 20 Dec 2026, one file per
// area (an express.Router mounted where they were, so their order is the same).
// Shared state comes in `d`, read when a request arrives.
const express = require('express');
const FUNNEL = require('../funnel');
const { OWNER: TEAM_OWNER } = require('../team');
const { buildActivity } = require('../activity');
const { buildHome } = require('../needs');
const { buildNeeds } = require('../needs');
const { buildNotices } = require('../notices');
const { createNoticeReads } = require('../notices');
const path = require('path');

module.exports = function noticesRoutes(d) {
  const router = express.Router();

  // Activity (activity.js): what went out, when, and who approved it.
  router.get('/activity', async (req, res) => {
    await d.syncScheduled();
    const b = d.planBusiness(req.query.client);
    if (b === null) return res.status(400).json({ error: 'Unknown business.' });
    const actions = d.ACTIONS.list(b);
    const sentHere = new Set(actions.filter((a) => a.action === 'send_reply').map((a) => a.id));
    // A post that went out from Marketing OS is shown once, with its approval,
    // not again as posted by hand.
    const outHere = new Set(actions.filter((a) => a.draft && ['published', 'done'].includes(a.status) && a.action !== 'boost_post').map((a) => a.draft));
    res.json({
      items: buildActivity({
        entries: d.actionLog(b), actions, postOf: d.thisWeekPost(b),
        replies: d.INBOX.list(b).filter((m) => m.repliedAt && !sentHere.has(m.actionId)).map((m) => ({ id: m.id, from: m.from, channel: m.channel, at: m.repliedAt })),
        posts: d.PLANS.allTasks(b).filter((t) => t.done && t.doneAt && !(t.draft && outHere.has(t.draft))).map((t) => ({ id: t.id, topic: t.topic, platform: t.platform, at: t.doneAt })),
      }),
    });
  });

  /* ---------- The bell and the menu counts (notices.js) ---------- */
  const NOTICE_READS = createNoticeReads(d.PREVIEW ? path.join(require('os').tmpdir(), `marketing-os-preview-notices-${process.pid}.json`) : path.join(d.ROOT, 'actions', 'notices-read.json'));
  const noticeMe = (req) => {
    const m = (req && req.member) || TEAM_OWNER;
    return { id: m.id || 'owner', name: m.solo ? '' : m.name, role: d.shownRole(req), solo: Boolean(m.solo) };
  };
  function noticesFor(b, req) {
    const me = noticeMe(req);
    return buildNotices({ entries: d.actionLog(b), brand: d.BRAND_VERSIONS.list(b), joining: d.TEAM.list().filter((m) => m.waiting), me, readAt: NOTICE_READS.get(me.id) });
  }
  router.get('/notices', d.mediaRoute((b, body, req) => noticesFor(b, req), { write: false }));
  // Opening the bell marks what is in it as read (any role may).
  router.post('/notices/read', (req, res) => {
    if (!d.fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
    if (d.PREVIEW) return res.json({ ok: true });
    res.json({ ok: true, at: NOTICE_READS.mark(noticeMe(req).id) });
  });
  // One call for every count on the menu, like DLMI's shell: open messages,
  // this week's posts that need a step, sends waiting for an OK and unread alerts.
  router.get('/counts', d.mediaRoute((b, body, req) => {
    // The same sorting as inboxAppId in public/shell.js.
    const inboxApp = (m) => {
      const ch = String(m.channel || m.source || '').toLowerCase();
      return /whatsapp/.test(ch) ? 'whatsapp' : /gmail|email/.test(ch) ? 'gmail' : /insta/.test(ch) ? 'instagram' : /facebook|messenger/.test(ch) ? 'facebook' : /linkedin/.test(ch) ? 'linkedin' : 'pasted';
    };
    const open = d.INBOX.list(b).filter((m) => m.status === 'new' || m.status === 'drafted');
    const messages = { all: open.length };
    open.forEach((m) => { const id = inboxApp(m); messages[id] = (messages[id] || 0) + 1; });
    let posts = 0;
    try { posts = d.unfinishedPosts(b).total; } catch (err) { posts = 0; }
    const waiting = d.ACTIONS.list(b).filter((a) => a.status === 'pending').length;
    return { messages, posts, waiting, notices: noticesFor(b, req).unread };
  }, { write: false }));

  router.get('/needs', d.mediaRoute(async (b, body, req) => {
    const meta = d.CONNECTORS.list(b).find((a) => a.id === 'meta');
    const week = (d.planView(b).plan || {}).tasks || [];
    const input = {
      messages: d.INBOX.list(b),
      actions: d.ACTIONS.list(b),
      // Only AI photos and videos that are on a post still to go out wait for
      // a check here (19 Dec 2026): the other versions a Make gave stay in the
      // photo tools, checked when one is picked for a post.
      media: (() => {
        const used = new Set(d.PLANS.allTasks(b).filter((t) => !t.done && t.media).map((t) => String(t.media)));
        return d.MEDIA.list(b).filter((m) => used.has(m.id));
      })(),
      posts: (() => {
        const actions = d.ACTIONS.list(b);
        return week.filter((t) => t.postAt).map((t) => ({
          id: t.id, topic: t.topic, platform: t.platform, postAt: t.postAt, done: t.done,
          scheduled: Boolean(t.draft) && actions.some((a) => a.draft === t.draft && ['pending', 'scheduled', 'done', 'published', 'sent'].includes(a.status)),
        }));
      })(),
      unfinished: d.unfinishedPosts(b, week),
      tokens: d.TOKEN_EXPIRY.forApp('meta') || [],
      metaLinked: Boolean(meta && meta.linked),
      paused: d.actionsPaused(),
      backup: d.BACKUPS ? d.BACKUPS.status() : null,
      postOf: d.thisWeekPost(b, week),
      role: d.shownRole(req),
      joining: d.TEAM.list().filter((m) => m.waiting).length,
      followUps: FUNNEL.followUps({ messages: d.INBOX.list(b), contacts: d.CUSTOMERS.list(b) }),
      dueAgain: d.CUSTOMERS.dueAgain(b, { sales: await d.salesRows(b), messages: d.INBOX.list(b) }),
      library: (() => { const lib = d.LIBRARY.get(b); return { items: lib.products.length + lib.facts.length, checkedAt: lib.updatedAt }; })(),
    };
    // A post whose words are ready and whose AI picture waits for its check
    // asks for that check on its own row.
    const onPosts = week.filter((t) => !t.done && ['ready'].includes(t.stage) && t.post.picture.media && t.post.picture.media.check === 'pending' && !t.post.picture.media.making)
      .map((t) => t.post.picture.media.id);
    return { ...buildNeeds(input), home: buildHome(input, { onPosts }) };
  }, { write: false }));

  return router;
};
