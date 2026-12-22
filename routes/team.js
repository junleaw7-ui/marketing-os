// The team: sign in, sign up, sign out and the owner's team list: routes moved out of server.js on 20 Dec 2026, one file per
// area (an express.Router mounted where they were, so their order is the same).
// Shared state comes in `d`, read when a request arrives.
const express = require('express');
const { OWNER: TEAM_OWNER } = require('../team');
const { oauthMessage } = require('../team-login');

module.exports = function teamRoutes(d) {
  const router = express.Router();

  // Signed in: the session cookie, and a short one the dashboard reads once to
  // say who you are signed in as.
  function startSession(res, token) {
    res.append('Set-Cookie', d.TEAM.cookie(token, d.SECURE_COOKIE));
    res.append('Set-Cookie', `mos_hello=1; Path=/; Max-Age=120; SameSite=Strict${d.SECURE_COOKIE ? '; Secure' : ''}`);
  }
  const wantsJson = (req) => /json/i.test(String(req.get('accept') || '')) || req.is('json');
  const signedInView = (m) => ({ id: m.id, name: m.name, roleLabel: m.roleLabel });

  router.get('/signin', (req, res) => {
    if (!d.TEAM.on()) return res.redirect('/');
    if (d.TEAM.whoFor(d.TEAM.tokenOf(req))) return res.redirect('/');
    res.set('Cache-Control', 'no-store').type('html').send(d.TEAM_PAGES.signinPage(oauthMessage(String(req.query.e || '')), '', d.signinProviders()));
  });
  router.post('/team/signin', (req, res) => {
    const out = d.TEAM.signIn(req.body || {});
    if (wantsJson(req)) {
      if (out.error) return res.status(401).json({ error: out.error });
      startSession(res, out.token);
      return res.json({ member: signedInView(out.member) });
    }
    if (out.error) return res.status(401).type('html').send(d.TEAM_PAGES.signinPage(out.error, String((req.body && req.body.email) || ''), d.signinProviders()));
    startSession(res, out.token);
    res.redirect(303, '/');
  });
  // Google and GitHub: only for an email already on the team.
  router.get('/team/oauth/:provider', (req, res) => {
    if (!d.TEAM.on()) return res.redirect('/');
    const out = d.TEAM_LOGIN.oauthStart(req, req.params.provider, d.SECURE_COOKIE);
    if (out.error) return res.redirect(303, `/signin?e=${encodeURIComponent(out.error)}`);
    res.set('Set-Cookie', out.cookie).set('Cache-Control', 'no-store').redirect(303, out.url);
  });
  router.get('/team/oauth/:provider/back', async (req, res) => {
    const p = req.params.provider;
    res.append('Set-Cookie', d.TEAM_LOGIN.oauthCookie('', d.SECURE_COOKIE));
    const back = await d.TEAM_LOGIN.oauthBack(req, p);
    const out = back.error ? back : d.TEAM_LOGIN.oauthSession(p, back.emails);
    if (out.error) return res.redirect(303, `/signin?e=${encodeURIComponent(out.error)}`);
    startSession(res, out.token);
    res.redirect(303, '/');
  });
  // Sign up: the first person becomes the owner and is signed in; anyone after
  // waits until the owner lets them in (Settings → Team, Needs you, the bell).
  // Online, sign-up opens only on a copy set to post (POSTING=1), behind its access code.
  const signupOff = () => d.PREVIEW || (d.ONLINE && !d.ONLINE.posting);
  router.get('/signup', (req, res) => {
    if (signupOff()) return res.redirect('/');
    if (d.TEAM.whoFor(d.TEAM.tokenOf(req))) return res.redirect('/');
    res.set('Cache-Control', 'no-store').type('html').send(d.TEAM_PAGES.signupPage({ first: !d.TEAM.on() }));
  });
  router.post('/team/signup', (req, res) => {
    if (signupOff()) return res.status(403).json({ error: 'Sign up on the installed copy.' });
    const body = req.body || {};
    const out = d.TEAM.signup(body);
    const json = wantsJson(req);
    if (out.error) {
      if (json) return res.status(400).json({ error: out.error });
      return res.status(400).type('html').send(d.TEAM_PAGES.signupPage({ first: !d.TEAM.on(), message: out.error, name: String(body.name || ''), email: String(body.email || '') }));
    }
    if (out.waiting) {
      d.teamLog({ event: `${out.member.name} asked to join the team`, business: 'all', by: out.member.name });
      if (json) return res.json({ waiting: true });
      return res.type('html').send(d.TEAM_PAGES.signupPage({ done: true, name: out.member.name }));
    }
    d.teamLog({ event: 'set up Marketing OS as the owner', business: 'all', by: `${out.member.name} (Owner)` });
    startSession(res, out.token);
    if (json) return res.json({ member: signedInView(out.member) });
    res.redirect(303, '/');
  });
  router.post('/team/signout', (req, res) => {
    d.TEAM.signOut(d.TEAM.tokenOf(req));
    res.set('Set-Cookie', d.TEAM.cookie('', d.SECURE_COOKIE)).json({ ok: true });
  });
  router.get('/team/status', (req, res) => res.json({ on: d.TEAM.on() }));
  // Who is signed in, and (for an admin) the whole team.
  router.get('/team/me', (req, res) => {
    const me = req.member || TEAM_OWNER;
    res.set('Cache-Control', 'no-store').json({ on: d.TEAM.on(), signup: !d.ONLINE && !d.PREVIEW, online: Boolean(d.ONLINE), me: me.solo ? { name: '', role: 'admin', solo: true } : me, members: me.role === 'admin' && d.TEAM.on() ? d.TEAM.list() : [] });
  });

  // The owner lets someone who signed up in, as Owner or Worker, or says no.
  router.post('/team/members/:id/approve', (req, res) => {
    if (!d.fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
    const out = d.TEAM.approve(req.params.id, req.body && req.body.role);
    if (out.error) return res.status(400).json(out);
    d.teamLog({ event: `let ${out.member.name} in as ${out.member.roleLabel}`, business: 'all', by: d.who(req) });
    res.json({ members: d.TEAM.list() });
  });
  router.post('/team/members/:id/decline', (req, res) => {
    if (!d.fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
    const out = d.TEAM.decline(req.params.id);
    if (out.error) return res.status(400).json(out);
    d.teamLog({ event: `said no to ${out.member.name} joining`, business: 'all', by: d.who(req) });
    res.json({ members: d.TEAM.list() });
  });
  router.post('/team/members/:id/role', (req, res) => {
    if (!d.fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
    const out = d.TEAM.setRole(req.params.id, req.body && req.body.role);
    if (out.error) return res.status(400).json(out);
    d.teamLog({ event: `made ${out.member.name} ${out.member.roleLabel}`, business: 'all', by: d.who(req) });
    res.json({ members: d.TEAM.list() });
  });
  router.post('/team/members/:id/delete', (req, res) => {
    if (!d.fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
    if (req.member && req.params.id === req.member.id) return res.status(400).json({ error: 'You cannot take yourself off the team.' });
    const gone = d.TEAM.list().find((m) => m.id === req.params.id);
    const out = d.TEAM.remove(req.params.id);
    if (out.error) return res.status(400).json(out);
    d.teamLog({ event: `took ${gone ? gone.name : 'someone'} off the team`, business: 'all', by: d.who(req) });
    res.json({ members: d.TEAM.list() });
  });

  return router;
};
