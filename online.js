// The online copy of Marketing OS: the one friends open through a link.
// Used only when the host sets ONLINE=1; on the owner's computer this
// module does nothing.
//
// - Nothing is shown before the access code (ACCESS_CODE) is typed, unless
//   the owner chose an open copy (OPEN=1, 13 Dec 2026: a demo anyone with
//   the link can use, with no code and, unless DAILY_RUNS is set, no cap).
// - Posting, sending and connected apps are refused, whatever keys are set.
// - Posting from here (22 Dec 2026, the owner's choice: an always-on copy so
//   scheduled posts go out with the computer off) needs BOTH the host's
//   POSTING=1 and a team that signs in. With POSTING=1, /signup is open
//   behind the access code: the first person becomes the owner, anyone after
//   waits for the owner. Once someone signs in, the team's sign-in replaces
//   the code. Without POSTING=1 nothing posts or sends, even with a team.
// - Claude runs per day are capped (DAILY_RUNS, default 60), because they are
//   paid for by the owner. Photos keep their own cap (media.dailyImages).
// - The Claude program is started without the other keys in its environment
//   and may only use the Read tool (photos and PDF files people attach).
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('./safe-write');
const express = require('express');

const COOKIE = 'mos_access';
const KEEP_DAYS = 30;
const MIN_CODE = 10;
// What the Claude program needs; every other variable on the host stays out.
const CHILD_ENV = /^(PATH|HOME|USER|SHELL|LANG|LC_[A-Z]+|TZ|TMPDIR|TEMP|TMP|TERM|NODE_EXTRA_CA_CERTS|SSL_CERT_FILE|ANTHROPIC_API_KEY|DISABLE_AUTOUPDATER|SYSTEMROOT|COMSPEC|PATHEXT|APPDATA|LOCALAPPDATA|USERPROFILE)$/i;
const OFF = [
  /^\/connectors\/./i, /^\/webhooks\//i, /^\/schedule\/prepare/i, /^\/email-post\//i,
  /^\/actions\/[^/]+\/(decide|reschedule)/i, /^\/inbox\/[^/]+\/send/i, /^\/inbox\/check-gmail/i,
  /^\/canva\//i, /^\/media\/canva/i, /^\/media\/video/i, /^\/media\/clip/i, /^\/media\/join/i, /^\/media\/make-video/i, /^\/boosts/i, /^\/app-ads/i, /^\/app-posts/i, /^\/ad-budget/i, /^\/chrome-link/i, /^\/from-chrome/i,
];

// The owner's words (13 Dec 2026): what the online copy cannot do.
const OFF_MESSAGE = 'This needs Marketing OS installed on your own computer.';

