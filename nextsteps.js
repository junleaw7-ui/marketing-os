// What to do next, under each Insights tab, and the one-line headline at
// its top.
//
// Like GrowthBook's experiment decision framework (github.com/growthbook/
// growthbook, MIT): fixed rules turn counted numbers into a short status
// with one button, and when there is too little to go on the status says
// so ("Need more data") instead of guessing. Here the rules read only the
// numbers the dashboards counted from the business's own records
// (dashboards.js, results.js). No model is asked: every number in a card or
// a headline is one already on the page, and each button opens a flow that
// already exists (a post started on Home, Plan my week, the Inbox, the
// Library), where the owner still decides.
//
// A card: { key, kind, title, why, matters, action?: { label, href } |
// { label, run }, action2? }. kind: fix (something to put right), keep (it
// works, do more), try (worth a go), wait (need more data / no clear answer
// yet). Read as three lines (13 Dec 2026): what happened (why), why it
// matters (matters, fixed words per card below), what to do (the title and
// its button). The Overview cards also follow the business's main goal
// (funnel.js): with a goal of enquiries or sales, a post is not called a
// success for its views alone.

const MAX_CARDS = 3;
const MIN_MEASURED = 3; // posts with numbers before comparing them
const MIN_GROUP = 2; // posts with numbers per group (platform, campaign)
const CLEAR_WIN = 1.5; // best group is at least this many times the next
const ORDER = { fix: 0, keep: 1, try: 2, wait: 3 };

const fmt = (n) => Number(n).toLocaleString('en-MY');
const plural = (n, one, many = `${one}s`) => `${fmt(n)} ${n === 1 ? one : many}`;
const has = (v) => v !== null && v !== undefined;
const pct = (now, before) => (has(now) && has(before) && before > 0 ? Math.round(((now - before) / before) * 100) : null);
const short = (t, n = 60) => { const s = String(t || '').trim(); return s.length > n ? `${s.slice(0, n - 1)}…` : s; };

// A post started on Home with its first answer filled in; the owner edits it.
const startPost = (start, what) => `#/?start=${encodeURIComponent(start)}&what=${encodeURIComponent(what)}`;
const PLAN = { label: 'Plan my week', href: '#/posts?plan=1' };

// "up 18% on 1–30 Nov 2026" / "the same as …" / '' without a comparison.
function change(now, before, compare) {
  const p = pct(now, before);
  if (p === null || !compare) return '';
  if (p === 0) return `, the same as ${compare.label}`;
  return `, ${p > 0 ? 'up' : 'down'} ${Math.abs(p)}% on ${compare.label}`;
}

// Why each card matters, in fixed words (no numbers).
const MATTERS = {
  missing: 'Posts without numbers are left out, so the comparisons below may be wrong.',
  none: 'With nothing going out, customers have nothing new to see or share.',
  fewer: 'Posting less often usually means fewer people see you.',
  few: 'Too few numbers can make a lucky post look like a pattern.',
  platform: 'Your time is short: put it where people already look.',
  top: 'A post that did well shows a topic your customers care about.',
  'views-down': 'Fewer views now can mean fewer enquiries later.',
  steady: 'No change is a result too: keep going and look again later.',
  found: 'This is where your customers really come from, not just where posts are seen.',
  'found-few': 'Views and likes do not show who buys. Where customers found you does.',
  'views-not-sales': 'Your goal is customers, and views alone do not show who asked or bought.',
  repeat: 'Selling again to someone who bought costs less than finding someone new.',
  'mark-bought': 'Until buyers are marked, nobody can see who comes back.',
  waiting: 'A customer who waits long for a reply may buy somewhere else.',
  untagged: 'Messages without a topic are not counted, so the main questions may be missed.',
  topic: 'One post that answers a common question saves many replies.',
  rising: 'A question that is growing is something customers want to know now.',
  unchecked: 'Knowing what others offer helps you say what makes you different.',
  stale: 'An old check may miss a new price or promotion.',
  news: 'Customers may compare: say what you offer, without naming them.',
  promo: 'Customers may compare: say what you offer, without naming them.',
  pace: 'Posting regularly keeps you in front of customers.',
  best: 'A campaign that works is worth repeating before trying something new.',
  close: 'When results are close, more posts are needed before choosing.',
  'video-keep': 'Videos take more time: this shows the time is paying off.',
  'video-pause': 'Your time is short: put it where it works best.',
  'video-adjust': 'The first seconds decide if people keep watching.',
  test: 'One test is a clue, not a rule.',
};
const mattersOf = (key) => MATTERS[key] || MATTERS[String(key).split('-')[0]] || '';

