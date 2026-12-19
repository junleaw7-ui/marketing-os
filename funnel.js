// The business's main goal, where a customer found it, how far each
// customer got, and the funnel on Insights → Overview (13 Dec 2026, from a
// marketing review: "measure customers and sales, not only views").
//
// Stages follow Krayin CRM's default lead pipeline (github.com/krayin/
// laravel-crm, MIT: New, Follow up, Prospect, Negotiation, Won, Lost), cut
// to the five a small shop uses. "Where did they find us?" follows Krayin's
// lead sources, with the apps Malaysian customers use. The funnel's steps
// follow PostHog's funnels (ideas only): each step is counted from the
// business's own records, and a step with no records says "no numbers yet"
// (null), never 0. No model gives any number here.

const GOALS = {
  awareness: 'More people know us',
  enquiries: 'More enquiries',
  sales: 'More sales',
  repeat: 'Customers buy again',
};
const STAGES = {
  new: 'New',
  talking: 'Talking',
  bought: 'Bought',
  repeat: 'Bought again',
  lost: 'Lost',
};
const FOUND = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  tiktok: 'TikTok',
  whatsapp: 'WhatsApp',
  linkedin: 'LinkedIn',
  xiaohongshu: 'Xiaohongshu',
  shopee: 'Shopee',
  lazada: 'Lazada',
  website: 'Website',
  email: 'Email',
  'walk-in': 'Walked in',
  friend: 'A friend told them',
  other: 'Somewhere else',
};
const BOUGHT = ['bought', 'repeat'];
const FOLLOW_UP_DAYS = 3;
const DAY = 864e5;

// Where a message came from, as a FOUND key: the app it arrived on (13 Dec
// 2026: customers are made from the Inbox, as in Chatwoot and respond.io).
// '' when the channel says nothing (a phone call, Other).
function foundFromChannel(source = '', channel = '') {
  if (source === 'whatsapp') return 'whatsapp';
  if (source === 'gmail') return 'email';
  const c = String(channel || '').toLowerCase();
  if (/whatsapp|\bwa\b/.test(c)) return 'whatsapp';
  if (/instagram|\big\b/.test(c)) return 'instagram';
  if (/facebook|messenger|\bfb\b/.test(c)) return 'facebook';
  if (/tiktok/.test(c)) return 'tiktok';
  if (/linkedin/.test(c)) return 'linkedin';
  if (/xiaohongshu|xhs|rednote|小红书/.test(c)) return 'xiaohongshu';
  if (/shopee/.test(c)) return 'shopee';
  if (/lazada/.test(c)) return 'lazada';
  if (/website|web form|form|site/.test(c)) return 'website';
  if (/e-?mail|gmail/.test(c)) return 'email';
  if (/walk/.test(c)) return 'walk-in';
  return '';
}

const goalOf = (v) => (Object.prototype.hasOwnProperty.call(GOALS, v) ? v : '');
const stageOf = (v) => (Object.prototype.hasOwnProperty.call(STAGES, v) ? v : '');
const foundOf = (v) => (Object.prototype.hasOwnProperty.call(FOUND, v) ? v : '');
const has = (v) => v !== null && v !== undefined;
const sumOrNull = (list) => { const l = list.filter(has); return l.length ? l.reduce((a, b) => a + b, 0) : null; };

// The funnel for one range.
//   posts:    posts out in the range, with results ({ views, likes, comments, orders })
//   asked:    customer messages in the range ({ stage, found }); Inbox only
//   enquiries: recorded enquiries in the range (a count), or null if there is no table
//   marked:   true if any Inbox message was ever given a stage (so 0 bought is real)
//   money:    the owner's money sheets ({ label, now }) for the range
//   buyers:   customers with a purchase in the range (customers.js: sales
//             sheets, "paid" messages, added by hand), or null when the
//             business has no purchase recorded at all (19 Dec 2026)
function buildFunnel({ posts = [], asked = [], enquiries = null, marked = false, money = [], buyers = null }) {
  const views = sumOrNull(posts.map((p) => (p.results ? p.results.views : null)));
  const reacted = sumOrNull(posts.map((p) => (p.results && (has(p.results.likes) || has(p.results.comments)) ? (p.results.likes || 0) + (p.results.comments || 0) : null)));
  const askedCount = asked.length + (enquiries || 0);
  const boughtMsgs = asked.filter((m) => BOUGHT.includes(m.stage)).length;
  const orders = sumOrNull(posts.map((p) => (p.results ? p.results.orders : null)));
  // Customers who bought, when purchases are recorded; else messages marked
  // Bought and orders typed on posts, as before.
  const bought = has(buyers) ? buyers : marked || has(orders) ? boughtMsgs + (orders || 0) : null;
  const sheets = money.filter((s) => has(s.now));
  const rm = sheets.length ? sheets.reduce((a, s) => a + s.now, 0) : null;
  const steps = [
    { key: 'seen', label: 'Saw a post', value: views, from: views === null ? '' : 'views of posts' },
    { key: 'reacted', label: 'Liked or commented', value: reacted, from: reacted === null ? '' : 'likes and comments' },
    { key: 'asked', label: 'Asked you', value: askedCount, from: [asked.length ? 'messages' : '', enquiries ? 'recorded enquiries' : ''].filter(Boolean).join(' and ') },
    { key: 'bought', label: 'Bought', value: bought, from: bought === null ? '' : has(buyers) ? 'customers with a purchase in these days' : [marked ? 'messages marked Bought' : '', has(orders) ? 'orders typed on posts' : ''].filter(Boolean).join(' and ') },
    { key: 'rm', label: 'Sales (RM)', value: rm, money: true, from: sheets.map((s) => s.label).join(', ') },
  ];
  // Only one step-to-step share is about the same people: messages that
  // ended in a sale. Views and messages are not the same people, so no
  // share is given between them.
  const closed = marked && asked.length ? { bought: boughtMsgs, asked: asked.length } : null;
  // Where the customers who asked (and who bought) found the business.
  const byFound = Object.keys(FOUND).map((k) => ({
    key: k, name: FOUND[k],
    asked: asked.filter((m) => m.found === k).length,
    bought: asked.filter((m) => m.found === k && BOUGHT.includes(m.stage)).length,
  })).filter((x) => x.asked).sort((a, b) => b.bought - a.bought || b.asked - a.asked);
  return {
    steps, closed, byFound,
    foundMarked: asked.filter((m) => m.found).length,
    boughtMarked: asked.filter((m) => m.found && BOUGHT.includes(m.stage)).length,
    askedInbox: asked.length,
  };
}

// The customer list by stage (all time).
function stageCounts(contacts = []) {
  const out = Object.fromEntries(Object.keys(STAGES).map((k) => [k, 0]));
  for (const c of contacts) if (stageOf(c.stage)) out[c.stage] += 1;
  return out;
}

// People to follow up: a message or customer left at Talking for
// FOLLOW_UP_DAYS or more.
function followUps({ messages = [], contacts = [], now = Date.now() }) {
  const old = (x) => x.stage === 'talking' && now - (Date.parse(x.stageAt) || now) >= FOLLOW_UP_DAYS * DAY;
  return messages.filter(old).length + contacts.filter(old).length;
}

module.exports = { GOALS, STAGES, FOUND, BOUGHT, FOLLOW_UP_DAYS, goalOf, stageOf, foundOf, foundFromChannel, buildFunnel, stageCounts, followUps };
