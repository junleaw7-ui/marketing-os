// Posts: the week plan, post cards, calendar, past posts and drafts: routes moved out of server.js on 20 Dec 2026, one file per
// area (an express.Router mounted where they were, so their order is the same).
// Shared state comes in `d`, read when a request arrives.
const express = require('express');
const MAKECARDS = require('../makecards');
const { words: countWords } = require('../edits');
const { editShare } = require('../edits');
const { festiveLine } = require('../festive');
const { upcoming: festiveUpcoming } = require('../festive');
const fs = require('fs');
const { nextSteps } = require('../nextsteps');
const { parsePlanTasks, postApps } = require('../plans');
const path = require('path');
const { wordEdits } = require('../edits');
const { writeSafe } = require('../safe-write');

module.exports = function postsRoutes(d) {
  const router = express.Router();

  router.get('/skills', (req, res) => {
    const skills = Object.entries(d.SKILL_INDEX).map(([skillName, { path: skillPath, domain }]) => {
      const content = fs.readFileSync(skillPath, 'utf8');
      const { description, summary, example, whenToUse, tier, buildsOn, replaces, ladder } = d.parseSkillMd(content);
      return { skillName, domain, stage: domain, description, summary, example, whenToUse, tier, buildsOn, replaces, ladder, makes: MAKECARDS.typesFor(skillName) };
    });
    res.json(skills);
  });

  router.get('/history', async (req, res) => {
    await d.syncScheduled();
    let files;
    try {
      files = fs.readdirSync(d.OUTPUT_DIR);
    } catch (err) {
      return res.json([]);
    }
    const memoryBriefs = d.briefsFromMemory();
    const sends = d.sendsByDraft();
    // Which post (weekly-plan task) each draft belongs to, per business.
    const postMaps = {};
    const postOf = (client, filename) => {
      const key = client || '';
      if (!(key in postMaps)) postMaps[key] = d.isKnownBusiness(key) ? d.PLANS.postsByDraft(key) : {};
      return postMaps[key][filename] || null;
    };

    const entries = files
      .map((filename) => {
        const match = filename.match(d.HISTORY_FILENAME_RE);
        if (!match) return null;
        const [, filenameClient, filenameSkill, filenameTimestamp] = match;
        let content = '';
        try {
          content = fs.readFileSync(path.join(d.OUTPUT_DIR, filename), 'utf8');
        } catch (err) {
          return null;
        }
        const parsed = d.parseOutputFile(content);
        return {
          filename,
          skillName: parsed.skill || filenameSkill,
          client: parsed.hasFrontmatter ? parsed.client : (filenameClient || null),
          status: parsed.status,
          stage: d.draftStage(parsed.status, sends[filename]),
          readyAt: parsed.readyAt,
          editShare: parsed.readyAt && parsed.draftWords ? editShare(parsed.editWords, parsed.draftWords) : null,
          rewrites: parsed.rewrites,
          sends: sends[filename] || null,
          timestamp: parsed.timestamp || Number(filenameTimestamp),
          // Enough to fill two lines of a wide card; code fences dropped.
          preview: d.shownBody(parsed.body).replace(/```[a-z]*/gi, '').slice(0, 400).trim(),
          title: d.draftTitle(parsed.body, parsed.brief || memoryBriefs[filename]),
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
  router.post('/history/:filename/star', (req, res) => {
    const { filename } = req.params;
    const starred = Boolean(req.body && req.body.starred);
    if (!d.draftPath(filename)) return res.status(400).json({ error: 'Invalid filename.' });
    if (!fs.existsSync(d.draftPath(filename))) return res.status(404).json({ error: 'Output file not found.' });
    d.updateDraftFile(filename, { starred: starred ? 'true' : null });
    res.json({ ok: true, starred });
  });

  // Move a draft back to "draft" (e.g. marked ready by mistake). Mark ready
  // goes through /finalize, so any edits are learned.
  router.post('/history/:filename/status', (req, res) => {
    const { filename } = req.params;
    const status = req.body && req.body.status;
    if (!d.draftPath(filename)) return res.status(400).json({ error: 'Invalid filename.' });
    if (status !== 'draft') return res.status(400).json({ error: 'Use Mark ready to mark a draft ready.' });
    if (!fs.existsSync(d.draftPath(filename))) return res.status(404).json({ error: 'Output file not found.' });
    d.updateDraftFile(filename, { status: 'draft', readyAt: null });
    res.json({ ok: true, status });
  });

  router.get('/history/:filename', (req, res) => {
    const { filename } = req.params;
    if (!d.HISTORY_FILENAME_RE.test(filename)) {
      return res.status(400).json({ error: 'Invalid filename.' });
    }

    const resolvedPath = path.join(d.OUTPUT_DIR, filename);
    if (path.dirname(resolvedPath) !== d.OUTPUT_DIR) {
      return res.status(400).json({ error: 'Invalid filename.' });
    }

    try {
      const content = fs.readFileSync(resolvedPath, 'utf8');
      const parsed = d.parseOutputFile(content);
      const skill = parsed.skill || (filename.match(d.HISTORY_FILENAME_RE) || [])[2];
      res.json({ content: d.unwrapFence(d.shownBody(parsed.body)), brief: parsed.brief || "", status: parsed.status, skill: parsed.skill, client: parsed.client, apps: parsed.apps, files: parsed.files, make: MAKECARDS.decodeCards(parsed.make, skill) });
    } catch (err) {
      res.status(404).json({ error: 'Output file not found.' });
    }
  });

  // Files added with + in a change box (files.js ids), for that business only.
  const attachedFor = (clientName, ids) => {
    if (!Array.isArray(ids) || !ids.length) return '';
    const b = d.mediaBusiness(clientName);
    if (b === null) return '';
    const { block } = d.FILES.forRun(b, ids);
    return block ? `${block}\n` : '';
  };
  router.post('/history/:filename/revise', (req, res) => {
    const { filename } = req.params;
    const { notes, currentText, clientName } = req.body || {};

    if (!d.HISTORY_FILENAME_RE.test(filename)) {
      return res.status(400).json({ error: 'Invalid filename.' });
    }
    if (typeof notes !== 'string' || notes.trim().length === 0) {
      return res.status(400).json({ error: 'Describe what you want changed first.' });
    }

    const resolvedPath = path.join(d.OUTPUT_DIR, filename);
    if (path.dirname(resolvedPath) !== d.OUTPUT_DIR) {
      return res.status(400).json({ error: 'Invalid filename.' });
    }

    let originalBody;
    try {
      originalBody = d.parseOutputFile(fs.readFileSync(resolvedPath, 'utf8')).body;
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
      // A screenshot or file added with + beside the words (21 Dec 2026).
      attachedFor(clientName, req.body && req.body.files),
      `Rewrite the draft with these changes applied. Keep the same overall`,
      `format and platform/structure as the original unless the requested`,
      `changes say otherwise. Do not invent statistics, results, prices, or`,
      `testimonials that were not in the original draft or in the founder's`,
      `instructions above. Output ONLY the revised draft text — no preamble,`,
      `no commentary, no explanation of what changed.`,
    ].join('\n');

    d.runClaude(prompt, (err, stdout, stderr) => {
      if (err) {
        d.logLine('errors.log', `[${new Date().toISOString()}] [revise:${filename}] ${stderr || err.message}`);
        return res.status(500).json({ error: 'Could not generate a revision. Please try again.' });
      }
      // Counted for the edits-per-draft measure: how many times the owner
      // asked for changes before the draft was ready.
      try {
        const before = d.parseOutputFile(fs.readFileSync(d.draftPath(filename), 'utf8'));
        d.updateDraftFile(filename, { rewrites: (before.rewrites || 0) + 1 });
      } catch (e) { /* the count is optional */ }
      res.json({ revised: stdout });
    });
  });

  router.post('/history/:filename/finalize', (req, res) => {
    // Mark ready: the draft's status becomes "ready". If the owner changed the
    // text (by hand or by asking for changes), the final text replaces the
    // draft and the original plus the final go into MEMORY.md as a correction,
    // so future drafts apply the same preference. Unchanged drafts write no
    // memory entry.
    const { filename } = req.params;
    const { notes } = req.body || {};
    let { finalText } = req.body || {};

    if (!d.HISTORY_FILENAME_RE.test(filename)) {
      return res.status(400).json({ error: 'Invalid filename.' });
    }
    if (finalText !== undefined && (typeof finalText !== 'string' || finalText.trim().length === 0)) {
      return res.status(400).json({ error: 'The final version is empty.' });
    }
    if (typeof finalText === 'string' && finalText.length > 40000) {
      return res.status(400).json({ error: 'The final version is too long.' });
    }

    const resolvedPath = path.join(d.OUTPUT_DIR, filename);
    if (path.dirname(resolvedPath) !== d.OUTPUT_DIR) {
      return res.status(400).json({ error: 'Invalid filename.' });
    }

    let originalContent;
    let parsedDraft;
    try {
      parsedDraft = d.parseOutputFile(fs.readFileSync(resolvedPath, 'utf8'));
      originalContent = parsedDraft.body;
    } catch (err) {
      return res.status(404).json({ error: 'Output file not found.' });
    }

    const match = filename.match(d.HISTORY_FILENAME_RE);
    const client = match[1];
    const skillName = match[2];
    const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ');

    let memoryPath = path.join(d.ROOT, 'MEMORY.md');
    if (client) {
      const clientContext = d.resolveClientContext(client);
      if (clientContext) memoryPath = clientContext.memoryPath;
    }

    const notesBlock = typeof notes === 'string' && notes.trim()
      ? `\nFounder asked for:\n${notes.trim()}\n`
      : '';

    // A browser text box turns \r\n into \n; that alone is not an edit.
    const same = (a, b) => a.replace(/\r\n/g, '\n').trim() === b.replace(/\r\n/g, '\n').trim();
    const changed = typeof finalText === 'string' && !same(finalText, originalContent);
    // Words that are not a post yet are never marked ready (22 Dec 2026: the
    // assistant's question "I need the platform for this caption…" was).
    const words = changed ? finalText : originalContent;
    if (/\[NEED:/i.test(words)) return res.status(409).json({ error: 'Fill in the [NEED: …] gaps first: write in what is missing, or take that part out.' });
    if (/\b(I need (one more detail|the platform|a few|more details?|to know)|before I can write|please send:|could you (send|tell me|share))/i.test(words.slice(0, 400))) {
      return res.status(409).json({ error: 'These words are the assistant asking for details, not a post. Answer it in What should change?, or write the words yourself.' });
    }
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
    d.updateDraftFile(filename, { status: 'ready', readyAt: Date.now(), readyBy: d.oneLine(d.memberName(req), 60) || null, draftWords, editWords }, changed ? `${finalText.trim()}\n` : undefined);

    res.json({ ok: true, status: 'ready', learned: changed });
  });
  async function readMetaInsights(business) {
    return { items: d.metaInsightsCached(business), note: '' };
  }

  // What happened to last week's posts, for the next plan: which went out
  // (ticked as posted, or sent) and which didn't. '' when there was no plan.
  function lastWeekLine(business) {
    const last = d.PLANS.previous(business);
    if (!last) return '';
    const sends = d.sendsByDraft();
    const posted = [];
    const notPosted = [];
    for (const t of last.plan.tasks) {
      const words = d.readDraft(t.draft);
      const stage = t.done ? 'done' : (words ? d.draftStage(words.status, sends[t.draft]) : 'todo');
      (['done', 'sent'].includes(stage) ? posted : notPosted).push(`${t.platform ? `${t.platform}: ` : ''}${t.topic}`);
    }
    return d.oneLine(`Last week (${last.label}), posted: ${posted.join('; ') || 'nothing'}. Planned but not posted: ${notPosted.join('; ') || 'none'}.`, 700);
  }

  // A short MEMORY.md line when the owner ticks a post as posted, so later
  // drafts know what has already gone out.
  function rememberPosted(business, task) {
    const ctx = business ? d.resolveClientContext(business) : null;
    const memoryPath = ctx ? ctx.memoryPath : path.join(d.ROOT, 'MEMORY.md');
    const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const where = task.platform ? ` on ${d.oneLine(task.platform, 60)}` : '';
    fs.appendFileSync(memoryPath, `\n## ${timestamp} — post (posted)\nOwner ticked as posted${where}: ${d.oneLine(task.topic, 200)}.\n${task.draft ? `Output: memory/obsidian-vault/output/${task.draft}\n` : ''}`);
  }

  // The business's latest Performance Mining draft from the last 35 days, so
  // the plan builds on real results when there are some.
  function latestPerformanceDraft(business) {
    const prefix = business ? `${business}__performance-mining-` : 'performance-mining-';
    const cutoff = Date.now() - 35 * 24 * 3600 * 1000;
    let best = null;
    for (const f of fs.readdirSync(d.OUTPUT_DIR)) {
      const m = f.match(d.HISTORY_FILENAME_RE);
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
  router.get('/calendar', async (req, res) => {
    await d.syncScheduled();
    const business = d.planBusiness(req.query.client);
    if (business === null) return res.status(400).json({ error: 'Unknown business.' });
    const from = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.from || '')) ? new Date(`${req.query.from}T00:00:00`) : new Date();
    const days = Math.min(Math.max(Number(req.query.days) || 42, 1), 120);
    const sends = d.sendsByDraft();
    const actions = d.ACTIONS.list(business);
    let items = [];
    try { items = d.MEDIA.list(business); } catch (err) { /* no media yet */ }
    const byId = d.allPostResults(business, actions);
    const posts = d.PLANS.allTasks(business).map((t) => {
      const v = d.postView(business, t, sends, actions, items, byId);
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
    res.json({ posts, festive, posting: d.SCHEDULER.status(business) });
  });

  router.get('/plan', async (req, res) => {
    await d.syncScheduled();
    const business = d.planBusiness(req.query.client);
    if (business === null) return res.status(400).json({ error: 'Unknown business.' });
    res.json(d.planView(business));
  });

  // One post as its card, from any week: the Calendar opens it over itself.
  router.get('/plan/tasks/:id', async (req, res) => {
    await d.syncScheduled();
    const business = d.planBusiness(req.query.client);
    if (business === null) return res.status(400).json({ error: 'Unknown business.' });
    const t = d.PLANS.allTasks(business).find((x) => x.id === req.params.id);
    if (!t) return res.status(404).json({ error: 'That post is not there any more.' });
    const actions = d.ACTIONS.list(business);
    let items = [];
    try { items = d.MEDIA.list(business); } catch (err) { /* no media yet */ }
    res.json({ task: d.postView(business, t, d.sendsByDraft(), actions, items, d.allPostResults(business, actions)) });
  });

  // Plan this week: one Content Strategy & Bets run for this week only. Its
  // draft is saved like any other; the planned items become tasks.
  router.post('/plan', async (req, res) => {
    const { clientName, notes } = req.body || {};
    const business = d.planBusiness(clientName);
    if (business === null) return res.status(400).json({ error: 'Unknown business.' });
    const posts = Number(req.body && req.body.posts);
    if (!Number.isInteger(posts) || posts < 1 || posts > 14) return res.status(400).json({ error: 'Say how many posts you want this week (1 to 14).' });
    const note = typeof notes === 'string' ? d.oneLine(notes, 500) : '';
    const { label, upcoming } = d.PLANS.current(business);
    const which = upcoming ? 'next week' : 'this week';
    const performance = latestPerformanceDraft(business);
    let learn = null;
    try { learn = d.learnView(business); d.RUNS.step('Counted how your past posts did'); } catch (err) { /* plan without facts */ }
    d.RUNS.step('Checked the dates ahead');
    const brief = [
      `Plan ${which} only: ${label}.`,
      `Posts ${which}: exactly ${posts} post${posts === 1 ? '' : 's'}, so plan exactly ${posts} item${posts === 1 ? '' : 's'}.`,
      'Never plan a post for WhatsApp, Shopee or Lazada: Marketing OS does not post there. To reach a group of customers directly, use Email newsletter.',
      `Give a single week ("Week 1 (${label})") in the week-by-week plan.`,
      note ? `Happening ${which}: ${note}` : '',
      lastWeekLine(business),
      festiveLine(new Date()),
      d.IDEAS.forPlan(business, d.ideasCtx(business)),
      performance ? 'My latest Performance Mining draft is attached: build on what it found.' : '',
    ].filter(Boolean).join(' ') + (learn && learn.block ? `

  ${learn.block}` : '');
    d.runSkill({
      skillName: 'content-strategy-and-bets',
      doing: 'Planning your posts',
      brief,
      clientName: business,
      referenceFile: performance,
      referenceNote: performance ? 'attached automatically: the latest Performance Mining draft for this business' : undefined,
      adsBlock: await d.ADS.promptBlock(business),
    }, (err, result) => {
      if (err) return res.status(err.status || 500).json({ error: err.error });
      const { tasks, review } = parsePlanTasks(result.output, d.isValidSkillName);
      if (tasks.length) d.PLANS.savePlan(business, { tasks: tasks.map((t) => ({ ...t, by: d.memberName(req) })), review, planDraft: result.filename, posts, notes: note });
      res.json({ ...d.planView(business), found: tasks.length, output: result.output, filename: result.filename, usedPerformance: performance || null });
    });
  });

  // Festive and sales days of the next 8 weeks, for the New post date chips.
  router.get('/festive', (req, res) => res.json({ dates: festiveUpcoming(new Date(), 56) }));

  router.post('/plan/tasks', (req, res) => {
    const { clientName, skill, topic, platform, campaign, brief, video } = req.body || {};
    const business = d.planBusiness(clientName);
    if (business === null) return res.status(400).json({ error: 'Unknown business.' });
    if (!d.isValidSkillName(skill)) return res.status(400).json({ error: 'Pick a skill for this task.' });
    if (typeof topic !== 'string' || !topic.trim()) return res.status(400).json({ error: 'Say what the task is about.' });
    const out = d.PLANS.addTask(business, { by: d.memberName(req), skill, video: video === true, topic: d.oneLine(topic, 200), platform: d.oneLine(platform, 60), campaign: d.oneLine(campaign, 60), brief: typeof brief === 'string' ? brief.slice(0, 1500) : '' });
    if (out.error) return res.status(400).json(out);
    // newId: the post just made. The list also holds other weeks' posts, so
    // its last one is not always the new one.
    res.json({ ...d.planView(business), newId: out.newId });
  });

  router.patch('/plan/tasks/:id', (req, res) => {
    const business = d.planBusiness(req.body && req.body.clientName);
    if (business === null) return res.status(400).json({ error: 'Unknown business.' });
    const { done, media, campaign, postAt, link } = req.body;
    // A photo or video added to a post must be one of this business's own.
    if (media && !d.MEDIA.list(business).some((i) => i.id === media && i.file)) return res.status(400).json({ error: 'That photo or video is not in this business\'s Photos & videos.' });
    const before = d.PLANS.allTasks(business).find((t) => t.id === req.params.id);
    const out = d.PLANS.updateTask(business, req.params.id, {
      done: done === undefined ? undefined : Boolean(done),
      media: media === undefined ? undefined : String(media || ''),
      campaign: typeof campaign === 'string' ? d.oneLine(campaign, 60) : undefined,
      postAt: typeof postAt === 'string' ? postAt : undefined,
      link: typeof link === 'string' ? link.trim() : undefined,
    });
    if (out.error) return res.status(400).json(out);
    // Ticked as posted just now (not already ticked): note it in memory.
    if (done === true && before && !before.done) {
      try { rememberPosted(business, before); } catch (err) { /* memory note is optional */ }
    }
    res.json(d.planView(business));
  });

  // A test post: a copy of this post with one thing changed (a video whose
  // hook is different), so the two can be compared on Insights.
  router.post('/plan/tasks/:id/test', (req, res) => {
    if (!d.fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
    const business = d.planBusiness(req.body && req.body.clientName);
    if (business === null) return res.status(400).json({ error: 'Unknown business.' });
    const { media, changed } = req.body;
    if (!['hook', 'hook-c', 'show', 'ask'].includes(changed)) return res.status(400).json({ error: 'Say what the test changes.' });
    const item = d.MEDIA.list(business).find((i) => i.id === media && i.file);
    if (!item) return res.status(400).json({ error: 'That photo or video is not in this business\'s Photos & videos.' });
    if (item.check !== 'ok' && item.check !== 'real') return res.status(400).json({ error: 'Check that video first: tick "The product looks the same as my real one".' });
    const out = d.PLANS.addTestTask(business, req.params.id, { media, changed });
    if (out.error) return res.status(400).json(out);
    res.json({ ...d.planView(business), testId: out.testId });
  });

  // Past posts (15 Dec 2026, the owner's choice; it replaced All drafts): only
  // posts that went out, newest first, each with its picture, app, day, words
  // and numbers. Numbers come from Meta or what a person typed; none is made up.
  router.get('/past-posts', async (req, res) => {
    await d.syncScheduled();
    const business = d.planBusiness(req.query.client);
    if (business === null) return res.status(400).json({ error: 'Unknown business.' });
    const sends = d.sendsByDraft();
    const actions = d.ACTIONS.list(business);
    let items = [];
    try { items = d.MEDIA.list(business); } catch (err) { /* no media yet */ }
    const byId = d.allPostResults(business, actions);
    const posts = d.PLANS.allTasks(business).map((t) => {
      const v = d.postView(business, t, sends, actions, items, byId);
      const r = byId.get(t.id) || {};
      if (!(r.posted || v.stage === 'sent' || v.stage === 'done')) return null;
      const words = v.post.words.draft ? d.readDraft(v.post.words.draft) : null;
      const media = v.post.picture.media;
      const out = v.post.when.out;
      return {
        id: t.id, topic: t.topic, platform: t.platform || '', campaign: t.campaign || '', video: Boolean(t.video),
        at: r.postedAt || t.doneAt || (out && out.scheduledAt) || t.postAt || '',
        words: words ? d.postText(words.body).replace(/^\s*(Platform|Language)\s*:.*$/gim, '').trim().slice(0, 2000) : '',
        picture: media ? { id: media.id, url: media.url, kind: media.kind } : null,
        link: (r.results && r.results.link) || t.link || (out && out.links && out.links[0]) || '',
        results: r.results || null, here: Boolean(r.postedHere),
      };
    }).filter(Boolean).sort((a, b) => String(b.at).localeCompare(String(a.at)));
    res.json({ posts });
  });

  // Use again: a new post with a copy of a past post's words (waiting at Words
  // for Use this) and the same photo or video.
  router.post('/plan/tasks/:id/again', (req, res) => {
    if (!d.fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
    const business = d.planBusiness(req.body && req.body.clientName);
    if (business === null) return res.status(400).json({ error: 'Unknown business.' });
    const src = d.PLANS.allTasks(business).find((t) => t.id === req.params.id);
    if (!src) return res.status(404).json({ error: 'That post is not there any more.' });
    if (src.platform && !postApps(src.platform)) return res.status(400).json({ error: 'Marketing OS no longer makes posts for this app.' });
    let items = [];
    try { items = d.MEDIA.list(business); } catch (err) { /* no media yet */ }
    const media = d.postMedia(src, items);
    const words = src.draft ? d.readDraft(src.draft) : null;
    let draft = '';
    if (words) {
      const ts = Date.now();
      const skill = words.skill || src.skill;
      draft = `${business ? `${business}__` : ''}${skill}-${ts}.md`;
      if (!d.draftPath(draft)) return res.status(400).json({ error: 'That post\'s words could not be copied.' });
      writeSafe(d.draftPath(draft), d.buildOutputFrontmatter({ status: 'draft', skill, client: business || null, timestamp: ts, brief: d.oneLine(`Used again from the post "${src.topic}"`, 300) }) + words.body);
    }
    const out = d.PLANS.addCopyTask(business, src, { draft, media: media && media.usable ? media.id : '', by: d.memberName(req) });
    if (out.error) return res.status(400).json(out);
    res.json({ ...d.planView(business), newId: out.newId });
  });

  // Write it myself (22 Dec 2026, the owner's choice): the person's own typed
  // words become the post's words, with no AI run. Saved as a draft like any
  // other, so Use this, the brand check and Post work the same.
  router.post('/plan/tasks/:id/own-words', (req, res) => {
    if (!d.fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
    const business = d.planBusiness(req.body && req.body.clientName);
    if (business === null) return res.status(400).json({ error: 'Unknown business.' });
    const text = String((req.body && req.body.text) || '').replace(/\r\n/g, '\n').trim();
    if (!text) return res.status(400).json({ error: 'Type the words first.' });
    if (text.length > 20000) return res.status(400).json({ error: 'That is too long for one post.' });
    const task = d.PLANS.allTasks(business).find((t) => t.id === req.params.id);
    if (!task) return res.status(404).json({ error: 'That post is not there any more.' });
    if (task.done) return res.status(400).json({ error: 'This post is already out.' });
    const ts = Date.now();
    const skill = task.skill;
    const draft = `${business ? `${business}__` : ''}${skill}-${ts}.md`;
    if (!d.draftPath(draft)) return res.status(400).json({ error: 'The words could not be saved.' });
    writeSafe(d.draftPath(draft), d.buildOutputFrontmatter({ status: 'draft', skill, client: business || null, timestamp: ts, brief: d.oneLine(`Written by ${d.memberName(req) || 'hand'}`, 300) }) + text + '\n');
    d.PLANS.linkDraft(business, task.id, draft, skill);
    res.json({ draft });
  });

  // The day a campaign is for ('' goes back to its last post's day).
  router.post('/plan/campaign-date', (req, res) => {
    if (!d.fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
    const { clientName, campaign, date } = req.body || {};
    const business = d.planBusiness(clientName);
    if (business === null) return res.status(400).json({ error: 'Unknown business.' });
    const out = d.PLANS.setCampaignDate(business, d.oneLine(campaign, 60), typeof date === 'string' ? date : '');
    if (out.error) return res.status(400).json(out);
    res.json(d.planView(business));
  });

  // Results the owner typed for a post they posted themselves, or null to clear.
  router.post('/plan/tasks/:id/results', (req, res) => {
    if (!d.fromDashboard(req)) return res.status(403).json({ error: 'Only the dashboard can do this.' });
    const business = d.planBusiness(req.body && req.body.clientName);
    if (business === null) return res.status(400).json({ error: 'Unknown business.' });
    const out = d.PLANS.setResults(business, req.params.id, req.body.results || null, d.memberName(req));
    if (out.error) return res.status(400).json(out);
    res.json(d.planView(business));
  });

  router.get('/results/campaigns', d.mediaRoute(async (b, body, req) => {
    const meta = await readMetaInsights(b);
    const st = d.SCHEDULER.status(b);
    const v = d.campaignsView(b, req.query, meta.items, Boolean(st.enabled && st.allowed));
    return { ...v, ...(v.error ? {} : nextSteps('campaigns', v)), note: meta.note };
  }, { write: false }));

  // "Get the latest numbers from Meta": reads them (read-only, on the
  // owner's click), then shows the new totals.
  router.post('/results/refresh', d.mediaRoute(async (b, body) => {
    const st = d.SCHEDULER.status(b);
    if (!st.enabled) return { error: 'Numbers from Meta need this business\'s Facebook Page connected. You can still type the numbers on each post.' };
    let meta;
    try {
      meta = await d.fetchMetaInsights(b);
    } catch (err) {
      d.logLine('errors.log', `[${new Date().toISOString()}] [results refresh] ${err.message}`);
      return { error: 'Meta did not give the numbers just now. Try again later.' };
    }
    const v = d.campaignsView(b, body, meta.items, true);
    return { ...v, ...(v.error ? {} : nextSteps('campaigns', v)), note: meta.note };
  }));


  router.delete('/plan/tasks/:id', (req, res) => {
    const business = d.planBusiness(req.query.client);
    if (business === null) return res.status(400).json({ error: 'Unknown business.' });
    const out = d.PLANS.removeTask(business, req.params.id);
    if (out.error) return res.status(400).json(out);
    res.json(d.planView(business));
  });

  return router;
};