// The goal's own card (goal: true) always keeps one of the places.
function pick(cards) {
  const all = cards.filter(Boolean).map((c) => (c.matters ? c : { ...c, matters: mattersOf(c.key) }))
    .sort((a, b) => ORDER[a.kind] - ORDER[b.kind]);
  const shown = all.slice(0, MAX_CARDS);
  const goal = all.find((c) => c.goal);
  if (goal && !shown.includes(goal)) shown[shown.length - 1] = goal;
  return shown.sort((a, b) => ORDER[a.kind] - ORDER[b.kind]);
}

/* ---------- The main goal (funnel.js) ----------
 * enquiries: where the customers who asked found you; sales: where the
 * ones who bought did; repeat: who bought, to send them something. Counted
 * from the Inbox messages and customers the owner marked. */
const GOAL_WORDS = { awareness: 'more people knowing you', enquiries: 'more enquiries', sales: 'more sales', repeat: 'customers buying again' };
function goalCards(v) {
  const f = v.funnel;
  const goal = v.goal;
  if (!f || !['enquiries', 'sales', 'repeat'].includes(goal)) return [];
  if (goal === 'repeat') {
    const c = f.customers || {};
    const bought = (c.bought || 0) + (c.repeat || 0);
    if (bought < MIN_MEASURED) {
      return [{ key: 'mark-bought', kind: 'fix', title: 'Mark who bought from you', why: `${plural(bought, 'customer is', 'customers are')} marked Bought on your customer list.`, action: { label: 'Open Customers', href: '#/customers' } }];
    }
    return [{
      key: 'repeat', kind: 'try', title: 'Send an update to customers who bought',
      why: `${plural(c.bought || 0, 'customer')} bought once and ${fmt(c.repeat || 0)} bought again.`,
      action: { label: 'Start the message', href: startPost('news', 'An update for customers who bought before') },
    }];
  }
  const sales = goal === 'sales';
  const rows = (f.byFound || []).map((x) => ({ ...x, n: sales ? x.bought : x.asked })).filter((x) => x.n).sort((a, b) => b.n - a.n);
  const marked = sales ? f.boughtMarked : f.foundMarked;
  if (marked < MIN_MEASURED) {
    return [{
      key: 'found-few', kind: 'fix', title: sales ? 'Mark where buyers found you' : 'Mark where customers found you',
      why: `${plural(marked, 'message')} in this range ${marked === 1 ? 'says' : 'say'} where ${sales ? 'a buyer' : 'the customer'} found you. Comparisons start once ${MIN_MEASURED} do.`,
      action: { label: 'Open Messages', href: '#/inbox' },
    }];
  }
  const top = rows[0];
  return [{
    key: 'found', kind: 'keep', title: `Do more on ${top.name}`,
    why: `${fmt(top.n)} of the ${plural(marked, sales ? 'customer who bought' : 'customer who asked', sales ? 'customers who bought' : 'customers who asked')} in this range found you on ${top.name}${rows[1] ? `; next, ${rows[1].name} (${fmt(rows[1].n)})` : ''}.`,
    action: PLAN,
  }];
}

// Best and runner-up of groups with enough posts with numbers.
function bestTwo(rows) {
  const ok = rows.filter((r) => r.measured >= MIN_GROUP && has(r.avgViews)).sort((a, b) => b.avgViews - a.avgViews);
  return ok.length >= 2 ? [ok[0], ok[1]] : null;
}

/* ---------- Numbers ---------- */

