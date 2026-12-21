// Last week in one look (21 Dec 2026): the weekly summary users asked for.
// Monday to Sunday before this week, beside the week before it, counted by
// the server from the same records as Insights → Overview (dashboards.js).
// No model is asked. A number no record gave is null ("no numbers yet"),
// never 0, and no % change is shown: two weeks of a small business are too
// few posts for one.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const sen = (v) => (v === null ? null : Math.round(v * 100) / 100);

// The last full Monday-to-Sunday week before `now`, and the week before it.
function weeksBefore(now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const monday = addDays(today, -((today.getDay() + 6) % 7));
  const since = addDays(monday, -7);
  const until = addDays(monday, -1);
  const label = since.getMonth() === until.getMonth()
    ? `${since.getDate()}–${until.getDate()} ${MONTHS[until.getMonth()]}`
    : `${since.getDate()} ${MONTHS[since.getMonth()]} – ${until.getDate()} ${MONTHS[until.getMonth()]}`;
  return {
    week: { since: iso(since), until: iso(until), label },
    before: { since: iso(addDays(since, -7)), until: iso(addDays(since, -1)) },
  };
}

const stepOf = (numbers, key) => {
  const s = numbers && numbers.funnel && Array.isArray(numbers.funnel.steps) ? numbers.funnel.steps.find((x) => x.key === key) : null;
  return s ? num(s.value) : null;
};
const postsOut = (numbers) => (numbers && Array.isArray(numbers.table) ? numbers.table.length : null);

// now / before: what dashboards.numbers() gives for each week; customers:
// dashboards.customers() for last week, compared with the week before.
function buildWeekly({ label = '', now = null, before = null, customers = null } = {}) {
  const k = (customers && customers.kpis) || {};
  const msgs = k.messages || {};
  const rows = [
    { key: 'out', label: 'Posts out', now: postsOut(now), before: postsOut(before) },
    { key: 'seen', label: 'Saw a post', now: stepOf(now, 'seen'), before: stepOf(before, 'seen') },
    { key: 'reacted', label: 'Liked or commented', now: stepOf(now, 'reacted'), before: stepOf(before, 'reacted') },
    { key: 'asked', label: 'Customer messages', now: num(msgs.now), before: num(msgs.before) },
    { key: 'bought', label: 'Bought', now: stepOf(now, 'bought'), before: stepOf(before, 'bought') },
    { key: 'rm', label: 'Sales (RM)', now: sen(stepOf(now, 'rm')), before: sen(stepOf(before, 'rm')), money: true },
  ];
  // The post with the most views last week; none when no post has views.
  const table = (now && Array.isArray(now.table)) ? now.table : [];
  const best = table.filter((p) => num(p.views) !== null).sort((a, b) => b.views - a.views)[0] || null;
  return {
    label,
    rows,
    best: best ? { id: best.id, topic: String(best.topic || ''), platform: String(best.platform || ''), day: best.day, views: best.views } : null,
    replyHours: num(k.replyHours),
    // Nothing happened and nothing was counted: Home leaves the card out.
    empty: rows.every((r) => !r.now && !r.before),
  };
}

// dash: the business dashboards (createDashboards). Two reads of each week,
// the same way Overview reads a custom range.
async function weeklySummary(dash, business, now = new Date()) {
  const { week, before } = weeksBefore(now);
  const q = (w) => ({ period: 'custom', since: w.since, until: w.until, compare: 'none' });
  const [n, b] = await Promise.all([dash.numbers(business, q(week)), dash.numbers(business, q(before))]);
  if (n && n.error) return { error: n.error };
  const customers = dash.customers(business, { period: 'custom', since: week.since, until: week.until, compare: 'custom', cSince: before.since, cUntil: before.until });
  return { ...buildWeekly({ label: week.label, now: n, before: b && !b.error ? b : null, customers: customers && !customers.error ? customers : null }), since: week.since, until: week.until };
}

module.exports = { weeksBefore, buildWeekly, weeklySummary };