const page = (message) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>Marketing OS</title>
<style>
:root{color-scheme:light dark;--bg:#f7f5ef;--card:#fff;--ink:#21201c;--soft:#63635e;--line:#8d8d86;--btn:#21201c;--on:#fff;--bad:#b3261e}
@media (prefers-color-scheme:dark){:root{--bg:#191918;--card:#222221;--ink:#eeeeec;--soft:#b5b3ad;--line:#7c7b74;--btn:#eeeeec;--on:#191918;--bad:#ff9592}}
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:16px;background:var(--bg);color:var(--ink);font:16px/1.5 "Instrument Sans",system-ui,sans-serif}
form{width:100%;max-width:360px;background:var(--card);border-radius:16px;padding:24px}
h1{font-size:22px;margin:0 0 20px}label{display:block;font-weight:600;margin-bottom:6px}
input,button{width:100%;min-height:44px;font:inherit;border-radius:10px;padding:8px 12px}
input{border:1px solid var(--line);background:transparent;color:inherit}button{margin-top:16px;border:0;background:var(--btn);color:var(--on);font-weight:600;cursor:pointer}
:focus-visible{outline:3px solid #0090ff;outline-offset:2px}p{margin:10px 0 0;color:var(--bad)}
</style></head><body><form method="post" action="/login"><h1>Marketing OS</h1>
<label for="code">Access code</label><input id="code" name="code" type="password" autocomplete="current-password" required autofocus${message ? ' aria-describedby="err" aria-invalid="true"' : ''}>
${message ? `<p id="err" role="alert">${message}</p>` : ''}<button>Open</button></form></body></html>`;

function createOnline({ env = process.env, root, now = Date.now, teamOn = () => false } = {}) {
  if (env.ONLINE !== '1') return null;
  const open = env.OPEN === '1';
  const posting = env.POSTING === '1';
  if (posting && open) throw new Error('POSTING=1 cannot be used with OPEN=1: a copy that posts needs the access code and a sign-in.');
  const code = String(env.ACCESS_CODE || '').trim();
  if (!open && code.length < MIN_CODE) throw new Error(`ONLINE=1 needs ACCESS_CODE with at least ${MIN_CODE} characters (or OPEN=1 for a copy anyone with the link can use).`);
  const origins = String(env.PUBLIC_URL || '').split(',').map((u) => u.trim()).filter(Boolean).map((u) => new URL(u).origin);
  if (!origins.length) throw new Error('ONLINE=1 needs PUBLIC_URL, the address people open (https://...).');
  const dailyRuns = Number(env.DAILY_RUNS) > 0 ? Number(env.DAILY_RUNS) : (open ? Infinity : 60);
  const usageFile = path.join(root, 'memory', 'online-usage.json');

  // Signed with the code itself: a new code signs everybody out.
  const sign = (until) => crypto.createHmac('sha256', `marketing-os:${code}`).update(String(until)).digest('hex');
  const same = (a, b) => crypto.timingSafeEqual(crypto.createHash('sha256').update(a).digest(), crypto.createHash('sha256').update(b).digest());
  function signedIn(req) {
    const m = String(req.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=(\\d+)\\.([a-f0-9]{64})(?:;|$)`));
    return Boolean(m && Number(m[1]) > now() && same(m[2], sign(m[1])));
  }

  // Wrong codes, counted together: 20 in 10 minutes closes the form for a while.
  let wrong = [];
  const tooMany = () => { wrong = wrong.filter((t) => now() - t < 10 * 60 * 1000); return wrong.length >= 20; };

  const today = () => new Date(now() + 8 * 3600 * 1000).toISOString().slice(0, 10); // Malaysia
  function used() {
    try {
      const u = JSON.parse(fs.readFileSync(usageFile, 'utf8'));
      return u.day === today() ? Number(u.runs) || 0 : 0;
    } catch (err) { return 0; }
  }
  // Counts one Claude run; false when today's are used up.
  function takeRun() {
    const n = used();
    if (n >= dailyRuns) return false;
    fs.mkdirSync(path.dirname(usageFile), { recursive: true });
    writeSafe(usageFile, JSON.stringify({ day: today(), runs: n + 1 }));
    return true;
  }

  const router = express.Router();
  router.get('/healthz', (req, res) => res.type('text/plain').send('ok'));
  router.get('/robots.txt', (req, res) => res.type('text/plain').send('User-agent: *\nDisallow: /\n'));
  router.post('/login', express.urlencoded({ extended: false, limit: '2kb' }), (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (tooMany()) return res.status(429).send(page('Too many wrong codes. Try again in 10 minutes.'));
    const typed = req.body && typeof req.body.code === 'string' ? req.body.code.trim() : '';
    if (!same(typed, code)) {
      wrong.push(now());
      return res.status(401).send(page('That code is not right.'));
    }
    const until = now() + KEEP_DAYS * 24 * 3600 * 1000;
    res.set('Set-Cookie', `${COOKIE}=${until}.${sign(until)}; Path=/; Max-Age=${KEEP_DAYS * 24 * 3600}; HttpOnly; Secure; SameSite=Lax`);
    res.redirect(303, '/');
  });
  router.use((req, res, next) => {
    res.set({ 'X-Robots-Tag': 'noindex', 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store' });
    // A team that signs in (team.js) uses its own sign-in instead of the
    // code, and may post and send: a manager approves each one there.
    const team = teamOn();
    if (!team && !open && !signedIn(req)) {
      if (req.method === 'GET' && /text\/html/.test(req.get('accept') || '')) return res.status(401).send(page(''));
      return res.status(401).json({ error: 'Reload the page and type the access code.' });
    }
    // The browser names the page a change came from; only our own address may make one.
    // Meta's webhooks come with no page address; the server checks their signature.
    const live = team && posting; // may post, send and take Meta's webhooks
    const webhook = live && /^\/webhooks\//.test(req.path);
    if (!webhook && req.method !== 'GET' && req.method !== 'HEAD' && !origins.includes(req.get('origin') || '')) return res.status(403).json({ error: 'Only the dashboard can do this.' });
    if (!live && req.method !== 'GET' && OFF.some((re) => re.test(req.path))) return res.status(403).json({ error: posting ? 'Sign in first: posting from here needs the team\'s sign-in.' : OFF_MESSAGE });
    if (req.method === 'POST' && req.get('x-run-id') && req.path !== '/media/images' && used() >= dailyRuns) {
      return res.status(429).json({ error: 'Today\'s drafts are used up. Please come back tomorrow.' });
    }
    next();
  });

  const childEnv = () => Object.fromEntries(Object.entries(env).filter(([k]) => CHILD_ENV.test(k)));
  // Leave out the computer owner's own Claude settings, rules and plugins.
  const baseArgs = ['--setting-sources', 'project'];
  // Read only, plus the disk where attached files are kept.
  const runArgs = ['--tools', 'Read', '--strict-mcp-config', '--no-session-persistence', ...(env.DATA_DIR ? ['--add-dir', env.DATA_DIR] : [])];
  return { router, origins, takeRun, childEnv, baseArgs, runArgs, used, open, posting };
}

module.exports = { createOnline, OFF_MESSAGE };
