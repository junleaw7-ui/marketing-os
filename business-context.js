// What a draft knows about the business beyond its brand profile (13 Dec
// 2026, the owner's choice: "let the system know everything for our
// business"). Before this, a draft read CLAUDE.md, BRAND.md, memory, the
// Shop and facts and the kind of business; now it also reads, from the
// business's own records, counted by the server:
// - its main goal (funnel.js),
// - what its past posts showed (learn.js facts),
// - what customers wrote about in the last 30 days (message topics),
// - the posts already out lately (so a draft does not repeat them),
// - festive and sales dates ahead (festive.js),
// and, marked [EXTERNAL] because it was read from public pages, the last
// competitor checks and trend finds (scout.js).
//
// Nothing here is a new number: every count was made by the server from the
// records. Competitors are background only: the no-go list still forbids
// naming or knocking them in a post.
//
// Note for the report: the 60 Study A drafts were made before this block
// existed (11 Dec 2026); the drafting prompt changed after them.
const MAX_ITEMS = 5;
const clip = (s, n) => {
  const t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
};
const day = (iso) => {
  const t = Date.parse(iso || '');
  return Number.isNaN(t) ? '' : new Date(t).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' });
};

// goal: label or ''. learn: learnFacts() output. topics: [{ name, now }].
// recent: [{ topic, platform, at }]. festive: one line or ''.
// competitors: [{ name, at, seen: [{ text, where }] }].
// trends: [{ name, verdict, what, how, timing, at }].
function businessContextBlock({ goal = '', learn = null, topics = [], recent = [], festive = '', competitors = [], trends = [] } = {}) {
  const own = [];
  if (goal) own.push(`Main goal the owner picked: ${goal}. Write so the post serves it.`);
  const facts = learn ? [...(learn.facts || []), ...(learn.all || [])].map((f) => f.text).filter(Boolean) : [];
  if (facts.length) own.push('What past posts showed:', ...facts.slice(0, 2 * MAX_ITEMS).map((t) => `- ${clip(t, 200)}`));
  const asked = topics.filter((t) => t && t.name && t.now > 0).sort((a, b) => b.now - a.now).slice(0, MAX_ITEMS);
  if (asked.length) own.push(`What customers wrote about in the last 30 days: ${asked.map((t) => `${clip(t.name, 40)} (${t.now})`).join('; ')}.`);
  const out = recent.filter((p) => p && p.topic).slice(0, MAX_ITEMS);
  if (out.length) own.push('Posts already out lately (do not repeat them word for word):', ...out.map((p) => `- ${clip(p.topic, 90)}${p.platform ? ` (${clip(p.platform, 30)}` : ''}${p.at ? `${p.platform ? ', ' : ' ('}${day(p.at)})` : p.platform ? ')' : ''}`));
  if (festive) own.push(clip(festive, 600));

  const web = [];
  for (const c of competitors.filter((x) => x && x.name && (x.seen || []).length).slice(0, 3)) {
    web.push(`${clip(c.name, 50)}${c.at ? ` (checked ${day(c.at)})` : ''}:`, ...c.seen.slice(0, 3).map((s) => `- ${clip(s.text, 160)}${s.where ? ` [${clip(s.where, 20)}]` : ''}`));
  }
  const tr = trends.filter((t) => t && t.name && t.verdict !== 'Skip').slice(0, 3);
  if (tr.length) web.push('Trends found lately:', ...tr.map((t) => `- ${clip(t.name, 60)} (${t.verdict}${t.timing ? `, ${t.timing}` : ''}): ${clip(t.what, 140)}${t.how ? ` How this business could join in: ${clip(t.how, 140)}` : ''}`));

  if (!own.length && !web.length) return '';
  return [
    '--- WHAT THIS BUSINESS\'S RECORDS SHOW (counted by the server; use as given, never change or add a number) ---',
    ...(own.length ? own : ['Nothing counted yet.']),
    ...(web.length ? [
      '--- [EXTERNAL] SEEN ON PUBLIC PAGES (competitor checks and trend finds; may be out of date) ---',
      'Background only: never name, compare with or knock a competitor in the draft, and never copy their words. Use it to choose what to say differently, or a trend to join in with.',
      ...web,
    ] : []),
    '--- END OF RECORDS ---',
  ].join('\n');
}

module.exports = { businessContextBlock };
