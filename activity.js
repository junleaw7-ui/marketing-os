// Activity: everything that went out or tried to, newest first, with who
// approved it. Built from what is already recorded: logs/actions.log (every
// step of every send and post), the actions themselves, replies the owner
// sent in another app and posts they ticked as posted. Nothing is guessed:
// a step without a record is not shown.
const GROUP = {
  done: 'sent', published: 'sent', failed: 'failed', scheduled: 'waiting', pending: 'waiting', running: 'waiting',
  cancelled: 'stopped', rejected: 'stopped', expired: 'stopped',
};
// The log's own event names → the state an action is in after that step.
const AFTER = { proposed: 'pending', approved: 'running', rescheduled: 'scheduled', posting: 'scheduled', sending: 'running' };
const MAX = 300;

function appOf({ connector = '', payload = {}, summary = '' }) {
  const on = (payload && payload.platforms) || [];
  if (on.length) return on;
  if (connector === 'gmail' || /^email/i.test(summary)) return ['gmail'];
  if (connector === 'whatsapp' || /whatsapp/i.test(summary)) return ['whatsapp'];
  return ['facebook', 'instagram'].filter((p) => new RegExp(p, 'i').test(summary));
}

// entries: parsed log lines, oldest first. actions: this business's actions.
// replies: [{ id, from, channel, at }]. posts: [{ id, topic, platform, at }].
// postOf(draft): the post a draft belongs to, or ''.
function buildActivity({ entries = [], actions = [], replies = [], posts = [], postOf = () => '' }) {
  const byId = new Map(actions.map((a) => [a.id, a]));
  const rows = new Map();
  const switches = [];
  for (const e of entries) {
    if (!e.id) {
      if (e.event === 'paused' || e.event === 'resumed') switches.push({ id: `${e.event}-${e.time}`, kind: 'switch', at: e.time, status: e.event, group: 'switch', apps: [], title: e.event === 'paused' ? 'All sending paused' : 'Sending switched back on', steps: [] });
      continue;
    }
    const row = rows.get(e.id) || { id: e.id, kind: 'send', title: e.summary || 'A message or post', steps: [], connector: e.connector };
    row.steps.push({ event: e.event, at: e.time, by: e.by || '', result: e.result || '' });
    rows.set(e.id, row);
  }
  const out = [...rows.values()].map((row) => {
    const a = byId.get(row.id);
    const last = row.steps[row.steps.length - 1];
    const status = a ? a.status : AFTER[last.event] || last.event;
    const yes = row.steps.find((s) => s.event === 'approved');
    const p = (a && a.payload) || {};
    return {
      id: row.id, kind: 'send', title: row.title, at: last.at, status, group: GROUP[status] || 'stopped',
      apps: appOf({ connector: row.connector, payload: p, summary: row.title }),
      approvedBy: yes ? yes.by : '', approvedAt: yes ? yes.at : '',
      result: (a && a.result) || last.result || '', preview: (a && a.preview) || '',
      links: p.posted ? Object.values(p.posted).map((v) => v && v.url).filter(Boolean) : [],
      scheduledAt: status === 'scheduled' ? p.scheduledAt || '' : '', post: a && a.draft ? postOf(a.draft) : '',
      steps: row.steps,
      // Which post it was: rows all read "Instagram post, now" (22 Dec 2026).
      about: String(p.caption || p.subject || '').split('\n').map((l) => l.trim()).find(Boolean)?.slice(0, 80) || '',
    };
  });
  const byHand = [
    ...replies.map((m) => ({ id: `reply-${m.id}`, title: `Reply to ${m.from || 'a customer'}`, at: m.at, apps: [m.channel], message: m.id })),
    ...posts.map((t) => ({ id: `post-${t.id}`, title: t.topic, at: t.at, apps: [t.platform], post: t.id })),
  ].map((x) => ({ ...x, kind: 'hand', status: 'hand', group: 'sent', steps: [] }));
  return [...out, ...byHand, ...switches].filter((x) => x.at).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, MAX);
}

module.exports = { buildActivity };
