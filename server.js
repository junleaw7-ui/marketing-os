// .env.local first (Higgsfield HF_CREDENTIALS), then .env; neither overrides the other.
require('dotenv').config({ path: require('path').join(__dirname, '.env.local') });
require('dotenv').config();
const express = require('express');
const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createConnectors, PLAIN_RUN_ARGS } = require('./connectors');
const { createActions } = require('./actions');
const { selectMemory, briefExcerpt, PAST_OFFER_RULE } = require('./memory');
const { createPlans, parsePlanTasks, PICTURE_SKILLS, planningWeekStart, isoDate } = require('./plans');
const { learnFacts } = require('./learn');
const { createLibrary } = require('./library');
const LIBIMPORT = require('./library-import');
const SCOUT = require('./scout');
const VIDEO_IDEAS = require('./video-ideas');
const ASK_AI = require('./ask-ai');
const FIT = require('./fit-check');
const SHOPLIB = require('./shop-catalogue');
const BIZREAD = require('./business-read');
const { libraryGaps } = require('./library-gaps');
const CUST = require('./customers');
const { createInbox, replyBrief, parseReply } = require('./inbox');
const { readRecent: readGmail } = require('./connectors/gmail/read');
const { gmailAct } = require('./connectors/gmail/act');
const SLA = require('./sla');
const WHATSAPP_HOOK = require('./connectors/whatsapp/webhook');
const { createPublisher } = require('./connectors/meta-post/publisher');
const { createBoosts } = require('./connectors/meta-ads/boosts');
const { createAdBudget } = require('./ad-budget');
const { createAppAds } = require('./app-ads');
const { createAppPosts, isAiVideo } = require('./app-posts');
const { createAdCampaigns } = require('./ad-campaigns');
const { businessContextBlock } = require('./business-context');
const { igKind } = require('./connectors/meta-post/graph');
const { createAppTokens } = require('./connectors/app-tokens');
const { createTiktokAds } = require('./connectors/tiktok-ads/api');
const { createTiktokPretend } = require('./connectors/tiktok-ads/pretend');
const { createGoogleAds } = require('./connectors/google-ads/api');
const { createGooglePretend } = require('./connectors/google-ads/pretend');
const { createFxRate } = require('./fx-rate');
const BOOSTS_CONNECTOR = 'meta-ads';
const EMAIL_POSTS = require('./email-posts');
const RESULTS = require('./results');
const { createAds } = require('./ads');
const adsFetch = require('./connectors/meta-gateway/ads-fetch');
const { createTokenExpiry } = require('./token-expiry');
const { createMedia, ffmpegTools, toJpeg } = require('./media');
const { createAdLibrary, readLink: readAdLink } = require('./ad-library');
const { createIdeas, KINDS: IDEAS_KINDS, suggestKind: IDEAS_SUGGEST } = require('./ideas');
const { createFilms } = require('./ad-film');
const { createMusic } = require('./music');
const MEDIA_PROMPTS = require('./media-prompts');
const MAKECARDS = require('./makecards');
const { createRuns } = require('./runs');
const { writeSafe } = require('./safe-write');
const { createBackups } = require('./backup');
const { buildActivity } = require('./activity');
const { createFiles } = require('./files');
const { createInsights } = require('./insights');
const { createDashboards, NOTE_SKILLS } = require('./dashboards');
const { nextSteps, overviewSteps } = require('./nextsteps');
const FUNNEL = require('./funnel');
const { festiveLine, upcoming: festiveUpcoming } = require('./festive');
const RANGES = require('./ranges');
const { createTeam, needs: teamNeeds, may: teamMay, OWNER: TEAM_OWNER, OPEN: TEAM_OPEN, ...TEAM_PAGES } = require('./team');
const { createTeamLogin, oauthMessage } = require('./team-login');
const { unwrapLines } = require('./unwrap');
const { createBrandCheck } = require('./brand-check');
const { createSheetsReader } = require('./sheets-read');
const { createCanvaMaker } = require('./canva');
const { buildNeeds, buildHome } = require('./needs');
const { buildNotices, createNoticeReads } = require('./notices');
const { createLive } = require('./live');
const { createBrandVersions } = require('./brand-versions');
const { createImportIssues } = require('./import-issues');
const { words: countWords, wordEdits, editShare } = require('./edits');
const { createOnline } = require('./online');
const { createChromeLink } = require('./chrome-link');
const { createCompetitorPosts } = require('./competitor-posts');
const TOKEN_EXPIRY = createTokenExpiry();

// MOS_ROOT moves the data to another writable folder; normally it is this one.
const ROOT = process.env.MOS_ROOT ? path.resolve(process.env.MOS_ROOT) : __dirname;
// CLAUDE_VIA_API=1: the assistant through Claude's API (claude-api-run.js),
// for a host where the claude command cannot run.
const VIA_API = process.env.CLAUDE_VIA_API === '1';
const SETTINGS = JSON.parse(fs.readFileSync(path.join(ROOT, 'settings.json'), 'utf8'));
const TIMEOUT_MS = SETTINGS.execution.timeoutMs;
// Runs that use connected apps start MCP servers and make tool calls, so they
// get a longer limit.
const CONNECTOR_TIMEOUT_MS = SETTINGS.execution.connectorTimeoutMs || TIMEOUT_MS;
// Reading a whole website or several files takes 2 to 4 minutes; the owner
// can leave the page meanwhile.
const READ_TIMEOUT_MS = SETTINGS.execution.readTimeoutMs || 480000;
// The online copy (ONLINE=1 on the host only): access code, caps, no posting
// (until a team signs in, below).
// With team sign-in on, the online copy is the team's own: sign-in replaces
// the access code, and posting and sending work after a manager approves.
const ONLINE = createOnline({ root: ROOT, teamOn: () => TEAM.on() });
const HOST = ONLINE ? (process.env.ONLINE_HOST || '0.0.0.0') : SETTINGS.server.host;
// PORT in the environment lets a second copy run for testing.
const PORT = Number(process.env.PORT) || 3000;
// "retrieval" (recent + relevant older entries) or "tail" (last N, the CP1
// design); switchable so the evaluation can compare the two.
const MEMORY_SETTINGS = { mode: 'retrieval', budget: 15, recent: 5, ...(SETTINGS.memory || {}) };

// PREVIEW=1: a look-only copy beside the real one (screenshots, checks):
// no clocks, nothing posted or sent, no cut-off sends recovered, and every
// request that would change something refused. Reads the same data.
const PREVIEW = process.env.PREVIEW === '1';

