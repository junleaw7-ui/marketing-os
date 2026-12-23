// Insights: dashboards, competitors and trends, the competitor ad library and Chrome add-on, Ask AI, Ideas and Fits your business?: routes moved out of server.js on 20 Dec 2026, one file per
// area (an express.Router mounted where they were, so their order is the same).
// Shared state comes in `d`, read when a request arrives.
const express = require('express');
const ASK_AI = require('../ask-ai');
const { addFactsToBrand } = require('../business-read');
const FIT = require('../fit-check');
const { KINDS: IDEAS_KINDS } = require('../ideas');
const LIBIMPORT = require('../library-import');
const SCOUT = require('../scout');
const VIDEO_IDEAS = require('../video-ideas');
const { festiveLine } = require('../festive');
const fs = require('fs');
const { nextSteps } = require('../nextsteps');
const { overviewSteps } = require('../nextsteps');
const { weeklySummary } = require('../weekly');
const path = require('path');
const { readLink: readAdLink } = require('../ad-library');

module.exports = function insightsRoutes(d) {
  const router = express.Router();

  // Messages are tagged once, in the background, after the topic list is
  // saved; one run per business at a time.
  const TAGGING = new Set();
  function tagInBackground(business) {
    if (TAGGING.has(business)) return;
    TAGGING.add(business);
    d.DASH.tagMessages(business, (p) => d.askClaude(p, 'topic-tags', business), { limit: 200 })
      .then((r) => d.logLine('invocations.log', `${new Date().toISOString()} topic-tags ${business || 'marketing-os'} tagged=${r.tagged || 0} left=${r.left || 0}`))
      .catch((err) => d.logLine('errors.log', `[${new Date().toISOString()}] [topic-tags] ${err.message}`))
      .finally(() => TAGGING.delete(business));
  }

  // Each tab also gets its headline and "What to do next" cards (nextsteps.js):
  // fixed rules over the numbers counted here, no model.
  const withNext = (tab, v) => (v && !v.error ? { ...v, ...nextSteps(tab, v) } : v);
  const qs = (v, max = 60) => (typeof v === 'string' ? v.slice(0, max) : '');
  router.get('/dash/customers', d.mediaRoute((b, body, req) => withNext('customers', { ...d.DASH.customers(b, d.rangeQuery(req.query), { topic: qs(req.query.topic), channel: qs(req.query.channel) }), tagging: TAGGING.has(b) }), { write: false }));
  router.get('/dash/numbers', d.mediaRoute(async (b, body, req) => withNext('numbers', await d.DASH.numbers(b, d.rangeQuery(req.query), { platform: qs(req.query.platform), campaign: qs(req.query.campaign) })), { write: false }));
  // Insights → Overview in one read: its three views and the one thing to do
  // first. A platform narrows only the Posts view (/dash/numbers).
  router.get('/dash/overview', d.mediaRoute(async (b, body, req) => {
    const q = d.rangeQuery(req.query);
    const numbers = withNext('numbers', await d.DASH.numbers(b, q));
    if (numbers.error) return numbers;
    const customers = withNext('customers', { ...d.DASH.customers(b, q), tagging: TAGGING.has(b) });
    const st = d.SCHEDULER.status(b);
    const campaigns = withNext('campaigns', d.campaignsView(b, req.query, d.metaInsightsCached(b), Boolean(st.enabled && st.allowed)));
    if (campaigns.error) return campaigns;
    return { numbers, customers, campaigns, steps: overviewSteps({ numbers: numbers.next, customers: customers.next, campaigns: campaigns.next }) };
  }, { write: false }));
  // Last week in one look, for Home (weekly.js): counted, no model.
  router.get('/weekly', d.mediaRoute((b) => weeklySummary(d.DASH, b), { write: false }));
  router.get('/dash/competitors', d.mediaRoute(async (b, body, req) => {
    const v = d.DASH.competitors(b, d.rangeQuery(req.query));
    if (v.error) return v;
    const own = await d.DASH.postsOut(b, d.rangeQuery(req.query));
    return withNext('competitors', { ...v, ownPosts: own.error ? null : own, checks: d.SCOUT_STORE.latest(b) });
  }, { write: false }));

  router.get('/dash/topics', d.mediaRoute((b) => ({ ...d.DASH.topicsOf(b), tags: undefined, untagged: d.DASH.untagged(b).length, tagging: TAGGING.has(b) }), { write: false }));
  router.post('/dash/topics/draft', d.mediaRoute((b) => {
    const profile = d.resolveProfilePaths(b);
    let brand = '';
    try { brand = profile ? fs.readFileSync(profile.brandMdPath, 'utf8') : ''; } catch { /* draft without it */ }
    return d.DASH.draftTopics(b, (p) => d.askClaude(p, 'topic-list', b), { brand, library: d.LIBRARY.promptBlock(b) });
  }));
  router.put('/dash/topics', d.mediaRoute((b, body) => {
    const out = d.DASH.saveTopics(b, body.topics);
    if (out.error) return out;
    d.logLine('invocations.log', `${new Date().toISOString()} topic-list-saved ${b || 'marketing-os'} ${out.topics.length}`);
    if (d.DASH.untagged(b).length) tagInBackground(b);
    return { ...out, tags: undefined, tagging: TAGGING.has(b) };
  }));
  router.post('/dash/topics/tag', d.mediaRoute((b) => {
    if (!d.DASH.topicsOf(b).topics.length) return { error: 'Save your topic list first.' };
    tagInBackground(b);
    return { tagging: true };
  }));
  router.post('/dash/tag', d.mediaRoute((b, body) => d.DASH.setTag(b, body.key, body.topic)));

  router.get('/dash/numbers/choices', d.mediaRoute((b) => d.DASH.sheetChoices(b, d.FILES), { write: false }));
  router.get('/dash/numbers/columns', d.mediaRoute((b, body, req) => d.DASH.sourceColumns(b, { app: req.query.app, table: req.query.table }), { write: false }));
  router.post('/dash/numbers/sources', d.mediaRoute((b, body) => d.DASH.addSource(b, body)));
  router.post('/dash/numbers/sources/:id/buyers', d.mediaRoute((b, body, req) => d.DASH.updateBuyers(b, req.params.id, body)));
  router.post('/dash/numbers/sources/:id/delete', d.mediaRoute((b, body, req) => d.DASH.removeSource(b, req.params.id)));

  router.post('/dash/competitors', d.mediaRoute((b, body) => {
    const r = d.DASH.addCompetitor(b, body);
    if (r.competitor) d.COMPETITOR_POSTS.refresh(b, r.competitor).catch((err) => d.logLine('errors.log', `[${new Date().toISOString()}] [competitor posts] ${err.message}`));
    return r;
  }));
  router.post('/dash/competitors/:id/delete', d.mediaRoute((b, body, req) => { const r = d.DASH.removeCompetitor(b, req.params.id); if (!r.error) { d.SCOUT_STORE.dropScans(b, req.params.id); d.COMPETITOR_POSTS.drop(b, req.params.id); } return r; }));
  router.post('/dash/competitor-notes', d.mediaRoute((b, body) => d.DASH.addNote(b, body)));
  router.post('/dash/competitor-notes/:id/delete', d.mediaRoute((b, body, req) => d.DASH.removeNote(b, req.params.id)));
  const PREVIEWS = require('../link-preview').createPreviews({ load: d.SCOUT_STORE.load, save: d.SCOUT_STORE.save, fetchPage: (u) => LIBIMPORT.fetchPage(u) });
  const SCOUT_JOBS = new Map(); // `${business}|${what}` -> { step, startedAt }
  const scoutKey = (b, what) => `${b || ''}|${what}`;
  const todayIso = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' });

  // A model run that may only search the web. Returns the reply and every
  // link the search results really contained.
  function askClaudeWeb(prompt, tag, business, { timeoutMs = 300000 } = {}) {
    const startedAt = Date.now();
    const run = {
      args: ['--strict-mcp-config', '--mcp-config', JSON.stringify({ mcpServers: {} }), '--allowedTools', 'WebSearch',
        '--disallowedTools', 'WebFetch', 'Bash', 'PowerShell', 'Read', 'Write', 'Edit', 'Glob', 'Grep', 'Task', 'NotebookEdit',
        '--output-format', 'stream-json', '--verbose'],
      env: process.env, names: { 'builtin:WebSearch': 'Web search' }, timeoutMs,
    };
    return new Promise((resolve, reject) => {
      d.runClaude(prompt, run, (err, text, stderr, calls, live, outputs) => {
        const searches = (calls || []).filter((c) => c.tool === 'WebSearch').length;
        d.logLine('timing.log', `${new Date().toISOString()} ${tag} ${Date.now() - startedAt}ms`);
        d.logLine('invocations.log', `${new Date().toISOString()} ${tag} ${business || 'marketing-os'} searches=${searches}${err ? ' FAIL' : ''}`);
        if (err) {
          d.logLine('errors.log', `[${new Date().toISOString()}] [${tag}] ${err.message}`);
          return reject(new Error('The search could not finish just now. Please try again.'));
        }
        resolve({ text: String(text || ''), links: SCOUT.linksFromOutputs((outputs || []).filter((o) => o.tool === 'WebSearch')), searches });
      });
    });
  }

  async function checkCompetitor(b, id, step) {
    const c = d.DASH.competitor(b, id);
    if (!c) throw new Error('That competitor is not here.');
    const scan = { name: c.name, ig: null, igError: '', site: '', siteError: '', pages: 0 };
    let ig = null;
    if (c.instagram) {
      step('Reading their Instagram');
      const r = await d.readInstagram(b, c.instagram);
      if (r.error) scan.igError = r.error; else ({ ig } = r);
      d.COMPETITOR_POSTS.refresh(b, c).catch(() => {});
      scan.ig = ig;
    }
    let pages = [];
    if (c.website) {
      step('Reading their website');
      try { pages = await LIBIMPORT.readSite(c.website); } catch (err) { scan.siteError = err.message || 'Could not read the website.'; }
      let left = SCOUT.MAX_SITE_TEXT;
      pages = pages.map((p) => { const t = p.text.slice(0, Math.max(0, left)); left -= t.length; return { url: p.url, text: t }; }).filter((p) => p.text);
      scan.site = c.website;
      scan.pages = pages.length;
    }
    step(c.facebook ? 'Searching Facebook and the web' : 'Searching the web');
    const label = (d.resolveProfilePaths(b) || {}).label || 'the business';
    const skill = d.SKILL_INDEX['competitor-analysis'] ? d.skillForPrompt(d.SKILL_INDEX['competitor-analysis'].path) : '';
    const out = await askClaudeWeb(SCOUT.checkPrompt({ skill, business: label, brand: d.brandOf(b), name: c.name, links: c, ig, pages, today: todayIso() }), 'competitor-check', b);
    step('Putting it together');
    const found = SCOUT.parseCheck(out.text, { pages, ig, searchLinks: out.links });
    const saved = d.SCOUT_STORE.addScan(b, id, { ...scan, ...found, searches: out.searches });
    // Previews of what it found, read now as part of the owner's Check.
    PREVIEWS.fill(b, (saved.seen || []).map((x) => x.url)).catch(() => {});
    return saved;
  }

  async function findTrends(b, step) {
    step('Searching TikTok, Instagram, Facebook and the web');
    const label = (d.resolveProfilePaths(b) || {}).label || 'the business';
    const skill = d.SKILL_INDEX['trend-monitoring'] ? d.skillForPrompt(d.SKILL_INDEX['trend-monitoring'].path) : '';
    const products = d.LIBRARY.get(b).products.map((p) => p.name);
    const kind = d.readBusinessType(b).type;
    const out = await askClaudeWeb(SCOUT.findPrompt({ skill, business: label, brand: d.brandOf(b), products, festive: festiveLine(new Date()), today: todayIso(), kind }), 'trend-find', b, { timeoutMs: 420000 });
    step('Judging each trend for you');
    const found = SCOUT.parseTrends(out.text, out.links);
    const saved = d.SCOUT_STORE.addRun(b, { trends: found.trends, dropped: found.dropped, searches: out.searches });
    // Previews of where each trend was seen, read now as part of Find trends.
    PREVIEWS.fill(b, (saved.trends || []).flatMap((t) => (t.sources || []).map((x) => x.url)), { max: 24 }).catch(() => {});
    return saved;
  }

  // One job per business and thing at a time; the page asks how it is going.
  function startScoutJob(key, tag, fn) {
    if (SCOUT_JOBS.has(key)) return { error: 'Already working on it. This takes a minute or two.' };
    const job = { step: 'Starting', startedAt: Date.now(), error: '' };
    SCOUT_JOBS.set(key, job);
    fn((s) => { job.step = s; })
      .catch((err) => { d.logLine('errors.log', `[${new Date().toISOString()}] [${tag}] ${err.message}`); SCOUT_FAILED.set(key, { error: err.message, at: Date.now() }); })
      .finally(() => SCOUT_JOBS.delete(key));
    return { started: true };
  }
  const SCOUT_FAILED = new Map();
  const jobView = (key) => {
    const j = SCOUT_JOBS.get(key);
    if (j) return { running: true, step: j.step, seconds: Math.round((Date.now() - j.startedAt) / 1000) };
    const f = SCOUT_FAILED.get(key);
    return f && Date.now() - f.at < 10 * 60 * 1000 ? { running: false, error: f.error } : { running: false };
  };

  router.post('/dash/competitors/:id/edit', d.mediaRoute((b, body, req) => {
    const r = d.DASH.editCompetitor(b, req.params.id, body);
    if (r.competitor && d.COMPETITOR_POSTS.due(b, [r.competitor]).length) d.COMPETITOR_POSTS.refresh(b, r.competitor).catch((err) => d.logLine('errors.log', `[${new Date().toISOString()}] [competitor posts] ${err.message}`));
    return r;
  }));
  // Their Instagram posts: read once a day by the server's clock, and again on
  // a person's click. Pictures are served from this computer.
  router.get('/competitor-posts', d.mediaRoute((b) => ({ ...d.COMPETITOR_POSTS.list(b, d.DASH.competitorsData(b).competitors), ready: Boolean((d.igReader(b) || {}).igUserId) }), { write: false }));
  router.get('/competitor-posts/picture/:key', (req, res) => {
    const business = d.mediaBusiness(req.query.client);
    const f = business === null ? null : d.COMPETITOR_POSTS.pictureOf(business, req.params.key);
    if (!f) return res.status(404).end();
    res.set('X-Content-Type-Options', 'nosniff').set('Cache-Control', 'private, max-age=86400');
    res.type(f.mime).sendFile(f.path);
  });
  // See why it works, on an Instagram post: its picture joins the saved ads and is read.
  router.post('/competitor-posts/:key/save', d.mediaRoute((b, body, req) => {
    const p = d.COMPETITOR_POSTS.get(b, d.DASH.competitorsData(b).competitors, req.params.key);
    if (!p) return { error: 'That post is not here any more.' };
    const had = d.AD_LIBRARY.list(b).find((a) => a.link === p.url);
    if (had) return { ad: had };
    const pic = d.COMPETITOR_POSTS.pictureOf(b, p.key);
    if (!pic) return { error: 'This post has no picture to read.' };
    const out = d.AD_LIBRARY.add(b, { competitorId: p.competitorId, competitorName: p.competitorName, link: p.url, words: p.caption, source: 'instagram', images: [{ base64: fs.readFileSync(pic.path).toString('base64') }] });
    if (out.ad) d.AD_LIBRARY.watchSoon(b, out.ad.id);
    return out;
  }));
  router.post('/scout/competitors/:id/check', d.mediaRoute((b, body, req) => {
    if (!d.DASH.competitor(b, req.params.id)) return { error: 'That competitor is not here.' };
    const key = scoutKey(b, `comp:${req.params.id}`);
    SCOUT_FAILED.delete(key);
    return startScoutJob(key, 'competitor-check', (step) => checkCompetitor(b, req.params.id, step));
  }));
  router.get('/scout/competitors', d.mediaRoute((b) => {
    const list = d.DASH.competitorsData(b).competitors;
    return {
      checks: d.SCOUT_STORE.latest(b),
      jobs: Object.fromEntries(list.map((c) => [c.id, jobView(scoutKey(b, `comp:${c.id}`))])),
      instagramReady: Boolean((d.igReader(b) || {}).igUserId),
    };
  }, { write: false }));
  router.get('/scout/competitors/:id/history', d.mediaRoute((b, body, req) => ({ checks: d.SCOUT_STORE.scansFor(b, req.params.id) }), { write: false }));
  // Who competes with us, or the pages of one named competitor: suggestions
  // only, each with links seen in the search results. The owner ticks.
  router.post('/scout/competitors/suggest', d.mediaRoute(async (b, body) => {
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 60) : '';
    const label = (d.resolveProfilePaths(b) || {}).label || 'the business';
    const out = await askClaudeWeb(SCOUT.suggestPrompt({ business: label, brand: d.brandOf(b), name, today: todayIso() }), 'competitor-suggest', b, { timeoutMs: d.READ_TIMEOUT_MS });
    const have = new Set(d.DASH.competitorsData(b).competitors.map((c) => c.name.toLowerCase()));
    return { suggestions: SCOUT.parseSuggest(out.text, out.links).filter((s) => name || !have.has(s.name.toLowerCase())) };
  }));
  // Link previews (link-preview.js): the kept ones, and on the owner's click
  // the ones not read yet. Public addresses only; nothing goes to a model.
  router.get('/scout/previews', d.mediaRoute((b) => ({ previews: PREVIEWS.all(b) }), { write: false }));
  router.post('/scout/previews', d.mediaRoute(async (b, body) => {
    if (d.PREVIEW) return { error: 'This is a look-only copy.' };
    const urls = Array.isArray(body.urls) ? body.urls.filter((u) => typeof u === 'string').slice(0, 40) : [];
    return PREVIEWS.fill(b, urls);
  }));

  router.post('/scout/trends/find', d.mediaRoute((b) => {
    const key = scoutKey(b, 'trends');
    SCOUT_FAILED.delete(key);
    return startScoutJob(key, 'trend-find', (step) => findTrends(b, step));
  }));
  router.get('/scout/trends', d.mediaRoute((b) => ({ runs: d.SCOUT_STORE.runs(b), job: jobView(scoutKey(b, 'trends')) }), { write: false }));

  // Video topics (video-ideas.js): 3 topics with hooks for one product, from
  // the brand and what is already saved (trend finds, competitor checks).
  // Nothing is searched here; GET tells the page how old the saved finds are.
  router.get('/video-ideas/data', d.mediaRoute((b) => ({ data: VIDEO_IDEAS.savedFinds(d.SCOUT_STORE, b).data }), { write: false }));
  router.post('/video-ideas', d.mediaRoute((b, body) => {
    const product = typeof body.product === 'string' ? body.product.trim().slice(0, 120) : '';
    if (!product) return { error: 'Pick a product or type what the video is about first.' };
    const about = typeof body.about === 'string' ? body.about.slice(0, 300) : '';
    const finds = VIDEO_IDEAS.savedFinds(d.SCOUT_STORE, b);
    d.RUNS.step('Reading your brand, trends and competitors');
    const ask = VIDEO_IDEAS.buildIdeasAsk({ product, about, brand: d.brandOf(b), finds, today: todayIso() });
    const startedAt = Date.now();
    return new Promise((resolve) => {
      d.runClaude(ask, { timeoutMs: d.MEDIA_PROMPT_MS }, (err, stdout) => {
        const topics = err ? [] : VIDEO_IDEAS.readIdeas(stdout, finds);
        const at = new Date().toISOString();
        d.logLine('timing.log', `${at} video-ideas ${Date.now() - startedAt}ms`);
        d.logLine('invocations.log', `${at} video-ideas ${b || 'marketing-os'} ${topics.length ? 'SUCCESS' : 'FAIL'}`);
        resolve(topics.length ? { topics: topics.map((t) => ({ ...t, hooks: t.hooks.map((h) => ({ ...h, brief: VIDEO_IDEAS.briefFor({ title: t.title, why: t.why, hook: h.line }) })) })), data: finds.data } : { error: 'No topics could be suggested this time. Try again, or type your own topic.' });
      });
    });
  }));

  /* ---------- Ask AI (ask-ai.js): a chat beside every page ----------
   * The answer uses only numbers the server counted (askFacts) and the brand
   * profile; a number not in them is taken out. Its buttons only open a page
   * or start a post. No tools: nothing is posted, sent or spent from here. */
  async function askFacts(b) {
    let posts = [];
    let money = [];
    let followers = null;
    let goal = '';
    try {
      const n = await d.DASH.numbers(b, { period: 'last_90', compare: 'none' });
      if (!n.error) {
        posts = (n.table || []).map((p) => ({ day: p.day, platform: p.platform, kind: p.format, topic: p.topic, results: { views: p.views, sent: p.sent, likes: p.likes, comments: p.comments } }));
        money = ((n.funnel && n.funnel.money) || []).filter((m) => typeof m.now === 'number');
        goal = n.goal || '';
      }
    } catch (err) { /* no posts */ }
    const aud = d.metaAudience(b);
    const lastDay = Object.keys(aud).sort().pop();
    if (lastDay) {
      const r = aud[lastDay] || {};
      const f = Object.fromEntries(['facebook', 'instagram'].filter((k) => typeof r[k] === 'number').map((k) => [k, r[k]]));
      if (Object.keys(f).length) followers = f;
    }
    let topics = [];
    let messages = {};
    try {
      const c = d.DASH.customers(b, { period: 'last_30', compare: 'none' });
      topics = (c.byTopic || []).filter((t) => t.now > 0).map((t) => ({ name: t.name, count: t.now }));
      messages = { total: c.kpis.messages.now, waiting: c.kpis.waiting };
    } catch (err) { /* no messages */ }
    let learn = [];
    try { const l = d.learnView(b); learn = [...l.facts, ...l.all].map((f) => f.text); } catch (err) { /* none */ }
    return ASK_AI.factsBlock({
      posts, topics, messages, followers, goal, learn, days: 90,
      sales: money.length ? money.map((m) => `${m.label} RM${Number(m.now).toLocaleString('en-MY')}`).join(', ') : null,
      library: d.LIBRARY.promptBlock(b),
    });
  }
  router.post('/ask-ai', d.mediaRoute(async (b, body) => {
    const question = typeof body.question === 'string' ? body.question.trim().slice(0, 1000) : '';
    if (!question) return { error: 'Type a question first.' };
    const history = (Array.isArray(body.history) ? body.history : []).slice(-6)
      .map((h) => ({ who: h && h.who === 'ai' ? 'ai' : 'owner', text: String((h && h.text) || '').slice(0, 600) }));
    d.RUNS.step('Reading your numbers');
    const facts = await askFacts(b);
    // A screenshot or file added with + (files.js ids, this business only).
    const attached = Array.isArray(body.files) && body.files.length ? d.FILES.forRun(b, body.files).block : '';
    if (attached) d.RUNS.step('Reading what you added');
    const ask = ASK_AI.buildPrompt({ question, page: String(body.page || '').slice(0, 60), history, facts, brand: d.brandOf(b), business: d.businessLabel(b), today: todayIso(), attached });
    d.RUNS.step('Thinking');
    const startedAt = Date.now();
    return new Promise((resolve) => {
      d.runClaude(ask, { timeoutMs: d.MEDIA_PROMPT_MS }, (err, stdout) => {
        const out = err ? null : ASK_AI.parseAnswer(stdout, { facts, question });
        const at = new Date().toISOString();
        d.logLine('timing.log', `${at} ask-ai ${Date.now() - startedAt}ms`);
        d.logLine('invocations.log', `${at} ask-ai ${b || 'marketing-os'} ${out ? 'SUCCESS' : 'FAIL'}`);
        resolve(out || { error: 'No answer came back this time. Try again in a moment.' });
      });
    });
  }));
  // Keep in my brand profile (23 Dec 2026): the one line an answer offered,
  // on the person's press, under "Notes from the owner". It is checked by the
  // same fixed rules again against the owner's own words, and saved as a new
  // brand profile version like any other save.
  router.post('/ask-ai/keep', (req, res) => {
    const { clientName, line, question } = req.body || {};
    const paths = d.resolveProfilePaths(clientName || '');
    if (!paths) return res.status(400).json({ error: 'Unknown business.' });
    const said = String(question || '').slice(0, 1000);
    const keep = ASK_AI.keepLine(line, said);
    if (!keep) return res.status(400).json({ error: 'This line could not be kept. Change it on Brand profile instead.' });
    const current = fs.readFileSync(paths.brandMdPath, 'utf8');
    const next = addFactsToBrand(current, [keep], ASK_AI.KEEP_HEADING).trim();
    if (next === current.replace(/\r\n/g, '\n').trim()) return res.json({ ok: true, already: true });
    const out = d.BRAND_VERSIONS.propose(clientName || '', { text: next, by: d.who(req) });
    if (out.error) return res.status(400).json(out);
    const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    fs.appendFileSync(paths.memoryPath, `\n## ${timestamp} — brand-profile (Ask AI)\nKept in BRAND.md under "${ASK_AI.KEEP_HEADING}" (version ${out.version.version}): ${keep}\n`);
    d.logLine('invocations.log', `${new Date().toISOString()} ask-ai-keep ${clientName || 'root'} SUCCESS`);
    res.json({ ok: true, version: out.version.version });
  });
  // The business whose Competitors page was opened last: where the Chrome
  // button saves, unless a business is picked in the add-on.
  let chromeBusiness = '';
  router.get('/ad-library', d.mediaRoute((b, body, req) => (chromeBusiness = b, {
    ads: d.AD_LIBRARY.list(b).filter((a) => !req.query.competitor || a.competitorId === String(req.query.competitor)),
    hooks: d.AD_LIBRARY.hooks(b, { verdict: String(req.query.verdict || '') }),
  }), { write: false }));
  router.get('/ad-library/file/:id', (req, res) => {
    const business = d.mediaBusiness(req.query.client);
    const f = business === null ? null : d.AD_LIBRARY.fileOf(business, req.params.id, req.query.n);
    if (!f) return res.status(404).end();
    res.set('X-Content-Type-Options', 'nosniff');
    res.type(f.mime).sendFile(f.path);
  });
  // What a saved ad needs to be read: a picture, a recording or a YouTube link.
  // A shop's own page gives its picture; Facebook, Instagram and TikTok don't
  // let a program open a post, so the page says what to paste instead and
  // nothing empty is saved.
  async function pictureForLink(link) {
    const l = readAdLink(link);
    if (l.error || !l.url || l.watchable) return { ...l };
    const ask = { error: l.where === 'Web' ? 'That page has no picture to read. Try the link of one product or one ad.' : `${l.where} does not let us open a single post or ad. Paste the link of their page or website instead, and we search it.` };
    if (l.where !== 'Web') return ask;
    try {
      const page = await LIBIMPORT.fetchPage(l.url);
      const src = LIBIMPORT.mainImage(page.html, page.url);
      if (!src) return ask;
      return { images: [{ base64: (await LIBIMPORT.fetchImage(src)).toString('base64') }] };
    } catch (err) { return ask; }
  }
  router.post('/ad-library/add', d.mediaRoute(async (b, body) => {
    const c = body.competitorId ? d.DASH.competitor(b, String(body.competitorId)) : null;
    const empty = !body.video && !(Array.isArray(body.images) && body.images.length);
    const found = empty ? await pictureForLink(body.link) : {};
    if (found.error) return found;
    const out = d.AD_LIBRARY.add(b, {
      competitorId: c ? c.id : '', competitorName: c ? c.name : String(body.competitorName || ''), link: body.link, note: body.note, source: body.source,
      video: body.video, images: found.images || body.images,
    });
    if (out.ad) d.AD_LIBRARY.watchSoon(b, out.ad.id, { box: body.box });
    return out;
  }));
  router.post('/ad-library/:id/attach', d.mediaRoute((b, body, req) => {
    const out = d.AD_LIBRARY.attach(b, req.params.id, body);
    if (out.ad) d.AD_LIBRARY.watchSoon(b, out.ad.id, { box: body.box });
    return out;
  }));
  router.post('/ad-library/:id/watch', d.mediaRoute((b, body, req) => { const { error } = d.AD_LIBRARY.watchSoon(b, String(req.params.id)); return error ? { error } : { ok: true }; }));
  router.post('/ad-library/:id/verdict', d.mediaRoute((b, body, req) => d.AD_LIBRARY.setVerdict(b, req.params.id, String(body.verdict || ''))));
  router.post('/ad-library/:id/delete', d.mediaRoute((b, body, req) => d.AD_LIBRARY.remove(b, req.params.id)));

  /* ---------- Save to Marketing OS, the Chrome add-on (chrome-link.js) ----------
   * The owner makes the code; the add-on may only say hello and add an ad. */
  router.get('/chrome-link', (req, res) => res.json({ ...d.CHROME_LINK.status(), folder: path.join(d.ROOT, 'chrome-addon'), address: `http://127.0.0.1:${d.PORT}` }));
  router.post('/chrome-link/code', d.mediaRoute((b, body, req) => {
    d.teamLog({ event: 'chrome-code', title: 'A new code for the Chrome button', by: d.who(req) });
    return d.CHROME_LINK.newCode(d.memberName(req));
  }));
  router.post('/chrome-link/off', d.mediaRoute(() => d.CHROME_LINK.off()));
  router.post('/from-chrome/hello', (req, res) => res.json({
    ok: true,
    businesses: ['', ...d.listClients().filter((id) => !d.isHidden(id))].map((id) => ({ id, name: (d.resolveProfilePaths(id) || {}).label || id })),
    current: (d.resolveProfilePaths(chromeBusiness) || {}).label || '',
  }));
  router.post('/from-chrome/ad', (req, res) => {
    const body = req.body || {};
    const b = body.business === undefined || body.business === null ? chromeBusiness : d.mediaBusiness(String(body.business));
    if (b === null) return res.status(400).json({ error: 'Unknown business.' });
    const business = (d.resolveProfilePaths(b) || {}).label || 'Marketing OS';
    const had = d.AD_LIBRARY.byAdId(b, body.adId);
    if (had) return res.json({ ok: true, already: true, business });
    if (!body.video && !(Array.isArray(body.images) && body.images.length)) return res.status(400).json({ error: 'The picture or video did not come through. Try another ad.' });
    const link = /^https:\/\/www\.facebook\.com\/ads\/library\//.test(String(body.link || '')) ? body.link : '';
    const out = d.AD_LIBRARY.add(b, { ...d.AD_LIBRARY.matchOf(b, body.brand), brand: body.brand, words: body.words, adId: body.adId, link, source: 'chrome', video: body.video, images: body.images });
    if (out.error) return res.status(400).json(out);
    d.AD_LIBRARY.watchSoon(b, out.ad.id);
    d.liveTell(b, 'change');
    res.json({ ok: true, business, competitor: out.ad.competitorName || '' });
  });
  router.get('/ideas', d.mediaRoute((b) => ({ ideas: d.IDEAS.list(b, d.ideasCtx(b)) }), { write: false }));
  // A title from a competitor point or a saved ad never carries their name,
  // a phone number or a link (topic-clean.js).
  router.post('/ideas', d.mediaRoute((b, body) => d.IDEAS.add(b, ['competitor', 'ad'].includes(body.from)
    ? { ...body, title: d.TOPIC.cleanTopic(body.title, d.competitorNames(b)).topic } : body)));
  router.post('/ideas/:id/status', d.mediaRoute((b, body, req) => d.IDEAS.setStatus(b, String(req.params.id), String(body.status || ''), d.ideasCtx(b))));
  /* ---------- "Fits your business?" (fit-check.js) ----------
   * On the owner's click: an idea, a competitor point, a trend or a saved
   * competitor ad judged against the brand and the Shop. The model suggests;
   * fixed rules in fit-check.js keep the verdict honest. */
  const FITS = FIT.createFits({ root: d.ROOT, clientsDir: d.CLIENTS_DIR });
  function fitText(b, kind, id, body) {
    if (kind === 'idea') {
      const i = d.IDEAS.get(b, id, d.ideasCtx(b));
      return i ? [i.title, i.angle, `(from: ${i.fromLabel || i.from})`].filter(Boolean).join('. ') : '';
    }
    if (kind === 'ad') {
      const a = d.AD_LIBRARY.list(b).find((x) => x.id === id);
      if (!a) return '';
      const k = a.breakdown || {};
      return [k.hook && `Hook: ${k.hook}`, k.opening && `Opening: ${k.opening}`, ...(Array.isArray(k.structure) ? k.structure.map((x) => x && x.what) : []), k.ourVersion && `Our version: ${k.ourVersion}`, !k.hook && a.words]
        .filter(Boolean).join('\n');
    }
    return d.oneLine(body.text, 600);
  }
  router.get('/fits', d.mediaRoute((b) => ({ fits: FITS.all(b) }), { write: false }));
  router.post('/fit-check', d.mediaRoute((b, body) => {
    const kind = FIT.KINDS[body.kind] ? body.kind : '';
    const id = d.oneLine(body.id, 200);
    if (!kind || !id) return { error: 'Say what to check.' };
    const text = fitText(b, kind, id, body);
    if (!text) return { error: kind === 'ad' ? 'This ad has not been read yet. Wait for its breakdown first.' : 'There is nothing to check.' };
    const products = (d.LIBRARY.get(b).products || []).map((p) => ({ name: p.name, for: p.for }));
    let goal = '';
    try { goal = d.readBusinessFile(b).goal || ''; } catch (err) { /* none */ }
    d.RUNS.step('Checking it against your brand and Shop');
    const ask = FIT.buildFitAsk({ kind, text, brand: d.brandOf(b), products, business: d.businessLabel(b), goal });
    return new Promise((resolve) => {
      d.runClaude(ask, { timeoutMs: d.MEDIA_PROMPT_MS }, (err, stdout) => {
        const fit = err ? null : FIT.readFit(stdout, { text, products });
        d.logLine('invocations.log', `${new Date().toISOString()} fit-check ${b || 'marketing-os'} ${fit ? 'SUCCESS' : 'FAIL'}`);
        resolve(fit ? { key: FITS.keyOf(kind, id), fit: FITS.save(b, kind, id, fit) } : { error: 'No answer came back this time. Try again in a moment.' });
      });
    });
  }));

  // Make from this: a new video post for the idea, then the page opens its
  // Ad film (or, for a post, New post). The idea is marked used.
  router.post('/ideas/:id/make', d.mediaRoute((b, body, req) => {
    const idea = d.IDEAS.get(b, String(req.params.id), d.ideasCtx(b));
    if (!idea) return { error: 'That idea is not on the list.' };
    const kind = IDEAS_KINDS[body.kind] ? body.kind : idea.kind;
    // The post's title is cleaned the same way; one that still does not read
    // like a topic is taken from the caption's opening line once written.
    const named = d.TOPIC.cleanTopic(d.oneLine(idea.title, 200), d.competitorNames(b));
    const topic = named.topic || d.oneLine(idea.title, 200);
    const topicFromDraft = named.weak || ['competitor', 'ad'].includes(idea.from);
    // From the Competitors page: a photo post or a video, and its words are
    // written straight away. Only the idea is used, never their words or name.
    if (body.format === 'photo' || body.format === 'video') {
      const video = body.format === 'video';
      const words = [`${video ? 'Short video' : 'Photo post'}: ${topic.replace(/[.\s…]+$/, '')}.`, idea.angle || '', 'Use our own words, people, place and product. Never name the competitor.'].filter(Boolean).join(' ').slice(0, 1500);
      const made = d.PLANS.addTask(b, { by: d.memberName(req), skill: 'caption-writing', video, topic, topicFromDraft, platform: video ? 'Instagram Reels' : 'Instagram, Facebook', brief: words });
      if (made.error) return made;
      const post = made.plan.tasks[made.plan.tasks.length - 1];
      d.IDEAS.setStatus(b, idea.id, 'used', { postId: post.id, kind });
      return { taskId: post.id, topic: post.topic };
    }
    const brief = [`Video (${IDEAS_KINDS[kind]}): ${topic.replace(/[.\s…]+$/, '')}.`, idea.angle ? `Angle: ${idea.angle}` : '', `Idea from: ${idea.fromLabel}.`].filter(Boolean).join(' ').slice(0, 1500);
    const out = d.PLANS.addTask(b, { by: d.memberName(req), skill: 'caption-writing', video: true, topic, topicFromDraft, platform: 'Instagram Reels', brief });
    if (out.error) return out;
    const task = out.plan.tasks[out.plan.tasks.length - 1];
    d.IDEAS.setStatus(b, idea.id, 'used', { postId: task.id, kind });
    return { taskId: task.id, topic: task.topic, kind, idea: { ...idea, kind } };
  }));

  return router;
};