function numbersCards(v) {
  const p = v.posts;
  const cards = [];
  const missing = p.out.now - p.measured;
  if (missing > 0) {
    cards.push({
      key: 'missing', kind: 'fix', title: `Add the numbers for ${plural(missing, 'post')}`,
      why: `${fmt(missing)} of the ${plural(p.out.now, 'post')} that went out in this range ${missing === 1 ? 'has' : 'have'} no views yet, so ${missing === 1 ? 'it is' : 'they are'} not counted.`,
      action: { label: 'Add the numbers', href: '#/insights?tab=posts' },
    });
  }
  if (!p.out.now) {
    cards.push({ key: 'none', kind: 'try', title: 'No posts went out in this range', why: 'Plan a few posts for the coming week, then come back to see how they did.', action: PLAN });
    cards.push(...goalCards(v).map((c) => ({ ...c, goal: true })));
    return pick(cards);
  }
  if (has(p.out.before) && p.out.before >= 2 && p.out.now < p.out.before * 0.7) {
    cards.push({
      key: 'fewer', kind: 'fix', title: 'Fewer posts went out',
      why: `${plural(p.out.now, 'post')} went out, compared with ${fmt(p.out.before)} in ${v.compare.label}.`,
      action: PLAN,
    });
  }
  if (p.measured < MIN_MEASURED) {
    cards.push(...goalCards(v).map((c) => ({ ...c, goal: true })));
    cards.push({
      key: 'few', kind: 'wait', title: 'Need more data',
      why: `Only ${plural(p.measured, 'post has', 'posts have')} numbers in this range. Comparisons start once ${MIN_MEASURED} posts do.`,
    });
    return pick(cards);
  }
  const byGoal = goalCards(v).map((c) => ({ ...c, goal: true }));
  cards.push(...byGoal);
  // With a goal of enquiries or sales, views alone are not called a success.
  const forCustomers = ['enquiries', 'sales'].includes(v.goal);
  const two = bestTwo(v.byPlatform || []);
  if (two && two[0].avgViews >= two[1].avgViews * CLEAR_WIN && !(forCustomers && byGoal.some((c) => c.key === 'found'))) {
    cards.push({
      key: forCustomers ? 'views-not-sales' : 'platform', kind: forCustomers ? 'try' : 'keep', title: forCustomers ? `Most views on ${two[0].name}` : `Do more on ${two[0].name}`,
      why: `Posts on ${two[0].name} averaged ${fmt(two[0].avgViews)} views (${plural(two[0].measured, 'post')}); on ${two[1].name}, ${fmt(two[1].avgViews)} (${plural(two[1].measured, 'post')}).`,
      action: PLAN,
    });
  }
  const top = p.top[0];
  const avg = has(p.views.now) && p.measured ? Math.round(p.views.now / p.measured) : null;
  if (top && has(avg) && avg > 0 && top.views >= avg * 2 && !forCustomers) {
    cards.push({
      key: 'top', kind: 'keep', title: 'Make another post like your most-seen one',
      why: `“${short(top.topic)}”${top.platform ? ` on ${top.platform}` : ''} had ${fmt(top.views)} views; posts in this range averaged ${fmt(avg)}.`,
      action: { label: 'Start a post like it', href: startPost('offer', top.topic) },
    });
  }
  const drop = pct(p.views.now, p.views.before);
  // Too few posts with views before: the drop could be one lucky post.
  if (drop !== null && drop <= -20 && !(has(p.measuredBefore) && p.measuredBefore < MIN_MEASURED)) {
    cards.push({
      key: 'views-down', kind: 'try', title: `Views are down ${Math.abs(drop)}%`,
      why: `${fmt(p.views.now)} views in this range, compared with ${fmt(p.views.before)} in ${v.compare.label}. Try a different kind of post this week.`,
      action: PLAN,
    });
  }
  if (!cards.length) {
    cards.push({ key: 'steady', kind: 'wait', title: 'No clear change yet', why: 'Nothing stands out in this range. Keep posting and check again next week.' });
  }
  return pick(cards);
}