const app = express();
const CHROME_LINK = createChromeLink({ file: path.join(ROOT, 'actions', 'chrome-link.json') });
if (PREVIEW) {
  // Sign-in can be tried here: the copy keeps its own team in a temporary
  // file (below), never the real one.
  app.use((req, res, next) => (req.method === 'GET' || req.method === 'HEAD' || /^\/team\//.test(req.path) ? next() : res.status(403).json({ error: 'This is a look-only copy: nothing can be changed here.' })));
}
if (ONLINE) app.use(ONLINE.router);
// The Schedule form sends a photo or video as base64 (up to 50 MB of video).
app.use('/schedule/prepare', express.json({ limit: '75mb' }));
// Photos & videos: a product photo up to 7 MB, sent as base64.
app.use('/media/upload', express.json({ limit: '12mb' }));
// A clip the owner filmed for one shot of a video: up to 40 MB, as base64.
app.use('/media/clip', express.json({ limit: '56mb' }));
// Add file: up to a 50 MB short video, sent as base64.
app.use('/files/upload', express.json({ limit: '70mb' }));
// Competitor ad library: a screen recording up to 80 MB or 8 screenshots, as base64.
app.use('/ad-library/add', express.json({ limit: '115mb' }));
app.use(/^\/ad-library\/[a-f0-9]{12}\/attach$/, express.json({ limit: '115mb' }));
// The Chrome add-on (chrome-link.js): its code is checked before the ad is
// read, so nobody without it can send this computer anything big.
app.use('/from-chrome', (req, res, next) => {
  if (PREVIEW || ONLINE) return res.status(403).json({ error: 'This needs Marketing OS installed on your own computer.' });
  const origin = req.get('origin') || '';
  if (req.method !== 'POST' || !/^chrome-extension:\/\/[a-p]{32}$/.test(origin)) return res.status(403).json({ error: 'Only the Chrome add-on can do this.' });
  const ok = CHROME_LINK.check(req.get('x-marketing-os-code'));
  if (ok.error) return res.status(401).json(ok);
  next();
}, express.json({ limit: '115mb' }));
// Ad film: the owner's own music (15 MB) and logo (4 MB), as base64.
app.use('/music/own', express.json({ limit: '22mb' }));
app.use('/brand/logo', express.json({ limit: '7mb' }));
// Set up my business: screenshots of posts the owner liked or disliked.
app.use('/onboard/files/upload', express.json({ limit: '70mb' }));
// WhatsApp webhook: the raw body is needed to check Meta's signature.
app.use('/webhooks/whatsapp', express.raw({ type: '*/*', limit: '1mb' }));
app.use('/webhooks/meta', express.raw({ type: '*/*', limit: '1mb' }));
app.use('/library/import/sheet', express.json({ limit: '15mb' }));
app.use('/customers/import/sheet', express.json({ limit: '15mb' }));
app.use('/customers/import', express.json({ limit: '5mb' }));
app.use('/library', express.json({ limit: '1mb' }));
// Shop sales reports: the file, then its rows to check, then the lines to keep.
app.use('/shop/sales/sheet', express.json({ limit: '22mb' }));
app.use('/shop/sales/preview', express.json({ limit: '25mb' }));
app.use('/shop/sales/import', express.json({ limit: '8mb' }));
app.use(express.json());

// Live updates (live.js): after any change that worked, open pages of that
// business hear "change" and fetch their counts again. A change with no
// business named (a setting, a webhook) is told to every page.
const LIVE = createLive();
function liveTell(business, kind) { LIVE.tell(business, kind); }
app.use((req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD' || /^\/(notices\/read|runs|live|from-chrome)(\/|$)/.test(req.path)) return next();
  res.on('finish', () => {
    if (res.statusCode >= 400) return;
    const named = req.body && typeof req.body.clientName === 'string' ? req.body.clientName : typeof req.query.client === 'string' ? req.query.client : null;
    liveTell(named !== null && isKnownBusiness(named) ? named : '*', 'change');
  });
  next();
});
app.get('/live', (req, res) => {
  const business = typeof req.query.client === 'string' && isKnownBusiness(req.query.client) ? req.query.client : null;
  if (business === null) return res.status(400).json({ error: 'Unknown business.' });
  // The online copy is reached through another host's link, which may not
  // keep a line open: 204 tells the page to stop asking; counts still refresh.
  if (ONLINE) return res.status(204).end();
  LIVE.open(req, res, business);
});

/* ---------- The team: sign-in and roles (team.js) ---------- */
// With nobody on the team, sign-in is off and every request is the owner's
// (an admin). Once on, every page and change needs a signed-in member, and
// each change is checked against their role before any route runs.
const TEAM = createTeam({ file: PREVIEW ? path.join(require('os').tmpdir(), `marketing-os-preview-team-${process.pid}.json`) : path.join(ROOT, 'actions', 'team.json') });
const SECURE_COOKIE = Boolean(ONLINE);
app.use('/team', express.urlencoded({ extended: false, limit: '10kb' }));
app.use((req, res, next) => {
  const p = req.path;
  if (!TEAM.on()) {
    // A new install opens on sign-up: the first person becomes the owner.
    // Not in the online copy (no sign-in there) or the look-only copy.
    if (!ONLINE && !PREVIEW && req.method === 'GET' && (p === '/' || p === '/index.html')) return res.redirect('/signup');
    req.member = TEAM_OWNER;
    return next();
  }
  const asset = req.method === 'GET' && /\.[a-z0-9]+$/i.test(p) && !/\.html$/i.test(p);
  if (asset || TEAM_OPEN.some((r) => r.test(p))) return next();
  const member = TEAM.whoFor(TEAM.tokenOf(req));
  if (!member) {
    if (req.method === 'GET' && (p === '/' || p === '/index.html')) return res.redirect('/signin');
    return res.status(401).json({ error: 'Sign in first.', signin: true });
  }
  req.member = member;
  const need = teamNeeds(req.method, p);
  if (!teamMay(member.role, need)) {
    return res.status(403).json({ error: 'Only the owner can change this.' });
  }
  next();
});
// One person on a post at a time (work-locks.js, 19 Dec 2026). A change to
// a post someone else holds is refused with their name; with sign-in off
// there is only the owner, so nothing is held.
const { createQueue, createLocks } = require('./work-locks');
const POST_LOCKS = createLocks();
const lockerOf = (req) => (req && req.member && !req.member.solo ? { by: req.member.id || req.member.name, name: req.member.name } : null);
const lockedTask = (req) => {
  if (req.method === 'GET' || req.method === 'HEAD') return '';
  const m = /^\/plan\/tasks\/([^/]+)(\/[^/]+)?$/.exec(req.path);
  if (m && !/^\/(lock|unlock|again)$/.test(m[2] || '')) return decodeURIComponent(m[1]);
  return req.body && typeof req.body.taskId === 'string' ? req.body.taskId : '';
};
app.use((req, res, next) => {
  const me = lockerOf(req);
  const id = me ? lockedTask(req) : '';
  if (!id) return next();
  const business = req.body && typeof req.body.clientName === 'string' ? req.body.clientName : typeof req.query.client === 'string' ? req.query.client : '';
  const name = POST_LOCKS.holder(business, id, me.by);
  if (name) return res.status(423).json({ error: `${name} is editing this post. You can change it once they close it.`, lockedBy: name });
  next();
});
app.post('/plan/tasks/:id/lock', (req, res) => {
  const me = lockerOf(req);
  if (!me) return res.json({ ok: true });
  const business = (req.body && req.body.clientName) || '';
  res.json(POST_LOCKS.take(business, String(req.params.id), me.by, me.name));
});
app.post('/plan/tasks/:id/unlock', (req, res) => {
  const me = lockerOf(req);
  if (me) POST_LOCKS.free((req.body && req.body.clientName) || '', String(req.params.id), me.by);
  res.json({ ok: true });
});
// A signed-in member's name ('' with sign-in off), kept on posts they start.
const memberName = (req) => (req && req.member && !req.member.solo ? req.member.name : '');
// Team changes go to the actions log (not from the look-only copy).
const teamLog = (entry) => { if (!PREVIEW) logLine('actions.log', JSON.stringify({ time: new Date().toISOString(), ...entry })); };
// The signed-in person's role ('admin' for the owner, also with sign-in off).
const shownRole = (req) => (req && req.member && req.member.role) || 'admin';
// Who did it, for the activity log: the member's name, or the owner.
const who = (req) => (req && req.member && !req.member.solo ? `${req.member.name} (${req.member.roleLabel})` : APPROVER);

// Other ways in: Google and GitHub (team-login.js). Fingerprint sign-in was removed on 15 Dec 2026.
const TEAM_LOGIN = createTeamLogin({ team: TEAM });
const signinProviders = () => ({ google: TEAM_LOGIN.ready('google'), github: TEAM_LOGIN.ready('github') });
// Signed in: the session cookie, and a short one the dashboard reads once to
// say who you are signed in as.
function startSession(res, token) {
  res.append('Set-Cookie', TEAM.cookie(token, SECURE_COOKIE));
  res.append('Set-Cookie', `mos_hello=1; Path=/; Max-Age=120; SameSite=Strict${SECURE_COOKIE ? '; Secure' : ''}`);
}
const wantsJson = (req) => /json/i.test(String(req.get('accept') || '')) || req.is('json');
const signedInView = (m) => ({ id: m.id, name: m.name, roleLabel: m.roleLabel });

app.get('/signin', (req, res) => {
  if (!TEAM.on()) return res.redirect('/');
  if (TEAM.whoFor(TEAM.tokenOf(req))) return res.redirect('/');
  res.set('Cache-Control', 'no-store').type('html').send(TEAM_PAGES.signinPage(oauthMessage(String(req.query.e || '')), '', signinProviders()));
});
app.post('/team/signin', (req, res) => {
  const out = TEAM.signIn(req.body || {});
  if (wantsJson(req)) {
    if (out.error) return res.status(401).json({ error: out.error });
    startSession(res, out.token);
    return res.json({ member: signedInView(out.member) });
  }
  if (out.error) return res.status(401).type('html').send(TEAM_PAGES.signinPage(out.error, String((req.body && req.body.email) || ''), signinProviders()));
  startSession(res, out.token);
  res.redirect(303, '/');
});
// Google and GitHub: only for an email already on the team.
app.get('/team/oauth/:provider', (req, res) => {
  if (!TEAM.on()) return res.redirect('/');
  const out = TEAM_LOGIN.oauthStart(req, req.params.provider, SECURE_COOKIE);
  if (out.error) return res.redirect(303, `/signin?e=${encodeURIComponent(out.error)}`);
  res.set('Set-Cookie', out.cookie).set('Cache-Control', 'no-store').redirect(303, out.url);
});
app.get('/team/oauth/:provider/back', async (req, res) => {
  const p = req.params.provider;
  res.append('Set-Cookie', TEAM_LOGIN.oauthCookie('', SECURE_COOKIE));
  const back = await TEAM_LOGIN.oauthBack(req, p);
  const out = back.error ? back : TEAM_LOGIN.oauthSession(p, back.emails);
  if (out.error) return res.redirect(303, `/signin?e=${encodeURIComponent(out.error)}`);
  startSession(res, out.token);
  res.redirect(303, '/');
});
// Sign up: the first person becomes the owner and is signed in; anyone after
// waits until the owner lets them in (Settings → Team, Needs you, the bell).
const signupOff = () => ONLINE || PREVIEW;
app.get('/signup', (req, res) => {
  if (signupOff()) return res.redirect('/');
  if (TEAM.whoFor(TEAM.tokenOf(req))) return res.redirect('/');
  res.set('Cache-Control', 'no-store').type('html').send(TEAM_PAGES.signupPage({ first: !TEAM.on() }));
});
app.post('/team/signup', (req, res) => {
  if (signupOff()) return res.status(403).json({ error: 'Sign up on the installed copy.' });
  const body = req.body || {};
  const out = TEAM.signup(body);
  const json = wantsJson(req);
  if (out.error) {
    if (json) return res.status(400).json({ error: out.error });
    return res.status(400).type('html').send(TEAM_PAGES.signupPage({ first: !TEAM.on(), message: out.error, name: String(body.name || ''), email: String(body.email || '') }));
  }
  if (out.waiting) {
    teamLog({ event: `${out.member.name} asked to join the team`, business: 'all', by: out.member.name });
    if (json) return res.json({ waiting: true });
    return res.type('html').send(TEAM_PAGES.signupPage({ done: true, name: out.member.name }));
  }
  teamLog({ event: 'set up Marketing OS as the owner', business: 'all', by: `${out.member.name} (Owner)` });
  startSession(res, out.token);
  if (json) return res.json({ member: signedInView(out.member) });
  res.redirect(303, '/');
});
app.post('/team/signout', (req, res) => {
  TEAM.signOut(TEAM.tokenOf(req));
  res.set('Set-Cookie', TEAM.cookie('', SECURE_COOKIE)).json({ ok: true });
});
app.get('/team/status', (req, res) => res.json({ on: TEAM.on() }));
// Who is signed in, and (for an admin) the whole team.
app.get('/team/me', (req, res) => {
  const me = req.member || TEAM_OWNER;
  res.set('Cache-Control', 'no-store').json({ on: TEAM.on(), signup: !ONLINE && !PREVIEW, online: Boolean(ONLINE), me: me.solo ? { name: '', role: 'admin', solo: true } : me, members: me.role === 'admin' && TEAM.on() ? TEAM.list() : [] });
});

// The owner lets someone who signed up in, as Owner or Worker, or says no.
app.post('/team/members/:id/approve', (req, res) => {
  if (!fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
  const out = TEAM.approve(req.params.id, req.body && req.body.role);
  if (out.error) return res.status(400).json(out);
  teamLog({ event: `let ${out.member.name} in as ${out.member.roleLabel}`, business: 'all', by: who(req) });
  res.json({ members: TEAM.list() });
});
app.post('/team/members/:id/decline', (req, res) => {
  if (!fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
  const out = TEAM.decline(req.params.id);
  if (out.error) return res.status(400).json(out);
  teamLog({ event: `said no to ${out.member.name} joining`, business: 'all', by: who(req) });
  res.json({ members: TEAM.list() });
});
app.post('/team/members/:id/role', (req, res) => {
  if (!fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
  const out = TEAM.setRole(req.params.id, req.body && req.body.role);
  if (out.error) return res.status(400).json(out);
  teamLog({ event: `made ${out.member.name} ${out.member.roleLabel}`, business: 'all', by: who(req) });
  res.json({ members: TEAM.list() });
});
app.post('/team/members/:id/delete', (req, res) => {
  if (!fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
  if (req.member && req.params.id === req.member.id) return res.status(400).json({ error: 'You cannot take yourself off the team.' });
  const gone = TEAM.list().find((m) => m.id === req.params.id);
  const out = TEAM.remove(req.params.id);
  if (out.error) return res.status(400).json(out);
  teamLog({ event: `took ${gone ? gone.name : 'someone'} off the team`, business: 'all', by: who(req) });
  res.json({ members: TEAM.list() });
});

// Long runs keep their answer for a while, so the owner can open another
// page or refresh and still get it (runs.js, public/runs.js).
const RUNS = createRuns();
app.use(RUNS.middleware);
app.get('/runs/:id', (req, res) => {
  if (req.get('x-requested-with') !== 'dashboard') return res.status(403).json({ error: 'Only the dashboard can do this.' });
  const run = RUNS.get(req.params.id);
  if (!run) return res.status(404).json({ error: 'That run is not here.' });
  res.set('Cache-Control', 'no-store').json(run);
});
// The browser checks for a newer copy every time (a quick 304 when nothing
// changed), so a dashboard update shows on the next reload, never a stale page.
app.use(express.static(path.join(ROOT, 'public'), { setHeaders: (res) => res.set('Cache-Control', 'no-cache') }));

function buildSkillIndex() {
  const index = {};
  const skillsRoot = path.join(ROOT, 'skills');
  for (const domain of fs.readdirSync(skillsRoot)) {
    const domainPath = path.join(skillsRoot, domain);
    if (!fs.statSync(domainPath).isDirectory()) continue;
    for (const skillName of fs.readdirSync(domainPath)) {
      const skillMdPath = path.join(domainPath, skillName, 'SKILL.md');
      if (fs.existsSync(skillMdPath)) index[skillName] = { path: skillMdPath, domain };
    }
  }
  return index;
}

const SKILL_INDEX = buildSkillIndex();
const CONNECTORS = createConnectors(ROOT);
const ENV_KEYS = require('./env-keys').createEnvKeys({ root: ROOT, catalog: () => CONNECTORS.catalog(), settings: SETTINGS, writeSafe });
const OUTPUT_DIR = path.join(ROOT, 'memory', 'obsidian-vault', 'output');
const CLIENTS_DIR = path.join(ROOT, 'clients');
// The business the root CLAUDE.md/BRAND.md/MEMORY.md belong to ('' in the API).
const ROOT_LABEL = 'AP Hair';
const HISTORY_FILENAME_RE = /^(?:([a-z0-9-]+)__)?([a-z0-9-]+)-(\d+)\.md$/;
const CLIENT_NAME_RE = /^[a-z0-9-]+$/;
const PLANS = createPlans({ root: ROOT, clientsDir: CLIENTS_DIR });
const LIBRARY = createLibrary({ root: ROOT, clientsDir: CLIENTS_DIR });
const SHOP = SHOPLIB.createShop({ root: ROOT, clientsDir: CLIENTS_DIR, library: LIBRARY });
const CUSTOMERS = CUST.createCustomers({ root: ROOT, clientsDir: CLIENTS_DIR });
const ISSUES = createImportIssues({ root: ROOT, clientsDir: CLIENTS_DIR });
const INBOX = createInbox({ root: ROOT, clientsDir: CLIENTS_DIR });

function resolveClientContext(clientName) {
  if (!CLIENT_NAME_RE.test(clientName)) return null;
  const clientDir = path.join(CLIENTS_DIR, clientName);
  const claudeMdPath = path.join(clientDir, 'CLAUDE.md');
  const brandMdPath = path.join(clientDir, 'BRAND.md');
  if (path.dirname(claudeMdPath) !== clientDir) return null;
  if (!fs.existsSync(claudeMdPath) || !fs.existsSync(brandMdPath)) return null;

  const memoryPath = path.join(clientDir, 'MEMORY.md');
  if (!fs.existsSync(memoryPath)) {
    fs.writeFileSync(memoryPath, `# ${clientName} — Memory Log\n\nAppend-only. One entry per skill run, newest at the bottom.\n`);
  }

  return { claudeMdPath, brandMdPath, memoryPath };
}

/* ---------- Business type ---------- */
// Set at set up: a shop or service selling to the public, or a company
// selling to other businesses (optionally listed on Bursa Malaysia). It picks
// the Home starts and platforms, tells skills who the readers are, and for
// a company asks for a sign-off tick before anything goes out.
// clients/<name>/business.json; memory/business.json for the root profile (AP Hair).
const BUSINESS_TYPES = ['shop', 'company'];
function businessTypePath(business) {
  return business ? path.join(CLIENTS_DIR, business, 'business.json') : path.join(ROOT, 'memory', 'business.json');
}
function readBusinessFile(business) {
  try { const j = JSON.parse(fs.readFileSync(businessTypePath(business), 'utf8')); return j && typeof j === 'object' ? j : {}; } catch (err) { return {}; }
}
// goal (13 Dec 2026, funnel.js): the business's main goal, '' until set;
// What to do next judges posts by it.
function readBusinessType(business) {
  const j = readBusinessFile(business);
  const type = BUSINESS_TYPES.includes(j.type) ? j.type : 'shop';
  return { type, listed: type === 'company' && j.listed === true, goal: FUNNEL.goalOf(j.goal), instagram: instagramName(j.instagram), sla: SLA.slaOf(j.sla) };
}
// The business's own public Instagram name (13 Dec 2026): without a Page key
// of its own, its likes, comments and followers are read every hour through
// Meta's Business Discovery (public numbers only; views stay private).
function instagramName(v) {
  const s = String(v || '').trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '');
  return /^[A-Za-z0-9._]{1,30}$/.test(s) ? s.toLowerCase() : '';
}
// Other keys in the file (hidden, goal) are kept.
function writeBusinessType(business, input) {
  const type = BUSINESS_TYPES.includes(input && input.type) ? input.type : 'shop';
  const old = readBusinessFile(business);
  const value = { ...old, type, listed: type === 'company' && Boolean(input && input.listed === true) };
  if (input && input.goal !== undefined) value.goal = FUNNEL.goalOf(input.goal);
  writeSafe(businessTypePath(business), `${JSON.stringify(value, null, 2)}\n`);
  return { type: value.type, listed: value.listed, goal: FUNNEL.goalOf(value.goal) };
}
function writeBusinessGoal(business, goal) {
  const value = { ...readBusinessFile(business), goal: FUNNEL.goalOf(goal) };
  if (!value.type) value.type = 'shop';
  writeSafe(businessTypePath(business), `${JSON.stringify(value, null, 2)}\n`);
  return readBusinessType(business);
}
function businessTypeLine(t) {
  if (t.type !== 'company') return 'A shop or service selling to the public.';
  return [
    `A company selling to other businesses${t.listed ? ', listed on Bursa Malaysia' : ''}.`,
    `Readers are buyers, suppliers, partners${t.listed ? ', investors' : ''} and media: write plainly and factually, with no consumer-style hype.`,
    t.listed ? 'Never draft anything price-sensitive (results, deals, forecasts) unless the brief says it has already been announced to Bursa Malaysia.' : '',
  ].filter(Boolean).join(' ');
}
// The tick a company needs before anything goes out ('' for a shop).
function signOffText(business) {
  const t = readBusinessType(business);
  if (t.type !== 'company') return '';
  return t.listed
    ? 'I confirm the person who approves our public statements has signed this off, and it has nothing price-sensitive that is not yet announced to Bursa Malaysia.'
    : 'I confirm the person who approves our public statements has signed this off.';
}

function oneLine(text, max) {
  return String(text || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function buildOutputFrontmatter({ status, skill, client, timestamp, apps, brief, make, files }) {
  const appsLine = apps ? `apps: ${apps}\n` : '';
  // The owner's brief, so History and the reference picker can show what
  // each draft was about.
  const briefLine = brief && oneLine(brief, 300) ? `brief: ${oneLine(brief, 300)}\n` : '';
  // Checked make cards (makecards.js), as one line of JSON.
  const makeLine = make ? `make: ${make}\n` : '';
  // Names of the files the owner attached (files.js), for All drafts.
  const filesLine = files && files.length ? `files: ${oneLine(files.join(', '), 300)}\n` : '';
  return `---\nstatus: ${status}\nskill: ${skill}\nclient: ${client || 'none'}\ntimestamp: ${timestamp}\n${appsLine}${briefLine}${filesLine}${makeLine}---\n`;
}

// Drafts saved before briefs went into the file: their brief is still in the
// business's MEMORY.md entry, next to the draft's filename.
function briefsFromMemory() {
  const files = [path.join(ROOT, 'MEMORY.md'), ...listClients().map((c) => path.join(CLIENTS_DIR, c, 'MEMORY.md'))];
  const briefs = {};
  for (const file of files) {
    let text = '';
    try { text = fs.readFileSync(file, 'utf8'); } catch (err) { continue; }
    const re = /^Brief: (.+)\r?\nOutput: memory\/obsidian-vault\/output\/(\S+)/gm;
    let m;
    while ((m = re.exec(text))) briefs[m[2]] = m[1].trim();
  }
  return briefs;
}

// A short title for a draft, the same way for every skill. Most skills open
// with a header "Type — subject" (e.g. "Image Brief — Christmas closure
// notice, Instagram Story"): the subject is the title. When the subject is
// only a date or a name ("July 2026", "Bloom Retail, 18 Nov 2026"), the type
// is kept in front so it still says what the draft is. Caption Writing has no
// header, so its caption's first sentence is used. Falls back to the first
// meaningful line, then the brief.
const MONTH_OR_DATE = /^(\d{1,4}([–\-\/.]\d{1,4})*|jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sep(t(ember)?)?|oct(ober)?|nov(ember)?|dec(ember)?|q[1-4]|week)$/i;

function cleanDraftLines(body) {
  return String(body || '').split('\n')
    .map((raw) => raw.replace(/[*_#`>]/g, '').trim())
    .filter((line) => line && !/^-{3,}$/.test(line) && !/^\|/.test(line) && !/^draft only/i.test(line)
      && !/^(reading|i'll|i will|let me|now drafting|drafting|here's|here is|okay|ok,|checking|one thing to flag|to draft)\b/i.test(line)
      // The model talking about its own work, not the draft.
      && !/\b(I|I'm|I've|I'll|I need|I have|I must)\b|BRAND\.md|\bthe brief\b|memory (tail|context)|brand guide/.test(line));
}

function draftTitle(body, brief) {
  const lines = cleanDraftLines(body);
  for (const line of lines.slice(0, 4)) {
    const header = line.match(/^([A-Z][A-Za-z'& ]{2,40}?)\s+[—–]\s+(.+)$/);
    if (!header) continue;
    const [, label, subject] = header;
    const words = subject.split(/[\s,]+/).filter(Boolean);
    const named = words.filter((w) => !MONTH_OR_DATE.test(w));
    return oneLine(named.length <= 2 ? `${label}: ${subject}` : subject, 120);
  }
  for (let i = 0; i < Math.min(lines.length, 10); i++) {
    const field = lines[i].match(/^(Caption|Headline|Subject|Hook|Ad text)(\s*\([^)]*\))?:\s*(.*)$/i);
    if (!field) continue;
    // The value may sit on the line after "Caption:".
    const value = field[3].trim() || lines[i + 1] || '';
    if (value.split(/\s+/).length >= 3) {
      const sentence = value.match(/^.*?[.!?](\s|$)/);
      return oneLine(sentence ? sentence[0] : value, 120);
    }
  }
  if (brief) return oneLine(brief, 120);
  // Skip short labels like "Platform: Facebook" and numbered questions.
  const first = lines.find((l) => !/^[A-Za-z][A-Za-z ()/]{1,30}:\s*(\S+\s*){0,3}$/.test(l) && !/^\d+\.\s/.test(l));
  return oneLine(first || lines[0] || '', 120);
}

// For drafts with no brief at all: the first line of the draft that says
// what it is about, without code fences, markdown, or short labels like
// "Platform: Instagram", and without a "Lead Magnet —" style prefix.
function topicFromBody(body) {
  for (const raw of String(body || '').split('\n')) {
    let line = raw.replace(/[*_#`>]/g, '').trim();
    if (!line || /^-{3,}$/.test(line) || /^draft only/i.test(line)) continue;
    // The model narrating its work ("Reading the BRAND.md… drafting now").
    if (/^(reading|i'll|i will|let me|now drafting|drafting|here's|here is|okay|ok,)\b/i.test(line)) continue;
    const label = line.match(/^[A-Za-z][A-Za-z ()/]{1,30}:\s*(.*)$/);
    if (label) {
      if (label[1].split(/\s+/).length < 4) continue;
      line = label[1];
    }
    const dash = line.match(/^([^—]{1,40}?)\s+[—–-]\s+(.+)$/);
    if (dash && dash[1].split(/\s+/).length <= 4) line = dash[2];
    return oneLine(line, 200);
  }
  return '';
}

function describeAppCalls(calls) {
  return (calls || []).map((c) => `${c.app}: ${c.tool}${c.ok ? '' : ' (failed)'}`).join('; ');
}

// A draft's own status: "draft" until the owner clicks Mark ready, then
// "ready". Whether it was sent comes from the Outbox (actions/), not from
// here. Older files said "pending" (= draft) or had no status; files with no
// frontmatter were counted as "approved" before, which now reads as ready.
function normalizeStatus(status) {
  if (!status || status === 'pending') return 'draft';
  if (status === 'approved') return 'ready';
  return status;
}

function parseOutputFile(content) {
  const match = content.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    return { status: 'ready', skill: null, client: null, timestamp: null, body: content, hasFrontmatter: false };
  }
  const fields = {};
  for (const line of match[1].split('\n')) {
    const fieldMatch = line.match(/^(\w+):\s*(.*)$/);
    if (fieldMatch) fields[fieldMatch[1]] = fieldMatch[2];
  }
  return {
    status: normalizeStatus(fields.status || 'approved'),
    readyAt: fields.readyAt ? Number(fields.readyAt) : null,
    readyBy: fields.readyBy || '',
    skill: fields.skill || null,
    client: fields.client && fields.client !== 'none' ? fields.client : null,
    timestamp: fields.timestamp ? Number(fields.timestamp) : null,
    apps: fields.apps || null,
    brief: fields.brief || null,
    starred: fields.starred === 'true',
    draftWords: fields.draftWords ? Number(fields.draftWords) : null,
    editWords: fields.editWords ? Number(fields.editWords) : 0,
    rewrites: fields.rewrites ? Number(fields.rewrites) : 0,
    make: fields.make || null,
    files: fields.files || null,
    body: match[2],
    hasFrontmatter: true,
  };
}

// Path of a draft in the output folder, or null for anything else.
function draftPath(filename) {
  if (typeof filename !== 'string' || !HISTORY_FILENAME_RE.test(filename)) return null;
  const resolved = path.join(OUTPUT_DIR, filename);
  return path.dirname(resolved) === OUTPUT_DIR ? resolved : null;
}

// Change frontmatter fields of a draft (null removes a field) and, when
// `body` is given, its text. Older drafts with no frontmatter get one built
// from their filename, so they stay with the same business.
function updateDraftFile(filename, fields, body) {
  const file = draftPath(filename);
  const content = fs.readFileSync(file, 'utf8');
  const fm = content.match(/^---\n([\s\S]*?)\n---\n?/);
  let lines;
  let rest;
  if (fm) {
    lines = fm[1].split('\n');
    rest = content.slice(fm[0].length);
  } else {
    const [, fileClient, fileSkill, fileTimestamp] = filename.match(HISTORY_FILENAME_RE);
    lines = buildOutputFrontmatter({ status: 'ready', skill: fileSkill, client: fileClient || null, timestamp: Number(fileTimestamp) })
      .replace(/^---\n|---\n$/g, '').trim().split('\n');
    rest = content;
  }
  for (const [key, value] of Object.entries(fields)) {
    lines = lines.filter((l) => !l.startsWith(`${key}:`));
    if (value !== null && value !== undefined && value !== false) lines.push(`${key}: ${value}`);
  }
  writeSafe(file, `---\n${lines.join('\n')}\n---\n${body === undefined ? rest : body}`);
}

function listClients() {
  if (!fs.existsSync(CLIENTS_DIR)) return [];
  return fs.readdirSync(CLIENTS_DIR).filter((name) => {
    if (!CLIENT_NAME_RE.test(name)) return false;
    const clientDir = path.join(CLIENTS_DIR, name);
    return fs.existsSync(path.join(clientDir, 'CLAUDE.md')) && fs.existsSync(path.join(clientDir, 'BRAND.md'));
  });
}

// The SKILL.md text a run's prompt gets: without the dashboard-only
// "summary:" and "example:" lines. The example brief has made-up facts
// (prices, dates) that must never leak into a real draft.
function skillForPrompt(skillPath) {
  return fs.readFileSync(skillPath, 'utf8').replace(/^(summary|example):.*\r?\n/gm, '');
}

function parseSkillMd(content) {
  const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
  let description = '';
  let tier = null;
  let buildsOn = null;
  let replaces = '';
  let summary = '';
  let example = '';
  if (frontmatterMatch) {
    const summaryMatch = frontmatterMatch[1].match(/^summary:\s*(.+)$/m);
    if (summaryMatch) summary = summaryMatch[1].trim();
    const exampleMatch = frontmatterMatch[1].match(/^example:\s*(.+)$/m);
    if (exampleMatch) example = exampleMatch[1].trim();
    const descMatch = frontmatterMatch[1].match(/description:\s*(.+)/);
    if (descMatch) description = descMatch[1].trim();
    const tierMatch = frontmatterMatch[1].match(/tier:\s*(.+)/);
    if (tierMatch) tier = tierMatch[1].trim();
    const buildsOnMatch = frontmatterMatch[1].match(/buildsOn:\s*(.+)/);
    if (buildsOnMatch && buildsOnMatch[1].trim() !== 'none') buildsOn = buildsOnMatch[1].trim();
    const replacesMatch = frontmatterMatch[1].match(/replaces:\s*(.+)/);
    if (replacesMatch) replaces = replacesMatch[1].trim();
  }
  const whenMatch = content.match(/## When to use this skill\n+([\s\S]*?)\n##/);
  const whenToUse = whenMatch ? whenMatch[1].trim().replace(/\s+/g, ' ') : '';
  const ladderMatch = content.match(/## Maturity ladder\n+([\s\S]*?)\n##/);
  const ladder = ladderMatch ? ladderMatch[1].trim() : '';
  return { description, summary, example, whenToUse, tier, buildsOn, replaces, ladder };
}

function extractSection(content, heading) {
  const re = new RegExp(`## ${heading}\\n+([\\s\\S]*?)(\\n## |$)`);
  const match = content.match(re);
  return match ? match[1].trim() : '';
}

function logLine(file, line) {
  fs.appendFileSync(path.join(ROOT, 'logs', file), line + '\n');
}

function appendMemory(memoryPath, skillName, status, outputFilename, appsUsed, brief) {
  const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
  // The brief line is what memory retrieval searches; without it every entry
  // reads the same and older runs can't be found again.
  const briefLine = brief ? `Brief: ${briefExcerpt(brief)}\n` : '';
  const pointerLine = outputFilename ? `Output: memory/obsidian-vault/output/${outputFilename}\n` : '';
  const appsLine = appsUsed ? `Apps used: ${appsUsed}\n` : '';
  fs.appendFileSync(
    memoryPath,
    `\n## ${timestamp} — ${skillName}\nRun via dashboard. Status: ${status}.\n${briefLine}${pointerLine}${appsLine}`
  );
}

// Skills label length-limited fields as "Headline (max 40): text". Counting
// characters exactly is slow and unreliable for the model, so the count is
// filled in here instead: "(max 40)" becomes "(22/40)", or a visible flag
// when the line is over the platform limit.
// When a skill calls an app, the model sometimes writes a line about what
// it is about to do ("Reading the sample data tables now.") before the
// tool call, and that line ends up at the top of the draft. Drop such
// opening lines (and a "---" right after them). Lines that report what was
// checked ("Checked the content calendar: ...") are kept.
function dropNarration(output) {
  const lines = String(output || '').split('\n');
  let i = 0;
  const NARRATION = /^(reading|let me|i'll|i will|i'm going to|now (reading|checking|drafting)|checking|looking at|pulling|fetching|first,? i)\b.{0,160}$/i;
  while (i < lines.length && (!lines[i].trim() || NARRATION.test(lines[i].trim()))) i++;
  if (i === 0 || !lines.slice(0, i).some((l) => l.trim())) {
    // A draft that simply opens with a "---" rule loses that rule too.
    if (!/^-{3,}\s*$/.test(lines[i] || '')) return output;
    i++;
    while (i < lines.length && !lines[i].trim()) i++;
  }
  while (i < lines.length && (!lines[i].trim() || /^-{3,}\s*$/.test(lines[i]))) i++;
  return lines.slice(i).join('\n');
}

// Some skills show their output format inside a ``` block, and the model
// then wraps the whole draft in one. The owner would see the ``` lines in
// the editor and in All drafts, so a fence around the WHOLE draft is
// removed. A code block inside the draft is left alone.
// Also when the model wrote a short remark around that one block (e.g.
// "All prices come from menu.pdf."): the draft comes out of the block and
// the remark is kept at the end as a note.
function unwrapFence(output) {
  const text = String(output || '');
  const lines = text.replace(/\s+$/, '').split('\n');
  const fences = lines.map((l, i) => (/^```[\w-]*\s*$/.test(l) ? i : -1)).filter((i) => i >= 0);
  if (fences.length !== 2 || !/^```\s*$/.test(lines[fences[1]])) return output;
  const [a, b] = fences;
  const inner = lines.slice(a + 1, b).join('\n').trim();
  const outside = [...lines.slice(0, a), ...lines.slice(b + 1)]
    .filter((l) => !/^\s*-{3,}\s*$/.test(l)).join('\n').trim();
  if (!inner || outside.length > 400 || outside.length * 2 > inner.length) return output;
  return `${inner}${outside ? `\n\nNote: ${outside.replace(/\s*\n+\s*/g, ' ')}` : ''}\n`;
}

// Drafts written before the closing 'Draft only' line was dropped still have
// it; it is hidden when a draft is shown (the file itself is left as it was).
function shownBody(body) {
  return unwrapLines(body).split('\n')
    .filter((l) => !/^\s*(\*\*)?(Note:\s*)?Draft only — review before (publishing|adopting[^.]*)\.?(\*\*)?\s*$/i.test(l))
    .join('\n')
    .replace(/(^|\n)(\s*Note:\s*)Draft only — review before publishing\.\s*/g, '$1$2');
}

function applyCharCounts(output) {
  return output.replace(/^(.*?)\(max (\d+)\):[ \t]*(.+)$/gm, (line, label, maxStr, text) => {
    const max = Number(maxStr);
    // Drop any count the model wrote itself, e.g. "... (26 chars)".
    const clean = text.trim().replace(/\s*\(\d+\s*(?:chars?|characters)\)$/i, '');
    const length = Array.from(clean).length;
    const counted = `${label}(${length}/${max}): ${clean}`;
    return length > max ? `${counted}  ⚠ OVER LIMIT by ${length - max} — shorten before use` : counted;
  });
}

// runClaude(prompt, callback) or runClaude(prompt, connectorRun, callback).
// With a connectorRun (from CONNECTORS.forRun), the CLI gets only those apps'
// MCP servers and allowed tools and returns stream-json, which is parsed so
// callers still receive plain text, plus the list of app tools that were called.
function runClaude(prompt, connectorRun, callback) {
  if (PREVIEW) {
    const cb = typeof connectorRun === 'function' ? connectorRun : callback;
    return setImmediate(() => cb(new Error('This is a look-only copy: the assistant is not run here.'), '', '', []));
  }
  if (typeof connectorRun === 'function') {
    callback = connectorRun;
    connectorRun = null;
  }
  // The prompt goes in through stdin, not as an argument: Windows caps a
  // command line at ~32k characters, and a long prompt (brand + memory +
  // skill + brief) made spawn throw ENAMETOOLONG and crash the server.
  // A plain run may ask for a longer time limit: { timeoutMs } with no args.
  if (connectorRun && !connectorRun.args) {
    const longer = connectorRun.timeoutMs;
    connectorRun = null;
    if (longer) return runClaudePlain(prompt, longer, callback);
  }
  return runClaudePlain(prompt, null, callback, connectorRun);
}

// The apps a run opens, told to the owner as it happens ("Searching the web").
function watchTools(stream, names, step) {
  let rest = '';
  stream.on('data', (chunk) => {
    const lines = (rest + chunk).split('\n');
    rest = lines.pop();
    for (const line of lines) {
      if (!line.includes('"tool_use"')) continue;
      let msg;
      try { msg = JSON.parse(line); } catch (err) { continue; }
      for (const b of (msg.message && msg.message.content) || []) {
        if (b.type !== 'tool_use') continue;
        const app = /^mcp__([^_].*?)__/.exec(b.name);
        if (b.name === 'WebSearch') step('Searching the web');
        else if (app) step(`Looking in ${names[app[1]] || app[1]}`);
      }
    }
  });
}

const { createApiRunner } = require('./claude-api-run');
const API_RUNNER = VIA_API ? createApiRunner({ root: ROOT }) : null;
const { OFF_MESSAGE } = require('./online');

function runClaudePlain(prompt, timeoutMs, callback, connectorRun = null) {
  if (VIA_API) {
    // Only a web search may be given here; connected apps need the program.
    const web = Boolean(connectorRun && connectorRun.names && connectorRun.names['builtin:WebSearch']);
    if (connectorRun && !web) return setImmediate(() => callback(new Error(OFF_MESSAGE), '', OFF_MESSAGE, []));
    if (ONLINE && !ONLINE.takeRun()) return setImmediate(() => callback(new Error('Daily limit of Claude runs reached.'), '', '', []));
    const step = RUNS.stepper();
    if (web) step('Searching the web');
    API_RUNNER.run({ prompt, model: SETTINGS.model, web }).then(
      ({ text, calls, outputs }) => (connectorRun ? callback(null, text, '', calls, [], outputs) : callback(null, text, '', [])),
      (err) => callback(err, '', String(err.message || err), []),
    );
    return undefined;
  }
  const args = ['-p', '--model', SETTINGS.model, ...(connectorRun ? connectorRun.args : ONLINE ? [] : PLAIN_RUN_ARGS)];
  const options = connectorRun
    ? { cwd: ROOT, timeout: connectorRun.timeoutMs || CONNECTOR_TIMEOUT_MS, env: connectorRun.env, maxBuffer: 20 * 1024 * 1024 }
    : { cwd: ROOT, timeout: timeoutMs || TIMEOUT_MS, maxBuffer: 20 * 1024 * 1024 };
  if (ONLINE) {
    if (!ONLINE.takeRun()) return setImmediate(() => callback(new Error('Daily limit of Claude runs reached.'), '', '', []));
    args.push(...ONLINE.baseArgs, ...(connectorRun ? [] : ONLINE.runArgs));
    options.env = ONLINE.childEnv();
  }
  // CLEAN_RUNS=1 (evaluation only, scripts/eval-run.js uses the same): the run
  // sees the prompt built here and nothing from this computer's own Claude
  // set-up (personal CLAUDE.md, Claude's notes, online apps).
  if (process.env.CLEAN_RUNS === '1') {
    args.push('--setting-sources', 'project', '--settings', '{"claudeMdExcludes":["**/.claude/CLAUDE.md"]}');
    options.env = { ...(options.env || process.env), CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' };
  }
  const step = RUNS.stepper();
  // In line with every other run (work-locks.js): at most a few at once.
  CLAUDE_LINE.run((release) => {
    let child;
    try {
      child = execFile('claude', args, options, (err, stdout, stderr) => {
        release();
        if (!connectorRun) return callback(err, stdout, stderr, []);
        const parsed = CONNECTORS.parseStream(stdout, connectorRun.names);
        const runErr = err || (parsed.isError ? new Error(`Run ended with an error: ${parsed.result.slice(0, 300)}`) : null);
        callback(runErr, parsed.result, stderr, parsed.calls, parsed.liveTools, parsed.outputs);
      });
    } catch (spawnErr) {
      // A failed spawn fails this one run, never the whole server.
      release();
      return setImmediate(() => callback(spawnErr, '', String(spawnErr.message || spawnErr), []));
    }
    if (connectorRun && child.stdout) watchTools(child.stdout, connectorRun.names, step);
    child.stdin.on('error', () => {}); // the CLI exiting early must not crash the server
    child.stdin.end(prompt);
    return undefined;
  }, { onWait: (n) => step(n === 1 ? 'Waiting for one other job to finish' : `Waiting in line (${n} jobs ahead)`) });
}
// The waiting line for AI runs: settings.json "maxRuns" at once, else 3.
const CLAUDE_LINE = createQueue({ max: () => SETTINGS.maxRuns || 3 });

function isValidSkillName(name) {
  return typeof name === 'string' && /^[a-z0-9-]+$/.test(name) && Object.prototype.hasOwnProperty.call(SKILL_INDEX, name);
}

function getMemoryTail(memoryPath, maxEntries) {
  const fullMemory = fs.readFileSync(memoryPath, 'utf8');
  const blocks = fullMemory.split(/(?=^## )/m);
  const header = blocks[0].trimEnd();
  const entries = blocks.slice(1);
  const tailEntries = entries.slice(-maxEntries);
  return [header, ...tailEntries].join('\n').trimEnd();
}

// Skills that plan or write ads get this business's ad results, computed by
// ads.js, so figures in drafts are exact (and marked as sample data when so).
const AD_SKILLS = new Set(['ad-creative', 'performance-mining', 'content-strategy-and-bets']);

app.post('/run-skill', async (req, res) => {
  const { skillName, brief, clientName, referenceFile, taskId, files } = req.body || {};
  const business = typeof clientName === 'string' ? clientName : '';
  const adsBlock = AD_SKILLS.has(skillName) && isKnownBusiness(business) ? await ADS.promptBlock(business) : '';
  runSkill({ skillName, brief, clientName, referenceFile, taskId, adsBlock, files }, (err, result) => {
    if (err) return res.status(err.status || 500).json({ error: err.error });
    res.json(result);
  });
});

// One skill run: builds the prompt, runs the CLI, saves the draft, writes
// memory, and links the draft to any Outbox actions the run prepared and to
// the weekly-plan task it was started from. done(err, { output, appCalls,
// filename }); err is { status, error }.
function runSkill({ skillName, brief, clientName, referenceFile, taskId, referenceNote, adsBlock, files, doing }, done) {
  const startedAt = Date.now();

  if (!isValidSkillName(skillName)) {
    return done({ status: 400, error: 'Unknown or invalid skill name.' });
  }
  if (typeof brief !== 'string' || brief.trim().length === 0) {
    return done({ status: 400, error: 'Brief is required.' });
  }

  let claudeMdPath = path.join(ROOT, 'CLAUDE.md');
  let brandMdPath = path.join(ROOT, 'BRAND.md');
  let memoryPath = path.join(ROOT, 'MEMORY.md');

  if (typeof clientName === 'string' && clientName.trim().length > 0) {
    const clientContext = resolveClientContext(clientName);
    if (!clientContext) {
      return done({ status: 400, error: 'Unknown client.' });
    }
    ({ claudeMdPath, brandMdPath, memoryPath } = clientContext);
  }

  // A founder can explicitly attach one prior draft to build on (e.g. "review
  // this caption") rather than retyping it. MEMORY.md only ever holds a
  // one-line summary of past runs, so the full text has to be read here, on
  // demand, rather than injected into every prompt by default.
  let referenceBlock = '';
  if (typeof referenceFile === 'string' && referenceFile.trim().length > 0) {
    if (HISTORY_FILENAME_RE.test(referenceFile)) {
      const referencePath = path.join(OUTPUT_DIR, referenceFile);
      if (path.dirname(referencePath) === OUTPUT_DIR) {
        try {
          const referenceParsed = parseOutputFile(fs.readFileSync(referencePath, 'utf8'));
          const referenceMatch = referenceFile.match(HISTORY_FILENAME_RE);
          const referenceSkill = referenceParsed.skill || (referenceMatch && referenceMatch[2]) || 'unknown skill';
          referenceBlock = [
            ``,
            `--- REFERENCED PRIOR OUTPUT (${referenceNote || 'explicitly attached by the founder'}, from "${referenceSkill}") ---`,
            referenceParsed.body.trim(),
            `--- END REFERENCED PRIOR OUTPUT ---`,
          ].join('\n');
        } catch (err) {
          // Reference file vanished or unreadable — proceed without it
          // rather than failing the whole run over an optional attachment.
        }
      }
    }
  }

  const claudeMd = fs.readFileSync(claudeMdPath, 'utf8')
    .split('## Git workflow')[0].trimEnd();
  const brandMd = fs.readFileSync(brandMdPath, 'utf8');
  const memory = selectMemory(fs.readFileSync(memoryPath, 'utf8'), { skillName, brief }, MEMORY_SETTINGS);
  logLine('memory.log', `${new Date().toISOString()} ${skillName} ${clientName || 'root'} mode=${MEMORY_SETTINGS.mode} total=${memory.total} chosen=${memory.selected.map((s) => `${s.index}${s.reason === 'relevant' ? '*' : ''}`).join(',')}`);
  // active-todos.md is the root profile's (AP Hair's) own list — never inject it into another
  // business's prompt.
  const isClientRun = typeof clientName === 'string' && clientName.trim().length > 0;
  const activeTodos = isClientRun
    ? 'None.'
    : fs.readFileSync(path.join(ROOT, 'memory', 'active-todos.md'), 'utf8');
  const skillMd = skillForPrompt(SKILL_INDEX[skillName].path);
  const connectorRun = CONNECTORS.forRun(skillName, isClientRun ? clientName : '');
  // Files the owner attached to this brief (only this business's own).
  const attached = FILES.forRun(isClientRun ? clientName : '', files);
  // Shown to the owner while they wait, as each thing is really done.
  const step = RUNS.stepper();
  step('Read your brand profile');
  const lib = LIBRARY.get(isClientRun ? clientName : '');
  if (['facts', 'products', 'contacts', 'answers'].some((k) => (lib[k] || []).length)) step('Read your Shop and facts');
  if (memory.selected.length) step('Read your past work');
  if (attached.names.length) step('Read the files you added');
  // What the business's own records show (business-context.js).
  let records = '';
  try { records = businessContextFor(isClientRun ? clientName : ''); } catch (err) { records = ''; }
  if (records) step('Read what your records show');
  if (adsBlock) step('Read your ad results');
  step(doing || 'Writing');
  const prompt = [
    `Use the "${skillName}" skill as defined below. Follow its process and`,
    `output format exactly. Reply with the output only — no preamble about`,
    `what you're reading or doing, and no follow-up offers after it. If`,
    `required inputs are missing, reply only with what you need.`,
    `Never break a line in the middle of a sentence: write each paragraph`,
    `and each list point on one line, and start a new line only where the`,
    `reader should see one.`,
    `Never describe the business or product with qualities that neither the`,
    `brief nor BRAND.md states (e.g. "fresh", "homemade", "premium", "best"),`,
    `and never say what a product, set, or service includes (items,`,
    `ingredients, sizes, steps) beyond what the brief says.`,
    PAST_OFFER_RULE,
    ``,
    `--- AGENT CONTEXT (CLAUDE.md) ---`,
    claudeMd,
    `--- BRAND GUIDE (BRAND.md) ---`,
    brandMd,
    `--- SESSION MEMORY (${memory.label}) ---`,
    memory.text,
    `--- ACTIVE TODOS ---`,
    activeTodos,
    LIBRARY.promptBlock(isClientRun ? clientName : ''),
    `--- BUSINESS TYPE ---`,
    businessTypeLine(readBusinessType(isClientRun ? clientName : '')),
    records,
    ...(connectorRun ? [connectorRun.promptBlock] : []),
    `--- SKILL DEFINITION ---`,
    skillMd,
    `--- END SKILL DEFINITION ---`,
    MAKECARDS.promptBlock(skillName),
    referenceBlock,
    attached.block,
    adsBlock || '',
    ``,
    `Brief: ${brief}`,
  ].join('\n');

  // SAVE_PROMPTS=1 keeps the exact assembled prompt, so an evaluation can send
  // the same text to other models (scripts/model-compare.js). Off by default:
  // prompts hold the business's brand profile, memory and library.
  if (process.env.SAVE_PROMPTS === '1') {
    const dir = path.join(ROOT, 'logs', 'prompts');
    fs.mkdirSync(dir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    fs.writeFileSync(path.join(dir, `${stamp}_${clientName || 'root'}_${skillName}.txt`), prompt);
  }

  runClaude(prompt, connectorRun, (err, stdout, stderr, appCalls) => {
    const appsUsed = describeAppCalls(appCalls);
    if (appsUsed) logLine('connectors.log', `${new Date().toISOString()} ${skillName} ${clientName || 'root'} ${appsUsed}`);
    const durationMs = Date.now() - startedAt;
    logLine('timing.log', `${new Date().toISOString()} ${skillName} ${durationMs}ms`);

    if (err) {
      logLine('invocations.log', `${new Date().toISOString()} ${skillName} FAIL`);
      // stderr often holds only CLI warnings, so record the exit details and
      // stdout too — the actual failure reason is usually in one of those.
      logLine('errors.log', `[${new Date().toISOString()}] [${skillName}] code=${err.code} killed=${err.killed} signal=${err.signal}\n${err.message}\nstdout: ${(stdout || '').slice(0, 500)}\nstderr: ${stderr}`);
      appendMemory(memoryPath, skillName, 'failed', null, appsUsed, brief);
      // A run stopped by the time limit gets its own message, so the owner
      // knows to try again (often with a shorter brief), not that it broke.
      const minutes = Math.round((connectorRun ? CONNECTOR_TIMEOUT_MS : TIMEOUT_MS) / 60000);
      if (err.killed) return done({ status: 504, error: `This took longer than ${minutes} minutes, so it was stopped. Nothing was saved. Try again: a shorter request is usually quicker.` });
      return done({ status: 500, error: 'The draft could not be written this time. Nothing was saved. Please try again.' });
    }

    const timestampSlug = Date.now();
    const hasClient = typeof clientName === 'string' && clientName.trim().length > 0;
    const filenamePrefix = hasClient ? `${clientName}__` : '';
    const outputFilename = `${filenamePrefix}${skillName}-${timestampSlug}.md`;
    const outputPath = path.join(OUTPUT_DIR, outputFilename);
    // The ```make block is taken out of the text and checked against the
    // catalog; only cards that pass are kept, the rest are logged.
    const made = MAKECARDS.extractMakeCards(stdout, skillName);
    if (made.cards.length || made.dropped.length) {
      logLine('makecards.log', `${new Date().toISOString()} ${skillName} ${clientName || 'root'} ${outputFilename} kept=${made.cards.map((c) => c.type).join(',') || '-'}${made.dropped.length ? ` dropped=${JSON.stringify(made.dropped)}` : ''}`);
    }
    const frontmatter = buildOutputFrontmatter({
      status: 'draft',
      skill: skillName,
      client: hasClient ? clientName : null,
      timestamp: timestampSlug,
      apps: appsUsed,
      brief,
      make: MAKECARDS.encodeCards(made.cards),
      files: attached.names,
    });
    const output = applyCharCounts(unwrapFence(unwrapLines(dropNarration(made.text))));
    writeSafe(outputPath, frontmatter + output);

    logLine('invocations.log', `${new Date().toISOString()} ${skillName} SUCCESS`);
    appendMemory(memoryPath, skillName, 'success', outputFilename, appsUsed, brief);

    // Sends this run prepared point back to this draft, so the Outbox and
    // Drafts can show one another.
    ACTIONS.linkDraft({ business: hasClient ? clientName : '', skill: skillName, since: startedAt, draft: outputFilename });
    // A short reply ending in "?" is the skill asking for a missing input
    // (e.g. "Instagram or Facebook?"), not a draft: it stays in All drafts but
    // is not put on the post, so the post's step stays "to do".
    const trimmed = String(output || '').replace(/Draft only[^\n]*$/i, '').trim();
    const asking = trimmed.length < 600 && trimmed.endsWith('?');
    if (taskId && !asking) PLANS.linkDraft(hasClient ? clientName : '', taskId, outputFilename, skillName);

    done(null, { output, appCalls, filename: outputFilename, make: made.cards });
  });
}

// The display name comes from the business's CLAUDE.md heading, so names
// like "KL Bakes" aren't mangled by re-capitalising the folder name.
// A folder whose business.json says "hidden" (the simulated agency kept for
// the evaluation) still runs but is not offered in the business menu.
function isHidden(name) {
  try { return JSON.parse(fs.readFileSync(path.join(CLIENTS_DIR, name, 'business.json'), 'utf8')).hidden === true; } catch (err) { return false; }
}

app.get('/clients', (req, res) => {
  res.json(listClients().filter((name) => !isHidden(name)).map((name) => {
    const claudeMd = fs.readFileSync(path.join(CLIENTS_DIR, name, 'CLAUDE.md'), 'utf8');
    const heading = claudeMd.match(/^#\s*(.+)/m);
    const label = heading ? heading[1].split('—')[0].trim() : name;
    return { name, label };
  }));
});

/* ---------- Connected apps (MCP) ---------- */

// '' is the root profile (AP Hair); anything else must be an existing business.
function isKnownBusiness(clientName) {
  return clientName === '' || (typeof clientName === 'string' && Boolean(resolveClientContext(clientName)));
}

/* ---------- Approvals: send / publish only after the owner says yes ---------- */
// Design follows pendpost (github.com/pendpost/pendpost, MIT): actions wait
// for a human decision in the dashboard, there is an activity log, a
// pause-all switch, and a brand check before approval. Unlike pendpost,
// approving is not a tool the model can call: only these HTTP routes,
// reachable from the dashboard page, can approve.
// Every step is also told to open pages (live updates); that never stops a step.
const ACTIONS = createActions(ROOT, {
  onLog: (line) => {
    if (typeof liveTell === 'function') liveTell(line.business === 'marketing-os' ? '' : line.business, 'actions');
  },
});
// The online copy keeps its data on the host's own disk.
const BACKUPS = ONLINE ? null : createBackups({ root: ROOT });
// Facebook and Instagram posts go out from Marketing OS itself
// (connectors/meta-post), only after the owner approves each one.
const SCHEDULER = createPublisher({ root: ROOT, actions: ACTIONS, settings: SETTINGS, labelFor: (name) => businessLabel(name), paused: () => actionsPaused(), isLinked: (b) => CONNECTORS.list(b).some((a) => a.id === 'meta-post' && a.linked) });
const POSTS_CONNECTOR = SCHEDULER.CONNECTOR;
// Email posts with a time (email-posts.js): the same wait, for Gmail.
const EMAIL_SCHEDULER = EMAIL_POSTS.createEmailPosts({
  actions: ACTIONS,
  run: (a) => executorFor('gmail').run(a),
  allowed: (b) => CUSTOMERS.broadcastLists(b, { channel: 'email' }).lists.flat().map((c) => c.email),
  ready: (b) => emailPostStatus(b).ready,
  paused: () => actionsPaused(),
});
// What can wait for its time, and who moves or cancels it.
const schedulerFor = (item) => (!item ? null : item.connector === POSTS_CONNECTOR ? SCHEDULER : EMAIL_POSTS.isEmailPost(item) ? EMAIL_SCHEDULER : null);
const ADS = createAds({
  root: ROOT, clientsDir: CLIENTS_DIR, settings: SETTINGS, connectors: CONNECTORS, adsFetch,
  sample: JSON.parse(fs.readFileSync(path.join(ROOT, 'connectors', 'sample-data', 'ads-sample.json'), 'utf8')),
});
// Advertise (connectors/meta-ads): pays Meta to show a published post to more
// people, only after the owner approves the money. Test mode until switched.
// One monthly pot for every app's ads (ad-budget.js, 13 Dec 2026): Meta
// here, TikTok and YouTube run by the server (app-ads.js, Test until the
// owner switches each to Real), Shopee, Lazada and Xiaohongshu guided.
// The same message is written once a day at most (19 Dec 2026): "no ad
// account connected yet" came every 10 minutes and buried real errors.
const AD_LOGGED = new Map();
const adLog = (m) => {
  const key = String(m).replace(/\b[a-f0-9]{8,}\b/g, '#');
  const last = AD_LOGGED.get(key) || 0;
  if (Date.now() - last < 24 * 3600000) return;
  AD_LOGGED.set(key, Date.now());
  if (AD_LOGGED.size > 500) AD_LOGGED.delete(AD_LOGGED.keys().next().value);
  logLine('errors.log', `[${new Date().toISOString()}] [advertise] ${m}`);
};
const FX = createFxRate({ root: ROOT, log: adLog });
const APP_TOKENS = createAppTokens({ root: ROOT });
const AD_APPS = {
  tiktok: createTiktokAds({
    settings: SETTINGS, fx: FX, labelFor: (name) => businessLabel(name),
    pretend: createTiktokPretend({ file: path.join(ROOT, 'actions', 'tiktok-ads-test.json'), minDayRm: () => { const r = FX.usdToMyr(); return r ? 20 * r.rate : 0; } }),
  }),
  google: createGoogleAds({
    settings: SETTINGS, labelFor: (name) => businessLabel(name), tokenFor: (name) => APP_TOKENS.google(name),
    pretend: createGooglePretend({ file: path.join(ROOT, 'actions', 'google-ads-test.json') }),
    mediaFile: (b, id) => { const f = MEDIA.fileOf(b, id); return f && /^image\//.test(f.mime) ? { data: fs.readFileSync(f.path), mime: f.mime } : null; },
  }),
};
const AD_BUDGET = createAdBudget({
  root: ROOT, clientsDir: CLIENTS_DIR,
  sources: [(b) => BOOSTS.rows(b), (b) => APP_ADS.rows(b)],
  minimums: { tiktok: (b, m) => AD_APPS.tiktok.minDaySen(b, m) },
  liveReady: { meta: (b) => BOOSTS.account(b), tiktok: (b) => AD_APPS.tiktok.account(b), google: (b) => AD_APPS.google.account(b) },
});
const BOOSTS = createBoosts({
  root: ROOT, clientsDir: CLIENTS_DIR, settings: SETTINGS, actions: ACTIONS, scheduler: SCHEDULER, budget: AD_BUDGET,
  labelFor: (name) => businessLabel(name), paused: () => actionsPaused(), log: adLog,
});
// Ad campaigns: groups of ads on any app with their own money and dates.
const AD_CAMPAIGNS = createAdCampaigns({ root: ROOT });
const APP_ADS = createAppAds({ root: ROOT, actions: ACTIONS, budget: AD_BUDGET, adapters: AD_APPS, labelFor: (name) => businessLabel(name), paused: () => actionsPaused(), log: adLog });
// A post's video to the TikTok inbox (draft) or YouTube (private), after Approve.
const APP_POSTS = createAppPosts({
  actions: ACTIONS, settings: SETTINGS, tokens: APP_TOKENS, labelFor: (name) => businessLabel(name), paused: () => actionsPaused(),
  media: { list: (b) => MEDIA.list(b), fileOf: (b, id) => MEDIA.fileOf(b, id) },
  isLinked: (b, id) => CONNECTORS.list(b).some((a) => a.id === id && a.linked),
});
// Ads over an app's cap or its most-for-one-ad: only the owner approves.
const ownerOnlyWhy = (item) => BOOSTS.ownerNeeded(item) || APP_ADS.ownerNeeded(item);
// Posts and ads: only the owner approves them (19 Dec 2026, the owner's
// choice after a tester's question). A worker makes the post and asks the
// owner; customer replies a worker may still send.
const isPostOrAd = (item) => Boolean(item) && (item.connector === SCHEDULER.CONNECTOR || EMAIL_POSTS.isEmailPost(item) || APP_POSTS.isAppPost(item) || BOOSTS.isBoost(item) || APP_ADS.isAppAd(item));
const OWNER_APPROVES = 'Only the owner approves posts and ads. It is sent to them and waits in their Needs you.';
// A worker's post or ad goes to the owner: once, with who asked.
function askOwner(item, req, why = '') {
  if (!item.askedOwner) ACTIONS.mark(item.id, { askedOwner: { by: who(req), at: new Date().toISOString() } });
  if (!item.askedOwner) ACTIONS.note(item.id, 'asked the owner', { by: who(req), result: why || 'A post or ad for the owner to approve.' });
}
// The owner says no to (or cancels) what a worker made: it goes back to them
// with the reason, to change and ask again.
function sendBack(item, req, reason) {
  if (shownRole(req) !== 'admin' || !item.proposedBy || /^owner\b/i.test(item.proposedBy)) return;
  const why = String(reason || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  ACTIONS.mark(item.id, { sentBack: { by: who(req), why, at: new Date().toISOString() } });
  ACTIONS.note(item.id, 'sent back', { by: who(req), result: why || 'No reason given.' });
}
const PAUSE_FILE = path.join(ROOT, 'actions', 'PAUSED');
const APPROVER = 'owner (dashboard)';

function actionsPaused() { return fs.existsSync(PAUSE_FILE); }

// Only the dashboard page (same origin) may approve, reject, or pause.
function fromDashboard(req) {
  const origin = req.get('origin') || '';
  return req.get('x-requested-with') === 'dashboard'
    && (ONLINE ? ONLINE.origins : [`http://localhost:${PORT}`, `http://127.0.0.1:${PORT}`]).includes(origin);
}

function executorFor(connectorId) {
  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'connectors.json'), 'utf8'));
  const entry = catalog[connectorId];
  if (!entry || !entry.executor) return null;
  const file = path.resolve(ROOT, entry.executor);
  if (!file.startsWith(path.join(ROOT, 'connectors') + path.sep)) return null;
  return require(file);
}

// Brand check before approval (brand-check.js), on the exact text that would
// go out, against the brief kept with its draft.
const CHECK = createBrandCheck({
  library: LIBRARY,
  brandPathOf: (b) => (b ? resolveClientContext(b) : { brandMdPath: path.join(ROOT, 'BRAND.md') }).brandMdPath,
  competitorsOf: (b) => { try { return DASH.competitorsData(b).competitors.map((c) => c.name); } catch (err) { return []; } },
});
function brandCheck(action) {
  return CHECK({ ...action, brief: action.brief || (readDraft(action.draft) || {}).brief || '' });
}

function actionView(a) {
  const { payload, payloadHash, ...rest } = a;
  return {
    ...rest,
    connectorName: connectorName(a.connector),
    warnings: a.status === 'pending' ? brandCheck(a) : [],
    signOff: a.status === 'pending' ? signOffText(a.business || '') : '',
    ownerApproves: isPostOrAd(a),
  };
}

// The app's name as the owner knows it ("Business records"), not its id.
function connectorName(id) {
  const own = { 'meta-ads': 'Facebook and Instagram ads', 'app-ads': 'Ads', 'app-post': 'TikTok and YouTube uploads' }[id];
  if (own) return own;
  try {
    const entry = JSON.parse(fs.readFileSync(path.join(ROOT, 'connectors.json'), 'utf8'))[id];
    return (entry && entry.name) || id;
  } catch (err) {
    return id;
  }
}

// Posts whatever is due (Facebook, Instagram, email). Never fails a page.
async function syncScheduled() {
  if (PREVIEW) return;
  EMAIL_SCHEDULER.tick().catch((err) => logLine('errors.log', `[${new Date().toISOString()}] [email post] ${err.message}`));
  try { await SCHEDULER.tick(); } catch (err) { logLine('errors.log', `[${new Date().toISOString()}] [posting] ${err.message}`); }
}

app.get('/actions', async (req, res) => {
  const client = typeof req.query.client === 'string' ? req.query.client : '';
  if (client && !CLIENT_NAME_RE.test(client)) return res.status(400).json({ error: 'Invalid business.' });
  await syncScheduled();
  res.json({ paused: actionsPaused(), posting: SCHEDULER.status(client), actions: ACTIONS.list(client).map(actionView) });
});

// Activity log for one business, newest first. The root profile is logged
// as "marketing-os"; lines before 10 Dec 2026 used "pixel-and-co".
const ROOT_LOG_NAMES = ['marketing-os', 'pixel-and-co'];
function actionLog(client) {
  let lines = [];
  try { lines = fs.readFileSync(path.join(ROOT, 'logs', 'actions.log'), 'utf8').trim().split('\n'); } catch (err) { /* none yet */ }
  return lines.map((l) => { try { return JSON.parse(l); } catch (err) { return null; } })
    .filter((e) => e && (((client ? e.business === client : ROOT_LOG_NAMES.includes(e.business)) || e.business === 'all')));
}
app.get('/actions/log', (req, res) => {
  const client = typeof req.query.client === 'string' ? req.query.client : '';
  res.json(actionLog(client).reverse().slice(0, 100));
});

app.post('/actions/pause', async (req, res) => {
  if (!fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
  const paused = Boolean(req.body && req.body.paused);
  fs.mkdirSync(path.dirname(PAUSE_FILE), { recursive: true });
  if (paused) fs.writeFileSync(PAUSE_FILE, new Date().toISOString()); else if (fs.existsSync(PAUSE_FILE)) fs.unlinkSync(PAUSE_FILE);
  fs.appendFileSync(path.join(ROOT, 'logs', 'actions.log'), JSON.stringify({ time: new Date().toISOString(), event: paused ? 'paused' : 'resumed', business: 'all', by: who(req) }) + '\n');
  // Scheduled posts wait while paused (the publisher checks the switch);
  // on resume, anything now due goes out.
  if (!paused) syncScheduled();
  // Ads already running are at Meta, so they are stopped there too. Each
  // stays stopped until the owner continues it.
  let ads = { stopped: 0, failed: 0 };
  if (paused) {
    try { ads = await BOOSTS.pauseAll(who(req)); } catch (err) { ads.failed = 1; adLog(err.message); }
    try { const more = await APP_ADS.pauseAll(who(req)); ads.stopped += more.stopped; ads.failed += more.failed; } catch (err) { ads.failed += 1; adLog(err.message); }
  }
  res.json({ paused, ads });
});

/* ---------- Posting to Facebook and Instagram (owner only, no model) ---------- */

function businessLabel(name) {
  if (!name) return ROOT_LABEL;
  try {
    const heading = fs.readFileSync(path.join(CLIENTS_DIR, name, 'CLAUDE.md'), 'utf8').match(/^#\s*(.+)/m);
    return heading ? heading[1].split('—')[0].trim() : name;
  } catch (err) { return name; }
}

app.get('/schedule/status', async (req, res) => {
  const business = typeof req.query.client === 'string' ? req.query.client : '';
  if (!isKnownBusiness(business)) return res.status(400).json({ error: 'Unknown business.' });
  // What the Page token may do (asked from Meta, kept 10 minutes), so the
  // status never says "ready" when a permission is missing.
  await SCHEDULER.permsFor(business).catch(() => null);
  res.json({ ...SCHEDULER.status(business), email: emailPostStatus(business) });
});

// The Schedule form's Check step: saves the post and a pending action.
// Nothing is approved or posted here.
// Email posts go out from the business's Gmail to the customers who agreed
// to updates (Messages → Customers), only after the owner approves.
function emailPostStatus(business) {
  const gmail = CONNECTORS.list(business).find((a) => a.id === 'gmail');
  const ready = Boolean(gmail && gmail.linked && process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
  const sum = CUSTOMERS.summary(business);
  return {
    ready, from: ready ? process.env.GMAIL_USER : '', count: sum.email,
    tags: sum.tags.map((t) => ({ tag: t.tag, count: CUSTOMERS.broadcastLists(business, { tag: t.tag, channel: 'email' }).count })).filter((t) => t.count),
    reason: ready ? '' : 'Switch Gmail on for this business in Settings → Connected apps to send email posts from here.',
  };
}

app.post('/email-post/prepare', mediaRoute((business, body, req) => {
  const st = emailPostStatus(business);
  if (!st.ready) return { error: st.reason };
  const subject = String(body.subject || '').trim();
  const text = String(body.text || '').replace(/\r\n/g, '\n').trim();
  if (!subject) return { error: 'Write a subject line.' };
  if (!text) return { error: 'Write the email.' };
  const tag = typeof body.tag === 'string' ? body.tag : '';
  const people = CUSTOMERS.broadcastLists(business, { tag, channel: 'email' });
  if (!people.count) return { error: 'No customer with an email has agreed to updates yet. Add them in Messages → Customers.' };
  let draft = '';
  if (body.draft) {
    const m = typeof body.draft === 'string' && body.draft.match(HISTORY_FILENAME_RE);
    if (!m || (m[1] || '') !== business || !fs.existsSync(draftPath(body.draft))) return { error: 'That draft is not one of this business\'s drafts.' };
    draft = body.draft;
  }
  // Now, or at a time the owner picked (checked again when it goes).
  let at = '';
  if (body.scheduledAt) {
    const t = EMAIL_SCHEDULER.checkTime(body.scheduledAt);
    if (t.error) return t;
    at = t.iso;
  }
  const to = people.lists[0].map((c) => c.email);
  const action = ACTIONS.propose({
    business, skill: '', connector: 'gmail', action: 'send_email_post', source: 'owner', draft,
    summary: `Email to ${to.length} customer${to.length === 1 ? '' : 's'}${tag ? ` (${tag})` : ''}${at ? `, ${EMAIL_POSTS.localTime(at)}` : ', now'}`,
    preview: [`From: ${st.from}`, `To: ${to.length} customer${to.length === 1 ? '' : 's'} who agreed to updates${tag ? `, group "${tag}"` : ''} (one email each)`, `When: ${at ? EMAIL_POSTS.localTime(at) : 'now, as soon as you approve'}`, `Subject: ${subject}`, '', text, /reply stop|unsubscribe/i.test(text) ? '' : '\nReply STOP to stop getting these emails.'].join('\n').trim(),
    payload: { to, subject, text, ...(at ? { scheduledAt: at } : {}) },
  });
  return { action: actionView(ACTIONS.claim(action.id, who(req)) || action), left: people.left };
}));

app.post('/schedule/prepare', async (req, res) => {
  if (!fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can schedule.' });
  const { clientName, draft, text, platforms, scheduledAt, postNow, media, altText } = req.body || {};
  const business = typeof clientName === 'string' ? clientName : '';
  if (!isKnownBusiness(business)) return res.status(400).json({ error: 'Unknown business.' });
  let skill = '';
  if (draft) {
    const m = typeof draft === 'string' && draft.match(HISTORY_FILENAME_RE);
    if (!m || (m[1] || '') !== business || !fs.existsSync(draftPath(draft))) return res.status(400).json({ error: 'That draft is not one of this business\'s drafts.' });
    skill = m[2];
  }
  try {
    const out = await SCHEDULER.prepare({ business, skill, draft: draft || '', text, platforms, scheduledAt, postNow: postNow === true, media, altText });
    if (out.action) out.action = ACTIONS.claim(out.action.id, who(req)) || out.action;
    if (out.error) return res.status(out.status || 400).json({ error: out.error });
    res.json({ action: actionView(out.action), blockers: out.blockers, mode: out.mode });
  } catch (err) {
    logLine('errors.log', `[${new Date().toISOString()}] [schedule prepare] ${err.message}`);
    res.status(502).json({ error: err.message });
  }
});

app.post('/actions/:id/cancel', async (req, res) => {
  if (!fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can cancel.' });
  if (!(req.body && req.body.confirm === true)) return res.status(400).json({ error: 'Confirm first.' });
  const item = ACTIONS.read(req.params.id);
  if (!schedulerFor(item)) return res.status(404).json({ error: 'Scheduled post not found.' });
  if (!['scheduled', 'failed'].includes(item.status)) return res.status(409).json({ error: `This post is ${item.status}; it can't be cancelled.` });
  try {
    if (isPostOrAd(item) && shownRole(req) !== 'admin' && item.proposedBy !== who(req)) return res.status(403).json({ error: 'Only the owner or the person who made it can cancel this post.' });
    const out = await schedulerFor(item).cancel(item, who(req));
    if (out.error) return res.status(out.status || 400).json({ error: out.error });
    sendBack(item, req, req.body.reason);
    res.json({ action: actionView(ACTIONS.read(item.id) || out.action) });
  } catch (err) { res.status(502).json({ error: err.message }); }
});

app.post('/actions/:id/reschedule', async (req, res) => {
  if (!fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can change the time.' });
  const { scheduledAt, confirm } = req.body || {};
  if (confirm !== true) return res.status(400).json({ error: 'Confirm first.' });
  if (actionsPaused()) return res.status(423).json({ error: 'Sending is paused. Switch it back on in Settings first.' });
  const item = ACTIONS.read(req.params.id);
  if (!schedulerFor(item)) return res.status(404).json({ error: 'Scheduled post not found.' });
  if (!['scheduled', 'failed'].includes(item.status)) return res.status(409).json({ error: `This post is ${item.status}; its time can't be changed.` });
  try {
    const out = await schedulerFor(item).reschedule(item, scheduledAt, who(req));
    if (out.error) return res.status(out.status || 400).json({ error: out.error });
    res.json({ action: actionView(out.action) });
  } catch (err) { res.status(502).json({ error: err.message }); }
});

app.post('/actions/:id/decide', async (req, res) => {
  if (!fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can approve or reject.' });
  const { decision, confirm, acknowledgeWarnings, signedOff } = req.body || {};
  if (confirm !== true) return res.status(400).json({ error: 'Confirm the decision first.' });
  const item = ACTIONS.read(req.params.id);
  if (!item) return res.status(404).json({ error: 'Action not found.' });
  // Ads spend money: only an admin approves one (the budget is the admin's).
  if (decision === 'approve') {
    if (actionsPaused()) return res.status(423).json({ error: 'Sending is paused. Switch it back on in Settings first.' });
    if (brandCheck(item).length && acknowledgeWarnings !== true) return res.status(409).json({ error: 'Read the brand check warnings and confirm again.' });
    if (signOffText(item.business || '') && signedOff !== true) return res.status(409).json({ error: 'Tick the sign-off box first.' });
  }
  // Over a limit the owner set: a worker's Approve is refused; the owner's
  // is logged as over the limit. Over the month's pot nobody may (run()
  // refuses it), the owner raises the pot first.
  const overWhy = decision === 'approve' ? ownerOnlyWhy(item) : '';
  if (overWhy && shownRole(req) !== 'admin') return res.status(403).json({ error: `${overWhy} It waits in their Needs you.` });
  // A worker's post or ad: asked of the owner instead. Once asked, closing a
  // window (which rejects what it prepared) must not take it away again.
  if (decision === 'approve' && isPostOrAd(item) && shownRole(req) !== 'admin') {
    if (item.status === 'pending') askOwner(item, req);
    return res.status(403).json({ error: OWNER_APPROVES, asked: true });
  }
  if (decision === 'reject' && item.askedOwner && shownRole(req) !== 'admin') return res.status(409).json({ error: 'This waits for the owner now.' });
  // An ad in a campaign: the campaign must still be on and have its money.
  if (decision === 'approve' && (BOOSTS.isBoost(item) || APP_ADS.isAppAd(item))) {
    const camp = AD_CAMPAIGNS.list(item.business || '').find((c) => c.actions.includes(item.id));
    const why = camp ? AD_CAMPAIGNS.room(item.business || '', camp.id, Number(item.payload && item.payload.totalSen) || 0, allAds(item.business || ''), ACTIONS.list(item.business || ''), item.id) : '';
    if (why) return res.status(409).json({ error: why });
  }
  let executor = null;
  if (decision === 'approve' && !BOOSTS.isBoost(item) && !APP_ADS.isAppAd(item) && !APP_POSTS.isAppPost(item)) {
    executor = executorFor(item.connector);
    if (!executor || !executor.actions.includes(item.action)) return res.status(400).json({ error: `No executor for ${item.connector} / ${item.action}.` });
  }
  const by = `${decision === 'approve' && signedOff === true && signOffText(item.business || '') ? `${who(req)}, signed off` : who(req)}${overWhy ? ', over a limit' : ''}`;
  if (overWhy) ACTIONS.note(item.id, 'over a limit', { by: who(req), result: overWhy });
  const out = await ACTIONS.decide(req.params.id, decision, (a) => (BOOSTS.isBoost(a) ? BOOSTS.run(a) : APP_ADS.isAppAd(a) ? APP_ADS.run(a) : APP_POSTS.isAppPost(a) ? APP_POSTS.run(a) : EMAIL_POSTS.isEmailPost(a) ? EMAIL_SCHEDULER.approved(a) : a.connector === 'meta-dm' ? executor.run(a, { creds: SCHEDULER.credsFor(a.business || '') }) : executor.run(a)), by);
  if (out.error) return res.status(out.status || 400).json({ error: out.error });
  if (decision === 'reject') sendBack(item, req, req.body.reason);
  // A rejected post's saved photo is removed. An approved post that is due
  // now (Post now) goes out at once, so the answer says what happened.
  if (item.connector === POSTS_CONNECTOR) {
    if (decision === 'reject') await SCHEDULER.discard(item).catch(() => {});
    else if (out.action.status === 'scheduled' && Date.parse(out.action.payload.scheduledAt) <= Date.now() + 1000) {
      await SCHEDULER.tick({ id: item.id }).catch(() => {});
      return res.json({ action: actionView(ACTIONS.read(item.id) || out.action) });
    }
  }
  res.json({ action: actionView(out.action) });
});

// A worker's ad over a limit: left waiting, and the owner is told in the bell.
app.post('/actions/:id/ask-owner', (req, res) => {
  if (!fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
  const item = ACTIONS.read(req.params.id);
  if (!item || item.status !== 'pending') return res.status(404).json({ error: 'That is no longer waiting.' });
  const why = ownerOnlyWhy(item);
  if (!why && !(isPostOrAd(item) && shownRole(req) !== 'admin')) return res.status(400).json({ error: 'This one fits the limits: you can approve it yourself.' });
  askOwner(item, req, why);
  res.json({ ok: true });
});

app.get('/connectors', (req, res) => {
  const clientName = typeof req.query.client === 'string' ? req.query.client : '';
  if (!isKnownBusiness(clientName)) return res.status(400).json({ error: 'Unknown business.' });
  res.json(CONNECTORS.list(clientName).map((a) => ({ ...a, tokens: a.status === 'ready' ? TOKEN_EXPIRY.forApp(a.id) : [] })));
});

app.put('/connectors/:id', (req, res) => {
  const { clientName = '', linked } = req.body || {};
  if (!isKnownBusiness(clientName)) return res.status(400).json({ error: 'Unknown business.' });
  const result = CONNECTORS.setLinked(req.params.id, clientName, Boolean(linked));
  if (result.error) return res.status(400).json(result);
  logLine('connectors.log', `${new Date().toISOString()} ${linked ? 'link' : 'unlink'} ${req.params.id} ${clientName || 'root'}`);
  res.json(result);
});

// Settings → Connected apps → Connect (env-keys.js): which keys an app needs
// and whether each is set. Values never come back to the page.
app.get('/connectors/:id/keys', (req, res) => {
  const clientName = typeof req.query.client === 'string' ? req.query.client : '';
  if (!isKnownBusiness(clientName)) return res.status(400).json({ error: 'Unknown business.' });
  const fields = ENV_KEYS.fields(req.params.id, clientName);
  if (!fields) return res.status(404).json({ error: 'This app has no keys to add here.' });
  res.set('Cache-Control', 'no-store').json({ fields });
});

// The owner's (team.js: /connectors/ is set-up): save the keys pasted in,
// keep the rest of .env, then say whether the app is ready.
app.post('/connectors/:id/keys', (req, res) => {
  if (PREVIEW || ONLINE) return res.status(403).json({ error: 'This needs Marketing OS installed on your own computer.' });
  const { clientName = '', values = {} } = req.body || {};
  if (!isKnownBusiness(clientName)) return res.status(400).json({ error: 'Unknown business.' });
  if (!values || typeof values !== 'object' || Array.isArray(values)) return res.status(400).json({ error: 'Paste at least one key first.' });
  let out;
  try { out = ENV_KEYS.save(req.params.id, clientName, values); } catch (err) { return res.status(500).json({ error: `Could not save the keys: ${err.message}` }); }
  if (out.error) return res.status(400).json(out);
  logLine('connectors.log', `${new Date().toISOString()} keys ${req.params.id} ${clientName || 'root'} ${out.saved} saved by ${memberName(req) || 'owner'}`);
  const app = CONNECTORS.list(clientName).find((a) => a.id === req.params.id) || ENV_KEYS.extra(clientName).find((a) => a.id === req.params.id);
  res.json({ ok: true, fields: out.fields, status: app ? app.status : 'needs-setup' });
});

// Settings → AI keys: keys that are not a connected app (Gemini).
app.get('/ai-keys', (req, res) => {
  const clientName = typeof req.query.client === 'string' ? req.query.client : '';
  if (!isKnownBusiness(clientName)) return res.status(400).json({ error: 'Unknown business.' });
  res.set('Cache-Control', 'no-store').json(ENV_KEYS.extra(clientName));
});

// A quick, read-only check that an app's server starts and answers.
app.post('/connectors/:id/test', async (req, res) => {
  const startedAt = Date.now();
  // Gmail has no AI app server: sign in and count recent emails, read-only.
  if (req.params.id === 'gmail') {
    try {
      const mails = await readGmail({ user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD });
      return res.json({ ok: true, summary: `Signed in to Gmail. ${mails.length} email${mails.length === 1 ? '' : 's'} from people in the last 7 days; nothing was marked read.`, appCalls: [], ms: Date.now() - startedAt, unclassified: [] });
    } catch (err) {
      return res.status(502).json({ error: /auth|credentials|login/i.test(err.message || '') ? 'Gmail refused the sign-in. Check the Gmail address and App password in Settings → Connected apps.' : `Could not reach Gmail: ${err.message}` });
    }
  }
  const connectorRun = CONNECTORS.forRun(null, null, { onlyId: req.params.id, readOnly: true });
  if (!connectorRun) return res.status(400).json({ error: 'This app is not set up yet.' });
  const prompt = [
    `Connection check. Call one read tool that lists what data is available`,
    `(for example a list of tables, sheets, or pages). Do not call any other`,
    `tool. Reply in one short sentence saying what you can see, or what went`,
    `wrong.`,
    ``,
    connectorRun.promptBlock,
  ].join('\n');
  runClaude(prompt, connectorRun, (err, stdout, stderr, appCalls, liveTools) => {
    const ms = Date.now() - startedAt;
    const appsUsed = describeAppCalls(appCalls);
    const unknown = CONNECTORS.unclassified(req.params.id, liveTools || []);
    logLine('connectors.log', `${new Date().toISOString()} test ${req.params.id} ${err ? 'FAIL' : 'OK'} ${ms}ms ${appsUsed}${unknown.length ? ` UNCLASSIFIED ${unknown.join(',')}` : ''}`);
    if (err) {
      logLine('errors.log', `[${new Date().toISOString()}] [connector-test:${req.params.id}] ${err.message}\nstderr: ${stderr}`);
      return res.status(500).json({ error: 'The connection check failed. See logs/errors.log for details.' });
    }
    const ok = appCalls.some((c) => c.ok);
    const note = unknown.length
      ? ` The app now offers ${unknown.length} tool(s) this system hasn't classified (${unknown.join(', ')}). They can't run until they are added to connectors.json as read, draft, or blocked.`
      : '';
    res.json({ ok, summary: stdout.trim() + note, appCalls, ms, unclassified: unknown });
  });
});

/* ---------- SME self-serve onboarding ---------- */

const ONBOARD_FIELDS = {
  businessName: { label: 'Business name', required: true, max: 80 },
  industry: { label: 'Industry', required: true, max: 60 },
  location: { label: 'Town / area', required: true, max: 80 },
  offerings: { label: 'What they sell', required: true, max: 600 },
  customers: { label: 'Who their customers are', required: true, max: 600 },
  channels: { label: 'Platforms they use', required: true, max: 200 },
  vibe: { label: 'Three words for their vibe', required: true, max: 120 },
  language: { label: 'Language', required: true, max: 60 },
  avoidWords: { label: 'Words or phrases to avoid', required: false, max: 300 },
  likedExample: { label: 'A post they liked (and why)', required: false, max: 1200 },
  dislikedExample: { label: 'A post they disliked (and why)', required: false, max: 1200 },
  noGo: { label: 'Things they never want said', required: false, max: 600 },
  kind: { label: 'Kind of business', required: false, max: 120 },
  orderContact: { label: 'Where customers order or ask', required: false, max: 200 },
  website: { label: 'Website', required: false, max: 300 },
  readFacts: { label: 'Facts read from their website or files (owner ticked these)', required: false, max: 4000 },
};

function cleanOnboardAnswers(raw) {
  const answers = {};
  for (const [key, { label, required, max }] of Object.entries(ONBOARD_FIELDS)) {
    const value = typeof raw?.[key] === 'string' ? raw[key].trim() : '';
    if (required && !value) return { error: `${label} is required.` };
    if (value.length > max) return { error: `${label} is too long (max ${max} characters).` };
    answers[key] = value;
  }
  return { answers };
}

function slugifyBusinessName(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
}

function formatOnboardAnswers(answers) {
  return Object.entries(ONBOARD_FIELDS)
    .map(([key, { label }]) => `- ${label}: ${answers[key] || '(not given)'}`)
    .join('\n');
}

function buildClientClaudeMd(answers) {
  const extraNoGo = answers.noGo
    ? answers.noGo.split(/\n|;/).map((s) => s.trim()).filter(Boolean).map((s) => `- ${s.replace(/^-\s*/, '')}`).join('\n') + '\n'
    : '';
  return `# ${answers.businessName} — Marketing Context

## Role

You are the marketing assistant for ${answers.businessName}, a Malaysian
SME (${answers.industry}) based in ${answers.location}. The business owner
set up this profile themselves through the Marketing OS onboarding form.
You produce drafts for the owner to review before publishing — you never
publish, send, or post anything yourself.

What they sell: ${answers.offerings}

Platforms they use: ${answers.channels}

## Session start

1. Read this business's \`MEMORY.md\` entries (in this same folder): the
   recent ones plus older ones relevant to the brief, not the full file.
2. Read this business's \`BRAND.md\` before producing any content.
   Follow it, not any other business's brand guide.

## No-go list

- Never overpromise ROI or guarantee specific results
- Never mock or negatively compare named competitors
- Never fabricate prices, promotions, opening hours, reviews, customer
  counts, or engagement figures — only use details given in the brief
- Never imply a track record for something the brief describes as new
- Never publish, send, or post directly — output is always a draft
${extraNoGo}
## Output rules

- Never add a closing line such as "Draft only"; the dashboard shows each draft's status
- If required inputs are missing, ask for them rather than guessing
`;
}

function extractBrandMd(output) {
  const match = output.match(/--- BRAND\.md ---\s*\n([\s\S]*?)\n\s*--- END BRAND\.md ---/);
  return match ? match[1].trim() : null;
}

app.post('/onboard/draft', (req, res) => {
  const startedAt = Date.now();
  const { answers, error } = cleanOnboardAnswers(req.body && req.body.answers);
  if (error) return res.status(400).json({ error });
  // Screenshots or photos of posts the owner liked or disliked (step 4).
  const attached = ONBOARD_FILES.forRun(ONBOARD_UPLOADS, req.body && req.body.files);

  const skillMd = skillForPrompt(SKILL_INDEX['brand-voice-and-taste'].path);
  const prompt = [
    `You are helping a Malaysian SME owner set up their business profile in a`,
    `marketing system. Use the "brand-voice-and-taste" skill below in`,
    `"New business setup" mode. Follow its process and output format exactly.`,
    ``,
    `--- SKILL DEFINITION ---`,
    skillMd,
    `--- END SKILL DEFINITION ---`,
    ``,
    `Owner's onboarding answers:`,
    formatOnboardAnswers(answers),
    ...(attached.block ? [
      ``,
      `The owner added these files under "Examples & no-go": posts they liked`,
      `or disliked. Use their tone, length, emoji and wording only as examples`,
      `of what to do or avoid, read together with the owner's notes above.`,
      `Never copy their facts, prices or claims into the profile.`,
      attached.block,
    ] : []),
    ...(answers.readFacts ? [
      ``,
      `The facts read from their website or files are added under "## About`,
      `the business" after you finish, word for word. Do not write that`,
      `section yourself; use the facts only to understand the business.`,
    ] : []),
  ].join('\n');

  runClaude(prompt, (err, stdout, stderr) => {
    logLine('timing.log', `${new Date().toISOString()} onboard-draft ${Date.now() - startedAt}ms`);
    if (err) {
      logLine('invocations.log', `${new Date().toISOString()} onboard-draft FAIL`);
      logLine('errors.log', `[${new Date().toISOString()}] [onboard-draft] code=${err.code} killed=${err.killed} signal=${err.signal}\n${err.message}\nstdout: ${(stdout || '').slice(0, 500)}\nstderr: ${stderr}`);
      return res.status(500).json({ error: 'Could not draft your brand profile. Please try again.' });
    }
    logLine('invocations.log', `${new Date().toISOString()} onboard-draft SUCCESS`);
    const drafted = extractBrandMd(stdout);
    // Ticked facts go in as the owner saw them, not as the model retold them.
    const brandMd = drafted && answers.readFacts
      ? BIZREAD.addFactsToBrand(drafted, answers.readFacts.split('\n').map((l) => l.replace(/^-\s*/, '')))
      : drafted;
    if (!brandMd) {
      logLine('errors.log', `[${new Date().toISOString()}] [onboard-draft] output missing BRAND.md markers\nstdout: ${stdout.slice(0, 500)}`);
      return res.status(500).json({ error: 'The draft came back in an unexpected format. Please try again.' });
    }
    const notes = stdout.slice(stdout.indexOf('--- END BRAND.md ---') + '--- END BRAND.md ---'.length).replace(/```/g, '').trim();
    res.json({ brandMd, notes, suggestedId: slugifyBusinessName(answers.businessName) });
  });
});

/* ---------- Edit my profile ---------- */

// '' is the root profile (AP Hair); anything else must be an existing
// business folder under clients/.
function resolveProfilePaths(clientName) {
  if (typeof clientName !== 'string' || clientName === '') {
    return { brandMdPath: path.join(ROOT, 'BRAND.md'), memoryPath: path.join(ROOT, 'MEMORY.md'), label: ROOT_LABEL };
  }
  const context = resolveClientContext(clientName);
  if (!context) return null;
  const heading = fs.readFileSync(context.claudeMdPath, 'utf8').match(/^#\s*(.+)/m);
  return { ...context, label: heading ? heading[1].split('—')[0].trim() : clientName };
}

const MAX_BRAND_MD = 20000;
// AP Hair's (the root profile's) versions sit in memory/, like its other
// per-machine files; a business's beside its own BRAND.md.
const BRAND_VERSIONS = createBrandVersions({ pathsFor: resolveProfilePaths, fileFor: (b, brandMdPath) => (b ? path.join(path.dirname(brandMdPath), 'brand-versions.json') : path.join(ROOT, 'memory', 'brand-versions.json')) });

app.get('/profile', (req, res) => {
  const paths = resolveProfilePaths(req.query.client || '');
  if (!paths) return res.status(400).json({ error: 'Unknown business.' });
  res.json({ label: paths.label, brandMd: fs.readFileSync(paths.brandMdPath, 'utf8') });
});

// A save goes live at once and is kept as a new version (brand-versions.js),
// so an earlier one can be read back.
app.put('/profile', (req, res) => {
  const { clientName, brandMd } = req.body || {};
  const paths = resolveProfilePaths(clientName || '');
  if (!paths) return res.status(400).json({ error: 'Unknown business.' });
  const text = typeof brandMd === 'string' ? brandMd.trim() : '';
  if (!text) return res.status(400).json({ error: 'Brand profile is empty.' });
  if (text.length > MAX_BRAND_MD) return res.status(400).json({ error: 'Brand profile is too long.' });
  const out = BRAND_VERSIONS.propose(clientName || '', { text, by: who(req) });
  if (out.error) return res.status(400).json(out);

  const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
  fs.appendFileSync(paths.memoryPath, `\n## ${timestamp} — brand-profile (edit)\nOwner updated BRAND.md via Edit my profile (version ${out.version.version}). Previous version kept as BRAND.previous.md.\n`);
  logLine('invocations.log', `${new Date().toISOString()} profile-save ${clientName || 'root'} SUCCESS`);
  res.json({ ok: true, version: out.version.version });
});

// Every saved version, newest first, for Brand profile → Versions.
app.get('/profile/versions', (req, res) => {
  const business = typeof req.query.client === 'string' ? req.query.client : '';
  if (!resolveProfilePaths(business)) return res.status(400).json({ error: 'Unknown business.' });
  res.json({ versions: BRAND_VERSIONS.list(business) });
});

/* ---------- Inbox ---------- */
// Messages people sent the business (inbox.js), each with a reply drafted by
// reply-and-route. Replies go out only through the Outbox.
function inboxBusiness(req, res) {
  const raw = req.method === 'GET' ? req.query.client : (req.body || {}).clientName;
  const business = typeof raw === 'string' ? raw : '';
  if (!isKnownBusiness(business)) { res.status(400).json({ error: 'Unknown business.' }); return null; }
  return business;
}

// A reply waiting in the Outbox moves the message on once it is decided.
function syncInboxReplies(business) {
  for (const m of INBOX.list(business)) {
    if (m.status !== 'waiting' || !m.actionId) continue;
    const a = ACTIONS.read(m.actionId);
    if (!a) continue;
    if (a.status === 'done') INBOX.update(business, m.id, { status: 'replied' });
    else if (['rejected', 'expired', 'failed'].includes(a.status)) INBOX.update(business, m.id, { status: 'drafted' });
  }
}

const gmailOn = (business) => CONNECTORS.list(business).some((a) => a.id === 'gmail' && a.linked);
const whatsappOn = (business) => CONNECTORS.list(business).some((a) => a.id === 'whatsapp' && a.linked);

// WhatsApp Cloud API webhook (connectors/whatsapp/webhook.js). Meta calls it
// through the owner's tunnel. Only signed bodies are read; messages go into
// the Inbox of each business WhatsApp messages is switched on for.
app.get('/webhooks/whatsapp', (req, res) => {
  const challenge = WHATSAPP_HOOK.verify(req.query, process.env.WHATSAPP_VERIFY_TOKEN);
  if (challenge === null) return res.sendStatus(403);
  res.type('text/plain').send(challenge);
});

app.post('/webhooks/whatsapp', (req, res) => {
  if (!WHATSAPP_HOOK.checkSignature(req.body, req.get('x-hub-signature-256'), process.env.WHATSAPP_APP_SECRET)) {
    logLine('connectors.log', `${new Date().toISOString()} whatsapp-webhook refused (bad or missing signature)`);
    return res.sendStatus(401);
  }
  let body;
  try { body = JSON.parse(req.body.toString('utf8')); } catch (err) { return res.sendStatus(400); }
  // Meta expects a quick 200; the work below is small and synchronous.
  res.sendStatus(200);
  const ownNumber = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
  const messages = WHATSAPP_HOOK.parse(body).filter((m) => !ownNumber || m.phoneNumberId === ownNumber);
  if (!messages.length) return;
  const businesses = [''].concat(listClients()).filter((b) => whatsappOn(b));
  for (const b of businesses) {
    let added = 0;
    for (const m of messages) {
      const got = INBOX.add(b, { source: 'whatsapp', channel: 'WhatsApp', ...m });
      if (got.added) { added += 1; autoReplySoon(b, got.message); }
      // "STOP": on this business's do-not-send list.
      if (CUST.isStop(m.text) && CUSTOMERS.stopFrom(b, { phone: m.replyTo })) logLine('connectors.log', `${new Date().toISOString()} customer-stop ${b || 'root'} whatsapp`);
    }
    if (added) syncCustomers(b);
    logLine('connectors.log', `${new Date().toISOString()} whatsapp-webhook ${b || 'root'} received=${messages.length} added=${added}`);
  }
});

app.get('/inbox', (req, res) => {
  const business = inboxBusiness(req, res);
  if (business === null) return;
  syncInboxReplies(business);
  syncCustomers(business);
  // A message saying they paid or ordered is marked, with its customer, so
  // the Inbox can show "Says they paid" and take the amount (19 Dec 2026).
  const messages = INBOX.list(business).map((m) => (m.source !== 'comment' && CUST.PAID_RE.test(String(m.text || ''))
    ? { ...m, paid: true, customerKey: CUSTOMERS.keyFor(business, m) } : m));
  res.json({ messages, gmail: gmailOn(business), gmailReady: CONNECTORS.list(business).some((a) => a.id === 'gmail' && a.status === 'ready') });
});

// Inbox overview: waiting, late, on time and the typical reply against the
// owner's standard, for the dates picked (sla.js; dates as in ranges.js).
app.get('/inbox/sla', (req, res) => {
  const business = inboxBusiness(req, res);
  if (business === null) return;
  const { period = 'last_7', since, until } = req.query;
  const range = RANGES.resolveRange({ period, since, until }, new Date(), { periods: RANGES.DASHBOARD_PERIODS });
  if (range.error) return res.status(400).json({ error: range.error });
  const from = RANGES.parseDate(range.since).getTime();
  const to = RANGES.addDays(RANGES.parseDate(range.until), 1).getTime();
  const sla = readBusinessType(business).sla;
  const sum = SLA.summary(INBOX.list(business), sla, { now: Date.now(), from, to });
  // "Says they paid" on a waiting message (19 Dec 2026).
  sum.queue = sum.queue.map((r) => (CUST.PAID_RE.test(r.text) ? { ...r, paid: true } : r));
  res.json({ range, ...sum });
});

// The Gmail icons on an email: star, read or unread, archive, back to the
// inbox, add or take off a label, in the real Gmail. Run by the server on a
// person's click only, logged with who did it; never by a skill or model.
// Delete stays inside Marketing OS.
app.post('/inbox/:id/gmail', async (req, res) => {
  if (!fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
  const business = inboxBusiness(req, res);
  if (business === null) return;
  if (PREVIEW) return res.status(403).json({ error: 'This is a look-only copy.' });
  if (!gmailOn(business)) return res.status(400).json({ error: 'Switch Gmail on for this business first, in Settings → Connected apps.' });
  const m = INBOX.get(business, String(req.params.id));
  if (!m || m.source !== 'gmail') return res.status(400).json({ error: 'That is not an email from Gmail.' });
  const { action, label } = req.body || {};
  try {
    const out = await gmailAct({ user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD, messageId: m.externalId, action, label });
    const labels = Array.isArray(m.labels) ? m.labels : [];
    const change = {
      star: { starred: true }, unstar: { starred: false }, read: { read: true }, unread: { read: false },
      archive: { archived: true }, inbox: { archived: false },
      label: { labels: [...labels, out.label] }, unlabel: { labels: labels.filter((l) => l !== out.label) },
    }[action];
    const message = INBOX.update(business, m.id, change);
    const named = out.label ? ` "${out.label}"` : '';
    logLine('connectors.log', `${new Date().toISOString()} gmail-${action} ${business || 'root'} ${m.id}${named} by ${who(req)}`);
    res.json({ message });
  } catch (err) {
    logLine('errors.log', `[${new Date().toISOString()}] [gmail ${action}] ${err.message}`);
    const msg = /auth|credentials|login/i.test(err.message || '') ? 'Gmail refused the sign-in. Check the Gmail address and App password in Settings → Connected apps.' : err.message;
    res.status(/cannot be found|Unknown|Type a label/.test(err.message) ? 400 : 502).json({ error: msg });
  }
});

// Reads the last 7 days of Gmail (read-only) into this business's Inbox;
// new ones go to auto-reply (which answers only when switched on).
async function readGmailInto(business) {
  const mails = await readGmail({ user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD });
  let added = 0;
  for (const m of mails) {
    const got = INBOX.add(business, { source: 'gmail', channel: 'Email', ...m });
    if (got.added) { added += 1; autoReplySoon(business, got.message); }
    if (CUST.isStop(m.text) || CUST.isStop(m.subject)) CUSTOMERS.stopFrom(business, { email: m.replyTo });
  }
  if (added) syncCustomers(business);
  logLine('connectors.log', `${new Date().toISOString()} gmail-read ${business || 'root'} seen=${mails.length} added=${added}`);
  return { added, seen: mails.length };
}
const gmailChecked = {};
app.post('/inbox/check-gmail', async (req, res) => {
  const business = inboxBusiness(req, res);
  if (business === null) return;
  if (!gmailOn(business)) return res.status(400).json({ error: 'Switch Gmail on for this business first, in Settings → Connected apps.' });
  // At most once a minute per business: Gmail limits how often it can be asked.
  if (Date.now() - (gmailChecked[business] || 0) < 60 * 1000) return res.json({ added: 0, skipped: true });
  gmailChecked[business] = Date.now();
  try {
    res.json(await readGmailInto(business));
  } catch (err) {
    gmailChecked[business] = 0;
    logLine('errors.log', `[${new Date().toISOString()}] [gmail read] ${err.message}`);
    const msg = /auth|credentials|login/i.test(err.message || '') ? 'Gmail refused the sign-in. Check the Gmail address and App password in Settings → Connected apps.' : `Could not read Gmail: ${err.message}`;
    res.status(502).json({ error: msg });
  }
});

// Prepares the email reply as an Outbox item. It goes out only when the
// owner approves it there; the model never sends.
app.post('/inbox/:id/send', (req, res) => {
  if (!fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can prepare a reply.' });
  const business = inboxBusiness(req, res);
  if (business === null) return;
  const m = INBOX.get(business, req.params.id);
  if (!m) return res.status(404).json({ error: 'Message not found.' });
  if (!['gmail', 'whatsapp', 'instagram', 'messenger'].includes(m.source) || !m.replyTo) return res.status(400).json({ error: 'Only messages read from Gmail, WhatsApp, Instagram or Messenger can be answered from here. Copy the reply instead.' });
  const appOn = m.source === 'gmail' ? gmailOn(business) : m.source === 'whatsapp' ? whatsappOn(business) : metaDmOn(business);
  if (!appOn) return res.status(400).json({ error: `Switch ${m.source === 'gmail' ? 'Gmail' : m.source === 'whatsapp' ? 'WhatsApp messages' : 'Instagram and Messenger messages'} on for this business first.` });
  const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
  if (!text) return res.status(400).json({ error: 'The reply is empty.' });
  if (text.length > (m.source === 'whatsapp' ? 4096 : 8000)) return res.status(400).json({ error: 'The reply is too long.' });
  if (/\[NEED:/i.test(text)) return res.status(400).json({ error: 'Fill in every [NEED: ...] gap first.' });
  if (m.source === 'instagram' || m.source === 'messenger') {
    const appName = m.source === 'instagram' ? 'Instagram' : 'Messenger';
    if (Date.now() - Date.parse(m.receivedAt) > 24 * 3600 * 1000) return res.status(400).json({ error: `More than 24 hours since their message: ${appName} only allows a reply in the app itself now.` });
    if (text.length > 1000) return res.status(400).json({ error: `${appName} takes at most 1,000 characters.` });
    const action = ACTIONS.propose({
      business, skill: 'reply-and-route', connector: 'meta-dm', action: 'send_reply',
      summary: `${appName} reply to ${m.from}`.slice(0, 200), preview: `To: ${m.from} on ${appName}\n\n${text}`,
      payload: { to: m.replyTo, text, receivedAt: m.receivedAt, app: m.source }, source: 'owner', draft: m.draft || '',
    });
    INBOX.update(business, m.id, { status: 'waiting', actionId: action.id });
    return res.json({ action: actionView(ACTIONS.claim(action.id, who(req)) || action) });
  }
  if (m.source === 'whatsapp') {
    if (Date.now() - Date.parse(m.receivedAt) > 24 * 3600 * 1000) return res.status(400).json({ error: 'More than 24 hours since their message: WhatsApp only allows a reply from WhatsApp itself now.' });
    const action = ACTIONS.propose({
      business,
      skill: 'reply-and-route',
      connector: 'whatsapp',
      action: 'send_reply',
      summary: `WhatsApp reply to ${m.from}`.slice(0, 200),
      preview: `To: ${m.from}\n\n${text}`,
      payload: { to: m.replyTo, text, receivedAt: m.receivedAt },
      source: 'owner',
      draft: m.draft || '',
    });
    INBOX.update(business, m.id, { status: 'waiting', actionId: action.id });
    return res.json({ action: actionView(ACTIONS.claim(action.id, who(req)) || action) });
  }
  const action = ACTIONS.propose({
    business,
    skill: 'reply-and-route',
    connector: 'gmail',
    action: 'send_reply',
    summary: `Email reply to ${m.replyTo}${m.subject ? `: ${m.subject}` : ''}`.slice(0, 200),
    preview: `To: ${m.replyTo}\nSubject: ${m.subject ? (/^re:/i.test(m.subject) ? m.subject : `Re: ${m.subject}`) : 'Re: your message'}\n\n${text}`,
    payload: { to: m.replyTo, subject: m.subject, text, inReplyTo: m.externalId, references: m.references || m.externalId },
    source: 'owner',
    draft: m.draft || '',
  });
  INBOX.update(business, m.id, { status: 'waiting', actionId: action.id });
  res.json({ action: actionView(ACTIONS.claim(action.id, who(req)) || action) });
});

// The owner pastes a message they got anywhere (a DM, a call, a form).
app.post('/inbox', (req, res) => {
  const business = inboxBusiness(req, res);
  if (business === null) return;
  const { from, channel, subject, text } = req.body || {};
  try {
    const { message } = INBOX.add(business, { source: 'paste', from, channel, subject, text });
    syncCustomers(business);
    res.json({ message });
  } catch (err) { res.status(400).json({ error: err.message }); }
});

app.post('/inbox/:id/reply', (req, res) => {
  const business = inboxBusiness(req, res);
  if (business === null) return;
  const message = INBOX.get(business, req.params.id);
  if (!message) return res.status(404).json({ error: 'Message not found.' });
  const topics = DASH.topicsOf(business);
  runSkill({ skillName: 'reply-and-route', brief: replyBrief(message, topics.topics), clientName: business }, (err, result) => {
    if (err) return res.status(err.status || 500).json({ error: err.error });
    const parsed = parseReply(result.output);
    // The same run picks the message's topic for Insights → Customers; a
    // topic the owner already set is kept.
    if (parsed.topic && topics.topics.length && !topics.tags[`m:${message.id}`]) DASH.setTag(business, `m:${message.id}`, parsed.topic);
    const updated = INBOX.update(business, message.id, {
      status: 'drafted', draft: result.filename || '', type: parsed.type, urgency: parsed.urgency, handler: parsed.handler,
    });
    res.json({ message: updated, output: result.output, reply: parsed.reply, filename: result.filename });
  });
});

app.post('/inbox/:id/status', (req, res) => {
  const business = inboxBusiness(req, res);
  if (business === null) return;
  try {
    const message = INBOX.update(business, req.params.id, { status: (req.body || {}).status });
    syncCustomers(business);
    res.json({ message });
  } catch (err) { res.status(400).json({ error: err.message }); }
});

// How far the customer got and where they found the business (funnel.js).
// The same goes on their line in Customers when the message is from someone
// on the list (same email or number).
app.post('/inbox/:id/lead', (req, res) => {
  const business = inboxBusiness(req, res);
  if (business === null) return;
  const body = req.body || {};
  const changes = {};
  if (typeof body.stage === 'string') changes.stage = body.stage;
  if (typeof body.found === 'string') changes.found = body.found;
  if (!Object.keys(changes).length) return res.status(400).json({ error: 'Nothing to change.' });
  try {
    const message = INBOX.update(business, req.params.id, changes);
    const key = CUSTOMERS.keyFor(business, message);
    if (key) CUSTOMERS.update(business, key, changes);
    res.json({ message, customer: key || '' });
  } catch (err) { res.status(400).json({ error: err.message }); }
});

app.post('/inbox/:id/delete', (req, res) => {
  const business = inboxBusiness(req, res);
  if (business === null) return;
  try {
    INBOX.remove(business, req.params.id);
    res.json({ ok: true });
  } catch (err) { res.status(404).json({ error: err.message }); }
});

/* ---------- AI auto-reply (auto-reply.js, 19 Dec 2026) ---------- */
// The owner's choice after a tester asked for it: AI answers customers by
// itself when the server's fixed rules allow (every fact from the Library or
// Shop, brand check clear), else a person does. Off per app until the owner
// switches it on (Settings → Auto-reply); the pause switch stops it too.
const AUTO = require('./auto-reply');
const { createAutoReplier } = require('./auto-reply-run');
const autoReplyConf = (business) => {
  const a = readBusinessFile(business).autoReply;
  return Object.fromEntries(AUTO.APPS.map((k) => [k, Boolean(a && a[k] === true)]));
};
const metaDmOn = (business) => CONNECTORS.list(business).some((a) => a.id === 'meta-dm' && a.linked);
// Sends what the rules let go out, through the app's own executor, logged as
// an action approved by "AI auto-reply (fixed rules)". The test chat sends nothing.
async function autoSend(business, m, text) {
  if (m.source === 'test') return { result: 'Shown in the test chat.' };
  let connector; let payload; let preview;
  if (m.source === 'gmail') {
    if (!gmailOn(business)) throw new Error('Gmail is not switched on for this business.');
    const subject = m.subject ? (/^re:/i.test(m.subject) ? m.subject : `Re: ${m.subject}`) : 'Re: your message';
    connector = 'gmail';
    payload = { to: m.replyTo, subject: m.subject, text, inReplyTo: m.externalId, references: m.references || m.externalId };
    preview = `To: ${m.replyTo}\nSubject: ${subject}\n\n${text}`;
  } else if (m.source === 'whatsapp') {
    if (!whatsappOn(business)) throw new Error('WhatsApp messages are not switched on for this business.');
    connector = 'whatsapp';
    payload = { to: m.replyTo, text, receivedAt: m.receivedAt };
    preview = `To: ${m.from}\n\n${text}`;
  } else if (m.source === 'instagram' || m.source === 'messenger') {
    if (!metaDmOn(business)) throw new Error('Instagram and Messenger messages are not switched on for this business.');
    connector = 'meta-dm';
    payload = { to: m.replyTo, text, receivedAt: m.receivedAt, app: m.source };
    preview = `To: ${m.from} on ${m.source === 'instagram' ? 'Instagram' : 'Messenger'}\n\n${text}`;
  } else throw new Error('This message can only be answered by a person.');
  const executor = executorFor(connector);
  const action = ACTIONS.propose({ business, skill: 'auto-reply', connector, action: 'send_reply', summary: `AI reply to ${m.from || m.replyTo}`.slice(0, 200), preview, payload, source: 'auto' });
  const creds = connector === 'meta-dm' ? SCHEDULER.credsFor(business) : null;
  const out = await ACTIONS.decide(action.id, 'approve', (a) => executor.run(a, creds ? { creds } : undefined), 'AI auto-reply (fixed rules)');
  if (out.error) throw new Error(out.error);
  if (out.action.status !== 'done') throw new Error(out.action.result || 'It did not go out.');
  return { result: out.action.result || 'Sent.', actionId: action.id };
}
const AUTO_REPLY = createAutoReplier({
  root: ROOT, clientsDir: CLIENTS_DIR, inbox: INBOX, library: LIBRARY,
  brandOf: (b) => { try { return fs.readFileSync(b ? resolveClientContext(b).brandMdPath : path.join(ROOT, 'BRAND.md'), 'utf8'); } catch (err) { return ''; } },
  topicsOf: (b) => { try { return DASH.topicsOf(b).topics || []; } catch (err) { return []; } },
  setTopic: (b, id, topic) => { if (!DASH.topicsOf(b).tags[`m:${id}`]) DASH.setTag(b, `m:${id}`, topic); },
  ask: (prompt) => new Promise((resolve, reject) => runClaudePlain(prompt, 3 * 60 * 1000, (err, out) => (err ? reject(err) : resolve(out)))),
  check: (b, text, brief) => brandCheck({ preview: text, business: b, action: 'send_reply', summary: 'Customer reply', brief }),
  settingsOf: autoReplyConf,
  slaOf: (b) => readBusinessType(b).sla,
  paused: () => actionsPaused(),
  send: autoSend,
  labelOf: (b) => businessLabel(b),
  onRead: (b) => { syncCustomers(b); liveTell(b, 'change'); },
  log: (line) => logLine('errors.log', `[${new Date().toISOString()}] [auto-reply] ${line}`),
});
// New messages from an app: read (and maybe answered) in the background, in
// the same waiting line as every other AI run.
function autoReplySoon(business, m) {
  if (PREVIEW || !m || !AUTO_REPLY.appOf(m) || m.source === 'test') return;
  AUTO_REPLY.handle(business, m.id).then((u) => {
    if (u && u.auto) logLine('connectors.log', `${new Date().toISOString()} auto-reply ${business || 'root'} ${m.source} ${u.auto.state}`);
  }).catch((err) => logLine('errors.log', `[${new Date().toISOString()}] [auto-reply] ${err.message}`));
}

app.get('/auto-reply', (req, res) => {
  const business = inboxBusiness(req, res);
  if (business === null) return;
  res.json({ apps: autoReplyConf(business), ready: { gmail: gmailOn(business), whatsapp: whatsappOn(business), instagram: metaDmOn(business), messenger: metaDmOn(business) }, paused: actionsPaused() });
});
// Owner only (team.js): one switch per app.
app.put('/business-auto-reply', (req, res) => {
  const { clientName, app: which, on } = req.body || {};
  const business = typeof clientName === 'string' ? clientName : '';
  if (!isKnownBusiness(business)) return res.status(400).json({ error: 'Unknown business.' });
  if (!AUTO.APPS.includes(which)) return res.status(400).json({ error: 'Unknown app.' });
  if (PREVIEW) return res.status(403).json({ error: 'This is a look-only copy.' });
  const value = { ...readBusinessFile(business), autoReply: { ...autoReplyConf(business), [which]: on === true } };
  if (!value.type) value.type = 'shop';
  writeSafe(businessTypePath(business), `${JSON.stringify(value, null, 2)}\n`);
  logLine('actions.log', JSON.stringify({ time: new Date().toISOString(), event: `auto-reply ${on === true ? 'on' : 'off'}`, business: business || 'marketing-os', summary: `Auto-reply on ${which} switched ${on === true ? 'on' : 'off'}`, by: who(req) }));
  res.json({ apps: autoReplyConf(business) });
});

// Was the AI's reply right? Wrong: the right answer is saved to the Library
// as a standard answer, so the same question gets it next time.
app.post('/inbox/:id/auto-verdict', (req, res) => {
  const business = inboxBusiness(req, res);
  if (business === null) return;
  const m = INBOX.get(business, String(req.params.id));
  if (!m || !m.auto || !m.auto.text) return res.status(404).json({ error: 'No AI reply on this message.' });
  const { right, answer } = req.body || {};
  const text = String(answer || '').trim();
  if (right !== true && !text) return res.status(400).json({ error: 'Type the right answer, so it is saved for next time.' });
  try {
    if (right !== true) LIBRARY.add(business, 'answers', { question: (m.understood || m.text).slice(0, 200), answer: text });
    const message = INBOX.update(business, m.id, { auto: { verdict: right === true ? 'right' : 'wrong', verdictBy: who(req) } });
    logLine('actions.log', JSON.stringify({ time: new Date().toISOString(), event: `ai reply ${right === true ? 'right' : 'wrong'}`, business: business || 'marketing-os', summary: `AI reply to ${m.from || 'a customer'}`, by: who(req) }));
    res.json({ message, saved: right !== true });
  } catch (err) { res.status(400).json({ error: err.message }); }
});

// A person takes the chat from AI (AI stays quiet), or gives it back.
app.post('/inbox/:id/handoff', (req, res) => {
  const business = inboxBusiness(req, res);
  if (business === null) return;
  const m = INBOX.get(business, String(req.params.id));
  if (!m) return res.status(404).json({ error: 'Message not found.' });
  res.json({ chat: AUTO_REPLY.setHandoff(business, m, (req.body || {}).person === true) });
});

// The test chat: type as a customer and see what AI would answer, in any
// language. Nothing leaves this computer; it always answers (no switch).
app.get('/test-chat', (req, res) => {
  const business = inboxBusiness(req, res);
  if (business === null) return;
  res.json({ messages: INBOX.list(business, { test: true }).filter((m) => m.source === 'test').reverse() });
});
app.post('/test-chat', async (req, res) => {
  const business = inboxBusiness(req, res);
  if (business === null) return;
  const { text, from } = req.body || {};
  const name = String(from || 'Test customer').trim().slice(0, 40) || 'Test customer';
  if (!String(text || '').trim()) return res.status(400).json({ error: 'Type a message first.' });
  try {
    const { message } = INBOX.add(business, { source: 'test', channel: 'Test chat', from: name, replyTo: `test-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, text });
    const done = await AUTO_REPLY.handle(business, message.id, { test: true });
    res.json({ message: done });
  } catch (err) { res.status(400).json({ error: err.message }); }
});
app.post('/test-chat/clear', (req, res) => {
  const business = inboxBusiness(req, res);
  if (business === null) return;
  for (const m of INBOX.list(business, { test: true }).filter((x) => x.source === 'test')) INBOX.remove(business, m.id);
  AUTO_REPLY.clearTests(business);
  res.json({ ok: true });
});

// Instagram and Messenger messages, and comments on the Page's and
// Instagram's posts (connectors/meta-dm/webhook.js): signed bodies only.
const META_HOOK = require('./connectors/meta-dm/webhook');
app.get('/webhooks/meta', (req, res) => {
  const challenge = META_HOOK.verify(req.query, process.env.META_VERIFY_TOKEN);
  if (challenge === null) return res.sendStatus(403);
  res.type('text/plain').send(challenge);
});
app.post('/webhooks/meta', (req, res) => {
  if (!META_HOOK.checkSignature(req.body, req.get('x-hub-signature-256'), process.env.META_APP_SECRET)) {
    logLine('connectors.log', `${new Date().toISOString()} meta-webhook refused (bad or missing signature)`);
    return res.sendStatus(401);
  }
  let body;
  try { body = JSON.parse(req.body.toString('utf8')); } catch (err) { return res.sendStatus(400); }
  res.sendStatus(200);
  const items = META_HOOK.parse(body);
  if (!items.length) return;
  // Each message goes to the business whose Page or Instagram account got it.
  for (const b of [''].concat(listClients()).filter((x) => metaDmOn(x))) {
    const creds = SCHEDULER.credsFor(b);
    if (!creds) continue;
    let added = 0;
    for (const it of items.filter((x) => x.accountId === creds.pageId || x.accountId === creds.igUserId)) {
      const { accountId, ...m } = it;
      const got = INBOX.add(b, m);
      if (got.added) { added += 1; autoReplySoon(b, got.message); }
    }
    if (added) syncCustomers(b);
    logLine('connectors.log', `${new Date().toISOString()} meta-webhook ${b || 'root'} received=${items.length} added=${added}`);
  }
});

app.get('/business-type', (req, res) => {
  const business = typeof req.query.client === 'string' ? req.query.client : '';
  if (!isKnownBusiness(business)) return res.status(400).json({ error: 'Unknown business.' });
  res.json(readBusinessType(business));
});

// The business's own Instagram name (Settings, the owner's); '' clears it.
app.put('/business-instagram', (req, res) => {
  const { clientName, instagram } = req.body || {};
  const business = typeof clientName === 'string' ? clientName : '';
  if (!isKnownBusiness(business)) return res.status(400).json({ error: 'Unknown business.' });
  const name = instagramName(instagram);
  if (String(instagram || '').trim() && !name) return res.status(400).json({ error: 'That is not an Instagram name. Type it like idex_professional.' });
  if (PREVIEW) return res.status(403).json({ error: 'This is a look-only copy.' });
  const value = { ...readBusinessFile(business), instagram: name };
  if (!value.type) value.type = 'shop';
  writeSafe(businessTypePath(business), `${JSON.stringify(value, null, 2)}\n`);
  logLine('invocations.log', `${new Date().toISOString()} business-instagram ${business || 'root'} ${name || '(none)'}`);
  res.json(readBusinessType(business));
  if (name) collectPublicInstagram(business).catch((err) => logLine('errors.log', `[${new Date().toISOString()}] [public instagram] ${business || 'root'}: ${err.message}`));
});

// The messages service standard (Settings, the owner's): reply within a
// time, counted in the opening hours set here (sla.js).
app.put('/business-sla', (req, res) => {
  const { clientName, sla } = req.body || {};
  const business = typeof clientName === 'string' ? clientName : '';
  if (!isKnownBusiness(business)) return res.status(400).json({ error: 'Unknown business.' });
  if (!sla || typeof sla !== 'object') return res.status(400).json({ error: 'Set how fast to reply.' });
  if (PREVIEW) return res.status(403).json({ error: 'This is a look-only copy.' });
  const value = { ...readBusinessFile(business), sla: SLA.slaOf(sla) };
  if (!value.type) value.type = 'shop';
  writeSafe(businessTypePath(business), `${JSON.stringify(value, null, 2)}\n`);
  logLine('invocations.log', `${new Date().toISOString()} business-sla ${business || 'root'} ${value.sla.minutes}min by ${who(req)}`);
  res.json(readBusinessType(business));
});

// The main goal (Settings, the owner's): awareness, enquiries, sales or repeat.
app.put('/business-goal', (req, res) => {
  const { clientName, goal } = req.body || {};
  const business = typeof clientName === 'string' ? clientName : '';
  if (!isKnownBusiness(business)) return res.status(400).json({ error: 'Unknown business.' });
  if (!FUNNEL.goalOf(goal)) return res.status(400).json({ error: 'Pick a goal.' });
  if (PREVIEW) return res.status(403).json({ error: 'This is a look-only copy.' });
  const saved = writeBusinessGoal(business, goal);
  logLine('invocations.log', `${new Date().toISOString()} business-goal ${business || 'root'} ${saved.goal}`);
  res.json(saved);
});

app.put('/business-type', (req, res) => {
  const { clientName, type, listed } = req.body || {};
  const business = typeof clientName === 'string' ? clientName : '';
  if (!isKnownBusiness(business)) return res.status(400).json({ error: 'Unknown business.' });
  if (!BUSINESS_TYPES.includes(type)) return res.status(400).json({ error: 'Pick shop or company.' });
  const saved = writeBusinessType(business, { type, listed });
  logLine('invocations.log', `${new Date().toISOString()} business-type ${business || 'root'} ${saved.type}${saved.listed ? ' listed' : ''}`);
  res.json(saved);
});

/* ---------- Business library ---------- */
// Facts, products, contacts and standard answers the owner checked once
// (library.js). Every skill run for the business reads them.
app.get('/library', (req, res) => {
  const business = typeof req.query.client === 'string' ? req.query.client : '';
  if (!isKnownBusiness(business)) return res.status(400).json({ error: 'Unknown business.' });
  res.json(LIBRARY.get(business));
});

app.put('/library', (req, res) => {
  const { clientName, library } = req.body || {};
  const business = typeof clientName === 'string' ? clientName : '';
  if (!isKnownBusiness(business)) return res.status(400).json({ error: 'Unknown business.' });
  if (!library || typeof library !== 'object') return res.status(400).json({ error: 'Nothing to save.' });
  // The page does not send the website line back: keep it.
  const before = LIBRARY.get(business);
  // The Brand profile page does not send products (the Shop owns them): keep them.
  const saved = LIBRARY.save(business, {
    ...library,
    products: Array.isArray(library.products) ? library.products : before.products,
    website: library.website || before.website,
    dismissed: library.dismissed || before.dismissed,
  });
  logLine('invocations.log', `${new Date().toISOString()} library-save ${business || 'root'} SUCCESS`);
  res.json(saved);
});

/* ---------- Customers (customers.js): who may get a broadcast ---------- */
// Customers are made from the Inbox each time the list is opened (and when
// messages come in); the look-only copy changes nothing.
function syncCustomers(business) {
  if (PREVIEW) return;
  try { CUSTOMERS.syncFromInbox(business, INBOX.list(business)); } catch (err) { logLine('errors.log', `[${new Date().toISOString()}] [customers from inbox] ${err.message}`); }
}
// Bought from the owner's sales sheets (a customer column picked once).
async function syncCustomerSales(business) {
  if (PREVIEW) return;
  try { CUSTOMERS.syncFromSales(business, await DASH.customerSales(business)); } catch (err) { logLine('errors.log', `[${new Date().toISOString()}] [customers from sales] ${err.message}`); }
}
// The sales rows that name a customer, kept 10 minutes per business so
// Needs you does not read every sheet each time it opens. The Customers
// page always reads them again.
const SALES_ROWS = new Map();
async function salesRows(business, { fresh = false } = {}) {
  const hit = SALES_ROWS.get(business);
  if (!fresh && hit && Date.now() - hit.at < 10 * 60000) return hit.rows;
  let rows = [];
  try { rows = await DASH.customerSales(business); } catch (err) { rows = []; }
  SALES_ROWS.set(business, { at: Date.now(), rows });
  return rows;
}
app.get('/customers', mediaRoute(async (business) => {
  syncCustomers(business);
  const sales = await salesRows(business, { fresh: true });
  if (!PREVIEW) {
    try {
      CUSTOMERS.syncFromSales(business, sales);
      CUSTOMERS.syncCounts(business, { sales, messages: INBOX.list(business) });
    } catch (err) { logLine('errors.log', `[${new Date().toISOString()}] [customers from sales] ${err.message}`); }
  }
  const tags = DASH.topicsOf(business).tags;
  const contacts = CUSTOMERS.detailed(business, INBOX.list(business), { topicOf: (id) => tags[`m:${id}`] || '', sales });
  return { summary: { ...CUSTOMERS.summary(business), lost: contacts.filter((c) => c.lostHint).length }, contacts };
}, { write: false }));
app.post('/customers/merge', mediaRoute((business, body) => CUSTOMERS.merge(business, String(body.keep || ''), String(body.other || ''))));

const CUSTOMER_HINTS = {
  name: /name|nama|customer|salon|company|shop|姓名|名字|客户/i,
  phone: /phone|mobile|whatsapp|tel|hp|no\.?\s*telefon|电话|手机/i,
  email: /e-?mail|emel|邮箱|電郵/i,
  tags: /tag|group|type|category|kumpulan|jenis|类别|分组/i,
  agreed: /agree|consent|opt|subscribe|setuju|同意/i,
};
app.post('/customers/import/sheet', mediaRoute((business, body) => {
  const buf = Buffer.from(String(body.data || '').replace(/^data:[^,]*,/, ''), 'base64');
  if (!buf.length) return { error: 'Pick a file first.' };
  if (buf.length > 10 * 1024 * 1024) return { error: 'That file is over 10 MB.' };
  let sheets;
  try { sheets = LIBIMPORT.readSheets(buf, body.name); } catch (err) { return { error: err.message }; }
  if (!sheets.length) return { error: 'That file has no rows.' };
  return {
    sheets: sheets.map((sh) => {
      const header = LIBIMPORT.guessHeader(sh.rows);
      const heads = sh.rows[header] || [];
      const columns = {};
      const taken = new Set();
      for (const k of ['email', 'phone', 'agreed', 'tags', 'name']) {
        const i = heads.findIndex((h, idx) => !taken.has(idx) && CUSTOMER_HINTS[k].test(String(h || '')));
        columns[k] = i;
        if (i >= 0) taken.add(i);
      }
      return { name: sh.name, rows: sh.rows.slice(0, 5001), truncated: sh.truncated, header, columns };
    }),
  };
}));

const customerRows = (body) => {
  const rows = Array.isArray(body.rows) ? body.rows.slice(0, 5001) : [];
  const header = Number.isInteger(body.header) ? body.header : 0;
  const map = body.map || {};
  const cell = (r, k) => (Number.isInteger(map[k]) && map[k] >= 0 && Array.isArray(r) ? String(r[map[k]] == null ? '' : r[map[k]]).trim() : '');
  // row: the row number as the owner sees it in the sheet (for Rows to fix).
  return rows.slice(header + 1).map((r, k) => [r, header + 2 + k]).filter(([r]) => Array.isArray(r) && r.some((c) => String(c).trim())).map(([r, row]) => ({ row, name: cell(r, 'name'), phone: cell(r, 'phone'), email: cell(r, 'email'), tags: cell(r, 'tags'), agreed: cell(r, 'agreed') }));
};

app.post('/customers/import/preview', mediaRoute((business, body) => {
  const items = customerRows(body);
  const have = CUSTOMERS.list(business);
  let added = 0; let existing = 0; let skipped = 0; let agreed = 0; let stopped = 0;
  const sample = items.slice(0, 100).map((it) => {
    const phone = CUST.normalisePhone(it.phone);
    const email = CUST.normaliseEmail(it.email);
    const ok = phone || email;
    const old = ok && have.find((c) => (phone && c.phone === phone) || (email && c.email === email));
    const ag = body.allAgreed && CUST.parseAgreed(it.agreed) !== 'no' ? 'yes' : CUST.parseAgreed(it.agreed);
    return { name: it.name, phone: phone ? `+${phone}` : '', email, agreed: ag, status: !ok ? 'No phone or email: skipped' : old ? (old.stopped ? 'Already in, on the do-not-send list: stays there' : 'Already in your list') : 'New' };
  });
  for (const it of items) {
    const phone = CUST.normalisePhone(it.phone);
    const email = CUST.normaliseEmail(it.email);
    if (!phone && !email) { skipped += 1; continue; }
    const old = have.find((c) => (phone && c.phone === phone) || (email && c.email === email));
    if (old) { existing += 1; if (old.stopped) stopped += 1; } else added += 1;
    if ((body.allAgreed && CUST.parseAgreed(it.agreed) !== 'no') || CUST.parseAgreed(it.agreed) === 'yes') agreed += 1;
  }
  return { total: items.length, added, existing, skipped, agreed, stopped, sample };
}));

app.post('/customers/import', mediaRoute((business, body) => {
  const items = customerRows(body);
  if (!items.length) return { error: 'No rows to import.' };
  const out = CUSTOMERS.importMany(business, items, { overwrite: !!body.overwrite, allAgreed: !!body.allAgreed });
  // Rows with no phone or email that could be read: kept in Rows to fix.
  const bad = items.filter((it) => !CUST.normalisePhone(it.phone) && !CUST.normaliseEmail(it.email));
  const kept = ISSUES.add(business, 'customers', bad.map((it) => ({ row: it.row, values: { name: it.name, phone: it.phone, email: it.email, tags: it.tags, agreed: it.agreed }, problem: it.phone || it.email ? 'The phone or email could not be read' : 'No phone or email' })), { file: String(body.fileName || '') });
  logLine('invocations.log', `${new Date().toISOString()} customers-import ${business || 'root'} added=${out.added} updated=${out.updated} unchanged=${out.unchanged} skipped=${out.skipped}`);
  return { ...out, toFix: kept.added || 0 };
}));

/* ---------- Rows to fix (import-issues.js) ---------- */
app.get('/issues', mediaRoute((b, body, req) => ({ issues: ISSUES.list(b, String(req.query.source || '')), counts: ISSUES.counts(b) }), { write: false }));
app.post('/issues/:id/done', mediaRoute((b, body, req) => ISSUES.done(b, req.params.id, { by: who(req), fixed: body.fixed === true })));
app.post('/issues/done-all', mediaRoute((b, body, req) => ISSUES.doneAll(b, String(body.source || ''), { by: who(req) })));

app.post('/customers/add', mediaRoute((business, body) => {
  const out = CUSTOMERS.importMany(business, [body.contact || {}], { overwrite: true });
  if (out.skipped) return { error: 'Type a phone number (e.g. 012-345 6789) or an email.' };
  return out;
}));
app.post('/customers/update', mediaRoute((business, body) => CUSTOMERS.update(business, String(body.key || ''), body.changes || {})));
app.post('/customers/delete', mediaRoute((business, body) => CUSTOMERS.remove(business, String(body.key || ''))));
// A purchase added by hand (cash, walk-in, a sale on no sheet), and taking
// one away. The count, money and usual gap are worked out again on the page.
app.post('/customers/purchase', mediaRoute((business, body, req) => CUSTOMERS.addPurchase(business, String(body.key || ''), { day: body.day, amount: body.amount, note: body.note, by: memberName(req) })));
app.post('/customers/purchase/delete', mediaRoute((business, body) => CUSTOMERS.removePurchase(business, String(body.key || ''), String(body.id || ''))));

// Broadcast lists: who may get it, in lists of 256 for the WhatsApp
// Business app. Names and counts only; the numbers go out only as a
// contacts file the owner downloads.
app.get('/customers/lists', mediaRoute((business, body, req) => {
  const out = CUSTOMERS.broadcastLists(business, { tag: String(req.query.tag || ''), channel: req.query.channel === 'email' ? 'email' : 'whatsapp' });
  return { ...out, lists: out.lists.map((l, i) => ({ n: i + 1, size: l.length, names: l.slice(0, 8).map((c) => c.name || `+${c.phone}`) })) };
}, { write: false }));

app.get('/customers/lists/:n.vcf', (req, res) => {
  const business = mediaBusiness(req.query.client);
  if (business === null) return res.status(400).send('Unknown business.');
  const out = CUSTOMERS.broadcastLists(business, { tag: String(req.query.tag || '') });
  const list = out.lists[Number(req.params.n) - 1];
  if (!list) return res.status(404).send('No such list.');
  const label = `${(resolveProfilePaths(business) || {}).label || 'Customers'} list ${req.params.n}${out.tag ? ` (${out.tag})` : ''}`;
  logLine('invocations.log', `${new Date().toISOString()} customers-vcf ${business || 'root'} list=${req.params.n} size=${list.length}`);
  res.setHeader('Content-Type', 'text/vcard; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="broadcast-list-${Number(req.params.n)}${out.tag ? `-${out.tag.replace(/[^a-z0-9]+/g, '-')}` : ''}.vcf"`);
  res.send(CUST.toVcf(list, label));
});

/* ---------- What the library is missing (library-gaps.js) ---------- */
app.get('/library/gaps', mediaRoute((business) => {
  const lib = LIBRARY.get(business);
  const counts = Object.fromEntries(LIBRARY.SECTIONS.map((s) => [s, lib[s].length]));
  return { counts, website: lib.website, gaps: libraryGaps({ outputDir: OUTPUT_DIR, business, lib }) };
}, { write: false }));

app.post('/library/gaps/dismiss', mediaRoute((business, body) => {
  const text = String(body.text || '').trim().slice(0, 200);
  if (!text) return { error: 'Nothing to dismiss.' };
  const lib = LIBRARY.get(business);
  LIBRARY.save(business, { ...lib, dismissed: [...(lib.dismissed || []), text] });
  return { ok: true };
}));

/* ---------- Library import: price list and website (library-import.js) ---------- */
// Step 1 of the price list import: read the file and guess the heading row
// and columns. Nothing is saved until the owner checks the rows.
app.post('/library/import/sheet', mediaRoute((business, body) => {
  const buf = Buffer.from(String(body.data || '').replace(/^data:[^,]*,/, ''), 'base64');
  if (!buf.length) return { error: 'Pick a file first.' };
  if (buf.length > 10 * 1024 * 1024) return { error: 'That file is over 10 MB.' };
  let sheets;
  try { sheets = LIBIMPORT.readSheets(buf, body.name); } catch (err) { return { error: err.message }; }
  if (!sheets.length) return { error: 'That file has no rows.' };
  return {
    sheets: sheets.map((sh) => {
      const header = LIBIMPORT.guessHeader(sh.rows);
      return { name: sh.name, rows: sh.rows.slice(0, 400), truncated: sh.truncated, header, columns: LIBIMPORT.guessColumns(sh.rows[header] || []) };
    }),
    existing: LIBRARY.get(business).products.map((p) => p.name),
  };
}));

// Check step: the rows as products, with what is wrong with each.
app.post('/library/import/preview', mediaRoute((business, body) => {
  const rows = Array.isArray(body.rows) ? body.rows.slice(0, 400).map((r) => (Array.isArray(r) ? r.slice(0, 30).map((c) => String(c == null ? '' : c)) : [])) : [];
  const map = body.map || {};
  const col = (k) => (Number.isInteger(map[k]) ? map[k] : -1);
  if (col('name') < 0) return { error: 'Pick the column with the product names.' };
  const header = Number.isInteger(body.header) ? body.header : 0;
  return { rows: LIBIMPORT.toProducts(rows, header, { name: col('name'), price: col('price'), for: col('for'), link: col('link'), category: col('category') }, { ringgit: body.ringgit !== false, existing: LIBRARY.get(business).products }) };
}));

// Last step: the rows the owner checked go in as products.
app.post('/library/import/products', mediaRoute((business, body) => {
  const items = Array.isArray(body.items) ? body.items : [];
  if (!items.length) return { error: 'No rows to import.' };
  const out = LIBRARY.addMany(business, 'products', items, { overwrite: body.overwrite !== false });
  // Rows the check step could not use (no name): kept in Rows to fix.
  const problems = (Array.isArray(body.problems) ? body.problems : []).slice(0, 400).filter((r) => r && r.item && /No name/i.test(String(r.problem || '')));
  const kept = ISSUES.add(business, 'products', problems.map((r) => ({ row: r.row, values: { for: r.item.for, price: r.item.price, link: r.item.link, category: r.item.category }, problem: 'No product name' })), { file: String(body.fileName || '') });
  out.toFix = kept.added || 0;
  logLine('invocations.log', `${new Date().toISOString()} library-import-products ${business || 'root'} added=${out.added} updated=${out.updated} unchanged=${out.unchanged} full=${out.full}`);
  return out;
}));

// Website: read up to 5 pages, the assistant suggests items, and only those
// quoting words really on the pages are shown for the owner to tick.
const SITE_READING = new Set();
app.post('/library/import/website/read', mediaRoute(async (business, body) => {
  if (SITE_READING.has(business)) return { error: 'Already reading the website. Wait a moment.' };
  SITE_READING.add(business);
  try {
    let pages;
    try { pages = await LIBIMPORT.readSite(String(body.url || '')); } catch (err) { return { error: err.message || 'Could not read that website.' }; }
    if (!pages.length) return { error: 'No text found on that page.' };
    const label = (resolveProfilePaths(business) || {}).label;
    const out = await askClaude(LIBIMPORT.sitePrompt(label, pages), 'library-website', business, { timeoutMs: READ_TIMEOUT_MS });
    const found = LIBIMPORT.parseSuggestions(out, pages);
    logLine('invocations.log', `${new Date().toISOString()} library-website-read ${business || 'root'} pages=${pages.length} facts=${found.facts.length} products=${found.products.length} contacts=${found.contacts.length} dropped=${found.dropped}`);
    return { url: pages[0].url, pages: pages.map((p) => p.url), ...found };
  } finally {
    SITE_READING.delete(business);
  }
}));

// The suggestions the owner ticked.
app.post('/library/import/website/save', mediaRoute((business, body) => {
  let url = '';
  try { url = new URL(String(body.url || '')).href; } catch (e) { return { error: 'Read the website first.' }; }
  const website = { url, readAt: new Date().toISOString() };
  const totals = { added: 0, updated: 0 };
  for (const section of ['facts', 'products', 'contacts']) {
    const items = Array.isArray(body[section]) ? body[section] : [];
    const r = LIBRARY.addMany(business, section, items, { overwrite: true, website });
    totals.added += r.added; totals.updated += r.updated;
  }
  logLine('invocations.log', `${new Date().toISOString()} library-website-save ${business || 'root'} added=${totals.added} updated=${totals.updated}`);
  return totals;
}));

/* ---------- Shop: the products as a catalogue, and their sales (shop-catalogue.js) ---------- */
const shopItemId = (name) => crypto.createHash('sha1').update(String(name || '').toLowerCase()).digest('hex').slice(0, 10);

app.get('/shop', mediaRoute((b) => {
  const lib = LIBRARY.get(b);
  const sold = SHOP.unitsByItem(b);
  const items = lib.products.map((p) => ({ ...p, id: shopItemId(p.name), sold: sold[p.name] || null }));
  const categories = [...new Set(items.map((i) => i.category).filter(Boolean))].sort((x, y) => x.localeCompare(y));
  return { items, categories, checkedAt: lib.updatedAt || null };
}, { write: false }));

// "All still right": the owner looked over the prices and facts; the date
// it shows (and Needs you's 90-day reminder) starts again.
app.post('/library/checked', mediaRoute((b) => ({ checkedAt: LIBRARY.save(b, LIBRARY.get(b)).updatedAt })));

// Add or change one item. `original` is its name before the edit.
app.post('/shop/item', mediaRoute((b, body) => {
  const item = body.item && typeof body.item === 'object' ? body.item : null;
  if (!item || !String(item.name || '').trim()) return { error: 'Give the item a name.' };
  if (item.image && !MEDIA.isId(item.image)) return { error: 'That photo is not in Photos & videos.' };
  const lib = LIBRARY.get(b);
  const original = String(body.original || '').toLowerCase();
  const at = original ? lib.products.findIndex((p) => p.name.toLowerCase() === original) : -1;
  const clash = lib.products.findIndex((p) => p.name.toLowerCase() === String(item.name).trim().toLowerCase());
  if (clash >= 0 && clash !== at) return { error: 'Another item already has that name.' };
  if (at >= 0) lib.products[at] = { ...lib.products[at], ...item };
  else lib.products.push(item);
  const saved = LIBRARY.save(b, lib);
  logLine('invocations.log', `${new Date().toISOString()} shop-item ${b || 'root'} ${at >= 0 ? 'update' : 'add'}`);
  return { item: saved.products.find((p) => p.name.toLowerCase() === String(item.name).trim().toLowerCase()) };
}));

app.post('/shop/item/delete', mediaRoute((b, body) => {
  const lib = LIBRARY.get(b);
  const name = String(body.name || '').toLowerCase();
  const before = lib.products.length;
  lib.products = lib.products.filter((p) => p.name.toLowerCase() !== name);
  if (lib.products.length === before) return { error: 'That item is not in your shop.' };
  LIBRARY.save(b, lib);
  return { ok: true };
}));

// Photos, screenshots and PDFs the owner uploaded (files.js ids): the
// assistant lists the items it can read, each with the words it read them
// from. Nothing is saved here; the owner ticks what to keep.
const SHOP_READING = new Set();
app.post('/shop/read', mediaRoute(async (b, body) => {
  const ids = Array.isArray(body.files) ? body.files.map(String).slice(0, 8) : [];
  if (!ids.length) return { error: 'Add a photo, screenshot or file first.' };
  if (SHOP_READING.has(b)) return { error: 'Already reading your files. Wait a moment.' };
  const attached = FILES.forRun(b, ids);
  if (!attached.block) return { error: 'Those files are no longer here. Add them again.' };
  SHOP_READING.add(b);
  try {
    const label = (resolveProfilePaths(b) || {}).label;
    const cats = [...new Set(LIBRARY.get(b).products.map((p) => p.category).filter(Boolean))];
    const out = await askClaude(SHOPLIB.itemsPrompt(label, attached.block, cats), 'shop-read', b, { timeoutMs: READ_TIMEOUT_MS });
    const found = SHOPLIB.parseItems(out);
    const have = new Set(LIBRARY.get(b).products.map((p) => p.name.toLowerCase()));
    logLine('invocations.log', `${new Date().toISOString()} shop-read ${b || 'root'} files=${attached.names.length} items=${found.items.length} dropped=${found.dropped}`);
    return { items: found.items.map((i) => ({ ...i, inShop: have.has(i.name.toLowerCase()) })), dropped: found.dropped, files: attached.names };
  } finally {
    SHOP_READING.delete(b);
  }
}));

// The read items the owner ticked.
// Shop items read from the website: each ticked product photo is downloaded
// from its page (public addresses only, JPG/PNG/WebP up to 7 MB) and added
// to Photos & videos as the business's own real photo. A product already in
// the Shop with a photo keeps it, so reading the site again adds no copies.
async function shopItemsWithPhotos(business, raw) {
  const have = Object.fromEntries(LIBRARY.get(business).products.map((p) => [p.name.toLowerCase(), p]));
  const items = raw.slice(0, 200).filter((i) => i && String(i.name || '').trim()).map((i) => {
    const old = have[String(i.name).trim().toLowerCase()] || {};
    const link = /^https?:\/\//i.test(String(i.link || '')) ? String(i.link).slice(0, 300) : (old.link || '');
    return {
      item: { name: String(i.name).trim(), price: String(i.price || '').trim(), category: String(i.category || '').trim(), for: String(i.for || '').trim(), link, image: i.image || old.image || '' },
      imageUrl: !i.image && !old.image && /^https?:\/\//i.test(String(i.imageUrl || '')) ? String(i.imageUrl) : '',
    };
  });
  let photos = 0;
  let failed = 0;
  let next = 0;
  const todo = items.filter((x) => x.imageUrl);
  await Promise.all(Array.from({ length: Math.min(4, todo.length) }, async () => {
    while (next < todo.length) {
      const x = todo[next++];
      try {
        const buf = await LIBIMPORT.fetchImage(x.imageUrl);
        const r = MEDIA.addUpload(business, { name: x.item.name, base64: buf.toString('base64') });
        if (r.error) throw new Error(r.error);
        x.item.image = r.item.id;
        photos += 1;
      } catch (err) {
        failed += 1;
        logLine('errors.log', `[${new Date().toISOString()}] [shop-photo] ${business || 'root'} ${x.imageUrl}: ${err.message}`);
      }
    }
  }));
  return { items: items.map((x) => x.item), photos, failed };
}

app.post('/shop/items/save', mediaRoute(async (b, body) => {
  const { items, photos, failed } = await shopItemsWithPhotos(b, Array.isArray(body.items) ? body.items : []);
  if (!items.length) return { error: 'Tick at least one item.' };
  return { ...LIBRARY.addMany(b, 'products', items, { overwrite: body.overwrite !== false }), photos, photosFailed: failed };
}));

// Sales reports: read the file, guess the heading row, the columns and
// where it is from. Nothing is saved until the owner checks the rows.
app.post('/shop/sales/sheet', mediaRoute((b, body) => {
  const buf = Buffer.from(String(body.data || '').replace(/^data:[^,]*,/, ''), 'base64');
  if (!buf.length) return { error: 'Pick a file first.' };
  if (buf.length > 15 * 1024 * 1024) return { error: 'That file is over 15 MB.' };
  let sheets;
  try { sheets = LIBIMPORT.readSheets(buf, body.name); } catch (err) { return { error: 'Pick the Excel (.xlsx) or CSV report you downloaded from Shopee, Lazada or your website.' }; }
  if (!sheets.length) return { error: 'That file has no rows.' };
  return {
    sheets: sheets.map((sh) => {
      const header = LIBIMPORT.guessHeader(sh.rows);
      const heads = sh.rows[header] || [];
      return { name: sh.name, rows: sh.rows.slice(0, 3000), truncated: sh.truncated || sh.rows.length > 3000, header, columns: SHOPLIB.guessSalesColumns(heads), channel: SHOPLIB.guessChannel(heads, body.name) };
    }),
  };
}));

app.post('/shop/sales/preview', mediaRoute((b, body) => {
  const rows = Array.isArray(body.rows) ? body.rows.slice(0, 3000).map((r) => (Array.isArray(r) ? r.slice(0, 60).map((c) => String(c == null ? '' : c)) : [])) : [];
  const map = body.map || {};
  const col = (k) => (Number.isInteger(map[k]) ? map[k] : -1);
  if (col('item') < 0) return { error: 'Pick the column with the item names.' };
  if (col('date') < 0) return { error: 'Pick the column with the order date.' };
  const header = Number.isInteger(body.header) ? body.header : 0;
  const channel = SHOPLIB.CHANNELS[body.channel] ? body.channel : 'other';
  const keys = ['date', 'item', 'variant', 'qty', 'amount', 'status', 'order'];
  return { lines: SHOPLIB.toSales(rows, header, Object.fromEntries(keys.map((k) => [k, col(k)])), channel) };
}));

app.post('/shop/sales/import', mediaRoute((b, body) => {
  const out = SHOP.importSales(b, { channel: body.channel, lines: body.lines, fileName: body.fileName });
  // Lines with no item, date or quantity: kept in Rows to fix (not the ones
  // whose status says they were not sold).
  if (!out.error) {
    const bad = (Array.isArray(body.lines) ? body.lines : []).filter((l) => l && l.skip && !l.notSold);
    const kept = ISSUES.add(b, 'sales', bad.map((l) => ({ row: l.row, values: { channel: body.channel, date: l.date, item: l.item, variant: l.variant, qty: l.qty || '', amount: l.amount == null ? '' : l.amount, order: l.order }, problem: l.problem })), { file: String(body.fileName || '') });
    out.toFix = kept.added || 0;
  }
  if (!out.error) logLine('invocations.log', `${new Date().toISOString()} shop-sales-import ${b || 'root'} ${body.channel} added=${out.added} repeated=${out.repeated}`);
  return out;
}));

app.post('/shop/sales/remove', mediaRoute((b, body) => SHOP.removeChannel(b, String(body.channel || ''))));

app.get('/shop/sales', mediaRoute((b, body, req) => {
  const day = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');
  return SHOP.summary(b, { since: day(req.query.since), until: day(req.query.until) });
}, { write: false }));

// One item, e.g. a [NEED: ...] the owner just filled in under a draft.
app.post('/library/add', (req, res) => {
  const { clientName, section, item } = req.body || {};
  const business = typeof clientName === 'string' ? clientName : '';
  if (!isKnownBusiness(business)) return res.status(400).json({ error: 'Unknown business.' });
  try {
    const saved = LIBRARY.add(business, section, item);
    logLine('invocations.log', `${new Date().toISOString()} library-add ${business || 'root'} ${section} SUCCESS`);
    res.json(saved);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/profile/refine', (req, res) => {
  const startedAt = Date.now();
  const { clientName, brandMd, likedExample, dislikedExample, notes } = req.body || {};
  const paths = resolveProfilePaths(clientName || '');
  if (!paths) return res.status(400).json({ error: 'Unknown business.' });
  const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const liked = clean(likedExample, 1200);
  const disliked = clean(dislikedExample, 1200);
  const change = clean(notes, 600);
  if (!liked && !disliked && !change) {
    return res.status(400).json({ error: 'Add a post you liked or disliked, or say what you want to change.' });
  }
  // Refine the text currently in the editor (it may hold unsaved edits).
  const current = typeof brandMd === 'string' && brandMd.trim()
    ? brandMd.trim().slice(0, MAX_BRAND_MD)
    : fs.readFileSync(paths.brandMdPath, 'utf8');

  const skillMd = skillForPrompt(SKILL_INDEX['brand-voice-and-taste'].path);
  const prompt = [
    `You are helping a business owner refine their brand profile in a`,
    `marketing system. Use the "brand-voice-and-taste" skill below in`,
    `"Refine existing" mode. Follow its process and output format exactly.`,
    `Reply with the output only.`,
    ``,
    `--- SKILL DEFINITION ---`,
    skillMd,
    `--- END SKILL DEFINITION ---`,
    ``,
    `--- CURRENT BRAND.md (${paths.label}) ---`,
    current,
    `--- END CURRENT BRAND.md ---`,
    ``,
    `Owner's input:`,
    `- A post they liked, and why: ${liked || '(not given)'}`,
    `- A post they disliked, and why: ${disliked || '(not given)'}`,
    `- What they want to change: ${change || '(not given)'}`,
  ].join('\n');

  runClaude(prompt, (err, stdout, stderr) => {
    logLine('timing.log', `${new Date().toISOString()} profile-refine ${Date.now() - startedAt}ms`);
    if (err) {
      logLine('invocations.log', `${new Date().toISOString()} profile-refine FAIL`);
      logLine('errors.log', `[${new Date().toISOString()}] [profile-refine] code=${err.code} killed=${err.killed} signal=${err.signal}\n${err.message}\nstdout: ${(stdout || '').slice(0, 500)}\nstderr: ${stderr}`);
      return res.status(500).json({ error: 'Could not suggest changes. Please try again.' });
    }
    const refined = extractBrandMd(stdout);
    if (!refined) {
      logLine('errors.log', `[${new Date().toISOString()}] [profile-refine] output missing BRAND.md markers\nstdout: ${stdout.slice(0, 500)}`);
      return res.status(500).json({ error: 'The suggestion came back in an unexpected format. Please try again.' });
    }
    logLine('invocations.log', `${new Date().toISOString()} profile-refine SUCCESS`);
    const summary = stdout.slice(stdout.indexOf('--- END BRAND.md ---') + '--- END BRAND.md ---'.length).replace(/```/g, '').trim();
    res.json({ brandMd: refined, summary });
  });
});

app.post('/clients', async (req, res) => {
  const { answers, error } = cleanOnboardAnswers(req.body && req.body.answers);
  if (error) return res.status(400).json({ error });
  const brandMd = typeof req.body.brandMd === 'string' ? req.body.brandMd.trim() : '';
  if (!brandMd) return res.status(400).json({ error: 'Brand profile is empty.' });
  if (brandMd.length > 20000) return res.status(400).json({ error: 'Brand profile is too long.' });

  const clientName = slugifyBusinessName(answers.businessName);
  if (!clientName || !CLIENT_NAME_RE.test(clientName)) {
    return res.status(400).json({ error: 'Business name needs at least one letter or number.' });
  }
  const clientDir = path.join(CLIENTS_DIR, clientName);
  if (path.dirname(clientDir) !== CLIENTS_DIR) return res.status(400).json({ error: 'Invalid business name.' });
  if (fs.existsSync(clientDir)) {
    return res.status(409).json({ error: 'A business with this name already exists. Pick it from the business menu, or use a different name.' });
  }

  fs.mkdirSync(clientDir, { recursive: true });
  fs.writeFileSync(path.join(clientDir, 'CLAUDE.md'), buildClientClaudeMd(answers));
  fs.writeFileSync(path.join(clientDir, 'BRAND.md'), brandMd + '\n');
  writeBusinessType(clientName, req.body.businessType);
  const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
  fs.writeFileSync(
    path.join(clientDir, 'MEMORY.md'),
    `# ${answers.businessName} — Memory Log\n\nAppend-only. One entry per skill run, newest at the bottom.\n\n## ${timestamp} — onboarding\nProfile created by the owner via the onboarding form. BRAND.md approved by the owner.\n`
  );
  // The owner's own set-up answers are the library's first entries.
  let site = null;
  if (answers.website) {
    try { site = new URL(/^https?:\/\//i.test(answers.website) ? answers.website : `https://${answers.website}`).href; } catch (e) { site = null; }
  }
  LIBRARY.save(clientName, {
    facts: [{ text: `Based in ${answers.location}`, source: 'Set-up answers' }],
    products: [],
    contacts: [
      ...(answers.orderContact ? [{ label: 'Orders and enquiries', value: answers.orderContact }] : []),
      ...(site ? [{ label: 'Website', value: site }] : []),
    ],
    answers: [],
    website: site ? { url: site, readAt: null } : null,
  });
  // Items the owner ticked from their price list, pictures or website.
  const raw = (Array.isArray(req.body.products) ? req.body.products : []).map((i) => (i ? { ...i, image: '' } : i));
  const { items, photos } = await shopItemsWithPhotos(clientName, raw)
    .catch(() => shopItemsWithPhotos(clientName, raw.map((i) => (i ? { ...i, imageUrl: '' } : i))));
  if (items.length) LIBRARY.addMany(clientName, 'products', items, { overwrite: true });
  logLine('invocations.log', `${new Date().toISOString()} onboard-create ${clientName} SUCCESS items=${items.length} photos=${photos}`);
  res.json({ clientName });
});

app.get('/skills', (req, res) => {
  const skills = Object.entries(SKILL_INDEX).map(([skillName, { path: skillPath, domain }]) => {
    const content = fs.readFileSync(skillPath, 'utf8');
    const { description, summary, example, whenToUse, tier, buildsOn, replaces, ladder } = parseSkillMd(content);
    return { skillName, domain, stage: domain, description, summary, example, whenToUse, tier, buildsOn, replaces, ladder, makes: MAKECARDS.typesFor(skillName) };
  });
  res.json(skills);
});

// Outbox actions per draft: { waiting, scheduled, sent, failed, other }.
// "sent" counts a message sent (done) or a post published; an approved
// post is only "scheduled" until it has gone out.
function sendsByDraft() {
  const out = {};
  for (const a of ACTIONS.list()) {
    if (!a.draft) continue;
    const s = out[a.draft] || (out[a.draft] = { waiting: 0, scheduled: 0, sent: 0, failed: 0, other: 0 });
    if (a.status === 'pending' || a.status === 'running') s.waiting += 1;
    else if (a.status === 'scheduled') s.scheduled += 1;
    else if (a.status === 'done' || a.status === 'published') s.sent += 1;
    else if (a.status === 'failed') s.failed += 1;
    else s.other += 1;
  }
  return out;
}

// One stage per draft for the owner: draft → ready → waiting (in the
// Outbox) → scheduled → sent, or failed. A send in the Outbox moves a draft
// along even if it was never marked ready.
function draftStage(status, sends) {
  if (sends && sends.sent) return 'sent';
  if (sends && sends.scheduled) return 'scheduled';
  if (sends && sends.waiting) return 'waiting';
  if (sends && sends.failed) return 'failed';
  return status === 'ready' ? 'ready' : 'draft';
}

app.get('/history', async (req, res) => {
  await syncScheduled();
  let files;
  try {
    files = fs.readdirSync(OUTPUT_DIR);
  } catch (err) {
    return res.json([]);
  }
  const memoryBriefs = briefsFromMemory();
  const sends = sendsByDraft();
  // Which post (weekly-plan task) each draft belongs to, per business.
  const postMaps = {};
  const postOf = (client, filename) => {
    const key = client || '';
    if (!(key in postMaps)) postMaps[key] = isKnownBusiness(key) ? PLANS.postsByDraft(key) : {};
    return postMaps[key][filename] || null;
  };

  const entries = files
    .map((filename) => {
      const match = filename.match(HISTORY_FILENAME_RE);
      if (!match) return null;
      const [, filenameClient, filenameSkill, filenameTimestamp] = match;
      let content = '';
      try {
        content = fs.readFileSync(path.join(OUTPUT_DIR, filename), 'utf8');
      } catch (err) {
        return null;
      }
      const parsed = parseOutputFile(content);
      return {
        filename,
        skillName: parsed.skill || filenameSkill,
        client: parsed.hasFrontmatter ? parsed.client : (filenameClient || null),
        status: parsed.status,
        stage: draftStage(parsed.status, sends[filename]),
        readyAt: parsed.readyAt,
        editShare: parsed.readyAt && parsed.draftWords ? editShare(parsed.editWords, parsed.draftWords) : null,
        rewrites: parsed.rewrites,
        sends: sends[filename] || null,
        timestamp: parsed.timestamp || Number(filenameTimestamp),
        // Enough to fill two lines of a wide card; code fences dropped.
        preview: shownBody(parsed.body).replace(/```[a-z]*/gi, '').slice(0, 400).trim(),
        title: draftTitle(parsed.body, parsed.brief || memoryBriefs[filename]),
        brief: parsed.brief || memoryBriefs[filename] || '',
        starred: Boolean(parsed.starred),
        post: postOf(parsed.hasFrontmatter ? parsed.client : (filenameClient || null), filename),
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.timestamp - a.timestamp);

  res.json(entries);
});

// Star (favourite) a draft so it's pinned to the top of History and the
// reference picker. Stored in the draft's own frontmatter, so it stays with
// that business.
app.post('/history/:filename/star', (req, res) => {
  const { filename } = req.params;
  const starred = Boolean(req.body && req.body.starred);
  if (!draftPath(filename)) return res.status(400).json({ error: 'Invalid filename.' });
  if (!fs.existsSync(draftPath(filename))) return res.status(404).json({ error: 'Output file not found.' });
  updateDraftFile(filename, { starred: starred ? 'true' : null });
  res.json({ ok: true, starred });
});

// Move a draft back to "draft" (e.g. marked ready by mistake). Mark ready
// goes through /finalize, so any edits are learned.
app.post('/history/:filename/status', (req, res) => {
  const { filename } = req.params;
  const status = req.body && req.body.status;
  if (!draftPath(filename)) return res.status(400).json({ error: 'Invalid filename.' });
  if (status !== 'draft') return res.status(400).json({ error: 'Use Mark ready to mark a draft ready.' });
  if (!fs.existsSync(draftPath(filename))) return res.status(404).json({ error: 'Output file not found.' });
  updateDraftFile(filename, { status: 'draft', readyAt: null });
  res.json({ ok: true, status });
});

app.get('/history/:filename', (req, res) => {
  const { filename } = req.params;
  if (!HISTORY_FILENAME_RE.test(filename)) {
    return res.status(400).json({ error: 'Invalid filename.' });
  }

  const resolvedPath = path.join(OUTPUT_DIR, filename);
  if (path.dirname(resolvedPath) !== OUTPUT_DIR) {
    return res.status(400).json({ error: 'Invalid filename.' });
  }

  try {
    const content = fs.readFileSync(resolvedPath, 'utf8');
    const parsed = parseOutputFile(content);
    const skill = parsed.skill || (filename.match(HISTORY_FILENAME_RE) || [])[2];
    res.json({ content: unwrapFence(shownBody(parsed.body)), brief: parsed.brief || "", status: parsed.status, skill: parsed.skill, client: parsed.client, apps: parsed.apps, files: parsed.files, make: MAKECARDS.decodeCards(parsed.make, skill) });
  } catch (err) {
    res.status(404).json({ error: 'Output file not found.' });
  }
});

app.post('/history/:filename/revise', (req, res) => {
  const { filename } = req.params;
  const { notes, currentText } = req.body || {};

  if (!HISTORY_FILENAME_RE.test(filename)) {
    return res.status(400).json({ error: 'Invalid filename.' });
  }
  if (typeof notes !== 'string' || notes.trim().length === 0) {
    return res.status(400).json({ error: 'Describe what you want changed first.' });
  }

  const resolvedPath = path.join(OUTPUT_DIR, filename);
  if (path.dirname(resolvedPath) !== OUTPUT_DIR) {
    return res.status(400).json({ error: 'Invalid filename.' });
  }

  let originalBody;
  try {
    originalBody = parseOutputFile(fs.readFileSync(resolvedPath, 'utf8')).body;
  } catch (err) {
    return res.status(404).json({ error: 'Output file not found.' });
  }
  // From the skill panel the owner may already have edited the text or asked
  // for one round of changes: revise what they see now, not the first draft.
  if (typeof currentText === 'string' && currentText.trim() && currentText.length <= 40000) {
    originalBody = currentText;
  }

  const prompt = [
    `You previously drafted the following marketing output:`,
    ``,
    `--- ORIGINAL DRAFT ---`,
    originalBody.trim(),
    `--- END ORIGINAL DRAFT ---`,
    ``,
    `The founder wants these changes made to it:`,
    notes.trim(),
    ``,
    `Rewrite the draft with these changes applied. Keep the same overall`,
    `format and platform/structure as the original unless the requested`,
    `changes say otherwise. Do not invent statistics, results, prices, or`,
    `testimonials that were not in the original draft or in the founder's`,
    `instructions above. Output ONLY the revised draft text — no preamble,`,
    `no commentary, no explanation of what changed.`,
  ].join('\n');

  runClaude(prompt, (err, stdout, stderr) => {
    if (err) {
      logLine('errors.log', `[${new Date().toISOString()}] [revise:${filename}] ${stderr || err.message}`);
      return res.status(500).json({ error: 'Could not generate a revision. Please try again.' });
    }
    // Counted for the edits-per-draft measure: how many times the owner
    // asked for changes before the draft was ready.
    try {
      const before = parseOutputFile(fs.readFileSync(draftPath(filename), 'utf8'));
      updateDraftFile(filename, { rewrites: (before.rewrites || 0) + 1 });
    } catch (e) { /* the count is optional */ }
    res.json({ revised: stdout });
  });
});

app.post('/history/:filename/finalize', (req, res) => {
  // Mark ready: the draft's status becomes "ready". If the owner changed the
  // text (by hand or by asking for changes), the final text replaces the
  // draft and the original plus the final go into MEMORY.md as a correction,
  // so future drafts apply the same preference. Unchanged drafts write no
  // memory entry.
  const { filename } = req.params;
  const { notes } = req.body || {};
  let { finalText } = req.body || {};

  if (!HISTORY_FILENAME_RE.test(filename)) {
    return res.status(400).json({ error: 'Invalid filename.' });
  }
  if (finalText !== undefined && (typeof finalText !== 'string' || finalText.trim().length === 0)) {
    return res.status(400).json({ error: 'The final version is empty.' });
  }
  if (typeof finalText === 'string' && finalText.length > 40000) {
    return res.status(400).json({ error: 'The final version is too long.' });
  }

  const resolvedPath = path.join(OUTPUT_DIR, filename);
  if (path.dirname(resolvedPath) !== OUTPUT_DIR) {
    return res.status(400).json({ error: 'Invalid filename.' });
  }

  let originalContent;
  let parsedDraft;
  try {
    parsedDraft = parseOutputFile(fs.readFileSync(resolvedPath, 'utf8'));
    originalContent = parsedDraft.body;
  } catch (err) {
    return res.status(404).json({ error: 'Output file not found.' });
  }

  const match = filename.match(HISTORY_FILENAME_RE);
  const client = match[1];
  const skillName = match[2];
  const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ');

  let memoryPath = path.join(ROOT, 'MEMORY.md');
  if (client) {
    const clientContext = resolveClientContext(client);
    if (clientContext) memoryPath = clientContext.memoryPath;
  }

  const notesBlock = typeof notes === 'string' && notes.trim()
    ? `\nFounder asked for:\n${notes.trim()}\n`
    : '';

  // A browser text box turns \r\n into \n; that alone is not an edit.
  const same = (a, b) => a.replace(/\r\n/g, '\n').trim() === b.replace(/\r\n/g, '\n').trim();
  const changed = typeof finalText === 'string' && !same(finalText, originalContent);
  if (changed) {
    fs.appendFileSync(
      memoryPath,
      `\n## ${timestamp} — ${skillName} (correction)\nOriginal draft (${filename}):\n${originalContent.trim()}\n${notesBlock}\nFounder's final version:\n${finalText.trim()}\n`
    );
  }
  // Edits per draft: words the owner changed before it was ready, added up
  // over every save, against the length of the first draft.
  const draftWords = parsedDraft.draftWords || countWords(originalContent).length;
  const editWords = (parsedDraft.editWords || 0) + (changed ? wordEdits(originalContent, finalText) : 0);
  updateDraftFile(filename, { status: 'ready', readyAt: Date.now(), readyBy: oneLine(memberName(req), 60) || null, draftWords, editWords }, changed ? `${finalText.trim()}\n` : undefined);

  res.json({ ok: true, status: 'ready', learned: changed });
});

/* ---------- This week's plan (Home) ---------- */

// The words that would go out, taken from a draft: a Caption (plus
// Hashtags) when the draft has one, else the draft without its notes. Same
// rule as the Schedule form (postableText in app.js).
function postText(body) {
  const lines = String(body || '').replace(/\r\n/g, '\n').split('\n');
  const LABEL = /^\s*\**\s*[A-Z][A-Za-z &()-]{1,40}\s*\**\s*:/;
  const grab = (name) => {
    const re = new RegExp(`^\\s*\\**\\s*${name}\\s*\\**\\s*:`, 'i');
    const i = lines.findIndex((l) => re.test(l));
    if (i < 0) return '';
    const out = [lines[i].replace(/^[^:]*:\s*\**\s*/, '')];
    for (let j = i + 1; j < lines.length && !LABEL.test(lines[j]); j++) out.push(lines[j]);
    return out.join('\n').trim();
  };
  const caption = grab('Caption');
  if (caption) return `${caption}\n${grab('Hashtags')}`.trim();
  return lines.filter((l) => !/draft only/i.test(l) && !/^\s*\**\s*(Note|Check before posting)\s*\**\s*:/i.test(l)).join('\n').trim();
}

// Whether a post needs a photo or video: feeds and Reels do, WhatsApp
// broadcasts and emails don't.
function needsPicture(t) {
  const where = `${t.platform} ${t.skill}`;
  if (/whatsapp|email|newsletter|telegram|sms|broadcast/i.test(where)) return false;
  if (PICTURE_SKILLS.has(t.skill) || t.video) return true;
  return /instagram|facebook|tiktok|reel|stor(y|ies)|xiaohongshu|shopee|lazada|google business/i.test(t.platform)
    || ['caption-writing', 'ad-creative', 'carousel-production'].includes(t.skill);
}

function readDraft(file) {
  const p = file && draftPath(file);
  if (!p || !fs.existsSync(p)) return null;
  return parseOutputFile(fs.readFileSync(p, 'utf8'));
}

// The photo or video for a post: the one the owner added to it, else the
// newest one made from this post in Photos & videos.
function postMedia(t, items) {
  const item = (t.media && items.find((i) => i.id === t.media)) || items.find((i) => i.postId === t.id && i.source !== 'upload');
  if (!item) return null;
  const making = item.kind === 'video' && ['queued', 'in_progress'].includes(item.status);
  return {
    id: item.id, kind: item.kind, title: item.title, url: item.url, source: item.source, check: item.check, making, editUrl: item.editUrl || '',
    // Made with AI: the Post step reminds the person of the app's AI label.
    ai: item.source === 'gemini' || isAiVideo(item),
    usable: Boolean(item.file) && (item.check === 'real' || item.check === 'ok'),
    // When it became usable: an upload at once, an AI one when it was checked.
    readyAt: item.check === 'real' ? item.createdAt : item.check === 'ok' ? item.checkedAt || '' : '',
  };
}

// Who did each step of a post and when, for the dots on its card (after
// DLMI's restock progress: a date under every step done). Only what is
// recorded: the words' Use this, the picture's check, the send's approval
// and outcome, the results typed or read from Meta. A step with no record
// shows no name or date.
const isoOf = (v) => (v ? new Date(typeof v === 'number' ? v : Date.parse(v)).toISOString() : '');
function postTrail(t, words, media, actions, results) {
  const a = t.draft && actions.find((x) => x.draft === t.draft && !['rejected', 'expired'].includes(x.status));
  const out = a && ['published', 'done'].includes(a.status) ? a : null;
  return {
    start: t.by ? { by: t.by } : null,
    words: words && words.readyAt ? { at: isoOf(words.readyAt), by: words.readyBy || '' } : null,
    picture: media && media.usable && media.readyAt ? { at: isoOf(media.readyAt), by: '' } : null,
    post: a && ['pending', 'scheduled', 'running', 'published', 'done'].includes(a.status)
      ? {
        prepared: a.proposedBy ? { at: a.createdAt, by: a.proposedBy.replace(/\s*\([^)]*\)$/, '') } : null,
        approved: a.decidedAt ? { at: a.decidedAt, by: /^owner\b/i.test(a.decidedBy || '') ? '' : String(a.decidedBy || '').replace(/,\s*signed off$/i, '').replace(/\s*\([^)]*\)$/, '') } : null,
        out: out ? { at: out.updatedAt || out.decidedAt || '' } : null,
      }
      : t.done && t.doneAt ? { out: { at: t.doneAt } } : null,
    results: results ? { at: results.at || '', by: results.source === 'meta' ? 'Meta' : (t.results && t.results.by) || '' } : null,
  };
}

// The newest send or post for this post's draft (the post card shows its
// state, the reason it failed, and lets the owner change or cancel it).
function lastSend(t, actions) {
  const a = t.draft && actions.find((x) => x.draft === t.draft && !['rejected', 'expired'].includes(x.status));
  // Sent back by the owner (said no, or cancelled it): the reason shows on
  // the post until a new send is prepared.
  const back = t.draft && actions.find((x) => x.draft === t.draft && x.sentBack);
  if (back && (!a || a === back || a.createdAt < back.createdAt)) return { id: back.id, connector: back.connector, status: 'sent-back', result: back.sentBack.why || '', by: back.sentBack.by, at: back.sentBack.at, scheduledAt: '', platforms: [], links: [] };
  if (!a) return null;
  const p = a.payload || {};
  const links = p.posted ? Object.values(p.posted).map((v) => v && v.url).filter(Boolean) : [];
  const madeBy = a.proposedBy && !/^owner\b/i.test(a.proposedBy) ? String(a.proposedBy).replace(/\s*\([^)]*\)$/, '') : '';
  return { id: a.id, connector: a.connector, status: a.status, result: a.result || '', scheduledAt: p.scheduledAt || '', platforms: p.platforms || [], links, madeBy, asked: Boolean(a.askedOwner) };
}

// One post card: the task's stage (done when ticked, else its words draft's
// stage) and each step: Words, Picture, When, Check.
// Facebook and Instagram numbers come by themselves once the Page is
// connected and switched on for this business.
// 'page': Facebook or Instagram with the Page connected (found by itself);
// 'link': YouTube or TikTok connected (found by the video's pasted link).
function autoResults(business, platform) {
  const p = String(platform || '');
  if (/facebook|instagram/i.test(p)) {
    try { const st = SCHEDULER.status(business); if (st.enabled && st.linked) return 'page'; } catch (err) { /* not set up */ }
  }
  // Its public Instagram: likes and comments only.
  if (/instagram/i.test(p) && readBusinessType(business).instagram) return 'page';
  if (/youtube/i.test(p) && APP_POSTS.ready(business, 'youtube').ready) return 'link';
  if (/tiktok/i.test(p) && APP_POSTS.ready(business, 'tiktok').ready) return 'link';
  return false;
}
// All posts' results at once (a Page post goes to one post only), for the
// callers that show many posts.
const allPostResults = (business, actions) => new Map(RESULTS.postResults({ tasks: PLANS.allTasks(business), actions, insights: metaInsightsCached(business), textOf: postWords }).map((r) => [r.id, r]));
function postView(business, t, sends, actions, items, resultsById = null, commentsCache = null) {
  const pictureOnly = PICTURE_SKILLS.has(t.skill);
  const words = readDraft(t.draft);
  let stage = 'todo';
  if (words) stage = draftStage(words.status, sends[t.draft]);
  const media = postMedia(t, items);
  const scheduled = t.draft && actions.find((a) => a.draft === t.draft && ['scheduled', 'done', 'published'].includes(a.status));
  const warnings = words && !pictureOnly
    ? brandCheck({ preview: postText(words.body), business, action: '', summary: `${t.skill} ${t.platform}`, brief: [words.brief, t.brief, t.topic].filter(Boolean).join('\n') })
    : [];
  if (media && !media.usable && !media.making && media.check === 'pending') warnings.push('The AI photo or video is not checked yet: compare it with your real product first.');
  const results = (resultsById || allPostResults(business, actions)).get(t.id)
    || RESULTS.postResults({ tasks: [t], actions, insights: metaInsightsCached(business), textOf: postWords })[0];
  // Comments on this post (comments read from Meta, sorted by AI): useful
  // ones (questions, buying, complaints) and the rest.
  const ids = new Set();
  for (const a of actions.filter((x) => x.draft && x.draft === t.draft && x.payload && x.payload.posted)) {
    for (const v of Object.values(a.payload.posted)) if (v) [v.id, v.postId, v.url].filter(Boolean).forEach((x) => ids.add(String(x)));
  }
  if (t.link) ids.add(String(t.link));
  if (results && results.results && results.results.link) ids.add(String(results.results.link));
  const said = ids.size ? (commentsCache || INBOX.list(business)).filter((m) => m.source === 'comment' && m.post && (ids.has(m.post.id) || ids.has(m.post.link))) : [];
  const comments = said.length ? {
    useful: said.filter((m) => AUTO.isUseful(m.useful)).length,
    notUseful: said.filter((m) => m.useful && !AUTO.isUseful(m.useful)).length,
    unsorted: said.filter((m) => !m.useful).length,
    questions: said.filter((m) => m.useful === 'question').length,
    buying: said.filter((m) => m.useful === 'buying').length,
    complaints: said.filter((m) => m.useful === 'complaint').length,
  } : null;
  return {
    ...t,
    stage: t.done ? 'done' : stage,
    comments,
    post: {
      words: { needed: !pictureOnly, draft: pictureOnly ? '' : t.draft, stage },
      picture: { needed: needsPicture(t) || Boolean(media) || Boolean(t.pictureDraft), draft: pictureOnly ? t.draft : t.pictureDraft, media, poster: CANVA.jobsFor(business, posterDraft(t.id))[0] || null },
      when: { draft: t.whenDraft || '', postAt: t.postAt || '', link: t.link || '', scheduledAt: scheduled && scheduled.payload ? scheduled.payload.scheduledAt || '' : '', out: lastSend(t, actions) },
      check: { ran: Boolean(words) && !pictureOnly, warnings, deeper: t.checkDraft && readDraft(t.checkDraft) ? t.checkDraft : '' },
      // auto: a Facebook or Instagram post with the Page connected: its
      // numbers are read every hour, nobody types them.
      results: results ? { ...results, auto: autoResults(business, t.platform) } : results,
    },
    trail: postTrail(t, words, media, actions, results && results.results),
  };
}

// Everything a draft should know from the business's own records, beyond
// its brand profile: goal, what posts showed, customer topics, recent posts,
// festive dates, and the last competitor checks and trend finds.
function businessContextFor(business) {
  const goal = FUNNEL.GOALS[readBusinessType(business).goal] || '';
  let learn = null;
  try { learn = learnView(business); } catch (err) { learn = null; }
  let topics = [];
  try { topics = DASH.customers(business, { period: 'last_30', compare: 'none' }).byTopic || []; } catch (err) { topics = []; }
  const month = Date.now() - 30 * 864e5;
  const recent = PLANS.allTasks(business)
    .map((t) => ({ topic: t.topic, platform: t.platform, at: t.doneAt || (t.done ? t.postAt : '') || '' }))
    .filter((t) => t.at && Date.parse(t.at) >= month)
    .sort((a, b) => b.at.localeCompare(a.at));
  const latest = SCOUT_STORE.latest(business);
  const competitors = Object.values(latest).map((c) => ({ name: c.name, at: c.at, seen: c.seen || [] })).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const run = SCOUT_STORE.runs(business)[0];
  const trends = run ? (run.trends || []).map((t) => ({ ...t, at: run.at })) : [];
  return businessContextBlock({ goal, learn, topics, recent, festive: festiveLine(new Date()), competitors, trends });
}

// Meta numbers, read every hour (collectNumbers): the posts Marketing OS
// published and the Page's and Instagram's other recent posts, kept on this
// computer (actions/meta-numbers.json) so post cards and Insights show them.
const META_NUMBERS_FILE = path.join(ROOT, 'actions', 'meta-numbers.json');
// A post's own words, to find it among the Page's posts (results.js).
function postWords(t) {
  const words = t && t.draft ? readDraft(t.draft) : null;
  return words && words.body ? postText(words.body) : '';
}
const META_INSIGHTS = new Map(Object.entries((() => { try { return JSON.parse(fs.readFileSync(META_NUMBERS_FILE, 'utf8')); } catch (err) { return {}; } })()));
// YouTube and TikTok numbers for the video links pasted on posts
// (actions/app-numbers.json), read every hour like Meta's.
const APP_NUMBERS_FILE = path.join(ROOT, 'actions', 'app-numbers.json');
const APP_NUMBERS = new Map(Object.entries((() => { try { return JSON.parse(fs.readFileSync(APP_NUMBERS_FILE, 'utf8')); } catch (err) { return {}; } })()));
function metaInsightsCached(business) {
  const hit = META_INSIGHTS.get(business || '');
  const apps = APP_NUMBERS.get(business || '');
  return [...(hit ? hit.items : []), ...(apps ? apps.items : [])];
}
async function collectVideoNumbers(business) {
  const links = PLANS.allTasks(business).map((t) => t.link || (t.results && t.results.link) || '').filter((l) => /youtu\.?be|tiktok\.com/i.test(l));
  if (!links.length) return;
  const items = await APP_POSTS.readViews(business, links);
  APP_NUMBERS.set(business || '', { at: Date.now(), items, lastFetch: new Date().toISOString() });
  fs.mkdirSync(path.dirname(APP_NUMBERS_FILE), { recursive: true });
  writeSafe(APP_NUMBERS_FILE, JSON.stringify(Object.fromEntries(APP_NUMBERS), null, 2));
}
async function readMetaInsights(business) {
  return { items: metaInsightsCached(business), note: '' };
}
async function fetchMetaInsights(business) {
  const items = await SCHEDULER.readNumbers(business);
  META_INSIGHTS.set(business || '', { at: Date.now(), items, lastFetch: new Date().toISOString() });
  fs.mkdirSync(path.dirname(META_NUMBERS_FILE), { recursive: true });
  writeSafe(META_NUMBERS_FILE, JSON.stringify(Object.fromEntries(META_INSIGHTS), null, 2));
  return { items, note: '' };
}

// Followers on the Page and Instagram, one reading a day per business
// (actions/meta-audience.json: { business: { 'YYYY-MM-DD': { facebook,
// instagram } } }), kept for a year. Insights counts follower change from it.
const META_AUDIENCE_FILE = path.join(ROOT, 'actions', 'meta-audience.json');
function metaAudience(business) {
  try { return JSON.parse(fs.readFileSync(META_AUDIENCE_FILE, 'utf8'))[business || ''] || {}; } catch (err) { return {}; }
}
async function collectAudience(business) {
  const got = await SCHEDULER.readAudience(business);
  if (got) saveAudience(business, got);
}
function saveAudience(business, got) {
  let all = {};
  try { all = JSON.parse(fs.readFileSync(META_AUDIENCE_FILE, 'utf8')); } catch (err) { all = {}; }
  const mine = all[business || ''] || {};
  mine[RANGES.iso(new Date())] = got;
  const keep = Object.keys(mine).sort().slice(-366);
  all[business || ''] = Object.fromEntries(keep.map((d) => [d, mine[d]]));
  fs.mkdirSync(path.dirname(META_AUDIENCE_FILE), { recursive: true });
  writeSafe(META_AUDIENCE_FILE, JSON.stringify(all, null, 2));
}

// Every hour, Meta's numbers for each business whose Page is connected and
// switched on: views, likes and comments of the posts Marketing OS put out,
// and followers. Read-only; the team sees them without clicking. Not run by
// the online copy, which has no Meta keys.
let collecting = false;
async function collectComments(business) {
  const got = await SCHEDULER.readComments(business);
  let added = 0;
  for (const c of got) {
    const r = INBOX.add(business, c);
    if (r.added) { added += 1; autoReplySoon(business, r.message); }
  }
  if (added) logLine('connectors.log', `${new Date().toISOString()} comments ${business || 'root'} seen=${got.length} added=${added}`);
}
async function collectNumbers() {
  // The online copy reads them only for a signed-in team (its own Meta keys).
  if (collecting || (ONLINE && !TEAM.on())) return;
  collecting = true;
  try {
    for (const b of ['', ...listClients()]) {
      try {
        // eslint-disable-next-line no-await-in-loop
        await collectVideoNumbers(b);
      } catch (err) {
        logLine('errors.log', `[${new Date().toISOString()}] [video numbers] ${b || 'root'}: ${err.message}`);
      }
      const st = SCHEDULER.status(b);
      if (!st.enabled || !st.linked) {
        try {
          // eslint-disable-next-line no-await-in-loop
          await collectPublicInstagram(b);
        } catch (err) {
          logLine('errors.log', `[${new Date().toISOString()}] [public instagram] ${b || 'root'}: ${err.message}`);
        }
        continue;
      }
      try {
        // eslint-disable-next-line no-await-in-loop
        await fetchMetaInsights(b);
        // eslint-disable-next-line no-await-in-loop
        await collectAudience(b);
      } catch (err) {
        logLine('errors.log', `[${new Date().toISOString()}] [numbers] ${b || 'root'}: ${err.message}`);
      }
      // The comments on its posts (19 Dec 2026): read, sorted by AI as
      // useful or not, useful ones wait in Messages like any message.
      try {
        // eslint-disable-next-line no-await-in-loop
        await collectComments(b);
      } catch (err) {
        logLine('errors.log', `[${new Date().toISOString()}] [comments] ${b || 'root'}: ${err.message}`);
      }
    }
  } finally { collecting = false; }
}
const numbersLastRead = (business) => { const hit = META_INSIGHTS.get(business || ''); return (hit && hit.lastFetch) || ''; };

// What happened to last week's posts, for the next plan: which went out
// (ticked as posted, or sent) and which didn't. '' when there was no plan.
function lastWeekLine(business) {
  const last = PLANS.previous(business);
  if (!last) return '';
  const sends = sendsByDraft();
  const posted = [];
  const notPosted = [];
  for (const t of last.plan.tasks) {
    const words = readDraft(t.draft);
    const stage = t.done ? 'done' : (words ? draftStage(words.status, sends[t.draft]) : 'todo');
    (['done', 'sent'].includes(stage) ? posted : notPosted).push(`${t.platform ? `${t.platform}: ` : ''}${t.topic}`);
  }
  return oneLine(`Last week (${last.label}), posted: ${posted.join('; ') || 'nothing'}. Planned but not posted: ${notPosted.join('; ') || 'none'}.`, 700);
}

// A short MEMORY.md line when the owner ticks a post as posted, so later
// drafts know what has already gone out.
function rememberPosted(business, task) {
  const ctx = business ? resolveClientContext(business) : null;
  const memoryPath = ctx ? ctx.memoryPath : path.join(ROOT, 'MEMORY.md');
  const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const where = task.platform ? ` on ${oneLine(task.platform, 60)}` : '';
  fs.appendFileSync(memoryPath, `\n## ${timestamp} — post (posted)\nOwner ticked as posted${where}: ${oneLine(task.topic, 200)}.\n${task.draft ? `Output: memory/obsidian-vault/output/${task.draft}\n` : ''}`);
}

// What past posts tell the next plan (learn.js): counted from this
// business's posts, their results and its customers' messages. Shown on the
// Posts page and given to Plan my week as facts to use as given.
function learnView(business) {
  const tasks = PLANS.allTasks(business);
  const results = RESULTS.postResults({ tasks, actions: ACTIONS.list(business), insights: metaInsightsCached(business), textOf: postWords })
    .map((r, i) => ({ ...r, id: tasks[i].id }));
  let topics = [];
  try { topics = DASH.customers(business, { period: 'last_30', compare: 'none' }).byTopic || []; } catch (err) { /* no messages */ }
  return learnFacts({ tasks, results, topics, planningWeek: isoDate(planningWeekStart()) });
}

// The plan, with each task as a post card.
// Which posts the Posts page lists (19 Dec 2026, the owner's choice): every
// post of the week being planned, every post of any week that has not gone
// out yet (so a weekend's posts stay on it once Monday's week is planned, and
// the Calendar, Search and Needs you always find the post they open), and
// posts that went out in the last 7 days, whose numbers are still to add.
// Older posts that went out are in Past posts.
const POSTS_RECENT_MS = 7 * 24 * 3600 * 1000;
function onPostsPage(view, week, result, now = Date.now()) {
  if (view.week === week) return true;
  const out = view.stage === 'sent' || view.stage === 'done' || Boolean(result && result.posted);
  if (!out) return true;
  const at = Date.parse((result && result.postedAt) || view.doneAt || view.postAt || '');
  return Number.isFinite(at) && now - at <= POSTS_RECENT_MS;
}

function planView(business) {
  const { week, label, upcoming, plan: current } = PLANS.current(business);
  let learn = null;
  try { learn = learnView(business); } catch (err) { /* facts are optional */ }
  const every = PLANS.allTasks(business);
  if (!every.length) return { week, label, upcoming, plan: null, learn };
  const sends = sendsByDraft();
  const actions = ACTIONS.list(business);
  let items = [];
  try { items = MEDIA.list(business); } catch (err) { /* no media yet */ }
  const byId = allPostResults(business, actions);
  const inboxNow = INBOX.list(business);
  const tasks = every.map((t) => postView(business, t, sends, actions, items, byId, inboxNow))
    .filter((v) => onPostsPage(v, week, byId.get(v.id)));
  if (!current && !tasks.length) return { week, label, upcoming, plan: null, learn };
  const plan = current || { week, createdAt: '', posts: null, notes: '', planDraft: '', review: '', tasks: [] };
  const campaigns = [...new Set(tasks.map((t) => t.campaign).filter(Boolean))];
  // The day each campaign is for: the owner's own date, else the day of its
  // last planned or scheduled post.
  const set = PLANS.campaignDates(business);
  const campaignDates = {};
  if (campaigns.length) {
    const every = PLANS.allTasks(business);
    for (const c of campaigns) {
      const days = [
        ...every.filter((t) => t.campaign === c).map((t) => t.postAt),
        ...tasks.filter((t) => t.campaign === c).map((t) => t.post.when.scheduledAt),
      ].map((d) => Date.parse(d || '')).filter(Number.isFinite);
      const last = days.length ? isoDate(new Date(Math.max(...days))) : '';
      campaignDates[c] = { date: set[c] || last, own: Boolean(set[c]) };
    }
  }
  return { week, label, upcoming, plan: { ...plan, tasks, campaigns, campaignDates }, learn };
}

function planBusiness(value) {
  const business = typeof value === 'string' ? value : '';
  return isKnownBusiness(business) ? business : null;
}

// The business's latest Performance Mining draft from the last 35 days, so
// the plan builds on real results when there are some.
function latestPerformanceDraft(business) {
  const prefix = business ? `${business}__performance-mining-` : 'performance-mining-';
  const cutoff = Date.now() - 35 * 24 * 3600 * 1000;
  let best = null;
  for (const f of fs.readdirSync(OUTPUT_DIR)) {
    const m = f.match(HISTORY_FILENAME_RE);
    if (!m || !f.startsWith(prefix) || (m[1] || '') !== (business || '')) continue;
    const ts = Number(m[3]);
    if (ts >= cutoff && (!best || ts > best.ts)) best = { f, ts };
  }
  return best ? best.f : '';
}

// Calendar (Posts → Calendar): every post with its day (the time it is
// scheduled for, else its Post on date) and where it is, plus the
// Malaysian festive and sales dates in view. Counted from the plans and
// the approved posts on this computer; nothing is estimated.
app.get('/calendar', async (req, res) => {
  await syncScheduled();
  const business = planBusiness(req.query.client);
  if (business === null) return res.status(400).json({ error: 'Unknown business.' });
  const from = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.from || '')) ? new Date(`${req.query.from}T00:00:00`) : new Date();
  const days = Math.min(Math.max(Number(req.query.days) || 42, 1), 120);
  const sends = sendsByDraft();
  const actions = ACTIONS.list(business);
  let items = [];
  try { items = MEDIA.list(business); } catch (err) { /* no media yet */ }
  const byId = allPostResults(business, actions);
  const posts = PLANS.allTasks(business).map((t) => {
    const v = postView(business, t, sends, actions, items, byId);
    const out = v.post.when.out;
    const at = (out && out.scheduledAt && ['scheduled', 'published', 'failed', 'pending', 'running'].includes(out.status) ? out.scheduledAt : '') || t.postAt || '';
    return {
      id: t.id, topic: t.topic, platform: t.platform || '', campaign: t.campaign || '', week: t.week, at,
      stage: v.stage, done: Boolean(t.done), out: out ? { id: out.id, status: out.status, connector: out.connector, result: out.result, links: out.links, scheduledAt: out.scheduledAt } : null,
      picture: v.post.picture.media ? v.post.picture.media.url : '',
    };
  });
  let festive = [];
  try { festive = festiveUpcoming(from, days); } catch (err) { /* no dates */ }
  res.json({ posts, festive, posting: SCHEDULER.status(business) });
});

app.get('/plan', async (req, res) => {
  await syncScheduled();
  const business = planBusiness(req.query.client);
  if (business === null) return res.status(400).json({ error: 'Unknown business.' });
  res.json(planView(business));
});

// One post as its card, from any week: the Calendar opens it over itself.
app.get('/plan/tasks/:id', async (req, res) => {
  await syncScheduled();
  const business = planBusiness(req.query.client);
  if (business === null) return res.status(400).json({ error: 'Unknown business.' });
  const t = PLANS.allTasks(business).find((x) => x.id === req.params.id);
  if (!t) return res.status(404).json({ error: 'That post is not there any more.' });
  const actions = ACTIONS.list(business);
  let items = [];
  try { items = MEDIA.list(business); } catch (err) { /* no media yet */ }
  res.json({ task: postView(business, t, sendsByDraft(), actions, items, allPostResults(business, actions)) });
});

// Plan this week: one Content Strategy & Bets run for this week only. Its
// draft is saved like any other; the planned items become tasks.
app.post('/plan', async (req, res) => {
  const { clientName, notes } = req.body || {};
  const business = planBusiness(clientName);
  if (business === null) return res.status(400).json({ error: 'Unknown business.' });
  const posts = Number(req.body && req.body.posts);
  if (!Number.isInteger(posts) || posts < 1 || posts > 14) return res.status(400).json({ error: 'Say how many posts you want this week (1 to 14).' });
  const note = typeof notes === 'string' ? oneLine(notes, 500) : '';
  const { label, upcoming } = PLANS.current(business);
  const which = upcoming ? 'next week' : 'this week';
  const performance = latestPerformanceDraft(business);
  let learn = null;
  try { learn = learnView(business); RUNS.step('Counted how your past posts did'); } catch (err) { /* plan without facts */ }
  RUNS.step('Checked the dates ahead');
  const brief = [
    `Plan ${which} only: ${label}.`,
    `Posts ${which}: exactly ${posts} post${posts === 1 ? '' : 's'}, so plan exactly ${posts} item${posts === 1 ? '' : 's'}.`,
    `Give a single week ("Week 1 (${label})") in the week-by-week plan.`,
    note ? `Happening ${which}: ${note}` : '',
    lastWeekLine(business),
    festiveLine(new Date()),
    IDEAS.forPlan(business, ideasCtx(business)),
    performance ? 'My latest Performance Mining draft is attached: build on what it found.' : '',
  ].filter(Boolean).join(' ') + (learn && learn.block ? `

${learn.block}` : '');
  runSkill({
    skillName: 'content-strategy-and-bets',
    doing: 'Planning your posts',
    brief,
    clientName: business,
    referenceFile: performance,
    referenceNote: performance ? 'attached automatically: the latest Performance Mining draft for this business' : undefined,
    adsBlock: await ADS.promptBlock(business),
  }, (err, result) => {
    if (err) return res.status(err.status || 500).json({ error: err.error });
    const { tasks, review } = parsePlanTasks(result.output, isValidSkillName);
    if (tasks.length) PLANS.savePlan(business, { tasks: tasks.map((t) => ({ ...t, by: memberName(req) })), review, planDraft: result.filename, posts, notes: note });
    res.json({ ...planView(business), found: tasks.length, output: result.output, filename: result.filename, usedPerformance: performance || null });
  });
});

// Festive and sales days of the next 8 weeks, for the New post date chips.
app.get('/festive', (req, res) => res.json({ dates: festiveUpcoming(new Date(), 56) }));

app.post('/plan/tasks', (req, res) => {
  const { clientName, skill, topic, platform, campaign, brief, video } = req.body || {};
  const business = planBusiness(clientName);
  if (business === null) return res.status(400).json({ error: 'Unknown business.' });
  if (!isValidSkillName(skill)) return res.status(400).json({ error: 'Pick a skill for this task.' });
  if (typeof topic !== 'string' || !topic.trim()) return res.status(400).json({ error: 'Say what the task is about.' });
  const out = PLANS.addTask(business, { by: memberName(req), skill, video: video === true, topic: oneLine(topic, 200), platform: oneLine(platform, 60), campaign: oneLine(campaign, 60), brief: typeof brief === 'string' ? brief.slice(0, 1500) : '' });
  if (out.error) return res.status(400).json(out);
  res.json(planView(business));
});

app.patch('/plan/tasks/:id', (req, res) => {
  const business = planBusiness(req.body && req.body.clientName);
  if (business === null) return res.status(400).json({ error: 'Unknown business.' });
  const { done, media, campaign, postAt, link } = req.body;
  // A photo or video added to a post must be one of this business's own.
  if (media && !MEDIA.list(business).some((i) => i.id === media && i.file)) return res.status(400).json({ error: 'That photo or video is not in this business\'s Photos & videos.' });
  const before = PLANS.allTasks(business).find((t) => t.id === req.params.id);
  const out = PLANS.updateTask(business, req.params.id, {
    done: done === undefined ? undefined : Boolean(done),
    media: media === undefined ? undefined : String(media || ''),
    campaign: typeof campaign === 'string' ? oneLine(campaign, 60) : undefined,
    postAt: typeof postAt === 'string' ? postAt : undefined,
    link: typeof link === 'string' ? link.trim() : undefined,
  });
  if (out.error) return res.status(400).json(out);
  // Ticked as posted just now (not already ticked): note it in memory.
  if (done === true && before && !before.done) {
    try { rememberPosted(business, before); } catch (err) { /* memory note is optional */ }
  }
  res.json(planView(business));
});

// A test post: a copy of this post with one thing changed (a video whose
// hook is different), so the two can be compared on Insights.
app.post('/plan/tasks/:id/test', (req, res) => {
  if (!fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
  const business = planBusiness(req.body && req.body.clientName);
  if (business === null) return res.status(400).json({ error: 'Unknown business.' });
  const { media, changed } = req.body;
  if (!['hook', 'hook-c', 'show', 'ask'].includes(changed)) return res.status(400).json({ error: 'Say what the test changes.' });
  const item = MEDIA.list(business).find((i) => i.id === media && i.file);
  if (!item) return res.status(400).json({ error: 'That photo or video is not in this business\'s Photos & videos.' });
  if (item.check !== 'ok' && item.check !== 'real') return res.status(400).json({ error: 'Check that video first: tick "The product looks the same as my real one".' });
  const out = PLANS.addTestTask(business, req.params.id, { media, changed });
  if (out.error) return res.status(400).json(out);
  res.json({ ...planView(business), testId: out.testId });
});

// Past posts (15 Dec 2026, the owner's choice; it replaced All drafts): only
// posts that went out, newest first, each with its picture, app, day, words
// and numbers. Numbers come from Meta or what a person typed; none is made up.
app.get('/past-posts', async (req, res) => {
  await syncScheduled();
  const business = planBusiness(req.query.client);
  if (business === null) return res.status(400).json({ error: 'Unknown business.' });
  const sends = sendsByDraft();
  const actions = ACTIONS.list(business);
  let items = [];
  try { items = MEDIA.list(business); } catch (err) { /* no media yet */ }
  const byId = allPostResults(business, actions);
  const posts = PLANS.allTasks(business).map((t) => {
    const v = postView(business, t, sends, actions, items, byId);
    const r = byId.get(t.id) || {};
    if (!(r.posted || v.stage === 'sent' || v.stage === 'done')) return null;
    const words = v.post.words.draft ? readDraft(v.post.words.draft) : null;
    const media = v.post.picture.media;
    const out = v.post.when.out;
    return {
      id: t.id, topic: t.topic, platform: t.platform || '', campaign: t.campaign || '', video: Boolean(t.video),
      at: r.postedAt || t.doneAt || (out && out.scheduledAt) || t.postAt || '',
      words: words ? postText(words.body).replace(/^\s*(Platform|Language)\s*:.*$/gim, '').trim().slice(0, 2000) : '',
      picture: media ? { id: media.id, url: media.url, kind: media.kind } : null,
      link: (r.results && r.results.link) || t.link || (out && out.links && out.links[0]) || '',
      results: r.results || null, here: Boolean(r.postedHere),
    };
  }).filter(Boolean).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  res.json({ posts });
});

// Use again: a new post with a copy of a past post's words (waiting at Words
// for Use this) and the same photo or video.
app.post('/plan/tasks/:id/again', (req, res) => {
  if (!fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
  const business = planBusiness(req.body && req.body.clientName);
  if (business === null) return res.status(400).json({ error: 'Unknown business.' });
  const src = PLANS.allTasks(business).find((t) => t.id === req.params.id);
  if (!src) return res.status(404).json({ error: 'That post is not there any more.' });
  let items = [];
  try { items = MEDIA.list(business); } catch (err) { /* no media yet */ }
  const media = postMedia(src, items);
  const words = src.draft ? readDraft(src.draft) : null;
  let draft = '';
  if (words) {
    const ts = Date.now();
    const skill = words.skill || src.skill;
    draft = `${business ? `${business}__` : ''}${skill}-${ts}.md`;
    if (!draftPath(draft)) return res.status(400).json({ error: 'That post\'s words could not be copied.' });
    writeSafe(draftPath(draft), buildOutputFrontmatter({ status: 'draft', skill, client: business || null, timestamp: ts, brief: oneLine(`Used again from the post "${src.topic}"`, 300) }) + words.body);
  }
  const out = PLANS.addCopyTask(business, src, { draft, media: media && media.usable ? media.id : '', by: memberName(req) });
  if (out.error) return res.status(400).json(out);
  res.json({ ...planView(business), newId: out.newId });
});

// The day a campaign is for ('' goes back to its last post's day).
app.post('/plan/campaign-date', (req, res) => {
  if (!fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
  const { clientName, campaign, date } = req.body || {};
  const business = planBusiness(clientName);
  if (business === null) return res.status(400).json({ error: 'Unknown business.' });
  const out = PLANS.setCampaignDate(business, oneLine(campaign, 60), typeof date === 'string' ? date : '');
  if (out.error) return res.status(400).json(out);
  res.json(planView(business));
});

// Results the owner typed for a post they posted themselves, or null to clear.
app.post('/plan/tasks/:id/results', (req, res) => {
  if (!fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
  const business = planBusiness(req.body && req.body.clientName);
  if (business === null) return res.status(400).json({ error: 'Unknown business.' });
  const out = PLANS.setResults(business, req.params.id, req.body.results || null, memberName(req));
  if (out.error) return res.status(400).json(out);
  res.json(planView(business));
});

// Post campaigns (Insights page): views, likes and comments per campaign,
// from Meta (posts Marketing OS published) or typed by the owner.
// With a date range (Insights tabs), only posts whose Post on date (or
// week) falls in it.
function campaignsView(b, q, items, live) {
  let tasks = PLANS.allTasks(b);
  let range = null;
  if (q.period) {
    const r = DASH.ranges(rangeQuery(q));
    if (r.error) return r;
    range = r.range;
    tasks = tasks.filter((t) => RANGES.inRange(RANGES.dayOf(t.postAt) || RANGES.dayOf(t.week), range));
  }
  const out = RESULTS.campaignResults({ tasks, actions: ACTIONS.list(b), insights: items, textOf: postWords });
  // Which posts carry a video, for the video rules in What to do next.
  const videos = new Set(MEDIA.list(b).filter((i) => i.kind === 'video').map((i) => i.id));
  out.posts = out.posts.map((p) => ({ ...p, video: videos.has(p.media) }));
  const hit = META_INSIGHTS.get(b || '');
  return { ...out, range, meta: { live, lastFetch: (hit && hit.lastFetch) || '' } };
}

app.get('/results/campaigns', mediaRoute(async (b, body, req) => {
  const meta = await readMetaInsights(b);
  const st = SCHEDULER.status(b);
  const v = campaignsView(b, req.query, meta.items, Boolean(st.enabled && st.allowed));
  return { ...v, ...(v.error ? {} : nextSteps('campaigns', v)), note: meta.note };
}, { write: false }));

// "Get the latest numbers from Meta": reads them (read-only, on the
// owner's click), then shows the new totals.
app.post('/results/refresh', mediaRoute(async (b, body) => {
  const st = SCHEDULER.status(b);
  if (!st.enabled) return { error: 'Numbers from Meta need this business\'s Facebook Page connected. You can still type the numbers on each post.' };
  let meta;
  try {
    meta = await fetchMetaInsights(b);
  } catch (err) {
    logLine('errors.log', `[${new Date().toISOString()}] [results refresh] ${err.message}`);
    return { error: 'Meta did not give the numbers just now. Try again later.' };
  }
  const v = campaignsView(b, body, meta.items, true);
  return { ...v, ...(v.error ? {} : nextSteps('campaigns', v)), note: meta.note };
}));

// Make in Canva (Photos & videos, step 2), on the owner's click. Four kinds:
// - photo-design: the owner's real photo (own, or a checked AI photo) sent
//   to their Canva and placed as it is, with the words they approved;
// - words-design: a design with only those words;
// - ai: a Canva AI picture with no product in it;
// - ai-product: a Canva AI picture redrawn from the real photo (like Gemini).
// Designs come back as a PNG of page 1. Everything is "needs check" and can
// be edited in Canva. Runs in the background; the page (and the post it is
// for) asks again until the job is gone or failed.
const CANVA_MODES = ['photo-design', 'words-design', 'ai', 'ai-product'];
const CANVA_FORMATS_BY_ASPECT = { '1:1': 'instagram_post', '4:5': 'instagram_portrait', '9:16': 'story', '16:9': 'facebook_post', '3:4': 'instagram_portrait', '4:3': 'facebook_post' };
const posterDraft = (taskId) => `post-${taskId}`;
app.post('/media/canva', mediaRoute((b, body) => {
  const mode = String(body.mode || '');
  if (!CANVA_MODES.includes(mode)) return { error: 'Pick what Canva should make.' };
  const headline = oneLine(body.headline, 120);
  const line = oneLine(body.line, 300);
  const prompt = oneLine(body.prompt, 600);
  const aspect = typeof body.aspect === 'string' ? body.aspect : '1:1';
  const task = body.postId ? PLANS.allTasks(b).find((t) => t.id === body.postId) : null;
  if (body.postId && !task) return { error: 'That post is no longer on Posts.' };
  if (mode === 'words-design' && !headline) return { error: 'Write the headline first (Write the prompt can fill it in).' };
  if (mode.startsWith('ai') && !prompt) return { error: 'Write the prompt first.' };
  const needsPhoto = mode === 'photo-design' || mode === 'ai-product';
  if (needsPhoto) {
    const s = MEDIA.canvaSource(b, body.sourceId);
    if (s.error) return s;
  }
  const draftKey = task ? posterDraft(task.id) : 'studio';
  CANVA.clearFailed(b, draftKey);
  return CANVA.startTask(b, draftKey, async () => {
    let mediaId = '';
    if (needsPhoto) {
      const s = MEDIA.canvaSource(b, body.sourceId);
      if (s.error) return s;
      mediaId = s.canvaMediaId;
      if (!mediaId) {
        const up = await CANVA.uploadPhoto(b, s.buf);
        if (up.error) return up;
        mediaId = up.mediaId;
        MEDIA.setCanvaMedia(b, s.src.id, mediaId);
      }
    }
    const common = { postId: task ? task.id : '', draft: oneLine(body.draft, 120) };
    let added;
    if (mode.endsWith('design')) {
      const card = {
        title: oneLine(headline || (task ? task.topic : '') || 'Canva design', 80),
        format: CANVA_FORMATS_BY_ASPECT[aspect] || 'instagram_post',
        pages: [{ heading: headline, text: line }],
        mediaId, style: prompt, brandKit: true,
      };
      const made = await CANVA.make(b, { card, draft: draftKey, index: Date.now() });
      if (made.error) return made;
      const ex = await CANVA.exportPng(b, made.item.id);
      if (ex.error) return { error: `The design is in your Canva but could not be brought back here: ${ex.error}` };
      added = MEDIA.addCanva(b, { ...common, buf: ex.buf, title: card.title, canvaId: made.item.id, editUrl: made.item.editUrl, canvaKind: 'design' });
    } else {
      const pic = await CANVA.aiPicture(b, { prompt, aspect, mediaId });
      if (pic.error) return pic;
      added = MEDIA.addCanva(b, { ...common, buf: pic.buf, title: `Canva AI: ${prompt.slice(0, 60)}`, editUrl: pic.openUrl, canvaKind: mode, rootId: mode === 'ai-product' ? body.sourceId : '' });
    }
    if (added.error) return added;
    if (task) PLANS.updateTask(b, task.id, { media: added.item.id });
    return null;
  });
}));
app.get('/media/canva/jobs', mediaRoute((b, body, req) => ({ jobs: CANVA.jobsFor(b, req.query.post ? posterDraft(String(req.query.post)) : 'studio') }), { write: false }));
// After the owner changed the poster in Canva: export it again as a new
// picture (needs a check again) and put it on the same post.
app.post('/media/:id/canva-refresh', mediaRoute(async (b, body, req) => {
  const item = MEDIA.list(b).find((i) => i.id === req.params.id);
  if (!item || item.source !== 'canva' || !item.canvaId) return { error: 'That is not a Canva poster.' };
  const ex = await CANVA.exportPng(b, item.canvaId);
  if (ex.error) return ex;
  const added = MEDIA.addCanva(b, { buf: ex.buf, title: item.title, canvaId: item.canvaId, editUrl: item.editUrl, postId: item.postId });
  if (added.error) return added;
  if (item.postId) PLANS.updateTask(b, item.postId, { media: added.item.id });
  return added;
}));

app.delete('/plan/tasks/:id', (req, res) => {
  const business = planBusiness(req.query.client);
  if (business === null) return res.status(400).json({ error: 'Unknown business.' });
  const out = PLANS.removeTask(business, req.params.id);
  if (out.error) return res.status(400).json(out);
  res.json(planView(business));
});

/* ---------- Ad results (Results page) ---------- */
// Read only and advice only: nothing here can change an ad or a budget.

function adsBusiness(value) {
  const business = typeof value === 'string' ? value : '';
  return isKnownBusiness(business) ? business : null;
}

app.get('/ads/results', async (req, res) => {
  const business = adsBusiness(req.query.client);
  if (business === null) return res.status(400).json({ error: 'Unknown business.' });
  try {
    const str = (v) => (typeof v === 'string' ? v : '');
    const out = await ADS.results(business, {
      period: str(req.query.period), since: str(req.query.since), until: str(req.query.until),
      compare: str(req.query.compare), cSince: str(req.query.cSince), cUntil: str(req.query.cUntil),
    });
    if (out.error) return res.status(400).json(out);
    res.json(out);
  } catch (err) {
    logLine('errors.log', `[${new Date().toISOString()}] [ads results] ${err.message}`);
    res.status(502).json({ error: err.message });
  }
});

app.get('/ads/suggest', async (req, res) => {
  const business = adsBusiness(req.query.client);
  if (business === null) return res.status(400).json({ error: 'Unknown business.' });
  try {
    const out = await ADS.suggest(business, String(req.query.goal || ''), req.query.wanted);
    if (out.error) return res.status(400).json(out);
    res.json(out);
  } catch (err) { res.status(502).json({ error: err.message }); }
});

app.put('/ads/targets', (req, res) => {
  const { clientName, monthlyBudget, roas, costPer } = req.body || {};
  const business = adsBusiness(clientName);
  if (business === null) return res.status(400).json({ error: 'Unknown business.' });
  res.json({ settings: ADS.saveTargets(business, { monthlyBudget, roas, costPer }) });
});

app.post('/ads/sales', (req, res) => {
  const { clientName, week, amount, channel, note } = req.body || {};
  const business = adsBusiness(clientName);
  if (business === null) return res.status(400).json({ error: 'Unknown business.' });
  const out = ADS.addSale(business, { week, amount, channel, note });
  if (out.error) return res.status(400).json(out);
  res.json(out);
});

// Approve copying a working campaign: saved as a note only. The owner makes
// the copy with Duplicate in Ads Manager; the server never writes to Meta.
app.post('/ads/approve', (req, res) => {
  const { clientName, campaignId, name } = req.body || {};
  const business = adsBusiness(clientName);
  if (business === null) return res.status(400).json({ error: 'Unknown business.' });
  const out = ADS.approveCampaign(business, { campaignId, name });
  if (out.error) return res.status(400).json(out);
  logLine('connectors.log', `[${new Date().toISOString()}] [ads approve] ${business || 'marketing-os'} approved copying campaign ${campaignId} (owner duplicates it in Ads Manager)`);
  res.json(out);
});

app.delete('/ads/sales/:id', (req, res) => {
  const business = adsBusiness(req.query.client);
  if (business === null) return res.status(400).json({ error: 'Unknown business.' });
  const out = ADS.removeSale(business, String(req.params.id || ''));
  if (out.error) return res.status(404).json(out);
  res.json(out);
});

/* ---------- Photos & videos (Gemini images, Higgsfield video) ---------- */
// The server calls Gemini and Higgsfield only when the owner clicks on the
// dashboard; no skill or model has these tools. Results are drafts kept in
// the business's own media folder (media.js).
const CUTOUT = require('./cutout');
const MEDIA = createMedia({
  root: ROOT, clientsDir: CLIENTS_DIR, settings: SETTINGS, writePrompts: writeMediaPrompts, step: (label) => RUNS.step(label),
  cutTools: { cutOut: (inFile, outFile) => CUTOUT.cutOutInWorker(inFile, outFile), paste: CUTOUT.pasteInto, place: CUTOUT.placeOnCanvas },
});
MEDIA.resume(['', ...listClients()]);
// Old video posts: the script leaves Words and feeds the video's lines.
if (!PREVIEW) {
  const sends = sendsByDraft();
  for (const b of ['', ...listClients()]) {
    try {
      const n = PLANS.moveScripts(b, (d) => Boolean(sends[d] && (sends[d].sent || sends[d].scheduled || sends[d].waiting)));
      if (n) logLine('invocations.log', `${new Date().toISOString()} scripts-to-captions ${b || 'root'} ${n}`);
    } catch (err) { /* leave that business as it was */ }
  }
}

function mediaBusiness(value) {
  const business = typeof value === 'string' ? value : '';
  return isKnownBusiness(business) ? business : null;
}

// Photos & videos: the better prompt behind Make (media-prompts.js). Claude
// looks at the product photo, the owner's few words, the post and the brand.
// Throws when it can't, and media.js then uses the owner's own words.
const MEDIA_PROMPT_MS = 75 * 1000;
const FILM_ASK_MS = 4 * 60 * 1000; // an Ad film plan, or picking between two pictures
function writeMediaPrompts(business, { kind, idea, count, aspect, label, look, open, festive, photoPath, postId, title, avoid }) {
  RUNS.step(kind === 'videoplan' ? 'Writing the words' : 'Looking at your product photo');
  const profile = resolveProfilePaths(business);
  let brand = '';
  try { brand = profile ? fs.readFileSync(profile.brandMdPath, 'utf8').slice(0, 4000) : ''; } catch { /* no brand profile: write without it */ }
  const task = postId ? PLANS.allTasks(business).find((t) => t.id === postId) : null;
  const next = festive && !idea ? festiveUpcoming(new Date(), 60).find((d) => !/online sale/i.test(d.name)) : null;
  // A video post's old script (scriptDraft) gives the video's lines.
  let script = '';
  if (task && kind === 'videoplan' && task.scriptDraft) {
    try { script = String((readDraft(task.scriptDraft) || {}).body || '').replace(/\s+/g, ' ').trim().slice(0, 1500); } catch (err) { script = ''; }
  }
  const post = task ? `${task.platform ? `${task.platform}: ` : ''}${task.topic}${kind === 'videoplan' && task.brief ? `. Brief: ${task.brief.slice(0, 800)}` : ''}${script ? `. Its script, to take the three lines from: ${script}` : ''}` : '';
  const ask = kind === 'videoplan'
    ? MEDIA_PROMPTS.buildPlanAsk({ idea, title, photoPath, post, brand, avoid: Array.isArray(avoid) ? avoid : [] })
    : MEDIA_PROMPTS.buildAsk({
      kind, idea, count, aspect, label, look, open, photoPath, brand, post,
      festive: next ? `The next festive day is ${next.name}: use it unless the post is about another one.` : '',
    });
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    runClaude(ask, { timeoutMs: MEDIA_PROMPT_MS }, (err, stdout) => {
      const list = err ? [] : kind === 'videoplan' ? MEDIA_PROMPTS.readPlan(stdout) : MEDIA_PROMPTS.readReply(stdout, { kind, count, idea });
      const at = new Date().toISOString();
      logLine('timing.log', `${at} media-prompt ${kind} ${Date.now() - startedAt}ms`);
      logLine('invocations.log', `${at} media-prompt ${kind} ${business || 'marketing-os'} ${list.length ? 'SUCCESS' : 'FAIL'}`);
      if (!list.length) return reject(err || new Error('the reply could not be used'));
      resolve(list);
    });
  });
}

// Wraps a media route: known business, dashboard-only for anything that
// changes files or spends money, and one error shape.
function mediaRoute(handler, { write = true } = {}) {
  return async (req, res) => {
    if (write && !fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
    const business = mediaBusiness(write ? (req.body || {}).clientName : req.query.client);
    if (business === null) return res.status(400).json({ error: 'Unknown business.' });
    try {
      const out = await handler(business, req.body || {}, req);
      if (out && out.error) return res.status(400).json(out);
      res.json(out);
    } catch (err) {
      logLine('errors.log', `[${new Date().toISOString()}] [media ${req.path}] ${err.message}`);
      res.status(502).json({ error: err.message });
    }
  };
}

/* ---------- Advertise: a published post shown to more people (owner only, no model) ---------- */
app.get('/boosts', mediaRoute(async (b) => { await BOOSTS.sync(); return { status: BOOSTS.status(b), ads: BOOSTS.list(b) }; }, { write: false }));
app.get('/boosts/posts', mediaRoute((b) => BOOSTS.posts(b), { write: false }));
// The Check step: saves a waiting action. Nothing is made at Meta yet.
app.post('/boosts/prepare', mediaRoute((b, body, req) => inCampaign(b, body, req, () => BOOSTS.prepare(b, body))));
app.put('/boosts/limits', mediaRoute((b, body) => BOOSTS.saveLimits(b, body)));

/* ---------- One pot for every app's ads (owner sets, no model) ---------- */
// GET: the pot, each app's cap, most for one ad, Test or Real and what is
// left. A missing dollar rate is read now (TikTok's minimum needs it).
app.get('/ad-budget', mediaRoute(async (b) => {
  if (!FX.usdToMyr() && !PREVIEW && !ONLINE) await FX.refresh().catch(() => {});
  return { budget: AD_BUDGET.status(b), paused: actionsPaused(), guided: APP_ADS.GUIDED };
}, { write: false }));
app.put('/ad-budget', mediaRoute((b, body) => AD_BUDGET.save(b, body)));

/* ---------- TikTok, YouTube and guided ads (after a person's Approve) ---------- */
app.get('/app-ads', mediaRoute(async (b) => { await APP_ADS.sync(); return { ads: APP_ADS.list(b) }; }, { write: false }));
app.post('/app-ads/prepare', mediaRoute(async (b, body, req) => {
  if (body.app === 'tiktok' && !FX.usdToMyr()) await FX.refresh().catch(() => {});
  return inCampaign(b, body, req, () => APP_ADS.prepare(b, body));
}));

/* ---------- Ad campaigns (ad-campaigns.js) ---------- */
// Every app's ads, in one shape, for adding up per campaign.
const allAds = (b) => [...BOOSTS.list(b).map((a) => ({ ...a, app: 'meta' })), ...APP_ADS.list(b)];
// An ad goes in a campaign: the one picked (body.campaign) or a new one
// (body.newCampaign), with room for its money. The campaign is made only when
// the ad's check went through.
async function inCampaign(b, body, req, prepare) {
  const fresh = body.newCampaign && typeof body.newCampaign === 'object' ? body.newCampaign : null;
  const totalSen = Math.round((Number(String(body.total || '').replace(/[^\d.]/g, '')) || 0) * 100);
  let made = null;
  if (fresh) {
    if (Math.round((Number(String(fresh.total || '').replace(/[^\d.]/g, '')) || 0) * 100) < totalSen) return { error: 'The campaign\'s money must cover this ad at least.' };
    const c = AD_CAMPAIGNS.create(b, fresh, memberName(req));
    if (c.error) return c;
    made = c.campaign;
  }
  const id = made ? made.id : String(body.campaign || '');
  const why = AD_CAMPAIGNS.room(b, id, totalSen, allAds(b), ACTIONS.list(b));
  if (why) { if (made) AD_CAMPAIGNS.remove(b, made.id); return { error: why }; }
  const out = await prepare();
  if (out.error) { if (made) AD_CAMPAIGNS.remove(b, made.id); return out; }
  AD_CAMPAIGNS.attach(b, id, out.action.id);
  return { ...out, campaign: id, action: actionView(ACTIONS.claim(out.action.id, who(req)) || out.action) };
}
app.get('/ad-campaigns', mediaRoute(async (b) => {
  await Promise.all([BOOSTS.sync().catch(() => {}), APP_ADS.sync().catch(() => {})]);
  return { campaigns: AD_CAMPAIGNS.summarize(b, allAds(b), ACTIONS.list(b)), goals: AD_CAMPAIGNS.GOALS };
}, { write: false }));
app.post('/ad-campaigns/:id/add-money', mediaRoute((b, body, req) => {
  const out = AD_CAMPAIGNS.addMoney(b, req.params.id, body.amount);
  if (!out.error) logLine('actions.log', JSON.stringify({ time: new Date().toISOString(), event: `added money to ad campaign ${out.campaign.name}`, business: b || 'root', by: who(req), summary: `+RM ${body.amount}` }));
  return out.error ? out : { ok: true };
}));
// Stop: every ad in it that Marketing OS runs is stopped; guided ones are
// stopped by the person in the app (the answer says which).
app.post('/ad-campaigns/:id/stop', mediaRoute(async (b, body, req) => {
  const c = AD_CAMPAIGNS.find(b, req.params.id);
  if (!c) return { error: 'That campaign is not here.' };
  const ads = allAds(b).filter((a) => c.actions.includes(a.action));
  const left = [];
  for (const a of ads) {
    if (!a.canStop) { if (a.way === 'guided' && ['opened', 'running'].includes(a.state)) left.push(a.app); continue; }
    // eslint-disable-next-line no-await-in-loop
    const r = a.app === 'meta' ? await BOOSTS.stop(b, a.id, who(req)) : await APP_ADS.stop(b, a.id, who(req));
    if (r && r.error) left.push(a.app);
  }
  AD_CAMPAIGNS.markStopped(b, c.id);
  return { ok: true, left: [...new Set(left)] };
}));
app.post('/app-ads/:id/put-in', mediaRoute((b, body, req) => APP_ADS.putIn(b, req.params.id, body.amount, who(req))));
app.post('/app-ads/:id/ended', mediaRoute((b, body, req) => APP_ADS.ended(b, req.params.id, body.spent, who(req))));
app.post('/app-ads/:id/stop', mediaRoute((b, body, req) => APP_ADS.stop(b, req.params.id, who(req))));

/* ---------- TikTok inbox and YouTube private uploads ---------- */
app.get('/app-posts', mediaRoute((b) => ({ apps: APP_POSTS.status(b) }), { write: false }));
app.post('/app-posts/prepare', mediaRoute((b, body, req) => {
  const out = APP_POSTS.prepare(b, body);
  return out.error ? out : { action: actionView(ACTIONS.claim(out.action.id, who(req)) || out.action) };
}));
app.post('/boosts/:id/stop', mediaRoute((b, body, req) => BOOSTS.stop(b, req.params.id, who(req))));
app.post('/boosts/:id/resume', mediaRoute((b, body, req) => (body.confirm === true ? BOOSTS.resume(b, req.params.id, who(req)) : { error: 'Confirm first.' })));

// Canva: ready (set up and switched on for this business) for Make in Canva.
app.get('/media/status', mediaRoute((b) => {
  const canva = CONNECTORS.list(b).find((x) => x.id === 'canva');
  return { ...MEDIA.status(), canva: { offered: Boolean(canva), ready: Boolean(canva && canva.linked), setUp: Boolean(canva && canva.status === 'ready') } };
}, { write: false }));
app.get('/media', mediaRoute((b) => ({ items: MEDIA.list(b) }), { write: false }));
app.get('/media/file/:id', async (req, res) => {
  const business = mediaBusiness(req.query.client);
  const f = business === null || !MEDIA.isId(req.params.id) ? null : MEDIA.fileOf(business, req.params.id);
  if (!f) return res.status(404).end();
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Cache-Control', 'private, max-age=31536000, immutable');
  // A picture downloads as a JPEG, whatever it was saved as. If it can't be
  // changed, the picture itself is better than nothing.
  if (req.query.download && f.mime.startsWith('image/')) {
    const name = `${path.parse(f.name).name}.jpg`;
    if (f.mime === 'image/jpeg') res.attachment(name);
    else {
      try { const jpg = await toJpeg(f.path); return res.attachment(name).type('image/jpeg').send(jpg); } catch (err) { logLine('errors.log', `${new Date().toISOString()} jpeg download: ${err.message}`); res.attachment(f.name); }
    }
  } else if (req.query.download) res.attachment(f.name);
  res.type(f.mime).sendFile(f.path);
});
app.post('/media/upload', mediaRoute((b, body) => MEDIA.addUpload(b, body)));
app.post('/media/images', mediaRoute((b, body) => MEDIA.generateImages(b, body)));
app.post('/media/video/estimate', mediaRoute((b, body) => MEDIA.estimateVideo(b, body)));
app.post('/media/video', mediaRoute((b, body) => MEDIA.startVideo(b, body)));
// Shot plans: a clip the owner filmed for one shot, and joining the shots
// (with their words burned in) into one video. Done here with ffmpeg; no
// model and no paid service is called.
app.post('/media/clip', mediaRoute((b, body) => MEDIA.addClip(b, body)));
app.post('/media/join', mediaRoute((b, body) => MEDIA.joinShots(b, body)));
// One idea, one 15-second video: words, voice, shots and joining, behind one
// click. Only its AI shots cost money; the price is asked for first.
app.post('/media/make-video/estimate', mediaRoute((b, body) => MEDIA.estimateMake(b, body)));
app.post('/media/make-video', mediaRoute((b, body) => MEDIA.makeVideo(b, body)));
app.post('/media/:id/check', mediaRoute((b, body, req) => MEDIA.setCheck(b, req.params.id, Boolean(body.ok))));
app.post('/media/:id/cancel', mediaRoute((b, body, req) => MEDIA.cancelVideo(b, req.params.id)));
app.post('/media/:id/delete', mediaRoute((b, body, req) => MEDIA.remove(b, req.params.id)));

// Add file (files.js): files attached to a brief, kept per business.
const FILES = createFiles({ root: ROOT, clientsDir: CLIENTS_DIR });
app.get('/files', mediaRoute((b) => ({ files: FILES.list(b) }), { write: false }));
app.post('/files/upload', mediaRoute((b, body) => FILES.add(b, body)));
app.post('/files/:id/delete', mediaRoute((b, body, req) => FILES.remove(b, req.params.id)));
// Set up my business runs before the business folder exists, so its files
// wait in memory/onboarding/uploads (never committed).
const ONBOARD_UPLOADS = 'onboarding';
const ONBOARD_FILES = createFiles({ root: ROOT, clientsDir: path.join(ROOT, 'memory') });
const onboardFileRoute = (handler) => async (req, res) => {
  if (!fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
  try {
    const out = await handler(req.body || {}, req);
    if (out && out.error) return res.status(400).json(out);
    res.json(out);
  } catch (err) {
    logLine('errors.log', `[${new Date().toISOString()}] [onboard ${req.path}] ${err.message}`);
    res.status(502).json({ error: err.message });
  }
};
app.post('/onboard/files/upload', onboardFileRoute((body) => ONBOARD_FILES.add(ONBOARD_UPLOADS, body)));
app.post('/onboard/files/:id/delete', onboardFileRoute((body, req) => ONBOARD_FILES.remove(ONBOARD_UPLOADS, req.params.id)));

/* ---------- Tell us about your business (business-read.js) ---------- */
// Set up my business and the Brand profile page: photos, screenshots, a PDF
// or price list, and/or the website. Returns form answers (set up), facts
// for the brand profile and items for the Shop. Nothing is saved here.
const ABOUT_READING = new Set();
async function readAboutBusiness({ mode, key, label, store, scope, ids, url, categories }) {
  const wanted = [...new Set((Array.isArray(ids) ? ids : []).map(String))].slice(0, 8);
  const site = typeof url === 'string' ? url.trim().slice(0, 300) : '';
  if (!wanted.length && !site) return { error: 'Add a file or paste your website first.' };
  if (ABOUT_READING.has(key)) return { error: 'Already reading. Wait a moment.' };
  ABOUT_READING.add(key);
  try {
    const names = Object.fromEntries(store.list(scope).map((f) => [f.id, f]));
    const sheetItems = [];
    const others = [];
    for (const id of wanted) {
      const s = store.sheets(scope, id);
      if (s) sheetItems.push(...BIZREAD.itemsFromSheets(s, (names[id] || {}).name || 'price list'));
      else if (names[id]) others.push(id);
    }
    let pages = [];
    if (site) {
      try { pages = await LIBIMPORT.readSite(site, { shop: true }); } catch (err) { return { error: err.message || 'Could not read that website.' }; }
      if (!pages.length) return { error: 'No text found on that page.' };
    }
    const attached = others.length ? store.forRun(scope, others) : { block: '' };
    let found = { fields: {}, facts: [], items: [], dropped: 0 };
    if (attached.block || pages.length) {
      const out = await askClaude(BIZREAD.readPrompt({ mode, businessName: label, fileBlock: attached.block, pages, categories }), `about-read-${mode}`, key, { timeoutMs: READ_TIMEOUT_MS });
      found = BIZREAD.parseRead(out, { pages, picturesToo: Boolean(attached.block), mode });
    }
    if (mode === 'setup' && pages.length && !found.fields.website) found.fields.website = pages[0].url;
    const items = BIZREAD.mergeItems(sheetItems, found.items);
    logLine('invocations.log', `${new Date().toISOString()} about-read ${mode} ${key || 'root'} files=${wanted.length} pages=${pages.length} fields=${Object.keys(found.fields).length} facts=${found.facts.length} items=${items.length} dropped=${found.dropped}`);
    return { fields: found.fields, facts: found.facts, items, dropped: found.dropped, pages: pages.map((p) => p.url) };
  } finally {
    ABOUT_READING.delete(key);
  }
}
app.post('/onboard/read', onboardFileRoute((body) => readAboutBusiness({
  mode: 'setup', key: 'onboarding', label: '', store: ONBOARD_FILES, scope: ONBOARD_UPLOADS, ids: body.files, url: body.url, categories: [],
})));
app.post('/profile/read', mediaRoute((b, body) => {
  const lib = LIBRARY.get(b);
  const have = new Set(lib.products.map((p) => p.name.toLowerCase()));
  return readAboutBusiness({
    mode: 'profile', key: `profile:${b}`, label: (resolveProfilePaths(b) || {}).label, store: FILES, scope: b, ids: body.files, url: body.url,
    categories: [...new Set(lib.products.map((p) => p.category).filter(Boolean))],
  }).then((r) => (r.error ? r : { ...r, items: r.items.map((i) => ({ ...i, inShop: have.has(i.name.toLowerCase()) })) }));
}));
// Make photo: a photo attached to the brief becomes a product photo in
// Photos & videos (same 7 MB and JPG/PNG/WebP checks as an upload).
app.post('/media/from-file', mediaRoute((b, body) => {
  const img = FILES.image(b, body.fileId);
  if (!img) return { error: 'That attached photo is no longer here.' };
  return MEDIA.addUpload(b, { name: img.name.replace(/\.[a-z0-9]+$/i, ''), base64: img.buf.toString('base64') });
}));

// Insights (insights.js): the reading skills' findings, with charts and
// tables drawn from rows the server reads itself.
const INSIGHTS = createInsights({
  root: ROOT, outputDir: OUTPUT_DIR, filenameRe: HISTORY_FILENAME_RE, parseOutputFile,
  decodeCards: MAKECARDS.decodeCards, files: FILES, connectors: CONNECTORS, sheets: createSheetsReader(),
});
app.get('/insights', mediaRoute((b) => ({ reports: INSIGHTS.list(b), skills: INSIGHTS.INSIGHT_SKILLS }), { write: false }));
app.get('/insights/card', mediaRoute((b, body, req) => INSIGHTS.cardData(b, req.query.file, req.query.i), { write: false }));

/* ---------- Insights dashboards (dashboards.js) ---------- */
// Numbers, Customers and Competitors over any date range, compared with
// another. The server counts every number; the model only drafts a topic
// list, tags messages with one of those topics, and writes the note under a
// tab when the owner clicks Write the note.
const DASH = createDashboards({
  root: ROOT, clientsDir: CLIENTS_DIR, inbox: INBOX, insights: INSIGHTS, connectors: CONNECTORS,
  postResults: async (b) => {
    const items = metaInsightsCached(b);
    const videos = new Set(MEDIA.list(b).filter((i) => i.kind === 'video').map((i) => i.id));
    return RESULTS.postResults({ tasks: PLANS.allTasks(b), actions: ACTIONS.list(b), insights: items, textOf: postWords, withPage: true }).map((p) => ({ ...p, video: videos.has(p.media) }));
  },
  audience: (b) => metaAudience(b),
  lastRead: (b) => numbersLastRead(b),
  contacts: (b) => CUSTOMERS.list(b),
  purchases: async (b) => CUSTOMERS.allPurchases(b, { sales: await salesRows(b), messages: INBOX.list(b) }),
  goalOf: (b) => readBusinessType(b).goal,
});
const RANGE_KEYS = ['period', 'since', 'until', 'compare', 'cSince', 'cUntil'];
const rangeQuery = (src) => Object.fromEntries(RANGE_KEYS.map((k) => [k, typeof src[k] === 'string' ? src[k] : '']));

// A short model call with no tools (topic list, tagging): the reply text.
function askClaude(prompt, tag, business, { timeoutMs } = {}) {
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    runClaude(prompt, { timeoutMs }, (err, stdout) => {
      logLine('timing.log', `${new Date().toISOString()} ${tag} ${Date.now() - startedAt}ms`);
      logLine('invocations.log', `${new Date().toISOString()} ${tag} ${business || 'marketing-os'}${err ? ' FAIL' : ''}`);
      if (err) {
        logLine('errors.log', `[${new Date().toISOString()}] [${tag}] ${err.message}`);
        return reject(new Error('The assistant could not answer just now. Please try again.'));
      }
      resolve(String(stdout || ''));
    });
  });
}

// Messages are tagged once, in the background, after the topic list is
// saved; one run per business at a time.
const TAGGING = new Set();
function tagInBackground(business) {
  if (TAGGING.has(business)) return;
  TAGGING.add(business);
  DASH.tagMessages(business, (p) => askClaude(p, 'topic-tags', business), { limit: 200 })
    .then((r) => logLine('invocations.log', `${new Date().toISOString()} topic-tags ${business || 'marketing-os'} tagged=${r.tagged || 0} left=${r.left || 0}`))
    .catch((err) => logLine('errors.log', `[${new Date().toISOString()}] [topic-tags] ${err.message}`))
    .finally(() => TAGGING.delete(business));
}

// Each tab also gets its headline and "What to do next" cards (nextsteps.js):
// fixed rules over the numbers counted here, no model.
const withNext = (tab, v) => (v && !v.error ? { ...v, ...nextSteps(tab, v) } : v);
const qs = (v, max = 60) => (typeof v === 'string' ? v.slice(0, max) : '');
app.get('/dash/customers', mediaRoute((b, body, req) => withNext('customers', { ...DASH.customers(b, rangeQuery(req.query), { topic: qs(req.query.topic), channel: qs(req.query.channel) }), tagging: TAGGING.has(b) }), { write: false }));
app.get('/dash/numbers', mediaRoute(async (b, body, req) => withNext('numbers', await DASH.numbers(b, rangeQuery(req.query), { platform: qs(req.query.platform), campaign: qs(req.query.campaign) })), { write: false }));
// Insights → Overview in one read: its three views and the one thing to do
// first. A platform narrows only the Posts view (/dash/numbers).
app.get('/dash/overview', mediaRoute(async (b, body, req) => {
  const q = rangeQuery(req.query);
  const numbers = withNext('numbers', await DASH.numbers(b, q));
  if (numbers.error) return numbers;
  const customers = withNext('customers', { ...DASH.customers(b, q), tagging: TAGGING.has(b) });
  const st = SCHEDULER.status(b);
  const campaigns = withNext('campaigns', campaignsView(b, req.query, metaInsightsCached(b), Boolean(st.enabled && st.allowed)));
  if (campaigns.error) return campaigns;
  return { numbers, customers, campaigns, steps: overviewSteps({ numbers: numbers.next, customers: customers.next, campaigns: campaigns.next }) };
}, { write: false }));
app.get('/dash/competitors', mediaRoute(async (b, body, req) => {
  const v = DASH.competitors(b, rangeQuery(req.query));
  if (v.error) return v;
  const own = await DASH.postsOut(b, rangeQuery(req.query));
  return withNext('competitors', { ...v, ownPosts: own.error ? null : own, checks: SCOUT_STORE.latest(b) });
}, { write: false }));

app.get('/dash/topics', mediaRoute((b) => ({ ...DASH.topicsOf(b), tags: undefined, untagged: DASH.untagged(b).length, tagging: TAGGING.has(b) }), { write: false }));
app.post('/dash/topics/draft', mediaRoute((b) => {
  const profile = resolveProfilePaths(b);
  let brand = '';
  try { brand = profile ? fs.readFileSync(profile.brandMdPath, 'utf8') : ''; } catch { /* draft without it */ }
  return DASH.draftTopics(b, (p) => askClaude(p, 'topic-list', b), { brand, library: LIBRARY.promptBlock(b) });
}));
app.put('/dash/topics', mediaRoute((b, body) => {
  const out = DASH.saveTopics(b, body.topics);
  if (out.error) return out;
  logLine('invocations.log', `${new Date().toISOString()} topic-list-saved ${b || 'marketing-os'} ${out.topics.length}`);
  if (DASH.untagged(b).length) tagInBackground(b);
  return { ...out, tags: undefined, tagging: TAGGING.has(b) };
}));
app.post('/dash/topics/tag', mediaRoute((b) => {
  if (!DASH.topicsOf(b).topics.length) return { error: 'Save your topic list first.' };
  tagInBackground(b);
  return { tagging: true };
}));
app.post('/dash/tag', mediaRoute((b, body) => DASH.setTag(b, body.key, body.topic)));

app.get('/dash/numbers/choices', mediaRoute((b) => DASH.sheetChoices(b, FILES), { write: false }));
app.get('/dash/numbers/columns', mediaRoute((b, body, req) => DASH.sourceColumns(b, { app: req.query.app, table: req.query.table }), { write: false }));
app.post('/dash/numbers/sources', mediaRoute((b, body) => DASH.addSource(b, body)));
app.post('/dash/numbers/sources/:id/buyers', mediaRoute((b, body, req) => DASH.updateBuyers(b, req.params.id, body)));
app.post('/dash/numbers/sources/:id/delete', mediaRoute((b, body, req) => DASH.removeSource(b, req.params.id)));

app.post('/dash/competitors', mediaRoute((b, body) => {
  const r = DASH.addCompetitor(b, body);
  if (r.competitor) COMPETITOR_POSTS.refresh(b, r.competitor).catch((err) => logLine('errors.log', `[${new Date().toISOString()}] [competitor posts] ${err.message}`));
  return r;
}));
app.post('/dash/competitors/:id/delete', mediaRoute((b, body, req) => { const r = DASH.removeCompetitor(b, req.params.id); if (!r.error) { SCOUT_STORE.dropScans(b, req.params.id); COMPETITOR_POSTS.drop(b, req.params.id); } return r; }));
app.post('/dash/competitor-notes', mediaRoute((b, body) => DASH.addNote(b, body)));
app.post('/dash/competitor-notes/:id/delete', mediaRoute((b, body, req) => DASH.removeNote(b, req.params.id)));

/* ---------- Competitor checks and trend finding (scout.js) ---------- */
// Started only by the owner's click on Insights. Instagram numbers come from
// Meta (Business Discovery, read only) and are counted by scout.js; the
// website is read by the server; Facebook and the rest of the web are
// searched by the assistant with WebSearch and nothing else. Each point
// kept must show where it was seen (see scout.js for the checks).
const SCOUT_STORE = SCOUT.createScout({ root: ROOT, clientsDir: CLIENTS_DIR });
const PREVIEWS = require('./link-preview').createPreviews({ load: SCOUT_STORE.load, save: SCOUT_STORE.save, fetchPage: (u) => LIBIMPORT.fetchPage(u) });
const COMPETITOR_POSTS = createCompetitorPosts({
  root: ROOT, clientsDir: CLIENTS_DIR, load: SCOUT_STORE.load, save: SCOUT_STORE.save,
  read: (b, name) => readInstagram(b, name), fetchImage: (u) => LIBIMPORT.fetchImage(u),
  log: (line) => logLine('media.log', `[${new Date().toISOString()}] [competitor-posts] ${line}`),
});
// Once a day each (asked every hour): their newest Instagram posts. Read only.
let readingCompetitors = false;
async function competitorPostsDaily() {
  if (readingCompetitors || PREVIEW || ONLINE) return;
  readingCompetitors = true;
  try {
    for (const b of ['', ...listClients()]) {
      if (!igReader(b) || !igReader(b).igUserId) continue;
      // eslint-disable-next-line no-await-in-loop
      await COMPETITOR_POSTS.daily(b, DASH.competitorsData(b).competitors.map((c) => DASH.competitor(b, c.id)));
    }
  } catch (err) { logLine('errors.log', `[${new Date().toISOString()}] [competitor posts] ${err.message}`); } finally { readingCompetitors = false; }
}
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
    runClaude(prompt, run, (err, text, stderr, calls, live, outputs) => {
      const searches = (calls || []).filter((c) => c.tool === 'WebSearch').length;
      logLine('timing.log', `${new Date().toISOString()} ${tag} ${Date.now() - startedAt}ms`);
      logLine('invocations.log', `${new Date().toISOString()} ${tag} ${business || 'marketing-os'} searches=${searches}${err ? ' FAIL' : ''}`);
      if (err) {
        logLine('errors.log', `[${new Date().toISOString()}] [${tag}] ${err.message}`);
        return reject(new Error('The search could not finish just now. Please try again.'));
      }
      resolve({ text: String(text || ''), links: SCOUT.linksFromOutputs((outputs || []).filter((o) => o.tool === 'WebSearch')), searches });
    });
  });
}

// A Meta token that can read public Instagram business accounts: this
// business's own, else the main one (reading public pages needs no Page of
// the business itself).
function igReader(business) {
  return SCHEDULER.credsFor(business) || SCHEDULER.credsFor(SETTINGS.meta && typeof SETTINGS.meta.postBusiness === 'string' ? SETTINGS.meta.postBusiness : '');
}
async function readInstagram(business, username) {
  const creds = igReader(business);
  if (!creds || !creds.igUserId) return { error: 'Instagram numbers need a connected Facebook Page with an Instagram account (switch on Facebook and Instagram posting in Settings → Connected apps).' };
  const fields = `business_discovery.username(${username}){username,name,biography,followers_count,media_count,profile_picture_url,media.limit(20){caption,like_count,comments_count,timestamp,permalink,media_type,media_url,thumbnail_url}}`;
  const url = `https://graph.facebook.com/${process.env.META_GRAPH_VERSION || 'v23.0'}/${creds.igUserId}?fields=${encodeURIComponent(fields)}&access_token=${encodeURIComponent(creds.token)}`;
  let data;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(25000) });
    data = await res.json().catch(() => ({}));
  } catch (err) { return { error: 'Instagram could not be reached just now.' }; }
  if (data.error) {
    const e = data.error;
    if (e.code === 110 || e.error_subcode === 2207013 || /business|not found|cannot be found/i.test(e.message || '')) return { error: `Instagram has no public business or creator account named @${username}, so it shares no numbers for it.` };
    return { error: `Instagram said: ${String(e.error_user_msg || e.message || 'error').replace(/access_token=[^&\s]+/g, '')}` };
  }
  return { ig: SCOUT.countInstagram(data.business_discovery), posts: SCOUT.igPosts(data.business_discovery, { full: true }) };
}
// The business's own public Instagram, for a business with no Page key of
// its own: each recent post's likes and comments (as Page posts, matched to
// its post like the others) and followers once a day. Read only.
async function collectPublicInstagram(business) {
  const name = readBusinessType(business).instagram;
  if (!name || ONLINE) return;
  const st = SCHEDULER.status(business);
  if (st.enabled && st.linked) return; // its own Page key gives fuller numbers
  const creds = igReader(business);
  if (!creds || !creds.igUserId) return;
  const fields = `business_discovery.username(${name}){followers_count,media.limit(50){id,caption,like_count,comments_count,timestamp,permalink,media_type}}`;
  const url = `https://graph.facebook.com/${process.env.META_GRAPH_VERSION || 'v23.0'}/${creds.igUserId}?fields=${encodeURIComponent(fields)}&access_token=${encodeURIComponent(creds.token)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(25000) });
  const data = await res.json().catch(() => ({}));
  if (data.error) throw new Error(String(data.error.message || 'Instagram error').replace(/access_token=[^&\s]+/g, ''));
  const bd = data.business_discovery || {};
  const at = new Date().toISOString();
  const items = ((bd.media && bd.media.data) || []).map((m) => ({
    page: true, ref: m.id, platform: 'instagram', link: m.permalink || '', at: m.timestamp || '', caption: String(m.caption || '').slice(0, 600), kind: igKind(m.media_type),
    metrics: { ...(typeof m.like_count === 'number' ? { likes: m.like_count } : {}), ...(typeof m.comments_count === 'number' ? { comments: m.comments_count } : {}) },
    fetchedAt: at, mode: 'public',
  }));
  META_INSIGHTS.set(business || '', { at: Date.now(), items, lastFetch: at, public: name });
  fs.mkdirSync(path.dirname(META_NUMBERS_FILE), { recursive: true });
  writeSafe(META_NUMBERS_FILE, JSON.stringify(Object.fromEntries(META_INSIGHTS), null, 2));
  if (typeof bd.followers_count === 'number') saveAudience(business, { facebook: null, instagram: bd.followers_count });
}

function brandOf(b) {
  const p = resolveProfilePaths(b);
  try { return p ? fs.readFileSync(p.brandMdPath, 'utf8') : ''; } catch (err) { return ''; }
}

async function checkCompetitor(b, id, step) {
  const c = DASH.competitor(b, id);
  if (!c) throw new Error('That competitor is not here.');
  const scan = { name: c.name, ig: null, igError: '', site: '', siteError: '', pages: 0 };
  let ig = null;
  if (c.instagram) {
    step('Reading their Instagram');
    const r = await readInstagram(b, c.instagram);
    if (r.error) scan.igError = r.error; else ({ ig } = r);
    COMPETITOR_POSTS.refresh(b, c).catch(() => {});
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
  const label = (resolveProfilePaths(b) || {}).label || 'the business';
  const skill = SKILL_INDEX['competitor-analysis'] ? skillForPrompt(SKILL_INDEX['competitor-analysis'].path) : '';
  const out = await askClaudeWeb(SCOUT.checkPrompt({ skill, business: label, brand: brandOf(b), name: c.name, links: c, ig, pages, today: todayIso() }), 'competitor-check', b);
  step('Putting it together');
  const found = SCOUT.parseCheck(out.text, { pages, ig, searchLinks: out.links });
  const saved = SCOUT_STORE.addScan(b, id, { ...scan, ...found, searches: out.searches });
  // Previews of what it found, read now as part of the owner's Check.
  PREVIEWS.fill(b, (saved.seen || []).map((x) => x.url)).catch(() => {});
  return saved;
}

async function findTrends(b, step) {
  step('Searching TikTok, Instagram, Facebook and the web');
  const label = (resolveProfilePaths(b) || {}).label || 'the business';
  const skill = SKILL_INDEX['trend-monitoring'] ? skillForPrompt(SKILL_INDEX['trend-monitoring'].path) : '';
  const products = LIBRARY.get(b).products.map((p) => p.name);
  const kind = readBusinessType(b).type;
  const out = await askClaudeWeb(SCOUT.findPrompt({ skill, business: label, brand: brandOf(b), products, festive: festiveLine(new Date()), today: todayIso(), kind }), 'trend-find', b, { timeoutMs: 420000 });
  step('Judging each trend for you');
  const found = SCOUT.parseTrends(out.text, out.links);
  const saved = SCOUT_STORE.addRun(b, { trends: found.trends, dropped: found.dropped, searches: out.searches });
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
    .catch((err) => { logLine('errors.log', `[${new Date().toISOString()}] [${tag}] ${err.message}`); SCOUT_FAILED.set(key, { error: err.message, at: Date.now() }); })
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

app.post('/dash/competitors/:id/edit', mediaRoute((b, body, req) => {
  const r = DASH.editCompetitor(b, req.params.id, body);
  if (r.competitor && COMPETITOR_POSTS.due(b, [r.competitor]).length) COMPETITOR_POSTS.refresh(b, r.competitor).catch((err) => logLine('errors.log', `[${new Date().toISOString()}] [competitor posts] ${err.message}`));
  return r;
}));
// Their Instagram posts: read once a day by the server's clock, and again on
// a person's click. Pictures are served from this computer.
app.get('/competitor-posts', mediaRoute((b) => ({ ...COMPETITOR_POSTS.list(b, DASH.competitorsData(b).competitors), ready: Boolean((igReader(b) || {}).igUserId) }), { write: false }));
app.get('/competitor-posts/picture/:key', (req, res) => {
  const business = mediaBusiness(req.query.client);
  const f = business === null ? null : COMPETITOR_POSTS.pictureOf(business, req.params.key);
  if (!f) return res.status(404).end();
  res.set('X-Content-Type-Options', 'nosniff').set('Cache-Control', 'private, max-age=86400');
  res.type(f.mime).sendFile(f.path);
});
// See why it works, on an Instagram post: its picture joins the saved ads and is read.
app.post('/competitor-posts/:key/save', mediaRoute((b, body, req) => {
  const p = COMPETITOR_POSTS.get(b, DASH.competitorsData(b).competitors, req.params.key);
  if (!p) return { error: 'That post is not here any more.' };
  const had = AD_LIBRARY.list(b).find((a) => a.link === p.url);
  if (had) return { ad: had };
  const pic = COMPETITOR_POSTS.pictureOf(b, p.key);
  if (!pic) return { error: 'This post has no picture to read.' };
  const out = AD_LIBRARY.add(b, { competitorId: p.competitorId, competitorName: p.competitorName, link: p.url, words: p.caption, source: 'instagram', images: [{ base64: fs.readFileSync(pic.path).toString('base64') }] });
  if (out.ad) AD_LIBRARY.watchSoon(b, out.ad.id);
  return out;
}));
app.post('/scout/competitors/:id/check', mediaRoute((b, body, req) => {
  if (!DASH.competitor(b, req.params.id)) return { error: 'That competitor is not here.' };
  const key = scoutKey(b, `comp:${req.params.id}`);
  SCOUT_FAILED.delete(key);
  return startScoutJob(key, 'competitor-check', (step) => checkCompetitor(b, req.params.id, step));
}));
app.get('/scout/competitors', mediaRoute((b) => {
  const list = DASH.competitorsData(b).competitors;
  return {
    checks: SCOUT_STORE.latest(b),
    jobs: Object.fromEntries(list.map((c) => [c.id, jobView(scoutKey(b, `comp:${c.id}`))])),
    instagramReady: Boolean((igReader(b) || {}).igUserId),
  };
}, { write: false }));
app.get('/scout/competitors/:id/history', mediaRoute((b, body, req) => ({ checks: SCOUT_STORE.scansFor(b, req.params.id) }), { write: false }));
// Who competes with us, or the pages of one named competitor: suggestions
// only, each with links seen in the search results. The owner ticks.
app.post('/scout/competitors/suggest', mediaRoute(async (b, body) => {
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 60) : '';
  const label = (resolveProfilePaths(b) || {}).label || 'the business';
  const out = await askClaudeWeb(SCOUT.suggestPrompt({ business: label, brand: brandOf(b), name, today: todayIso() }), 'competitor-suggest', b, { timeoutMs: READ_TIMEOUT_MS });
  const have = new Set(DASH.competitorsData(b).competitors.map((c) => c.name.toLowerCase()));
  return { suggestions: SCOUT.parseSuggest(out.text, out.links).filter((s) => name || !have.has(s.name.toLowerCase())) };
}));
// Link previews (link-preview.js): the kept ones, and on the owner's click
// the ones not read yet. Public addresses only; nothing goes to a model.
app.get('/scout/previews', mediaRoute((b) => ({ previews: PREVIEWS.all(b) }), { write: false }));
app.post('/scout/previews', mediaRoute(async (b, body) => {
  if (PREVIEW) return { error: 'This is a look-only copy.' };
  const urls = Array.isArray(body.urls) ? body.urls.filter((u) => typeof u === 'string').slice(0, 40) : [];
  return PREVIEWS.fill(b, urls);
}));

app.post('/scout/trends/find', mediaRoute((b) => {
  const key = scoutKey(b, 'trends');
  SCOUT_FAILED.delete(key);
  return startScoutJob(key, 'trend-find', (step) => findTrends(b, step));
}));
app.get('/scout/trends', mediaRoute((b) => ({ runs: SCOUT_STORE.runs(b), job: jobView(scoutKey(b, 'trends')) }), { write: false }));

// Video topics (video-ideas.js): 3 topics with hooks for one product, from
// the brand and what is already saved (trend finds, competitor checks).
// Nothing is searched here; GET tells the page how old the saved finds are.
app.get('/video-ideas/data', mediaRoute((b) => ({ data: VIDEO_IDEAS.savedFinds(SCOUT_STORE, b).data }), { write: false }));
app.post('/video-ideas', mediaRoute((b, body) => {
  const product = typeof body.product === 'string' ? body.product.trim().slice(0, 120) : '';
  if (!product) return { error: 'Pick a product or type what the video is about first.' };
  const about = typeof body.about === 'string' ? body.about.slice(0, 300) : '';
  const finds = VIDEO_IDEAS.savedFinds(SCOUT_STORE, b);
  RUNS.step('Reading your brand, trends and competitors');
  const ask = VIDEO_IDEAS.buildIdeasAsk({ product, about, brand: brandOf(b), finds, today: todayIso() });
  const startedAt = Date.now();
  return new Promise((resolve) => {
    runClaude(ask, { timeoutMs: MEDIA_PROMPT_MS }, (err, stdout) => {
      const topics = err ? [] : VIDEO_IDEAS.readIdeas(stdout, finds);
      const at = new Date().toISOString();
      logLine('timing.log', `${at} video-ideas ${Date.now() - startedAt}ms`);
      logLine('invocations.log', `${at} video-ideas ${b || 'marketing-os'} ${topics.length ? 'SUCCESS' : 'FAIL'}`);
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
    const n = await DASH.numbers(b, { period: 'last_90', compare: 'none' });
    if (!n.error) {
      posts = (n.table || []).map((p) => ({ day: p.day, platform: p.platform, kind: p.format, topic: p.topic, results: { views: p.views, likes: p.likes, comments: p.comments } }));
      money = ((n.funnel && n.funnel.money) || []).filter((m) => typeof m.now === 'number');
      goal = n.goal || '';
    }
  } catch (err) { /* no posts */ }
  const aud = metaAudience(b);
  const lastDay = Object.keys(aud).sort().pop();
  if (lastDay) {
    const r = aud[lastDay] || {};
    const f = Object.fromEntries(['facebook', 'instagram'].filter((k) => typeof r[k] === 'number').map((k) => [k, r[k]]));
    if (Object.keys(f).length) followers = f;
  }
  let topics = [];
  let messages = {};
  try {
    const c = DASH.customers(b, { period: 'last_30', compare: 'none' });
    topics = (c.byTopic || []).filter((t) => t.now > 0).map((t) => ({ name: t.name, count: t.now }));
    messages = { total: c.kpis.messages.now, waiting: c.kpis.waiting };
  } catch (err) { /* no messages */ }
  let learn = [];
  try { const l = learnView(b); learn = [...l.facts, ...l.all].map((f) => f.text); } catch (err) { /* none */ }
  return ASK_AI.factsBlock({
    posts, topics, messages, followers, goal, learn, days: 90,
    sales: money.length ? money.map((m) => `${m.label} RM${Number(m.now).toLocaleString('en-MY')}`).join(', ') : null,
    library: LIBRARY.promptBlock(b),
  });
}
app.post('/ask-ai', mediaRoute(async (b, body) => {
  const question = typeof body.question === 'string' ? body.question.trim().slice(0, 1000) : '';
  if (!question) return { error: 'Type a question first.' };
  const history = (Array.isArray(body.history) ? body.history : []).slice(-6)
    .map((h) => ({ who: h && h.who === 'ai' ? 'ai' : 'owner', text: String((h && h.text) || '').slice(0, 600) }));
  RUNS.step('Reading your numbers');
  const facts = await askFacts(b);
  const ask = ASK_AI.buildPrompt({ question, page: String(body.page || '').slice(0, 60), history, facts, brand: brandOf(b), business: businessLabel(b), today: todayIso() });
  RUNS.step('Thinking');
  const startedAt = Date.now();
  return new Promise((resolve) => {
    runClaude(ask, { timeoutMs: MEDIA_PROMPT_MS }, (err, stdout) => {
      const out = err ? null : ASK_AI.parseAnswer(stdout, { facts, question });
      const at = new Date().toISOString();
      logLine('timing.log', `${at} ask-ai ${Date.now() - startedAt}ms`);
      logLine('invocations.log', `${at} ask-ai ${b || 'marketing-os'} ${out ? 'SUCCESS' : 'FAIL'}`);
      resolve(out || { error: 'No answer came back this time. Try again in a moment.' });
    });
  });
}));

/* ---------- Competitor ad library (ad-library.js) ----------
 * The owner saves a competitor's ad (recording, screenshots or link); on the
 * owner's click Gemini watches it and Claude writes why it works. Nothing is
 * scraped and nothing is posted. */
const AD_LIBRARY = createAdLibrary({
  root: ROOT, clientsDir: CLIENTS_DIR, visionModel: (SETTINGS.media && SETTINGS.media.visionModel) || 'gemini-flash-latest',
  shrink: (inFile, out, secs) => ffmpegTools.small(inFile, out, secs),
  crop: (inFile, out, box) => ffmpegTools.crop(inFile, out, box),
  competitorsOf: (b) => DASH.competitorsData(b).competitors,
  ask: (prompt) => askClaude(prompt, 'ad-breakdown', '', { timeoutMs: MEDIA_PROMPT_MS }),
  brandOf: (b) => brandOf(b), labelOf: (b) => (resolveProfilePaths(b) || {}).label || '',
  log: (line) => logLine('media.log', `[${new Date().toISOString()}] ${line}`),
});
// The business whose Competitors page was opened last: where the Chrome
// button saves, unless a business is picked in the add-on.
let chromeBusiness = '';
app.get('/ad-library', mediaRoute((b, body, req) => (chromeBusiness = b, {
  ads: AD_LIBRARY.list(b).filter((a) => !req.query.competitor || a.competitorId === String(req.query.competitor)),
  hooks: AD_LIBRARY.hooks(b, { verdict: String(req.query.verdict || '') }),
}), { write: false }));
app.get('/ad-library/file/:id', (req, res) => {
  const business = mediaBusiness(req.query.client);
  const f = business === null ? null : AD_LIBRARY.fileOf(business, req.params.id, req.query.n);
  if (!f) return res.status(404).end();
  res.set('X-Content-Type-Options', 'nosniff');
  res.type(f.mime).sendFile(f.path);
});
// What a saved ad needs to be read: a picture, a recording or a YouTube link.
// A shop's own page gives its picture; Facebook, Instagram and TikTok don't
// let a program open a post, so the page asks for a screenshot and nothing
// empty is saved.
async function pictureForLink(link) {
  const l = readAdLink(link);
  if (l.error || !l.url || l.watchable) return { ...l };
  const ask = { error: `${l.where === 'Web' ? 'That page has' : `${l.where} links have`} no picture this computer can read. Take a screenshot of the ad and paste it.`, need: 'screenshot' };
  if (l.where !== 'Web') return ask;
  try {
    const page = await LIBIMPORT.fetchPage(l.url);
    const src = LIBIMPORT.mainImage(page.html, page.url);
    if (!src) return ask;
    return { images: [{ base64: (await LIBIMPORT.fetchImage(src)).toString('base64') }] };
  } catch (err) { return ask; }
}
app.post('/ad-library/add', mediaRoute(async (b, body) => {
  const c = body.competitorId ? DASH.competitor(b, String(body.competitorId)) : null;
  const empty = !body.video && !(Array.isArray(body.images) && body.images.length);
  const found = empty ? await pictureForLink(body.link) : {};
  if (found.error) return found;
  const out = AD_LIBRARY.add(b, {
    competitorId: c ? c.id : '', competitorName: c ? c.name : String(body.competitorName || ''), link: body.link, note: body.note, source: body.source,
    video: body.video, images: found.images || body.images,
  });
  if (out.ad) AD_LIBRARY.watchSoon(b, out.ad.id, { box: body.box });
  return out;
}));
app.post('/ad-library/:id/attach', mediaRoute((b, body, req) => {
  const out = AD_LIBRARY.attach(b, req.params.id, body);
  if (out.ad) AD_LIBRARY.watchSoon(b, out.ad.id, { box: body.box });
  return out;
}));
app.post('/ad-library/:id/watch', mediaRoute((b, body, req) => { const { error } = AD_LIBRARY.watchSoon(b, String(req.params.id)); return error ? { error } : { ok: true }; }));
app.post('/ad-library/:id/verdict', mediaRoute((b, body, req) => AD_LIBRARY.setVerdict(b, req.params.id, String(body.verdict || ''))));
app.post('/ad-library/:id/delete', mediaRoute((b, body, req) => AD_LIBRARY.remove(b, req.params.id)));

/* ---------- Save to Marketing OS, the Chrome add-on (chrome-link.js) ----------
 * The owner makes the code; the add-on may only say hello and add an ad. */
app.get('/chrome-link', (req, res) => res.json({ ...CHROME_LINK.status(), folder: path.join(ROOT, 'chrome-addon'), address: `http://127.0.0.1:${PORT}` }));
app.post('/chrome-link/code', mediaRoute((b, body, req) => {
  teamLog({ event: 'chrome-code', title: 'A new code for the Chrome button', by: who(req) });
  return CHROME_LINK.newCode(memberName(req));
}));
app.post('/chrome-link/off', mediaRoute(() => CHROME_LINK.off()));
app.post('/from-chrome/hello', (req, res) => res.json({
  ok: true,
  businesses: ['', ...listClients().filter((id) => !isHidden(id))].map((id) => ({ id, name: (resolveProfilePaths(id) || {}).label || id })),
  current: (resolveProfilePaths(chromeBusiness) || {}).label || '',
}));
app.post('/from-chrome/ad', (req, res) => {
  const body = req.body || {};
  const b = body.business === undefined || body.business === null ? chromeBusiness : mediaBusiness(String(body.business));
  if (b === null) return res.status(400).json({ error: 'Unknown business.' });
  const business = (resolveProfilePaths(b) || {}).label || 'Marketing OS';
  const had = AD_LIBRARY.byAdId(b, body.adId);
  if (had) return res.json({ ok: true, already: true, business });
  if (!body.video && !(Array.isArray(body.images) && body.images.length)) return res.status(400).json({ error: 'The picture or video did not come through. Use Record instead.' });
  const link = /^https:\/\/www\.facebook\.com\/ads\/library\//.test(String(body.link || '')) ? body.link : '';
  const out = AD_LIBRARY.add(b, { ...AD_LIBRARY.matchOf(b, body.brand), brand: body.brand, words: body.words, adId: body.adId, link, source: 'chrome', video: body.video, images: body.images });
  if (out.error) return res.status(400).json(out);
  AD_LIBRARY.watchSoon(b, out.ad.id);
  liveTell(b, 'change');
  res.json({ ok: true, business, competitor: out.ad.competitorName || '' });
});

/* ---------- Ideas (ideas.js): Posts → Ideas ---------- */
const IDEAS = createIdeas({ root: ROOT, clientsDir: CLIENTS_DIR });
function customerTopics(b) {
  try { return DASH.customers(b, { period: 'last_30', compare: 'none' }).byTopic || []; } catch (err) { return []; }
}
// What derived ideas are made from: customer topics, the newest trend
// search and the ad library.
function ideasCtx(b) {
  const run = SCOUT_STORE.runs(b)[0];
  return { topics: customerTopics(b), trends: run ? run.trends || [] : [], ads: AD_LIBRARY.list(b) };
}
app.get('/ideas', mediaRoute((b) => ({ ideas: IDEAS.list(b, ideasCtx(b)) }), { write: false }));
app.post('/ideas', mediaRoute((b, body) => IDEAS.add(b, body)));
app.post('/ideas/:id/status', mediaRoute((b, body, req) => IDEAS.setStatus(b, String(req.params.id), String(body.status || ''), ideasCtx(b))));
/* ---------- "Fits your business?" (fit-check.js) ----------
 * On the owner's click: an idea, a competitor point, a trend or a saved
 * competitor ad judged against the brand and the Shop. The model suggests;
 * fixed rules in fit-check.js keep the verdict honest. */
const FITS = FIT.createFits({ root: ROOT, clientsDir: CLIENTS_DIR });
function fitText(b, kind, id, body) {
  if (kind === 'idea') {
    const i = IDEAS.get(b, id, ideasCtx(b));
    return i ? [i.title, i.angle, `(from: ${i.fromLabel || i.from})`].filter(Boolean).join('. ') : '';
  }
  if (kind === 'ad') {
    const a = AD_LIBRARY.list(b).find((x) => x.id === id);
    if (!a) return '';
    const k = a.breakdown || {};
    return [k.hook && `Hook: ${k.hook}`, k.opening && `Opening: ${k.opening}`, ...(Array.isArray(k.structure) ? k.structure.map((x) => x && x.what) : []), k.ourVersion && `Our version: ${k.ourVersion}`, !k.hook && a.words]
      .filter(Boolean).join('\n');
  }
  return oneLine(body.text, 600);
}
app.get('/fits', mediaRoute((b) => ({ fits: FITS.all(b) }), { write: false }));
app.post('/fit-check', mediaRoute((b, body) => {
  const kind = FIT.KINDS[body.kind] ? body.kind : '';
  const id = oneLine(body.id, 200);
  if (!kind || !id) return { error: 'Say what to check.' };
  const text = fitText(b, kind, id, body);
  if (!text) return { error: kind === 'ad' ? 'This ad has not been read yet. Wait for its breakdown first.' : 'There is nothing to check.' };
  const products = (LIBRARY.get(b).products || []).map((p) => ({ name: p.name, for: p.for }));
  let goal = '';
  try { goal = readBusinessFile(b).goal || ''; } catch (err) { /* none */ }
  RUNS.step('Checking it against your brand and Shop');
  const ask = FIT.buildFitAsk({ kind, text, brand: brandOf(b), products, business: businessLabel(b), goal });
  return new Promise((resolve) => {
    runClaude(ask, { timeoutMs: MEDIA_PROMPT_MS }, (err, stdout) => {
      const fit = err ? null : FIT.readFit(stdout, { text, products });
      logLine('invocations.log', `${new Date().toISOString()} fit-check ${b || 'marketing-os'} ${fit ? 'SUCCESS' : 'FAIL'}`);
      resolve(fit ? { key: FITS.keyOf(kind, id), fit: FITS.save(b, kind, id, fit) } : { error: 'No answer came back this time. Try again in a moment.' });
    });
  });
}));

// Make from this: a new video post for the idea, then the page opens its
// Ad film (or, for a post, New post). The idea is marked used.
app.post('/ideas/:id/make', mediaRoute((b, body, req) => {
  const idea = IDEAS.get(b, String(req.params.id), ideasCtx(b));
  if (!idea) return { error: 'That idea is not on the list.' };
  const kind = IDEAS_KINDS[body.kind] ? body.kind : idea.kind;
  const topic = oneLine(idea.title, 200);
  // From the Competitors page: a photo post or a video, and its words are
  // written straight away. Only the idea is used, never their words or name.
  if (body.format === 'photo' || body.format === 'video') {
    const video = body.format === 'video';
    const words = [`${video ? 'Short video' : 'Photo post'}: ${idea.title.replace(/[.\s]+$/, '')}.`, idea.angle || '', 'Use our own words, people, place and product. Never name the competitor.'].filter(Boolean).join(' ').slice(0, 1500);
    const made = PLANS.addTask(b, { by: memberName(req), skill: 'caption-writing', video, topic, platform: video ? 'Instagram Reels' : 'Instagram, Facebook', brief: words });
    if (made.error) return made;
    const post = made.plan.tasks[made.plan.tasks.length - 1];
    IDEAS.setStatus(b, idea.id, 'used', { postId: post.id, kind });
    return { taskId: post.id, topic: post.topic };
  }
  const brief = [`Ad film (${IDEAS_KINDS[kind]}): ${idea.title}.`, idea.angle ? `Angle: ${idea.angle}` : '', `Idea from: ${idea.fromLabel}.`].filter(Boolean).join(' ').slice(0, 1500);
  const out = PLANS.addTask(b, { by: memberName(req), skill: 'caption-writing', video: true, topic, platform: 'Instagram Reels', brief });
  if (out.error) return out;
  const task = out.plan.tasks[out.plan.tasks.length - 1];
  IDEAS.setStatus(b, idea.id, 'used', { postId: task.id, kind });
  return { taskId: task.id, topic: task.topic, kind, idea: { ...idea, kind } };
}));

/* ---------- Ad film (ad-film.js, music.js): one idea, three versions ----------
 * Claude plans and picks, Gemini draws with the real product, Kling or
 * Gemini Omni moves each shot only after the owner's click at the one stop. Over the
 * business's limit a video needs the owner. No skill or model gets any of it. */
const MUSIC = createMusic({ root: ROOT, dirFor: (b) => MEDIA.dirFor(b) });
const LOGO_EXT = ['png', 'jpg'];
const logoFile = (b) => LOGO_EXT.map((e) => path.join(MEDIA.dirFor(b), `logo.${e}`)).find((f) => fs.existsSync(f)) || '';
let filmMusicFile = {};
const FILMS = createFilms({
  media: MEDIA, videoTools: ffmpegTools,
  ask: (prompt, tag, b) => askClaude(prompt, tag, b, { timeoutMs: FILM_ASK_MS }),
  brandOf: (b) => brandOf(b),
  competitorsOf: (b) => DASH.competitorsData(b).competitors.map((c) => c.name).filter(Boolean),
  contextOf: (b) => { try { return businessContextFor(b); } catch (err) { return ''; } },
  musicOf: (b, id) => filmMusicFile[`${b}|${id}`] || '',
  logoOf: (b) => logoFile(b),
  candidates: Number((SETTINGS.media && SETTINGS.media.filmCandidates) || 2),
  log: (line) => logLine('media.log', `[${new Date().toISOString()}] ${line}`),
});
const VIDEO_TASK = (t) => Boolean(t.video) || /script-writing|video-production/.test(t.skill || '') || /reels|tiktok|youtube|shorts|video/i.test(`${t.platform || ''} ${t.topic || ''}`);
const taskOf = (b, id) => PLANS.allTasks(b).find((t) => t.id === id) || null;
// The product photo a film is about: the one asked for, else the newest upload.
function filmProduct(b, id) {
  const items = MEDIA.list(b);
  const asked = items.find((i) => i.id === id && i.kind === 'photo' && i.file);
  if (asked) return asked.id;
  const up = items.filter((i) => i.kind === 'photo' && i.source === 'upload' && i.file).sort((x, y) => (y.createdAt || 0) - (x.createdAt || 0))[0];
  return up ? up.id : '';
}
function overLimitWhy(b, id, req, which) {
  const c = FILMS.estimate(b, id);
  if (!c || shownRole(req) === 'admin') return '';
  const usd = which === 'first' ? c.firstUsd : c.usd;
  return c.usd > c.limitUsd ? `This film's clips cost about US$${c.usd.toFixed(2)}, over the limit of US$${c.limitUsd.toFixed(2)} a video. Only the owner can make ${usd === c.firstUsd ? 'its clips' : 'them'}.` : '';
}
// After the versions are made: version A goes on the film's post, B and C
// become its test posts (compared on Insights after the same days).
function filmPosts(b, film) {
  if (!film || !film.versions || !film.postId || !taskOf(b, film.postId)) return film;
  const [a, bb, c] = film.versions;
  if (a) PLANS.updateTask(b, film.postId, { media: a.mediaId });
  const tests = PLANS.allTasks(b).filter((t) => t.testOf === film.postId);
  for (const [v, test] of [[bb, 'hook'], [c, 'hook-c']]) {
    if (!v) continue;
    const had = tests.find((t) => t.test === test);
    if (had) { PLANS.updateTask(b, had.id, { media: v.mediaId }); FILMS.setVersionPost(b, film.id, v.label, had.id); continue; }
    const out = PLANS.addTestTask(b, film.postId, { media: v.mediaId, changed: test });
    if (!out.error) FILMS.setVersionPost(b, film.id, v.label, out.testId);
  }
  if (a) FILMS.setVersionPost(b, film.id, 'A', film.postId);
  return FILMS.get(b, film.id);
}
const filmOut = (b, r) => (r && r.film && r.film.stage === 'done' && !r.error ? { ...r, film: filmPosts(b, r.film) } : r);
const stepper = () => (s) => RUNS.step(s);

app.get('/films', mediaRoute((b) => ({
  films: FILMS.list(b), ...FILMS.limit(b), looks: FILMS.looks(b), music: MUSIC.list(b), logo: logoFile(b) ? `/brand/logo/file?client=${encodeURIComponent(b)}` : '',
  products: MEDIA.list(b).filter((i) => i.kind === 'photo' && i.source === 'upload' && i.file).map((i) => ({ id: i.id, title: i.title, url: i.url })),
}), { write: false }));
app.get('/films/limit', mediaRoute((b) => FILMS.limit(b), { write: false }));
app.put('/films/limit', mediaRoute((b, body) => FILMS.setLimit(b, body.limitUsd)));
app.post('/films/model', mediaRoute((b, body) => FILMS.makeModel(b, { fromId: String(body.fromId || ''), desc: body.desc })));
app.post('/films/looks/:id/delete', mediaRoute((b, body, req) => FILMS.removeLook(b, String(req.params.id))));
app.post('/films/start', mediaRoute(async (b, body) => {
  const task = taskOf(b, String(body.taskId || ''));
  if (!task) return { error: 'That post is gone. Start again from Ideas or New post.' };
  const idea = body.ideaId ? IDEAS.get(b, String(body.ideaId), ideasCtx(b)) : null;
  const productId = filmProduct(b, String(body.productId || ''));
  if (!productId) return { error: 'Add a photo of your product first (Photos & videos → Your product).' };
  return FILMS.start(b, {
    postId: task.id, kind: String(body.kind || ''), way: String(body.way || ''), ideaId: idea ? idea.id : '', productId,
    topic: (idea && idea.title) || task.topic, angle: (idea && idea.angle) || '', script: body.script,
  }, stepper());
}));
// Plan my week: an Ad film for each video post of the week that has none,
// planned and drawn up to the one stop (no clip is made here).
app.post('/films/week', mediaRoute(async (b, body) => {
  // The video posts on Posts (planView), the same ones its "Make the videos for me" counts.
  const tasks = ((planView(b).plan || {}).tasks || []).filter((t) => VIDEO_TASK(t) && !t.testOf && !t.done && !t.media && !FILMS.byPost(b, t.id));
  if (!tasks.length) return { error: 'This week has no video posts waiting for a video.' };
  const productId = filmProduct(b, String(body.productId || ''));
  if (!productId) return { error: 'Add a photo of your product first (Photos & videos → Your product).' };
  const made = [];
  for (const [i, t] of tasks.slice(0, 3).entries()) {
    RUNS.step(`Film ${i + 1} of ${Math.min(3, tasks.length)}: planning`);
    const kind = ['hero', 'model', 'story'].includes(body.kind) ? body.kind : IDEAS_SUGGEST(`${t.topic} ${t.brief || ''}`);
    const r = await FILMS.start(b, { postId: t.id, kind, way: 'auto', productId, topic: t.topic, angle: '' }, (s) => RUNS.step(`Film ${i + 1}: ${s}`));
    if (r.error) return made.length ? { films: made, error: '' , stopped: r.error } : r;
    made.push(r.film);
  }
  return { films: made };
}));
app.get('/films/:id', mediaRoute((b, body, req) => FILMS.get(b, req.params.id) || { error: 'That film is gone.' }, { write: false }));
app.post('/films/:id/options', mediaRoute((b, body, req) => FILMS.drawOptions(b, req.params.id, { what: String(body.what || ''), more: Boolean(body.more) }, stepper())));
app.post('/films/:id/choose', mediaRoute((b, body, req) => FILMS.choose(b, req.params.id, body)));
app.post('/films/:id/again', mediaRoute((b, body, req) => FILMS.chooseAgain(b, req.params.id, String(body.what || ''))));
app.post('/films/:id/shot', mediaRoute((b, body, req) => FILMS.editShot(b, req.params.id, String(body.key || ''), body)));
app.post('/films/:id/move', mediaRoute((b, body, req) => FILMS.moveShot(b, req.params.id, String(body.key || ''), body.dir === 'up' ? 'up' : 'down')));
app.post('/films/:id/drop', mediaRoute((b, body, req) => FILMS.dropShot(b, req.params.id, String(body.key || ''))));
app.post('/films/:id/add', mediaRoute((b, body, req) => FILMS.addShot(b, req.params.id, body)));
app.post('/films/:id/frames', mediaRoute((b, body, req) => FILMS.drawFrames(b, req.params.id, stepper())));
app.post('/films/:id/redo', mediaRoute((b, body, req) => FILMS.redo(b, req.params.id, String(body.key || ''), stepper())));
app.post('/films/:id/pick', mediaRoute((b, body, req) => FILMS.pick(b, req.params.id, String(body.key || ''), String(body.mediaId || ''))));
app.post('/films/:id/music', mediaRoute((b, body, req) => FILMS.setMusic(b, req.params.id, String(body.music || ''))));
async function filmMusic(b, id) {
  const f = FILMS.get(b, id);
  const key = f ? f.music || 'calm' : 'none';
  filmMusicFile[`${b}|${key}`] = await MUSIC.fileFor(b, key).catch(() => '');
}
app.post('/films/:id/first', mediaRoute(async (b, body, req) => {
  if (ONLINE) return { error: 'This needs Marketing OS installed on your own computer.' };
  const why = overLimitWhy(b, req.params.id, req, 'first');
  if (why) return { error: why };
  return FILMS.firstClip(b, req.params.id, stepper());
}));
app.post('/films/:id/rest', mediaRoute(async (b, body, req) => {
  if (ONLINE) return { error: 'This needs Marketing OS installed on your own computer.' };
  const why = overLimitWhy(b, req.params.id, req, 'rest');
  if (why) return { error: why };
  await filmMusic(b, req.params.id);
  return filmOut(b, await FILMS.rest(b, req.params.id, stepper()));
}));
// One shot's clip made again: it costs one clip, under the same limit.
app.post('/films/:id/clip-again', mediaRoute(async (b, body, req) => {
  if (ONLINE) return { error: 'This needs Marketing OS installed on your own computer.' };
  const why = overLimitWhy(b, req.params.id, req, 'rest');
  if (why) return { error: why };
  await filmMusic(b, req.params.id);
  return filmOut(b, await FILMS.clipAgain(b, req.params.id, String(body.key || ''), stepper()));
}));
app.post('/films/:id/engine', mediaRoute((b, body, req) => FILMS.setEngine(b, req.params.id, String(body.engine || ''))));
app.post('/films/:id/ask', mediaRoute((b, body, req) => FILMS.setAsk(b, req.params.id, body.ask)));
// Join again (new music, a new logo): no new clips, nothing is paid.
app.post('/films/:id/join', mediaRoute(async (b, body, req) => {
  await filmMusic(b, req.params.id);
  return filmOut(b, await FILMS.assemble(b, req.params.id, stepper()));
}));
// Make next episode: a new video post that keeps the look and the person,
// planned and drawn up to the stop, written after the opening that did best.
app.post('/films/:id/next', mediaRoute(async (b, body, req) => {
  const ep = FILMS.episodeOf(b, req.params.id, ['A', 'B', 'C'].includes(body.label) ? body.label : 'A');
  if (!ep) return { error: 'That film is gone.' };
  const first = FILMS.get(b, req.params.id);
  const parent = first && taskOf(b, first.postId);
  const topic = `${String(ep.topic || 'Ad film').replace(/\s*\(episode \d+\)$/, '')} (episode ${ep.episode})`.slice(0, 200);
  const out = PLANS.addTask(b, { by: memberName(req), skill: 'caption-writing', video: true, topic, platform: (parent && parent.platform) || 'Instagram Reels', brief: `Ad film, episode ${ep.episode}: what happens next after "${ep.previous.hook}".` });
  if (out.error) return out;
  const task = out.plan.tasks[out.plan.tasks.length - 1];
  return FILMS.start(b, { ...ep, postId: task.id, way: 'auto' }, stepper());
}));
app.post('/films/:id/delete', mediaRoute((b, body, req) => FILMS.remove(b, req.params.id)));
app.get('/films/:id/zip', (req, res) => {
  const b = mediaBusiness(req.query.client);
  const buf = b === null ? null : FILMS.zip(b, req.params.id);
  if (!buf) return res.status(404).end();
  res.set('Content-Disposition', `attachment; filename="ad-film-${req.params.id}.zip"`);
  res.type('application/zip').send(buf);
});
app.get('/films/:id/clip/:key', (req, res) => {
  const b = mediaBusiness(req.query.client);
  const f = b === null ? null : FILMS.clipFile(b, req.params.id, req.params.key);
  if (!f) return res.status(404).end();
  res.type('video/mp4').sendFile(f);
});
app.get('/music', mediaRoute((b) => ({ music: MUSIC.list(b) }), { write: false }));
app.post('/music/own', mediaRoute((b, body) => MUSIC.saveOwn(b, body.base64)));
app.post('/music/own/delete', mediaRoute((b) => MUSIC.removeOwn(b)));
app.get('/music/:id/file', async (req, res) => {
  const b = mediaBusiness(req.query.client);
  const f = b === null ? '' : await MUSIC.fileFor(b, String(req.params.id)).catch(() => '');
  if (!f) return res.status(404).end();
  res.sendFile(f);
});
// The owner's real logo, put on the end of every Ad film (never drawn by AI).
app.get('/brand/logo/file', (req, res) => {
  const b = mediaBusiness(req.query.client);
  const f = b === null ? '' : logoFile(b);
  if (!f) return res.status(404).end();
  res.set('Cache-Control', 'no-store');
  res.sendFile(f);
});
app.post('/brand/logo', mediaRoute((b, body) => {
  const buf = Buffer.from(String(body.base64 || ''), 'base64');
  if (!buf.length || buf.length > 4 * 1024 * 1024) return { error: 'Pick a PNG or JPG logo, 4 MB at most.' };
  const ext = buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? 'png' : buf[0] === 0xff && buf[1] === 0xd8 ? 'jpg' : '';
  if (!ext) return { error: 'Use a PNG (best with a see-through background) or a JPG.' };
  fs.mkdirSync(MEDIA.dirFor(b), { recursive: true });
  for (const e of LOGO_EXT) fs.rmSync(path.join(MEDIA.dirFor(b), `logo.${e}`), { force: true });
  fs.writeFileSync(path.join(MEDIA.dirFor(b), `logo.${ext}`), buf);
  return { logo: `/brand/logo/file?client=${encodeURIComponent(b)}` };
}));
app.post('/brand/logo/delete', mediaRoute((b) => {
  for (const e of LOGO_EXT) fs.rmSync(path.join(MEDIA.dirFor(b), `logo.${e}`), { force: true });
  return { logo: '' };
}));

// Write the note: the tab's skill explains the numbers on screen (only
// those). Saved like any draft, so it also shows under Past reports.
app.post('/dash/note', mediaRoute(async (b, body) => {
  const skillName = NOTE_SKILLS[body.tab];
  if (!skillName) return { error: 'Unknown tab.' };
  const q = rangeQuery(body);
  const v = body.tab === 'numbers' ? await DASH.numbers(b, q) : body.tab === 'customers' ? DASH.customers(b, q) : DASH.competitors(b, q);
  if (v.error) return v;
  const empty = body.tab === 'numbers' ? !v.posts.out.now && !v.messages.now && !v.enquiries.now && !v.sheets.some((s) => s.now)
    : body.tab === 'customers' ? !v.kpis.messages.now : !v.timeline.length;
  if (empty) return { error: 'There is nothing in this range to explain yet.' };
  const brief = `${DASH.noteBrief(body.tab, v)}`;
  return new Promise((resolve) => {
    runSkill({ skillName, brief, clientName: b }, (err, result) => {
      if (err) return resolve({ error: err.error });
      resolve({ output: result.output, filename: result.filename, skill: skillName, range: v.range.label });
    });
  });
}));

// Make in Canva (canva.js): one new design per click, in the owner's Canva,
// through a run that may use only create-design, its job status and read-design.
const CANVA = createCanvaMaker({
  root: ROOT, clientsDir: CLIENTS_DIR, connectors: CONNECTORS, runClaude,
  logFn: (line) => logLine('connectors.log', `${new Date().toISOString()} ${line}`),
});
function canvaCard(business, draft, index) {
  const m = String(draft || '').match(HISTORY_FILENAME_RE);
  if (!m || (m[1] || '') !== business) return { error: 'That draft is not here.' };
  const file = draftPath(draft);
  if (!file || !fs.existsSync(file)) return { error: 'That draft is not here.' };
  const parsed = parseOutputFile(fs.readFileSync(file, 'utf8'));
  const card = MAKECARDS.decodeCards(parsed.make, parsed.skill || m[2])[Number(index)];
  if (!card || card.type !== 'canva_design') return { error: 'That draft has no Canva design to make.' };
  return { card };
}
// Starts the design in the background; the page asks /canva/designs until
// the job is done (it then appears in items) or failed (with the reason).
app.post('/canva/make', mediaRoute(async (b, body) => {
  const c = canvaCard(b, body.draft, body.i);
  if (c.error) return c;
  CANVA.clearFailed(b, body.draft);
  return CANVA.start(b, { card: c.card, draft: body.draft, index: Number(body.i) });
}));
app.get('/canva/designs', mediaRoute((b, body, req) => ({ items: CANVA.list(b, req.query.draft), jobs: CANVA.jobsFor(b, req.query.draft) }), { write: false }));
app.post('/canva/:id/refresh', mediaRoute((b, body, req) => CANVA.refresh(b, req.params.id)));

// The post on the Posts page a draft belongs to ('' for older posts that
// went out, which only Past posts shows).
function thisWeekPost(business, tasks = (planView(business).plan || {}).tasks || []) {
  const ids = new Set(tasks.map((t) => t.id));
  const map = PLANS.postsByDraft(business);
  return (draft) => (map[draft] && ids.has(map[draft].id) ? map[draft].id : '');
}

// Activity (activity.js): what went out, when, and who approved it.
app.get('/activity', async (req, res) => {
  await syncScheduled();
  const b = planBusiness(req.query.client);
  if (b === null) return res.status(400).json({ error: 'Unknown business.' });
  const actions = ACTIONS.list(b);
  const sentHere = new Set(actions.filter((a) => a.action === 'send_reply').map((a) => a.id));
  // A post that went out from Marketing OS is shown once, with its approval,
  // not again as posted by hand.
  const outHere = new Set(actions.filter((a) => a.draft && ['published', 'done'].includes(a.status) && a.action !== 'boost_post').map((a) => a.draft));
  res.json({
    items: buildActivity({
      entries: actionLog(b), actions, postOf: thisWeekPost(b),
      replies: INBOX.list(b).filter((m) => m.repliedAt && !sentHere.has(m.actionId)).map((m) => ({ id: m.id, from: m.from, channel: m.channel, at: m.repliedAt })),
      posts: PLANS.allTasks(b).filter((t) => t.done && t.doneAt && !(t.draft && outHere.has(t.draft))).map((t) => ({ id: t.id, topic: t.topic, platform: t.platform, at: t.doneAt })),
    }),
  });
});

// The daily backup (backup.js): when the last one was made, and one now.
app.get('/backups', (req, res) => res.json(BACKUPS ? BACKUPS.status() : { off: true }));
app.post('/backups/run', async (req, res) => {
  if (!fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
  if (!BACKUPS) return res.status(400).json({ error: 'The online copy is not backed up here.' });
  try { await BACKUPS.run(); res.json(BACKUPS.status()); } catch (err) { res.status(500).json({ error: `The backup did not work: ${err.message}` }); }
});

// Needs you (needs.js): what only the owner can do, gathered for Home.
// What each of this week's posts needs next, from the post cards.
function unfinishedPosts(b, tasks = (planView(b).plan || {}).tasks || []) {
  const open = tasks.filter((t) => !t.done && !['sent', 'scheduled', 'waiting'].includes(t.stage));
  const needsWords = (t) => t.post.words.needed && !['ready'].includes(t.post.words.stage);
  const needsPicture = (t) => t.post.picture.needed && !(t.post.picture.media && t.post.picture.media.usable);
  const words = open.filter(needsWords).length;
  const picture = open.filter((t) => !needsWords(t) && needsPicture(t)).length;
  // Saved (often with Save for later) more than two days ago and still no words.
  const idle = open.filter((t) => t.post.words.needed && t.stage === 'todo' && t.addedAt && Date.now() - Date.parse(t.addedAt) > 2 * 24 * 3600 * 1000).length;
  return { total: open.length, words, picture, when: open.length - words - picture, idle };
}

/* ---------- The bell and the menu counts (notices.js) ---------- */
const NOTICE_READS = createNoticeReads(PREVIEW ? path.join(require('os').tmpdir(), `marketing-os-preview-notices-${process.pid}.json`) : path.join(ROOT, 'actions', 'notices-read.json'));
const noticeMe = (req) => {
  const m = (req && req.member) || TEAM_OWNER;
  return { id: m.id || 'owner', name: m.solo ? '' : m.name, role: shownRole(req), solo: Boolean(m.solo) };
};
function noticesFor(b, req) {
  const me = noticeMe(req);
  return buildNotices({ entries: actionLog(b), brand: BRAND_VERSIONS.list(b), joining: TEAM.list().filter((m) => m.waiting), me, readAt: NOTICE_READS.get(me.id) });
}
app.get('/notices', mediaRoute((b, body, req) => noticesFor(b, req), { write: false }));
// Opening the bell marks what is in it as read (any role may).
app.post('/notices/read', (req, res) => {
  if (!fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
  if (PREVIEW) return res.json({ ok: true });
  res.json({ ok: true, at: NOTICE_READS.mark(noticeMe(req).id) });
});
// One call for every count on the menu, like DLMI's shell: open messages,
// this week's posts that need a step, sends waiting for an OK and unread alerts.
app.get('/counts', mediaRoute((b, body, req) => {
  // The same sorting as inboxAppId in public/shell.js.
  const inboxApp = (m) => {
    const ch = String(m.channel || m.source || '').toLowerCase();
    return /whatsapp/.test(ch) ? 'whatsapp' : /gmail|email/.test(ch) ? 'gmail' : /insta/.test(ch) ? 'instagram' : /facebook|messenger/.test(ch) ? 'facebook' : /linkedin/.test(ch) ? 'linkedin' : 'pasted';
  };
  const open = INBOX.list(b).filter((m) => m.status === 'new' || m.status === 'drafted');
  const messages = { all: open.length };
  open.forEach((m) => { const id = inboxApp(m); messages[id] = (messages[id] || 0) + 1; });
  let posts = 0;
  try { posts = unfinishedPosts(b).total; } catch (err) { posts = 0; }
  const waiting = ACTIONS.list(b).filter((a) => a.status === 'pending').length;
  return { messages, posts, waiting, notices: noticesFor(b, req).unread };
}, { write: false }));

app.get('/needs', mediaRoute(async (b, body, req) => {
  const meta = CONNECTORS.list(b).find((a) => a.id === 'meta');
  const week = (planView(b).plan || {}).tasks || [];
  const input = {
    messages: INBOX.list(b),
    actions: ACTIONS.list(b),
    // Only AI photos and videos that are on a post still to go out wait for
    // a check here (19 Dec 2026): the other versions a Make gave stay in the
    // photo tools, checked when one is picked for a post.
    media: (() => {
      const used = new Set(PLANS.allTasks(b).filter((t) => !t.done && t.media).map((t) => String(t.media)));
      return MEDIA.list(b).filter((m) => used.has(m.id));
    })(),
    designs: CONNECTORS.list(b).some((x) => x.id === 'canva') ? CANVA.list(b) : [],
    posts: (() => {
      const actions = ACTIONS.list(b);
      return week.filter((t) => t.postAt).map((t) => ({
        id: t.id, topic: t.topic, platform: t.platform, postAt: t.postAt, done: t.done,
        scheduled: Boolean(t.draft) && actions.some((a) => a.draft === t.draft && ['pending', 'scheduled', 'done', 'published', 'sent'].includes(a.status)),
      }));
    })(),
    unfinished: unfinishedPosts(b, week),
    tokens: TOKEN_EXPIRY.forApp('meta') || [],
    metaLinked: Boolean(meta && meta.linked),
    paused: actionsPaused(),
    backup: BACKUPS ? BACKUPS.status() : null,
    postOf: thisWeekPost(b, week),
    role: shownRole(req),
    joining: TEAM.list().filter((m) => m.waiting).length,
    followUps: FUNNEL.followUps({ messages: INBOX.list(b), contacts: CUSTOMERS.list(b) }),
    dueAgain: CUSTOMERS.dueAgain(b, { sales: await salesRows(b), messages: INBOX.list(b) }),
    library: (() => { const lib = LIBRARY.get(b); return { items: lib.products.length + lib.facts.length, checkedAt: lib.updatedAt }; })(),
  };
  // A post whose words are ready and whose AI picture waits for its check
  // asks for that check on its own row.
  const onPosts = week.filter((t) => !t.done && ['ready'].includes(t.stage) && t.post.picture.media && t.post.picture.media.check === 'pending' && !t.post.picture.media.making)
    .map((t) => t.post.picture.media.id);
  return { ...buildNeeds(input), home: buildHome(input, { onPosts }) };
}, { write: false }));
app.get('/canva/thumb/:id', (req, res) => {
  const business = mediaBusiness(req.query.client);
  const file = business === null ? null : CANVA.thumbOf(business, req.params.id);
  if (!file) return res.status(404).end();
  res.set('X-Content-Type-Options', 'nosniff');
  res.sendFile(file);
});

app.get('/settings', (req, res) => {
  // The business picked in the menu: its own name, voice and memory. To-dos
  // exist only for the root profile (memory/active-todos.md).
  const client = typeof req.query.client === 'string' ? req.query.client : '';
  const paths = resolveProfilePaths(client);
  if (!paths) return res.status(400).json({ error: 'Unknown business.' });
  const brandMd = fs.readFileSync(paths.brandMdPath, 'utf8');
  const todosPath = path.join(ROOT, 'memory', 'active-todos.md');
  const activeTodosRaw = !client && fs.existsSync(todosPath) ? fs.readFileSync(todosPath, 'utf8') : '';

  const businessName = paths.label || 'Not available';

  const voiceSection = extractSection(brandMd, 'Voice');
  const brandVoiceSummary = voiceSection || 'Not available';

  const memoryTail = getMemoryTail(paths.memoryPath, 5);
  const memoryBlocks = memoryTail.split(/(?=^## )/m).slice(1);
  const recentMemory = memoryBlocks.map((block) => block.trim().replace(/\n/g, ' ')).filter(Boolean);

  const activeTodos = [];
  for (const rawLine of activeTodosRaw.split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('-')) {
      activeTodos.push(line.replace(/^-\s*/, ''));
    } else if (activeTodos.length > 0 && !line.startsWith('#')) {
      activeTodos[activeTodos.length - 1] += ' ' + line;
    }
  }

  const domainCount = new Set(Object.values(SKILL_INDEX).map((s) => s.domain)).size;

  let lastInvocation = null;
  try {
    const invocations = fs.readFileSync(path.join(ROOT, 'logs', 'invocations.log'), 'utf8').trim().split('\n');
    const lastLine = invocations[invocations.length - 1];
    if (lastLine) {
      const isoMatch = lastLine.match(/^(\S+)/);
      if (isoMatch) lastInvocation = isoMatch[1];
    }
  } catch (err) {
    lastInvocation = null;
  }

  res.json({
    businessName,
    brandVoiceSummary,
    recentMemory,
    activeTodos,
    skillCount: Object.keys(SKILL_INDEX).length,
    domainCount,
    lastInvocation,
  });
});

fs.mkdirSync(path.join(ROOT, 'logs'), { recursive: true });
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

app.listen(PORT, HOST, () => {
  console.log(`Marketing OS dashboard server running at http://${HOST}:${PORT}`);
  if (PREVIEW) return;
  TOKEN_EXPIRY.refresh().catch(() => {}); // token end dates for the Apps page
  // Sends cut off when Marketing OS last stopped: never tried again by
  // themselves, the owner is asked to look (Needs you).
  const stuck = ACTIONS.recover();
  if (stuck) logLine('errors.log', `[${new Date().toISOString()}] [recover] ${stuck} send(s) were cut off by a stop`);
  BOOSTS.recover().catch((err) => adLog(err.message));
  APP_ADS.recover().catch((err) => adLog(err.message));
  if (!ONLINE) FX.refresh().catch(() => {});
  backUp();
});

/* ---------- Daily backup ---------- */
function backUp() {
  if (BACKUPS) BACKUPS.daily().catch((err) => logLine('errors.log', `[${new Date().toISOString()}] [backup] ${err.message}`));
}
if (!PREVIEW) setInterval(backUp, 3600 * 1000).unref();

/* ---------- Posting at the set time ---------- */
// Every minute, post the approved Facebook and Instagram posts that are due
// (never while sending is paused).
if (!PREVIEW) setInterval(() => { syncScheduled(); }, 60 * 1000).unref();
// Auto-reply on Gmail: new emails are read every 2 minutes, only for a
// business that switched it on (read-only, as the Inbox does).
if (!PREVIEW && !ONLINE) setInterval(() => {
  for (const b of [''].concat(listClients())) {
    if (!autoReplyConf(b).gmail || !gmailOn(b) || Date.now() - (gmailChecked[b] || 0) < 100 * 1000) continue;
    gmailChecked[b] = Date.now();
    readGmailInto(b).catch((err) => logLine('errors.log', `[${new Date().toISOString()}] [auto-reply gmail] ${err.message}`));
  }
}, 2 * 60 * 1000).unref();
// What Meta says about the ads that are running, and the budget check.
// Meta's post numbers and followers, every hour (and 2 minutes after a start).
if (!PREVIEW) setTimeout(() => { collectNumbers(); }, 2 * 60 * 1000).unref();
if (!PREVIEW) setInterval(() => { collectNumbers(); }, 60 * 60 * 1000).unref();
// Competitors' new Instagram posts: each is read once a day.
if (!PREVIEW) setTimeout(() => { competitorPostsDaily(); }, 3 * 60 * 1000).unref();
if (!PREVIEW) setInterval(() => { competitorPostsDaily(); }, 60 * 60 * 1000).unref();
if (!PREVIEW) setInterval(() => { BOOSTS.sync().catch((err) => adLog(err.message)); }, 10 * 60 * 1000).unref();
if (!PREVIEW) setInterval(() => { APP_ADS.sync().catch((err) => adLog(err.message)); }, 10 * 60 * 1000).unref();
if (!PREVIEW && !ONLINE) setInterval(() => { FX.refresh().catch(() => {}); }, 6 * 3600 * 1000).unref();

