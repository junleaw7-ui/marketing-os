// What the last 4 weeks tell the next plan (step D: results feed the plan).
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
  const past = tasks.filter((t) => inWindow(t.week)).map((t) => ({ ...t, ...(byId.get(t.id) || {}), skill: t.skill }));

  const facts = [];
  const posted = past.filter((p) => p.posted);
  const measured = posted.filter((p) => p.results && p.results.views !== null && p.results.views !== undefined);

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

  const hint = measured.length > 0 && measured.length < 3;
  const enough = measured.length > 0 || asked.length > 0;
  const empty = !past.length && !asked.length
    ? 'No posts or customer messages from the last 4 weeks yet. After posts go out, add their views and likes, and the next plan learns from them.'
    : !measured.length ? 'No post has views yet. Add the numbers on posts that went out, and the next plan learns from them.' : '';

  // The "Why" is asked for every plan: with no facts yet, the reason can be
  // the owner's note or a festive date.
  const why = 'After each item\'s skill name add " — Why: " and the reason for it (a fact below, the owner\'s note or a date ahead), in plain words a shop owner would use, with no numbers and no system words such as memory, runs, skill or brief (for example "Why: customers keep asking about delivery").';
  const block = facts.length ? [
    `Facts from this business's own records for the last ${WEEKS} weeks, counted by the server. Use them as given: do not change, round, add to or invent any number.`,
    ...facts.map((f) => `- ${f.text}`),
    hint ? `- Only ${measured.length} post${measured.length === 1 ? ' has' : 's have'} numbers, so treat these as hints, not rules.` : '',
    'Plan with them: repeat the kind of post that was seen most, answer what customers wrote about most, and keep one new try so the plan can learn something.',
    why,
  ].filter(Boolean).join('\n') : why;

  return { weeks: WEEKS, facts, hint, enough, empty, block };
}

module.exports = { learnFacts, kindOf, WEEKS };