function numbersHeadline(v) {
  const p = v.posts;
  const bits = [];
  if (GOAL_WORDS[v.goal]) bits.push(`Your goal: ${GOAL_WORDS[v.goal]}`);
  if (!p.out.now) bits.push(`No posts went out in ${v.range.label}`);
  else {
    let line = `${plural(p.out.now, 'post')} went out in ${v.range.label}`;
    const enough = p.measured >= MIN_MEASURED && !(has(p.measuredBefore) && p.measuredBefore < MIN_MEASURED);
    if (has(p.views.now)) line += ` and ${p.out.now === 1 ? 'was' : 'were'} seen ${plural(p.views.now, 'time')}${enough ? change(p.views.now, p.views.before, v.compare) : ''}`;
    bits.push(line);
  }
  const m = v.messages.now + (v.hasEnquiries ? v.enquiries.now : 0);
  const mb = has(v.messages.before) ? v.messages.before + (v.hasEnquiries ? v.enquiries.before || 0 : 0) : null;
  bits.push(m ? `${plural(m, 'customer message')}${change(m, mb, v.compare)}` : 'No customer messages');
  return `${bits.join('. ')}.`;
}

/* ---------- Customers ---------- */

function customersCards(v) {
  const k = v.kpis;
  const cards = [];
  if (k.waiting > 0) {
    cards.push({
      key: 'waiting', kind: 'fix', title: `Reply to ${plural(k.waiting, 'message')}`,
      why: `${plural(k.waiting, 'customer message')} in these days ${k.waiting === 1 ? 'has' : 'have'} no reply yet. Messages also counts older ones.`,
      action: { label: 'Open Messages', href: '#/inbox' },
    });
  }
  if (v.topics.length && v.untaggedNow > 0) {
    cards.push({
      key: 'untagged', kind: 'fix', title: `Sort ${plural(v.untaggedNow, 'message')} into topics`,
      why: 'Messages with no topic are left out of the topic counts.',
      action: { label: 'Sort them now', run: 'tag' },
    });
  }
  if (k.messages.now < 3) {
    cards.push({ key: 'few', kind: 'wait', title: 'Need more data', why: k.messages.now ? `Only ${plural(k.messages.now, 'message')} in this range: too few to see what customers ask about most.` : 'No customer messages in this range yet.' });
    return pick(cards);
  }
  const t = k.topTopic;
  if (t && t.now >= 3) {
    const before = has(t.before) && v.compare ? ` (${fmt(t.before)} in ${v.compare.label})` : '';
    cards.push({
      key: 'topic', kind: 'try', topic: t.name, title: `Answer “${t.name}” in a post`,
      why: `${fmt(t.now)} of ${plural(k.messages.now, 'message')} in this range were about ${t.name}${before}. A post that answers it may save you replies.`,
      action: { label: 'Start the post', href: startPost('news', `Answers to what customers ask about ${t.name}`) },
      action2: { label: 'Add a standard answer to the library', href: '#/library' },
    });
  }
  const rising = (v.byTopic || []).find((x) => x.name !== 'Other' && (!t || x.name !== t.name) && x.now >= 3 && has(x.before) && x.before >= 1 && x.now >= x.before * 2);
  if (rising) {
    cards.push({
      key: 'rising', kind: 'try', topic: rising.name, title: `More messages about “${rising.name}”`,
      why: `${fmt(rising.now)} in this range, up from ${fmt(rising.before)} in ${v.compare.label}.`,
      action: { label: 'Start the post', href: startPost('news', `Answers to what customers ask about ${rising.name}`) },
    });
  }
  if (!cards.length) cards.push({ key: 'steady', kind: 'wait', title: 'No clear pattern yet', why: 'No topic stands out in this range.' });
  return pick(cards);
}

function customersHeadline(v) {
  const k = v.kpis;
  const filt = v.filter && (v.filter.topic || v.filter.channel) ? ` (${[v.filter.topic, v.filter.channel].filter(Boolean).join(', ')} only)` : '';
  const bits = [k.messages.now ? `${plural(k.messages.now, 'customer message')} in ${v.range.label}${filt}${change(k.messages.now, k.messages.before, v.compare)}` : `No customer messages in ${v.range.label}${filt}`];
  if (k.topTopic) bits.push(`Asked about most: ${k.topTopic.name} (${fmt(k.topTopic.now)})`);
  if (k.waiting) bits.push(`${fmt(k.waiting)} not replied yet`);
  return `${bits.join('. ')}.`;
}

