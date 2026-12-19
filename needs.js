// Needs you: the things only the owner can do, gathered for Home.
// Built from what the other modules already know (Outbox actions, Photos &
// videos, Canva designs, Meta token checks); nothing new is stored here.
// Most urgent first; at most MAX items, with the total count.

const MAX = 8;
const DAY = 24 * 3600 * 1000;
const RECENT = 14 * DAY;

const hoursLeft = (iso, now) => Math.max(0, Math.round((Date.parse(iso) - now) / 3600000));
const time = (v) => (typeof v === 'number' ? v : Date.parse(v) || 0);

// role: who is looking (team.js). The owner and workers all approve; the
// backup and the Meta token are the owner's.
// followUps: people left at Talking for 3 days or more (funnel.js).
// dueAgain: customers due to buy again (customers.js dueAgain), most
// overdue first: [{ key, name, usual, sinceLast }].
// library: { items, checkedAt } for the 90-day price and facts reminder.
const CHECK_DAYS = 90;
function collect({ messages = [], actions = [], media = [], designs = [], posts = [], unfinished = null, tokens = [], metaLinked = false, paused = false, postOf = () => '', backup = null, role = 'admin', joining = 0, followUps = 0, dueAgain = [], library = null, now = Date.now() } = {}) {
  const out = [];
  const admin = role === 'admin';
  // Where a send or post is looked at: its post (this week's), the message
  // it answers, else its line on the Activity page.
  const placeOf = (a) => {
    // Waiting for an OK: the Activity page has its check and Approve.
    if (a.status === 'pending') return { type: 'link', href: `#/activity?show=waiting&open=${a.id}`, label: 'Look and approve', approve: a.id };
    const post = a.draft ? postOf(a.draft) : '';
    if (post) return { type: 'link', href: `#/posts?open=${post}`, label: 'Open the post' };
    if (a.action === 'send_reply' && a.status === 'pending') return { type: 'link', href: '#/inbox', label: 'Open Messages' };
    return { type: 'link', href: `#/activity?open=${a.id}`, label: 'See it' };
  };

  // This week's posts still being made: one line, by what each one needs
  // next (replaces the separate counters that used to sit on Home).
  if (unfinished && unfinished.total) {
    const parts = [
      unfinished.words ? `${unfinished.words} need${unfinished.words === 1 ? 's' : ''} words` : '',
      unfinished.picture ? `${unfinished.picture} need${unfinished.picture === 1 ? 's' : ''} a picture` : '',
      unfinished.when ? `${unfinished.when} need${unfinished.when === 1 ? 's' : ''} a time or your OK` : '',
    ].filter(Boolean);
    const n = unfinished.total;
    out.push({
      kind: 'week', urgent: false, at: now - 1,
      title: `${n} post${n === 1 ? '' : 's'} this week to finish`,
      detail: parts.length ? `${parts.join(', ')}.` : 'Open Posts to carry on.',
      go: { type: 'link', href: '#/posts', label: 'Open Posts' },
    });
  }

  // Posts saved for later that nobody started: brought up again each day
  // until they have words (or are taken off).
  if (unfinished && unfinished.idle) {
    const n = unfinished.idle;
    out.push({
      kind: 'idle', urgent: false, at: now - 2,
      n, title: `${n} saved post${n === 1 ? '' : 's'} still waiting for words`,
      detail: 'Saved more than two days ago. Write them or take them off.',
      go: { type: 'link', href: '#/posts', label: 'Open Posts' },
    });
  }

  // More than two waiting for an OK: one line, so Home stays short.
  const pending = actions.filter((a) => a.status === 'pending' && (admin || !a.askedOwner));
  if (pending.length > 2) {
    const soonest = Math.min(...pending.map((a) => (a.expiresAt ? hoursLeft(a.expiresAt, now) : Infinity)));
    out.push({
      kind: 'outbox', urgent: soonest < 24, at: Math.max(...pending.map((a) => time(a.createdAt))),
      n: pending.length, title: `${pending.length} things waiting for your OK`,
      detail: Number.isFinite(soonest) ? `The first expires in ${soonest < 1 ? 'under an hour' : `${soonest} hour${soonest === 1 ? '' : 's'}`} if you don't decide.` : 'Nothing goes out until you say yes.',
      go: { type: 'link', href: '#/activity?show=waiting', label: 'See them' },
    });
  }
  for (const a of actions) {
    // A worker's post or ad that waits for the owner: nothing for the worker to approve.
    if (a.status === 'pending' && !admin && a.askedOwner) continue;
    if (a.status === 'pending' && pending.length <= 2) {
      const h = a.expiresAt ? hoursLeft(a.expiresAt, now) : null;
      out.push({
        kind: 'outbox', urgent: h !== null && h < 24, at: time(a.createdAt),
        title: `Waiting for your OK: ${a.summary || 'a message or post'}`,
        detail: `${a.proposedBy ? `Prepared by ${a.proposedBy}. ` : ''}${h === null ? 'It goes out only when you say yes.' : h < 1 ? 'Expires within the hour.' : `Expires in ${h} hour${h === 1 ? '' : 's'} if you don't decide.`}`,
        go: placeOf(a),
      });
    } else if (a.status === 'failed' && now - time(a.updatedAt || a.decidedAt || a.createdAt) < RECENT) {
      out.push({
        kind: 'failed', urgent: true, at: time(a.updatedAt || a.decidedAt || a.createdAt),
        title: `Didn't go out: ${a.summary || 'a post'}`,
        detail: a.result ? String(a.result).slice(0, 160) : 'Open it to see why and try again.',
        go: { ...placeOf(a), label: 'See why' },
      });
    }
  }

  // Inbox messages not answered yet: one line, urgent if any is.
  const unanswered = messages.filter((m) => m.status === 'new' || m.status === 'drafted');
  if (unanswered.length) {
    const urgent = unanswered.filter((m) => m.urgency === 'high');
    const newest = Math.max(...unanswered.map((m) => time(m.receivedAt)));
    const n = unanswered.length;
    out.push({
      kind: 'inbox', urgent: urgent.length > 0, at: newest,
      n, title: `${n} message${n === 1 ? '' : 's'} to answer${urgent.length ? ` (${urgent.length} urgent)` : ''}`,
      detail: unanswered.filter((m) => m.status === 'drafted').length ? 'Replies are drafted: check them and send.' : '',
      go: { type: 'link', href: '#/inbox', label: 'Open Messages' },
    });
  }

  // People who signed up and wait for the owner to let them in.
  if (joining > 0 && role === 'admin') {
    out.push({
      kind: 'team', urgent: false, at: now,
      n: joining, title: `${joining} ${joining === 1 ? 'person asks' : 'people ask'} to join the team`,
      detail: 'Let them in as Owner or Worker, or say no.',
      go: { type: 'link', href: '#/settings?team=1', label: 'Open Team' },
    });
  }

  // Customers marked Talking 3 or more days ago, with nothing since.
  if (followUps > 0) {
    out.push({
      kind: 'followup', urgent: false, at: now - 3,
      n: followUps, title: `Follow up ${followUps} customer${followUps === 1 ? '' : 's'} you were talking to`,
      detail: 'Marked Talking 3 or more days ago.',
      go: { type: 'link', href: '#/inbox?stage=talking', label: 'Open Messages' },
    });
  }

  // Customers who usually buy every so often and are well past it (19 Dec
  // 2026): bought 2 or more times and 1.5 times their usual gap has passed.
  if (dueAgain.length) {
    const d = dueAgain[0];
    const line = `${d.name} usually buys every ${d.usual} days; last bought ${d.sinceLast} days ago.`;
    out.push({
      kind: 'rebuy', urgent: false, at: now - 3.5,
      n: dueAgain.length,
      title: dueAgain.length === 1 ? `${d.name} may be ready to buy again` : `${dueAgain.length} customers may be ready to buy again`,
      detail: `${line} Send them a message?`,
      go: { type: 'link', href: '#/customers?due=1', label: 'Open Customers' },
    });
  }

  // Prices and facts not looked at for 90 days: drafts use them as typed.
  if (library && library.items > 0 && now - time(library.checkedAt) >= CHECK_DAYS * DAY) {
    const when = library.checkedAt ? new Date(library.checkedAt).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
    out.push({
      kind: 'library', urgent: false, at: now - 4,
      title: 'Check your prices are still right',
      detail: when ? `Last checked ${when}.` : 'Not checked yet.',
      go: { type: 'link', href: '#/shop', label: 'Open Shop' },
    });
  }

  if (paused && actions.some((a) => a.status === 'scheduled')) {
    out.push({
      kind: 'paused', urgent: true, at: now,
      title: 'Sending is paused',
      detail: 'Scheduled posts are held until you resume.',
      go: { type: 'link', href: '#/settings', label: 'Open Settings' },
    });
  }

  // The daily backup has not worked for 2 days.
  if (admin && backup && backup.error && now - time(backup.last && backup.last.at) > 2 * DAY) {
    out.push({
      kind: 'backup', urgent: true, at: now,
      title: 'The daily backup is not working',
      detail: String(backup.error).slice(0, 160),
      go: { type: 'link', href: '#/settings', label: 'Open Settings' },
    });
  }

  for (const m of media) {
    const ready = m.file && (m.kind !== 'video' || m.status === 'done');
    if (m.source !== 'upload' && m.check === 'pending' && ready) {
      out.push({
        kind: 'check', urgent: false, at: time(m.createdAt),
        title: m.source === 'canva' ? `Check this Canva picture: ${m.title || 'untitled'}` : `Check this AI ${m.kind === 'video' ? 'video' : 'photo'}: ${m.title || 'untitled'}`,
        detail: m.source === 'canva' && m.canvaKind !== 'ai-product' ? 'Check every word, price and picture on it before it can be posted.' : 'Compare it with your real product before it can be posted.',
        media: m.kind === 'video' ? 'video' : 'photo',
        go: { type: 'check', id: m.id, label: m.source === 'canva' && m.canvaKind !== 'ai-product' ? 'Check it' : 'Compare and check' },
        thumb: m.kind === 'photo' ? m.url : '',
      });
    }
  }

  for (const d of designs) {
    if (!d.thumb && now - time(d.createdAt) < RECENT) {
      out.push({
        kind: 'canva', urgent: false, at: time(d.createdAt),
        title: `Finish in Canva: ${d.title}`,
        detail: 'Add your photos and check the look, then download or share it from Canva.',
        go: { type: 'open', url: d.editUrl, label: 'Open in Canva' },
      });
    }
  }

  // Posts planned for today (or missed in the last 3 days) that are not
  // scheduled or ticked as posted: a reminder to post them.
  const today = new Date(now).toDateString();
  for (const p of posts) {
    const at = time(p.postAt);
    if (!at || p.done || p.scheduled) continue;
    const due = new Date(at).toDateString() === today || at <= now;
    if (!due || now - at > 3 * DAY) continue;
    const when = new Date(at).toLocaleTimeString('en-MY', { hour: 'numeric', minute: '2-digit' });
    const late = at <= now && new Date(at).toDateString() !== today;
    out.push({
      kind: 'post', urgent: at <= now, at,
      title: `${late ? 'Not posted yet' : 'Post today'}: ${p.platform ? `${p.platform} — ` : ''}${p.topic}`,
      detail: late ? `It was planned for ${new Date(at).toLocaleDateString('en-MY', { weekday: 'short', day: 'numeric', month: 'short' })}.` : `Planned for ${when}.`,
      go: p.id ? { type: 'link', href: `#/posts?open=${p.id}`, label: 'Open the post' } : { type: 'link', href: '#/posts', label: 'Open Posts' },
    });
  }

  if (admin && metaLinked) {
    for (const t of tokens) {
      if (t.level === 'bad' || t.level === 'warn') {
        out.push({
          kind: 'token', urgent: t.level === 'bad', at: now,
          title: t.level === 'bad' ? `${t.label} stopped working` : `${t.label} ends soon`,
          detail: t.text,
          go: { type: 'link', href: '#/settings', label: 'Settings' },
        });
      }
    }
  }

  const ORDER = { failed: 0, paused: 1, backup: 1, token: 2, outbox: 3, post: 4, week: 5, idle: 5, team: 6, inbox: 6, followup: 6.5, rebuy: 6.6, check: 7, library: 8, canva: 8 };
  out.sort((a, b) => (b.urgent - a.urgent) || (ORDER[a.kind] - ORDER[b.kind]) || (b.at - a.at));
  return out;
}

