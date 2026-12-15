// Ideas (15 Dec 2026, the owner's choice): one list of things worth making a
// post or an Ad film about, under Posts → Ideas. An idea lands here when the
// owner clicks:
// - Use it / Make from this on a trend card (Insights → Trends),
// - Use this idea on a point a competitor check found,
// - Make our version on a saved competitor ad (ad-library.js), which keeps
//   only the ad's structure,
// and by itself (shown until the owner acts on it or clicks Not now):
// - a message topic customers wrote about at least CUSTOMER_MIN times in the
//   last 30 days (counted by the server from the Inbox topics, as on
//   Insights → Customer topics),
// - a trend the newest trend search marked "Use it",
// - a saved competitor ad the owner marked Winner.
//
// Each idea shows where it came from and a suggested kind of video (Product
// hero, Model shoot or Mini story), already picked and changeable. Make from
// this asks how to make it (Do it for me / Let me choose / Change the idea
// first); Not now hides it. Plan my week reads the open ideas first.
//
// Ideas are kept per business: memory/ideas.json (AP Hair) or
// clients/<name>/ideas.json. They hold no personal data.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { writeSafe } = require('./safe-write');

const SOURCES = { trend: 'Trend', competitor: 'Competitor', ad: 'Competitor ad', customers: 'Customers', own: 'Your idea' };
const KINDS = { hero: 'Product hero', model: 'Model shoot', story: 'Mini story' };
const STATUS = ['new', 'notnow', 'used'];
const CUSTOMER_MIN = 3;
const MAX_IDEAS = 80;

const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const squash = (s) => String(s || '').toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// The kind of video an idea suits, by fixed word rules (the owner can change
// it): a moment or routine is a Mini story, someone wearing or styling it is
// a Model shoot, the rest a Product hero.
function suggestKind(text) {
  const t = squash(text);
  if (/\b(routine|morning|night|before|after|problem|moment|day in|everyday|story|drama|episode|funny|when you|struggle|rush|commute|wake|caught|surprise)\b/.test(t)) return 'story';
  if (/\b(model|wear|wearing|style|styling|outfit|look|fashion|hairstyle|salon|person|people|couple|match|matching|influencer|ugc|try on)\b/.test(t)) return 'model';
  return 'hero';
}