/* ---------- Competitors ---------- */

const DAY = 864e5;
// The Malaysian calendar day of a time (a check at 00:30 MYT is that day, not the UTC one before).
const myDay = (iso) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' });
const daysBetween = (a, b) => Math.round((new Date(`${b}T00:00:00`) - new Date(`${a}T00:00:00`)) / DAY);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dayWords = (d) => { const m = String(d).match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? `${Number(m[3])} ${MON[Number(m[2]) - 1]} ${m[1]}` : String(d); };

function competitorsCards(v) {
  if (!v.competitors.length) {
    return [{ key: 'none', kind: 'wait', title: 'Add a competitor to follow', why: 'Add a business you compete with, or let the assistant suggest some. Check now then reads their Instagram, Facebook page and website.', action: { label: 'Add one', run: 'add-competitor' } }];
  }
  const checks = v.checks || {};
  const checkedOn = (c) => (checks[c.id] && checks[c.id].at ? myDay(checks[c.id].at) : '');
  const lastLook = (c) => [c.lastSeen || '', checkedOn(c)].sort().pop();
  const cards = [];
  const never = v.competitors.filter((c) => !lastLook(c));
  if (never.length) {
    cards.push({
      key: 'unchecked', kind: 'try', title: `Check ${never.slice(0, 3).map((c) => c.name).join(', ')}`,
      why: 'Check now reads their Instagram, Facebook page and website, and shows what they are doing lately with a link for each point.',
      action: { label: 'Check now', run: 'check' },
    });
  }
  const stale = v.competitors.filter((c) => lastLook(c) && daysBetween(lastLook(c), v.range.until) > 30);
  if (stale.length) {
    cards.push({
      key: 'stale', kind: 'wait', title: `Look at ${stale.slice(0, 3).map((c) => c.name).join(', ')} again`,
      why: stale.length === 1 ? `The last look at ${stale[0].name} was on ${dayWords(lastLook(stale[0]))}.` : 'Nothing was checked or noted in the last 30 days, so this may be out of date.',
      action: { label: 'Check again', run: 'check' },
    });
  }
  const fresh = v.competitors.map((c) => ({ c, s: checks[c.id] })).find((x) => x.s && x.s.newCount && (x.s.seen || []).some((y) => y.isNew));
  if (fresh) {
    const item = fresh.s.seen.find((y) => y.isNew);
    const offer = ['price', 'promo'].includes(item.kind);
    cards.push({
      key: 'news', kind: 'try', title: `${fresh.c.name} has something new`,
      why: `Since the check before: “${short(item.text, 90)}” (${item.where}).${offer ? ' Customers may compare: think about reminding them of your own offer.' : ''}`,
      action: offer ? { label: 'Post about your own offer', href: startPost('offer', '') } : { label: 'See what is new', run: 'whats-new' },
    });
  }
  const promo = v.timeline.find((x) => x.price);
  if (promo && !fresh) {
    cards.push({
      key: 'promo', kind: 'try', title: `${promo.name} shows a price or promo`,
      why: `On ${dayWords(promo.day)} you noted: “${short(promo.price, 80)}”. Customers may compare: think about whether to remind them of your own offer.`,
      action: { label: 'Post about your own offer', href: startPost('offer', '') },
    });
  }
  const own = v.ownPosts;
  const busy = own && has(own.now) ? v.competitors.filter((c) => has(c.posts.now) && c.posts.now >= own.now + 3).sort((a, b) => b.posts.now - a.posts.now)[0] : null;
  if (busy) {
    cards.push({
      key: 'pace', kind: 'try', title: 'Post a little more often',
      why: `You noted ${plural(busy.posts.now, 'post')} from ${busy.name} in this range; ${plural(own.now, 'post')} of yours went out.`,
      action: PLAN,
    });
  }
  if (!cards.length) cards.push({ key: 'steady', kind: 'wait', title: 'Nothing new to act on', why: 'Check them again in a week or two; anything new shows up here.' });
  return pick(cards);
}

