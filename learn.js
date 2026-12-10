// What past posts tell the next plan (step D: results feed the plan).
//
// Two views, side by side: every post ever made (what works for this
// business) and the last 4 weeks (what works now). When they disagree the
// plan follows the recent one, so an old hit cannot steer it for ever.
//
// Counted by the server from the business's own records only:
// - its posts (Posts page, every week), whether each went out, and their
//   views, likes and comments (from Meta for posts Marketing OS published, or
//   typed in by the owner: results.js);
// - what customers wrote about (Inbox and enquiries, sorted into the owner's
//   own topic list: dashboards.js).
// The model never supplies a number here. The facts are shown on the Posts
// page in plain words, and the same lines go into Plan my week as "facts to
// use as given". A post with no numbers is "no numbers yet", never 0, and
// with few measured posts the facts say they are hints, not rules.

const WEEKS = 4;
const DAY = 24 * 3600 * 1000;
const fmt = (n) => Number(n).toLocaleString('en-MY');

// The kind of post each writing tool makes, in an owner's words.
const KIND = {
  'caption-writing': 'photo posts',
  'hook-writing': 'photo posts',
  'carousel-production': 'carousels',
  'script-writing': 'short videos',
  'video-production': 'short videos',
  'clip-extraction': 'short videos',
  'image-generation': 'picture-only posts',
  'thumbnail-and-cover-design': 'picture-only posts',
  'newsletter-and-broadcast': 'broadcasts and newsletters',
  'ad-creative': 'ads',
};
const kindOf = (skill) => KIND[skill] || 'other posts';
const quote = (t) => `“${String(t.topic || '').slice(0, 80)}”${t.platform ? ` on ${t.platform}` : ''}`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// The month a post belongs to, so a festive hit is read as one.
const monthOf = (week) => `${MONTHS[Number(String(week).slice(5, 7)) - 1]} ${String(week).slice(0, 4)}`;
const MOVED = 0.25; // a change smaller than this is not worth a line
const avg = (list) => Math.round(list.reduce((s, p) => s + p.results.views, 0) / list.length);

// Average views per group, only groups with at least 2 measured posts, and
// only when at least 2 such groups can be compared.
function compareBy(measured, keyOf) {
  const groups = new Map();
  for (const p of measured) {
    const k = keyOf(p);
    if (!k) continue;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(p);
  }
  const rows = [...groups.entries()].filter(([, l]) => l.length >= 2).map(([name, l]) => ({ name, posts: l.length, avgViews: avg(l) }));
  rows.sort((a, b) => b.avgViews - a.avgViews || a.name.localeCompare(b.name));
  return rows.length >= 2 ? rows : [];
}

