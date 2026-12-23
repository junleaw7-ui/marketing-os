// Set up a business, its brand profile, and reading the business's files and website: routes moved out of server.js on 20 Dec 2026, one file per
// area (an express.Router mounted where they were, so their order is the same).
// Shared state comes in `d`, read when a request arrives.
const express = require('express');
const BIZREAD = require('../business-read');
const LOGO = require('../logo');
const LIBIMPORT = require('../library-import');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

module.exports = function onboardingRoutes(d) {
  const router = express.Router();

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
    const plain = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
    // A name written in Chinese, Tamil or Jawi has no a-z to make a folder
    // name from (23 Dec 2026: such a business was refused at the last step).
    // It gets a short code of its own; the page still shows the real name.
    if (!plain && /[\p{L}\p{N}]/u.test(name)) return `business-${crypto.createHash('sha256').update(name.trim().normalize('NFKC')).digest('hex').slice(0, 8)}`;
    return plain;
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

  router.post('/onboard/draft', (req, res) => {
    const startedAt = Date.now();
    const { answers, error } = cleanOnboardAnswers(req.body && req.body.answers);
    if (error) return res.status(400).json({ error });
    // Screenshots or photos of posts the owner liked or disliked (step 4).
    const attached = d.ONBOARD_FILES.forRun(d.ONBOARD_UPLOADS, req.body && req.body.files);

    const skillMd = d.skillForPrompt(d.SKILL_INDEX['brand-voice-and-taste'].path);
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

    d.runClaude(prompt, (err, stdout, stderr) => {
      d.logLine('timing.log', `${new Date().toISOString()} onboard-draft ${Date.now() - startedAt}ms`);
      if (err) {
        d.logLine('invocations.log', `${new Date().toISOString()} onboard-draft FAIL`);
        d.logLine('errors.log', `[${new Date().toISOString()}] [onboard-draft] code=${err.code} killed=${err.killed} signal=${err.signal}\n${err.message}\nstdout: ${(stdout || '').slice(0, 500)}\nstderr: ${stderr}`);
        return res.status(500).json({ error: 'Could not draft your brand profile. Please try again.' });
      }
      d.logLine('invocations.log', `${new Date().toISOString()} onboard-draft SUCCESS`);
      const drafted = extractBrandMd(stdout);
      // Ticked facts go in as the owner saw them, not as the model retold them.
      const brandMd = drafted && answers.readFacts
        ? BIZREAD.addFactsToBrand(drafted, answers.readFacts.split('\n').map((l) => l.replace(/^-\s*/, '')))
        : drafted;
      if (!brandMd) {
        d.logLine('errors.log', `[${new Date().toISOString()}] [onboard-draft] output missing BRAND.md markers\nstdout: ${stdout.slice(0, 500)}`);
        return res.status(500).json({ error: 'The draft came back in an unexpected format. Please try again.' });
      }
      const notes = stdout.slice(stdout.indexOf('--- END BRAND.md ---') + '--- END BRAND.md ---'.length).replace(/```/g, '').trim();
      res.json({ brandMd, notes, suggestedId: slugifyBusinessName(answers.businessName) });
    });
  });

  const MAX_BRAND_MD = 20000;

  router.get('/profile', (req, res) => {
    const paths = d.resolveProfilePaths(req.query.client || '');
    if (!paths) return res.status(400).json({ error: 'Unknown business.' });
    res.json({ label: paths.label, brandMd: fs.readFileSync(paths.brandMdPath, 'utf8') });
  });

  // A save goes live at once and is kept as a new version (brand-versions.js),
  // so an earlier one can be read back.
  router.put('/profile', (req, res) => {
    const { clientName, brandMd } = req.body || {};
    const paths = d.resolveProfilePaths(clientName || '');
    if (!paths) return res.status(400).json({ error: 'Unknown business.' });
    const text = typeof brandMd === 'string' ? brandMd.trim() : '';
    if (!text) return res.status(400).json({ error: 'Brand profile is empty.' });
    if (text.length > MAX_BRAND_MD) return res.status(400).json({ error: 'Brand profile is too long.' });
    const out = d.BRAND_VERSIONS.propose(clientName || '', { text, by: d.who(req) });
    if (out.error) return res.status(400).json(out);

    const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    fs.appendFileSync(paths.memoryPath, `\n## ${timestamp} — brand-profile (edit)\nOwner updated BRAND.md via Edit my profile (version ${out.version.version}). Previous version kept as BRAND.previous.md.\n`);
    d.logLine('invocations.log', `${new Date().toISOString()} profile-save ${clientName || 'root'} SUCCESS`);
    res.json({ ok: true, version: out.version.version });
  });

  // Every saved version, newest first, for Brand profile → Versions.
  router.get('/profile/versions', (req, res) => {
    const business = typeof req.query.client === 'string' ? req.query.client : '';
    if (!d.resolveProfilePaths(business)) return res.status(400).json({ error: 'Unknown business.' });
    res.json({ versions: d.BRAND_VERSIONS.list(business) });
  });

  router.post('/profile/refine', (req, res) => {
    const startedAt = Date.now();
    const { clientName, brandMd, likedExample, dislikedExample, notes } = req.body || {};
    const paths = d.resolveProfilePaths(clientName || '');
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

    const skillMd = d.skillForPrompt(d.SKILL_INDEX['brand-voice-and-taste'].path);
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

    d.runClaude(prompt, (err, stdout, stderr) => {
      d.logLine('timing.log', `${new Date().toISOString()} profile-refine ${Date.now() - startedAt}ms`);
      if (err) {
        d.logLine('invocations.log', `${new Date().toISOString()} profile-refine FAIL`);
        d.logLine('errors.log', `[${new Date().toISOString()}] [profile-refine] code=${err.code} killed=${err.killed} signal=${err.signal}\n${err.message}\nstdout: ${(stdout || '').slice(0, 500)}\nstderr: ${stderr}`);
        return res.status(500).json({ error: 'Could not suggest changes. Please try again.' });
      }
      const refined = extractBrandMd(stdout);
      if (!refined) {
        d.logLine('errors.log', `[${new Date().toISOString()}] [profile-refine] output missing BRAND.md markers\nstdout: ${stdout.slice(0, 500)}`);
        return res.status(500).json({ error: 'The suggestion came back in an unexpected format. Please try again.' });
      }
      d.logLine('invocations.log', `${new Date().toISOString()} profile-refine SUCCESS`);
      const summary = stdout.slice(stdout.indexOf('--- END BRAND.md ---') + '--- END BRAND.md ---'.length).replace(/```/g, '').trim();
      res.json({ brandMd: refined, summary });
    });
  });

  router.post('/clients', async (req, res) => {
    const { answers, error } = cleanOnboardAnswers(req.body && req.body.answers);
    if (error) return res.status(400).json({ error });
    const brandMd = typeof req.body.brandMd === 'string' ? req.body.brandMd.trim() : '';
    if (!brandMd) return res.status(400).json({ error: 'Brand profile is empty.' });
    if (brandMd.length > 20000) return res.status(400).json({ error: 'Brand profile is too long.' });

    const clientName = slugifyBusinessName(answers.businessName);
    if (!clientName || !d.CLIENT_NAME_RE.test(clientName)) {
      return res.status(400).json({ error: 'Business name needs at least one letter or number.' });
    }
    const clientDir = path.join(d.CLIENTS_DIR, clientName);
    if (path.dirname(clientDir) !== d.CLIENTS_DIR) return res.status(400).json({ error: 'Invalid business name.' });
    if (fs.existsSync(clientDir)) {
      return res.status(409).json({ error: 'A business with this name already exists. Pick it from the business menu, or use a different name.' });
    }

    fs.mkdirSync(clientDir, { recursive: true });
    fs.writeFileSync(path.join(clientDir, 'CLAUDE.md'), buildClientClaudeMd(answers));
    fs.writeFileSync(path.join(clientDir, 'BRAND.md'), brandMd + '\n');
    d.writeBusinessType(clientName, req.body.businessType);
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
    d.LIBRARY.save(clientName, {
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
    const { items, photos } = await d.shopItemsWithPhotos(clientName, raw)
      .catch(() => d.shopItemsWithPhotos(clientName, raw.map((i) => (i ? { ...i, imageUrl: '' } : i))));
    if (items.length) d.LIBRARY.addMany(clientName, 'products', items, { overwrite: true });
    if (site) {
      const page = await LIBIMPORT.fetchPage(site).catch(() => null);
      if (page) await logoFromSite(clientName, LOGO.findLogos(page.html, page.url));
    }
    d.logLine('invocations.log', `${new Date().toISOString()} onboard-create ${clientName} SUCCESS items=${items.length} photos=${photos}`);
    res.json({ clientName });
  });

  /* ---------- Tell us about your business (business-read.js) ---------- */
  // Set up my business and the Brand profile page: photos, screenshots, a PDF
  // or price list, and/or the website. Returns form answers (set up), facts
  // for the brand profile and items for the Shop. Nothing is saved here.
  // The logo on the business's website becomes its profile picture and the
  // last screen of its videos (23 Dec 2026). No logo found: nothing changes.
  async function logoFromSite(b, found) {
    try { return await LOGO.saveLogo(d.MEDIA.dirFor(b), found, { fetchImage: (u) => LIBIMPORT.fetchImage(u) }); } catch (err) {
      d.logLine('errors.log', `[${new Date().toISOString()}] [logo] ${b || 'root'}: ${err.message}`);
      return false;
    }
  }
  const ABOUT_READING = new Set();
  async function readAboutBusiness({ mode, key, label, store, scope, ids, url, categories, business = null }) {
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
        const out = await d.askClaude(BIZREAD.readPrompt({ mode, businessName: label, fileBlock: attached.block, pages, categories }), `about-read-${mode}`, key, { timeoutMs: d.READ_TIMEOUT_MS });
        found = BIZREAD.parseRead(out, { pages, picturesToo: Boolean(attached.block), mode });
      }
      if (mode === 'setup' && pages.length && !found.fields.website) found.fields.website = pages[0].url;
      const items = BIZREAD.mergeItems(sheetItems, found.items);
      const logo = business !== null && pages.length ? await logoFromSite(business, pages[0].brand) : false;
      d.logLine('invocations.log', `${new Date().toISOString()} about-read ${mode} ${key || 'root'} files=${wanted.length} pages=${pages.length} fields=${Object.keys(found.fields).length} facts=${found.facts.length} items=${items.length} dropped=${found.dropped}`);
      return { fields: found.fields, facts: found.facts, items, dropped: found.dropped, pages: pages.map((p) => p.url), logo };
    } finally {
      ABOUT_READING.delete(key);
    }
  }
  router.post('/onboard/read', d.onboardFileRoute((body) => readAboutBusiness({
    mode: 'setup', key: 'onboarding', label: '', store: d.ONBOARD_FILES, scope: d.ONBOARD_UPLOADS, ids: body.files, url: body.url, categories: [],
  })));
  router.post('/profile/read', d.mediaRoute((b, body) => {
    const lib = d.LIBRARY.get(b);
    const have = new Set(lib.products.map((p) => p.name.toLowerCase()));
    return readAboutBusiness({
      mode: 'profile', business: b, key: `profile:${b}`, label: (d.resolveProfilePaths(b) || {}).label, store: d.FILES, scope: b, ids: body.files, url: body.url,
      categories: [...new Set(lib.products.map((p) => p.category).filter(Boolean))],
    }).then((r) => (r.error ? r : { ...r, items: r.items.map((i) => ({ ...i, inShop: have.has(i.name.toLowerCase()) })) }));
  }));
  // Make photo: a photo attached to the brief becomes a product photo in
  // Photos & videos (same 7 MB and JPG/PNG/WebP checks as an upload).
  router.post('/media/from-file', d.mediaRoute((b, body) => {
    const img = d.FILES.image(b, body.fileId);
    if (!img) return { error: 'That attached photo is no longer here.' };
    return d.MEDIA.addUpload(b, { name: img.name.replace(/\.[a-z0-9]+$/i, ''), base64: img.buf.toString('base64') });
  }));

  return router;
};