function competitorsHeadline(v) {
  if (!v.competitors.length) return 'You are not following any competitor yet.';
  const checks = Object.values(v.checks || {});
  if (checks.length) {
    const last = checks.map((c) => myDay(c.at)).sort().pop();
    const fresh = checks.reduce((a, c) => a + (c.newCount || 0), 0);
    return `You follow ${plural(v.competitors.length, 'competitor')}. Last check ${dayWords(last)}${fresh ? `: ${plural(fresh, 'new thing')} since the check before` : ''}.`;
  }
  const n = v.timeline.length;
  const who = new Set(v.timeline.map((x) => x.competitor)).size;
  return n ? `You wrote ${plural(n, 'note')} about ${plural(who, 'competitor')} in ${v.range.label}.` : `You follow ${plural(v.competitors.length, 'competitor')}. None checked yet.`;
}

/* ---------- Posts (13 Dec 2026: posts have no campaign; campaigns are
   groups of ads, ad-campaigns.js) ---------- */

function campaignsCards(d) {
  const cards = [];
  const missing = d.posts.filter((p) => !p.results).length;
  if (missing) {
    cards.push({
      key: 'missing', kind: 'fix', title: `Add the numbers for ${plural(missing, 'post')}`,
      why: `${plural(missing, 'post')} that went out ${missing === 1 ? 'has' : 'have'} no numbers yet, so ${missing === 1 ? 'it is' : 'they are'} not in the totals.`,
      action: { label: 'Add the numbers', href: '#ins-posts' },
    });
  }
  if (!d.posts.length) {
    cards.push({ key: 'none', kind: 'try', title: 'No posts went out in this range', why: 'Plan the week\'s posts, so there is something to compare here later.', action: PLAN });
    return pick(cards);
  }
  cards.push(videoCard(d.posts), ...testCards(d.posts));
  return pick(cards);
}

/* ---------- Videos and tests (shot plans, 12 Dec 2026) ----------
 * From a set of short-video planning prompts: change one thing at a time,
 * compare the two after the same number of days, and never make a rule
 * from one video. A test pair is compared only when both have views, both
 * were read at least TEST_MIN_DAYS after posting, and within a day of the
 * same age; even then one test is "a clue, not a rule". */
const TEST_MIN_DAYS = 3;
const ageDays = (p) => {
  const from = Date.parse(p.postedAt);
  const at = Date.parse((p.results && p.results.at) || '');
  return Number.isNaN(from) || Number.isNaN(at) ? null : (at - from) / DAY;
};
const WHAT = { hook: 'hook', 'hook-c': 'hook', show: 'middle shot', ask: 'last shot' };

function testCards(posts) {
  const byId = new Map(posts.map((p) => [p.id, p]));
  const cards = [];
  for (const b of posts.filter((p) => p.testOf && byId.has(p.testOf))) {
    const a = byId.get(b.testOf);
    const what = WHAT[b.test] || 'change';
    const name = `${what[0].toUpperCase()}${what.slice(1)} test: ${short(a.topic, 36)}`;
    const va = a.results && a.results.views;
    const vb = b.results && b.results.views;
    if (!has(va) || !has(vb)) {
      cards.push({ key: `test-${b.id}`, kind: 'wait', title: name, why: `Add the views for both posts, read ${TEST_MIN_DAYS} or more days after each went out.`, action: { label: 'Add the numbers', href: '#ins-posts' } });
      continue;
    }
    const da = ageDays(a);
    const db = ageDays(b);
    if (da === null || db === null || da < TEST_MIN_DAYS || db < TEST_MIN_DAYS || Math.abs(da - db) > 1) {
      cards.push({
        key: `test-${b.id}`, kind: 'wait', title: name,
        why: `Compare them after the same number of days: read both ${TEST_MIN_DAYS} or more days after posting, within a day of each other${da !== null && db !== null ? ` (now ${Math.floor(da)} and ${Math.floor(db)} days)` : ''}.`,
      });
      continue;
    }
    const lead = vb >= va * CLEAR_WIN ? 'b' : va >= vb * CLEAR_WIN ? 'a' : '';
    cards.push(lead ? {
      key: `test-${b.id}`, kind: 'keep', title: `${lead === 'b' ? `The new ${what}` : `The first ${what}`} did better`,
      why: `${short(a.topic, 40)}: ${fmt(va)} views with the first ${what}, ${fmt(vb)} with the new one, after about ${Math.round((da + db) / 2)} days. One test is a clue, not a rule: try that kind of ${what} again.`,
      action: { label: 'Start another video', href: startPost('video', a.topic) },
    } : {
      key: `test-${b.id}`, kind: 'wait', title: `No clear winner yet: ${name}`,
      why: `${fmt(va)} and ${fmt(vb)} views are close. Keep both kinds of ${what} and test again with the next video.`,
    });
  }
  return cards;
}