// tasks: plans.allTasks() (each with .week, its Monday). results: the
// postResults() rows for the same tasks. topics: [{ name, now }] customer
// message counts for the last 30 days (empty without a topic list).
// planningWeek: the Monday being planned (ISO date): only weeks before it,
// and at most WEEKS of them, count.
function learnFacts({ tasks = [], results = [], topics = [], planningWeek, other = 'Other' }) {
  const start = new Date(`${planningWeek}T00:00:00`);
  const from = new Date(start.getTime() - WEEKS * 7 * DAY);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const inWindow = (w) => w && w >= iso(from) && w < planningWeek;
  const byId = new Map(results.map((r) => [r.id, r]));
  const before = tasks.filter((t) => t.week && t.week < planningWeek).map((t) => ({ ...t, ...(byId.get(t.id) || {}), skill: t.skill }));
  const past = before.filter((t) => inWindow(t.week));
  const seen = (p) => p.posted && p.results && p.results.views !== null && p.results.views !== undefined;

  const facts = [];
  const posted = past.filter((p) => p.posted);
  const measured = posted.filter(seen);
  const everMeasured = before.filter(seen);

  if (past.length) {
    facts.push({ key: 'posted', text: `${posted.length} of ${past.length} planned post${past.length === 1 ? '' : 's'} went out in the last ${WEEKS} weeks.` });
  }
  if (measured.length) {
    const best = [...measured].sort((a, b) => b.results.views - a.results.views)[0];
    facts.push({ key: 'best', text: `Most seen: ${quote(best)}, ${fmt(best.results.views)} views.` });
    if (measured.length >= 2) {
      const low = [...measured].sort((a, b) => a.results.views - b.results.views)[0];
      facts.push({ key: 'average', text: `Posts with numbers averaged ${fmt(avg(measured))} views. Least seen: ${quote(low)}, ${fmt(low.results.views)} views.` });
    }
    const talk = posted.filter((p) => p.results && p.results.comments).sort((a, b) => b.results.comments - a.results.comments)[0];
    if (talk && talk.id !== best.id) facts.push({ key: 'comments', text: `Most comments: ${quote(talk)}, ${fmt(talk.results.comments)} comments.` });
    const kinds = compareBy(measured, (p) => kindOf(p.skill));
    if (kinds.length) facts.push({ key: 'kinds', text: `By kind of post: ${kinds.map((k) => `${k.name} ${fmt(k.avgViews)} views on average (${k.posts} posts)`).join('; ')}.` });
    const places = compareBy(measured, (p) => p.platform);
    if (places.length) facts.push({ key: 'platforms', text: `By platform: ${places.map((k) => `${k.name} ${fmt(k.avgViews)} views on average (${k.posts} posts)`).join('; ')}.` });
  }
  const noNumbers = posted.length - measured.length;
  if (posted.length && noNumbers) facts.push({ key: 'missing', text: `${noNumbers} post${noNumbers === 1 ? '' : 's'} that went out ${noNumbers === 1 ? 'has' : 'have'} no numbers yet.` });

  const asked = topics.filter((x) => x.now > 0 && x.name !== other).slice(0, 3);
  if (asked.length) facts.push({ key: 'customers', text: `Customers wrote most about: ${asked.map((x) => `${x.name} (${x.now})`).join(', ')}, in the last 30 days.` });

  // All time: only once there is a measured post older than the 4 weeks,
  // or it would say the same thing twice.
  const older = everMeasured.filter((p) => !inWindow(p.week));
  const all = [];
  if (older.length) {
    const top = [...everMeasured].sort((a, b) => b.results.views - a.results.views).slice(0, 3);
    all.push({ key: 'all-best', text: `Most seen: ${top.map((p) => `${quote(p)}, ${fmt(p.results.views)} views (${monthOf(p.week)})`).join('; ')}.` });
    all.push({ key: 'all-average', text: `${fmt(everMeasured.length)} posts with numbers averaged ${fmt(avg(everMeasured))} views.` });
    const sold = before.filter((p) => p.posted && p.results && p.results.orders).sort((a, b) => b.results.orders - a.results.orders)[0];
    if (sold) all.push({ key: 'all-orders', text: `Most orders or enquiries: ${quote(sold)}, ${fmt(sold.results.orders)} (${monthOf(sold.week)}).` });
    for (const [key, label, of] of [['all-kinds', 'By kind of post', (p) => kindOf(p.skill)], ['all-platforms', 'By platform', (p) => p.platform]]) {
      const rows = compareBy(everMeasured, of);
      if (rows.length) all.push({ key, text: `${label}: ${rows.map((k) => `${k.name} ${fmt(k.avgViews)} views on average (${k.posts} posts)`).join('; ')}.` });
    }
    // What changed: the same kind or platform, the last 4 weeks against
    // everything before them, with at least 2 measured posts on each side.
    const moved = [(p) => kindOf(p.skill), (p) => p.platform].flatMap((of) => {
      const side = (list) => list.reduce((m, p) => { const k = of(p); if (k) m.set(k, [...(m.get(k) || []), p]); return m; }, new Map());
      const now = side(measured);
      const then = side(older);
      return [...now].filter(([k, l]) => l.length >= 2 && (then.get(k) || []).length >= 2)
        .map(([name, l]) => ({ name, now: avg(l), then: avg(then.get(name)) }))
        .filter((x) => x.then > 0 && Math.abs(x.now - x.then) / x.then >= MOVED);
    }).sort((a, b) => Math.abs(b.now - b.then) / b.then - Math.abs(a.now - a.then) / a.then).slice(0, 2);
    if (moved.length) facts.push({ key: 'changed', text: `Changed lately: ${moved.map((x) => `${x.name} average ${fmt(x.now)} views now, ${fmt(x.then)} before`).join('; ')}.` });
  }

  const hint = everMeasured.length > 0 && everMeasured.length < 3;
  const enough = everMeasured.length > 0 || asked.length > 0;
  const empty = all.length ? '' : !past.length && !asked.length
    ? 'No posts or customer messages from the last 4 weeks yet. After posts go out, add their views and likes, and the next plan learns from them.'
    : !measured.length ? 'No post has views yet. Add the numbers on posts that went out, and the next plan learns from them.' : '';

  // The "Why" is asked for every plan: with no facts yet, the reason can be
  // the owner's note or a festive date.
  const why = 'After each item\'s skill name add " — Why: " and the reason for it (a fact below, the owner\'s note or a date ahead), in plain words a shop owner would use, with no numbers and no system words such as memory, runs, skill or brief (for example "Why: customers keep asking about delivery").';
  const block = facts.length || all.length ? [
    'Facts from this business\'s own records, counted by the server. Use them as given: do not change, round, add to or invent any number.',
    ...(facts.length ? [`The last ${WEEKS} weeks:`, ...facts.map((f) => `- ${f.text}`)] : []),
    ...(all.length ? ['All posts so far:', ...all.map((f) => `- ${f.text}`)] : []),
    hint ? `- Only ${everMeasured.length} post${everMeasured.length === 1 ? ' has' : 's have'} numbers, so treat these as hints, not rules.` : '',
    all.length ? `Where the two disagree, follow the last ${WEEKS} weeks. A post made for a festive season is only a guide for the same season, so do not copy it at another time of year.` : '',
    'Plan with them: repeat the kind of post that was seen most, answer what customers wrote about most, and keep one new try so the plan can learn something.',
    why,
  ].filter(Boolean).join('\n') : why;

  return { weeks: WEEKS, facts, all, hint, enough, empty, block };
}

module.exports = { learnFacts, kindOf, WEEKS };