function createIdeas({ root, clientsDir, now = () => Date.now() }) {
  const fileFor = (business) => (business ? path.join(clientsDir, business, 'ideas.json') : path.join(root, 'memory', 'ideas.json'));
  function read(business) {
    try { const d = JSON.parse(fs.readFileSync(fileFor(business), 'utf8')); return { ideas: Array.isArray(d.ideas) ? d.ideas : [], hidden: Array.isArray(d.hidden) ? d.hidden : [] }; } catch (e) { return { ideas: [], hidden: [] }; }
  }
  function write(business, d) {
    fs.mkdirSync(path.dirname(fileFor(business)), { recursive: true });
    writeSafe(fileFor(business), JSON.stringify({ ideas: d.ideas.slice(-MAX_IDEAS), hidden: d.hidden.slice(-200) }, null, 2));
  }
  const view = (i) => ({ ...i, fromLabel: SOURCES[i.from] || 'Idea', kindLabel: KINDS[i.kind] || KINDS.hero });

  // Customer ideas, made from the topic counts each time the list is read.
  const customerId = (name) => `c${crypto.createHash('sha1').update(squash(name)).digest('hex').slice(0, 11)}`;
  function fromCustomers(topics = []) {
    return topics.filter((t) => t && t.name && Number(t.now) >= CUSTOMER_MIN)
      .sort((a, b) => b.now - a.now).slice(0, 3)
      .map((t) => ({
        id: customerId(t.name), from: 'customers', ref: clean(t.name, 60),
        title: `What customers keep asking about: ${clean(t.name, 60)}`,
        angle: `Customers wrote about "${clean(t.name, 60)}" ${t.now} times in the last 30 days. Answer it in a short video.`,
        kind: suggestKind(t.name), link: '', status: 'new', at: '',
      }));
  }

  // "Use it" trends of the newest trend search, and ads the owner marked
  // Winner that have an idea for our own version.
  const derivedId = (from, key) => `${from[0]}${crypto.createHash('sha1').update(squash(key)).digest('hex').slice(0, 11)}`;
  function fromTrends(trends = []) {
    return trends.filter((t) => t && t.name && t.verdict === 'Use it').slice(0, 4).map((t) => ({
      id: derivedId('trend', t.name), from: 'trend', ref: clean(t.name, 80),
      title: clean(t.postIdea || t.how || t.name, 200), angle: clean(`${t.what || ''} ${t.how ? `How to join in: ${t.how}` : ''}`, 600),
      kind: suggestKind(`${t.name} ${t.postIdea || ''} ${t.how || ''}`), link: ((t.sources || [])[0] || {}).url || '', status: 'new', at: '',
    }));
  }
  function fromAds(ads = []) {
    return ads.filter((a) => a && a.verdict === 'winner' && a.breakdown && a.breakdown.ourVersion).slice(0, 4).map((a) => ({
      id: derivedId('ad', a.id), from: 'ad', ref: a.id, title: clean(a.breakdown.ourVersion, 200),
      angle: clean(`Keep only the structure: ${a.breakdown.opening} The product: ${a.breakdown.productMoment}`, 600),
      kind: a.breakdown.kind || 'story', link: a.link || '', status: 'new', at: '',
    }));
  }
  const derived = (ctx = {}) => [...fromCustomers(ctx.topics), ...fromTrends(ctx.trends), ...fromAds(ctx.ads)];

  // Open ideas first (newest first), then the rest. ctx: topics (Customer
  // topics of the last 30 days, [{ name, now }]), trends (newest search),
  // ads (the ad library).
  function list(business, ctx = {}) {
    const d = read(business);
    const have = new Set(d.ideas.map((i) => i.id));
    const haveRef = new Set(d.ideas.map((i) => `${i.from}|${i.ref}`));
    const made = derived(ctx).filter((i) => !have.has(i.id) && !haveRef.has(`${i.from}|${i.ref}`) && !d.hidden.includes(i.id));
    const order = { new: 0, used: 1, notnow: 2 };
    return [...made, ...d.ideas]
      .sort((a, b) => (order[a.status] - order[b.status]) || String(b.at).localeCompare(String(a.at)))
      .map(view);
  }

  // A new idea; the same source twice gives back the one already there.
  function add(business, { from, ref = '', title, angle = '', kind = '', link = '' } = {}) {
    if (!SOURCES[from]) return { error: 'Say where the idea comes from.' };
    const t = clean(title, 200);
    if (!t) return { error: 'The idea needs a few words.' };
    const d = read(business);
    const r = clean(ref, 120);
    const same = d.ideas.find((i) => (r && i.from === from && i.ref === r) || squash(i.title) === squash(t));
    if (same) {
      if (same.status === 'notnow') { same.status = 'new'; write(business, d); }
      return { idea: view(same), existed: true };
    }
    const idea = {
      id: from === 'customers' && r ? customerId(r) : crypto.randomBytes(6).toString('hex'),
      from, ref: r, title: t, angle: clean(angle, 600), kind: KINDS[kind] ? kind : suggestKind(`${t} ${angle}`),
      link: /^https?:\/\//i.test(String(link || '')) ? clean(link, 400) : '', status: 'new', at: new Date(now()).toISOString(),
    };
    d.ideas.push(idea);
    write(business, d);
    return { idea: view(idea) };
  }

  // A derived idea is only stored once something is done with it.
  function ensure(business, id, ctx = {}) {
    const d = read(business);
    const had = d.ideas.find((i) => i.id === id);
    if (had) return had;
    const c = derived(ctx).find((i) => i.id === id);
    if (!c) return null;
    d.ideas.push({ ...c, at: new Date(now()).toISOString() });
    write(business, d);
    return c;
  }

  function setStatus(business, id, status, { postId = '', kind = '', ...ctx } = {}) {
    if (!STATUS.includes(status)) return { error: 'Unknown status.' };
    if (!ensure(business, id, ctx)) return { error: 'That idea is not on the list.' };
    const d = read(business);
    const i = d.ideas.find((x) => x.id === id);
    i.status = status;
    if (status === 'used') { i.usedAt = new Date(now()).toISOString(); if (postId) i.postId = clean(postId, 20); }
    if (KINDS[kind]) i.kind = kind;
    if (status === 'notnow' && !d.hidden.includes(id)) d.hidden.push(id);
    write(business, d);
    return { idea: view(i) };
  }

  function get(business, id, ctx = {}) {
    const i = ensure(business, id, ctx);
    return i ? view(i) : null;
  }

  // For Plan my week: the open ideas, one line each.
  function forPlan(business, ctx = {}) {
    const open = list(business, ctx).filter((i) => i.status === 'new').slice(0, 6);
    if (!open.length) return '';
    return `Ideas the owner saved (plan these first, as video posts where they suit one): ${open.map((i) => `"${i.title}" (${i.fromLabel}, ${i.kindLabel}${i.angle ? `: ${clean(i.angle, 160)}` : ''})`).join('; ')}.`;
  }

  return { list, add, setStatus, get, forPlan };
}

module.exports = { createIdeas, suggestKind, SOURCES, KINDS, CUSTOMER_MIN };