// Continue, adjust or pause videos: posts with a video against the rest.
function videoCard(posts) {
  const avg = (list) => Math.round(list.reduce((t, p) => t + p.results.views, 0) / list.length);
  const withViews = posts.filter((p) => p.results && has(p.results.views) && !p.testOf);
  const vids = withViews.filter((p) => p.video);
  const rest = withViews.filter((p) => !p.video);
  if (vids.length < MIN_GROUP || rest.length < MIN_GROUP) return null;
  const v = avg(vids);
  const o = avg(rest);
  const facts = `Videos: ${fmt(v)} views a post (${plural(vids.length, 'post')}). Other posts: ${fmt(o)} (${plural(rest.length, 'post')}).`;
  if (v >= o * CLEAR_WIN) return { key: 'video-keep', kind: 'keep', title: 'Keep making videos', why: facts, action: { label: 'Start a video', href: startPost('video', '') } };
  if (o >= v * CLEAR_WIN) {
    return vids.length >= MIN_GROUP * 2
      ? { key: 'video-pause', kind: 'fix', title: 'Pause videos for now', why: `${facts} Put the time into the posts that do better, and try videos again with a different hook later.`, action: PLAN }
      : { key: 'video-adjust', kind: 'fix', title: 'Change how your videos start', why: `${facts} Try a different hook on the next one before deciding.`, action: { label: 'Start a video', href: startPost('video', '') } };
  }
  return null;
}

function campaignsHeadline(d) {
  const when = d.range ? ` in ${d.range.label}` : '';
  if (!d.posts.length) return `No posts went out${when}.`;
  return `${plural(d.posts.length, 'post')} went out${when}. ${fmt(d.measured)} ${d.measured === 1 ? 'has' : 'have'} numbers.`;
}

const RULES = {
  numbers: [numbersCards, numbersHeadline],
  customers: [customersCards, customersHeadline],
  competitors: [competitorsCards, competitorsHeadline],
  campaigns: [campaignsCards, campaignsHeadline],
};

// The headline and cards for one tab's view (as the dashboards return it).
function nextSteps(tab, v) {
  const r = RULES[tab];
  if (!r || !v || v.error) return { headline: '', next: [] };
  return { headline: r[1](v), next: r[0](v) };
}

/* ---------- Overview: one thing first (15 Dec 2026) ----------
 * The cards of all three views as one list: the first to do, and at most two
 * more. A customer waiting comes before anything else, then posts without
 * numbers; the goal's own card keeps a place; "Check later" cards are not
 * something to do, so they only show (rest) when there is nothing else. */
function overviewSteps({ numbers = [], campaigns = [], customers = [] } = {}) {
  const seen = new Set();
  const all = [...customers, ...numbers, ...campaigns].filter((c) => c && !seen.has(c.key) && seen.add(c.key));
  const rank = (c) => (c.key === 'waiting' ? 0 : c.key === 'missing' ? 1 : 2 + ORDER[c.kind]);
  const todo = all.filter((c) => c.kind !== 'wait').sort((a, b) => rank(a) - rank(b));
  const first = todo[0] || null;
  const also = todo.slice(1, 3);
  const goal = todo.find((c) => c.goal);
  if (goal && goal !== first && !also.includes(goal)) also[also.length - 1] = goal;
  return { first, also, rest: first ? null : all.find((c) => c.kind === 'wait') || null };
}

module.exports = { nextSteps, overviewSteps, MIN_MEASURED, MIN_GROUP, CLEAR_WIN, TEST_MIN_DAYS, MATTERS };