function buildNeeds(input) {
  const out = collect(input);
  return { total: out.length, items: out.slice(0, MAX) };
}

// Home (15 Dec 2026): the one thing to do first, then the rest in up to four
// boxes. onPosts: AI photos and videos whose check is already the next step
// of one of this week's posts; that post's row asks for it, so it is not
// asked twice. Set-up (keys, backup, team, prices) is the owner's only.
const GROUPS = [
  ['posts', 'Posts', ['failed', 'paused', 'outbox', 'post', 'idle']],
  ['checks', 'Check AI work', ['check', 'canva']],
  ['customers', 'Customers', ['inbox', 'followup', 'rebuy']],
  ['setup', 'Set-up', ['token', 'backup', 'team', 'library']],
];
const groupOf = (kind) => (GROUPS.find(([, , kinds]) => kinds.includes(kind)) || [''])[0];
const STALE = 3 * DAY; // a post that failed longer ago no longer comes first
function buildHome(input = {}, { onPosts = [] } = {}) {
  const now = input.now || Date.now();
  const admin = (input.role || 'admin') === 'admin';
  const skip = new Set(onPosts);
  const all = collect(input)
    .filter((i) => i.kind !== 'week' && !(i.kind === 'check' && skip.has(i.go.id)) && (admin || groupOf(i.kind) !== 'setup'))
    .map((i) => ({ ...i, n: i.n || 1 }));
  const count = (list) => list.reduce((sum, i) => sum + i.n, 0);
  const first = all.find((i) => !(i.kind === 'failed' && now - i.at > STALE)) || all[0] || null;
  const rest = all.filter((i) => i !== first);
  return {
    total: count(all),
    waiting: count(all.filter((i) => i.kind === 'inbox')),
    first,
    groups: GROUPS.map(([id, title]) => {
      const items = rest.filter((i) => groupOf(i.kind) === id);
      return { id, title, count: count(items), items };
    }).filter((g) => g.items.length),
  };
}

module.exports = { buildNeeds, buildHome, MAX, CHECK_DAYS };
