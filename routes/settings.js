// Settings: connected apps and their keys, the business's settings, backups and the Settings page: routes moved out of server.js on 20 Dec 2026, one file per
// area (an express.Router mounted where they were, so their order is the same).
// Shared state comes in `d`, read when a request arrives.
const express = require('express');
const FUNNEL = require('../funnel');
const SLA = require('../sla');
const fs = require('fs');
const path = require('path');
const { readRecent: readGmail } = require('../connectors/gmail/read');
const { writeSafe } = require('../safe-write');

module.exports = function settingsRoutes(d) {
  const router = express.Router();

  router.get('/connectors', (req, res) => {
    const clientName = typeof req.query.client === 'string' ? req.query.client : '';
    if (!d.isKnownBusiness(clientName)) return res.status(400).json({ error: 'Unknown business.' });
    res.json(d.CONNECTORS.list(clientName).map((a) => ({ ...a, tokens: a.status === 'ready' ? d.TOKEN_EXPIRY.forApp(a.id) : [] })));
  });

  router.put('/connectors/:id', (req, res) => {
    const { clientName = '', linked } = req.body || {};
    if (!d.isKnownBusiness(clientName)) return res.status(400).json({ error: 'Unknown business.' });
    const result = d.CONNECTORS.setLinked(req.params.id, clientName, Boolean(linked));
    if (result.error) return res.status(400).json(result);
    d.logLine('connectors.log', `${new Date().toISOString()} ${linked ? 'link' : 'unlink'} ${req.params.id} ${clientName || 'root'}`);
    res.json(result);
  });

  // Settings → Connected apps → Connect (env-keys.js): which keys an app needs
  // and whether each is set. Values never come back to the page.
  router.get('/connectors/:id/keys', (req, res) => {
    const clientName = typeof req.query.client === 'string' ? req.query.client : '';
    if (!d.isKnownBusiness(clientName)) return res.status(400).json({ error: 'Unknown business.' });
    const fields = d.ENV_KEYS.fields(req.params.id, clientName);
    if (!fields) return res.status(404).json({ error: 'This app has no keys to add here.' });
    res.set('Cache-Control', 'no-store').json({ fields });
  });

  // The owner's (team.js: /connectors/ is set-up): save the keys pasted in,
  // keep the rest of .env, then say whether the app is ready.
  router.post('/connectors/:id/keys', (req, res) => {
    if (d.PREVIEW || d.ONLINE) return res.status(403).json({ error: 'This needs Marketing OS installed on your own computer.' });
    const { clientName = '', values = {} } = req.body || {};
    if (!d.isKnownBusiness(clientName)) return res.status(400).json({ error: 'Unknown business.' });
    if (!values || typeof values !== 'object' || Array.isArray(values)) return res.status(400).json({ error: 'Paste at least one key first.' });
    let out;
    try { out = d.ENV_KEYS.save(req.params.id, clientName, values); } catch (err) { return res.status(500).json({ error: `Could not save the keys: ${err.message}` }); }
    if (out.error) return res.status(400).json(out);
    d.logLine('connectors.log', `${new Date().toISOString()} keys ${req.params.id} ${clientName || 'root'} ${out.saved} saved by ${d.memberName(req) || 'owner'}`);
    const found = d.CONNECTORS.list(clientName).find((a) => a.id === req.params.id) || d.ENV_KEYS.extra(clientName).find((a) => a.id === req.params.id);
    res.json({ ok: true, fields: out.fields, status: found ? found.status : 'needs-setup' });
  });

  // Settings → AI keys: keys that are not a connected app (Gemini).
  router.get('/ai-keys', (req, res) => {
    const clientName = typeof req.query.client === 'string' ? req.query.client : '';
    if (!d.isKnownBusiness(clientName)) return res.status(400).json({ error: 'Unknown business.' });
    res.set('Cache-Control', 'no-store').json(d.ENV_KEYS.extra(clientName));
  });

  // A quick, read-only check that an app's server starts and answers.
  router.post('/connectors/:id/test', async (req, res) => {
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
    const connectorRun = d.CONNECTORS.forRun(null, null, { onlyId: req.params.id, readOnly: true });
    if (!connectorRun) return res.status(400).json({ error: 'This app is not set up yet.' });
    const prompt = [
      `Connection check. Call one read tool that lists what data is available`,
      `(for example a list of tables, sheets, or pages). Do not call any other`,
      `tool. Reply in one short sentence saying what you can see, or what went`,
      `wrong.`,
      ``,
      connectorRun.promptBlock,
    ].join('\n');
    d.runClaude(prompt, connectorRun, (err, stdout, stderr, appCalls, liveTools) => {
      const ms = Date.now() - startedAt;
      const appsUsed = d.describeAppCalls(appCalls);
      const unknown = d.CONNECTORS.unclassified(req.params.id, liveTools || []);
      d.logLine('connectors.log', `${new Date().toISOString()} test ${req.params.id} ${err ? 'FAIL' : 'OK'} ${ms}ms ${appsUsed}${unknown.length ? ` UNCLASSIFIED ${unknown.join(',')}` : ''}`);
      if (err) {
        d.logLine('errors.log', `[${new Date().toISOString()}] [connector-test:${req.params.id}] ${err.message}\nstderr: ${stderr}`);
        return res.status(500).json({ error: 'The connection check failed. See logs/errors.log for details.' });
      }
      const ok = appCalls.some((c) => c.ok);
      const note = unknown.length
        ? ` The app now offers ${unknown.length} tool(s) this system hasn't classified (${unknown.join(', ')}). They can't run until they are added to connectors.json as read, draft, or blocked.`
        : '';
      res.json({ ok, summary: stdout.trim() + note, appCalls, ms, unclassified: unknown });
    });
  });

  router.get('/business-type', (req, res) => {
    const business = typeof req.query.client === 'string' ? req.query.client : '';
    if (!d.isKnownBusiness(business)) return res.status(400).json({ error: 'Unknown business.' });
    res.json(d.readBusinessType(business));
  });

  // The business's own Instagram name (Settings, the owner's); '' clears it.
  router.put('/business-instagram', (req, res) => {
    const { clientName, instagram } = req.body || {};
    const business = typeof clientName === 'string' ? clientName : '';
    if (!d.isKnownBusiness(business)) return res.status(400).json({ error: 'Unknown business.' });
    const name = d.instagramName(instagram);
    if (String(instagram || '').trim() && !name) return res.status(400).json({ error: 'That is not an Instagram name. Type it like idex_professional.' });
    if (d.PREVIEW) return res.status(403).json({ error: 'This is a look-only copy.' });
    const value = { ...d.readBusinessFile(business), instagram: name };
    if (!value.type) value.type = 'shop';
    writeSafe(d.businessTypePath(business), `${JSON.stringify(value, null, 2)}\n`);
    d.logLine('invocations.log', `${new Date().toISOString()} business-instagram ${business || 'root'} ${name || '(none)'}`);
    res.json(d.readBusinessType(business));
    if (name) d.collectPublicInstagram(business).catch((err) => d.logLine('errors.log', `[${new Date().toISOString()}] [public instagram] ${business || 'root'}: ${err.message}`));
  });

  // The messages service standard (Settings, the owner's): reply within a
  // time, counted in the opening hours set here (sla.js).
  router.put('/business-sla', (req, res) => {
    const { clientName, sla } = req.body || {};
    const business = typeof clientName === 'string' ? clientName : '';
    if (!d.isKnownBusiness(business)) return res.status(400).json({ error: 'Unknown business.' });
    if (!sla || typeof sla !== 'object') return res.status(400).json({ error: 'Set how fast to reply.' });
    if (d.PREVIEW) return res.status(403).json({ error: 'This is a look-only copy.' });
    const value = { ...d.readBusinessFile(business), sla: SLA.slaOf(sla) };
    if (!value.type) value.type = 'shop';
    writeSafe(d.businessTypePath(business), `${JSON.stringify(value, null, 2)}\n`);
    d.logLine('invocations.log', `${new Date().toISOString()} business-sla ${business || 'root'} ${value.sla.minutes}min by ${d.who(req)}`);
    res.json(d.readBusinessType(business));
  });

  // The main goal (Settings, the owner's): awareness, enquiries, sales or repeat.
  router.put('/business-goal', (req, res) => {
    const { clientName, goal } = req.body || {};
    const business = typeof clientName === 'string' ? clientName : '';
    if (!d.isKnownBusiness(business)) return res.status(400).json({ error: 'Unknown business.' });
    if (!FUNNEL.goalOf(goal)) return res.status(400).json({ error: 'Pick a goal.' });
    if (d.PREVIEW) return res.status(403).json({ error: 'This is a look-only copy.' });
    const saved = d.writeBusinessGoal(business, goal);
    d.logLine('invocations.log', `${new Date().toISOString()} business-goal ${business || 'root'} ${saved.goal}`);
    res.json(saved);
  });

  router.put('/business-type', (req, res) => {
    const { clientName, type, listed } = req.body || {};
    const business = typeof clientName === 'string' ? clientName : '';
    if (!d.isKnownBusiness(business)) return res.status(400).json({ error: 'Unknown business.' });
    if (!d.BUSINESS_TYPES.includes(type)) return res.status(400).json({ error: 'Pick shop or company.' });
    const saved = d.writeBusinessType(business, { type, listed });
    d.logLine('invocations.log', `${new Date().toISOString()} business-type ${business || 'root'} ${saved.type}${saved.listed ? ' listed' : ''}`);
    res.json(saved);
  });

  // The daily backup (backup.js): when the last one was made, and one now.
  router.get('/backups', (req, res) => res.json(d.BACKUPS ? d.BACKUPS.status() : { off: true, download: Boolean(d.ONLINE && process.env.DATA_DIR) }));
  // The online copy keeps its data on the host's volume (DATA_DIR) and makes
  // no daily backup: the owner downloads all of it as one .tar.gz
  // (22 Dec 2026). Owner only; there is no .env on the volume.
  router.get('/backups/download', (req, res) => {
    const dir = process.env.DATA_DIR || '';
    if (!d.ONLINE || !dir) return res.status(404).json({ error: 'On your own computer the daily backup is in Settings.' });
    if (d.shownRole(req) !== 'admin') return res.status(403).json({ error: 'Only the owner can download everything.' });
    const { spawn } = require('child_process');
    const day = new Date().toISOString().slice(0, 10);
    res.set({ 'Content-Type': 'application/gzip', 'Content-Disposition': `attachment; filename="marketing-os-${day}.tar.gz"`, 'Cache-Control': 'no-store' });
    const tar = spawn('tar', ['-czf', '-', '--exclude=*.db', '--exclude=*.db-*', '-C', dir, '.'], { windowsHide: true });
    tar.stdout.pipe(res);
    tar.on('error', () => { if (!res.headersSent) res.status(500).end(); else res.end(); });
    req.on('close', () => tar.kill());
  });
  router.post('/backups/run', async (req, res) => {
    if (!d.fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
    if (!d.BACKUPS) return res.status(400).json({ error: 'The online copy is not backed up here.' });
    try { await d.BACKUPS.run(); res.json(d.BACKUPS.status()); } catch (err) { res.status(500).json({ error: `The backup did not work: ${err.message}` }); }
  });

  router.get('/settings', (req, res) => {
    // The business picked in the menu: its own name, voice and memory. To-dos
    // exist only for the root profile (memory/active-todos.md).
    const client = typeof req.query.client === 'string' ? req.query.client : '';
    const paths = d.resolveProfilePaths(client);
    if (!paths) return res.status(400).json({ error: 'Unknown business.' });
    const brandMd = fs.readFileSync(paths.brandMdPath, 'utf8');
    const todosPath = path.join(d.ROOT, 'memory', 'active-todos.md');
    const activeTodosRaw = !client && fs.existsSync(todosPath) ? fs.readFileSync(todosPath, 'utf8') : '';

    const businessName = paths.label || 'Not available';

    const voiceSection = d.extractSection(brandMd, 'Voice');
    const brandVoiceSummary = voiceSection || 'Not available';

    const memoryTail = d.getMemoryTail(paths.memoryPath, 5);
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

    const domainCount = new Set(Object.values(d.SKILL_INDEX).map((s) => s.domain)).size;

    let lastInvocation = null;
    try {
      const invocations = fs.readFileSync(path.join(d.ROOT, 'logs', 'invocations.log'), 'utf8').trim().split('\n');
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
      skillCount: Object.keys(d.SKILL_INDEX).length,
      domainCount,
      lastInvocation,
    });
  });

  return router;
};
