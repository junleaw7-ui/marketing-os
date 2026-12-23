// This week's plan for one business: a short task list made from a
// Content Strategy & Bets run, shown on Home.
//
// Each task names the skill that drafts it. "Draft it" opens that skill with
// the task as the brief; the draft it produces is linked back to the task,
// so the task's stage follows the draft (draft → ready → waiting → sent).
// The owner can also tick a task done (posted it themselves), add one, or
// remove one.
//
// Each task is one post. Besides its words draft it can hold the picture
// brief (Image Generation / Video Production), the deeper check (Final
// Publish Approval), the time advice (Publishing), the photo or video
// attached from Photos & videos, and a campaign name that groups posts. Plans are kept per business and per week (Monday's date):
// memory/weekly-plans.json for the root profile (AP Hair), clients/<name>/weekly-plans.json
// for each business. They stay on this machine (.gitignore).
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('./safe-write');
const crypto = require('crypto');

// A plan written by the assistant holds at most 12 posts. A week itself holds
// more (23 Dec 2026): posts the owner starts were refused once a plan was full.
const MAX_TASKS = 12;
const MAX_WEEK = 60;
// Apps a post is not made for (23 Dec 2026, the owner's choice): Marketing OS
// can't post to Shopee or Lazada, and they are shops, not places to post.
// WhatsApp (24 Dec 2026): sending to a group needs its official API; replies
// stay in Messages. Sales reports, customers and ads still use them all.
const NOT_FOR_POSTS = /shopee|lazada|whatsapp/i;
// "Instagram, Shopee" -> "Instagram"; "Shopee" -> "" (the assistant then
// picks an app when it writes the words).
const postApps = (platform) => {
  const p = String(platform || '');
  if (!NOT_FOR_POSTS.test(p)) return p;
  return p.split(/\s*(?:,|\/|\+|&|\band\b)\s*/i).filter((x) => x && !NOT_FOR_POSTS.test(x)).join(', ');
};
const TASK_ID_RE = /^[a-f0-9]{8,16}$/;
const MEDIA_ID_RE = /^[a-f0-9]{12}$/;

// Which part of a post a skill's draft fills. The task's own skill writes
// the words; a few others fill their own step. Anything else run from the
// post (e.g. a carousel from the caption) stays a normal draft.
const PICTURE_SKILLS = new Set(['image-generation', 'thumbnail-and-cover-design', 'video-production']);
// A video post's words are its caption; a script written for it is kept
// apart and only feeds the video's Hook, Show and Ask lines (15 Dec 2026).
const SLOT_FOR = { 'final-publish-approval': 'checkDraft', publishing: 'whenDraft', 'script-writing': 'scriptDraft' };
function slotFor(task, skill) {
  if (!skill || skill === task.skill) return 'draft';
  if (PICTURE_SKILLS.has(skill)) return 'pictureDraft';
  if (SLOT_FOR[skill]) return SLOT_FOR[skill];
  return task.draft ? null : 'draft';
}
const cleanCampaign = (v) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, 60);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Monday 00:00 (server's local time) of the week `date` falls in.
function weekStart(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

// The week being planned: this week Monday to Friday, and from Saturday on
// the coming week, so weekend planning is for the days ahead.
function planningWeekStart(now = new Date()) {
  const shifted = new Date(now);
  shifted.setDate(shifted.getDate() + 2);
  return weekStart(shifted);
}

function isoDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// "Mon 23 Nov – Sun 29 Nov 2026": the days are written out so the plan
// never has to work out a weekday itself.
function weekLabel(start) {
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const f = (d) => `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return `${f(start)} – ${f(end)} ${end.getFullYear()}`;
}

// Planned items from a Content Strategy & Bets draft. Its format lists them
// as "- [platform] — [what it's about] — Skill: [skill name]" under
// "Week 1 (...)". Only the first week is taken, and only skills that exist.
function parsePlanTasks(output, isSkill) {
  const tasks = [];
  let week = 0;
  for (const raw of String(output || '').split('\n')) {
    const line = raw.replace(/[*_`]/g, '').trim();
    if (/^week\s+\d+/i.test(line)) { week += 1; continue; }
    if (week > 1) break;
    const m = line.match(/^[-•]\s*(.+?)\s*[—–-]?\s*Skill:\s*([a-z][a-z-]*)/i);
    if (!m) continue;
    const skill = m[2].toLowerCase();
    if (!isSkill(skill)) continue;
    const parts = m[1].replace(/\s*[—–-]\s*$/, '').split(/\s+[—–]\s+|\s+-\s+/).map((p) => p.trim()).filter(Boolean);
    const platform = parts.length > 1 ? parts[0] : '';
    const topic = (parts.length > 1 ? parts.slice(1).join(' — ') : parts[0] || '').slice(0, 200);
    if (!topic) continue;
    // "— Why: ..." after the skill: the fact from the business's own records
    // the item builds on. Kept only without digits, so the card never shows
    // a number the model wrote (the numbers are on the Posts page, counted
    // by the server).
    const why = ((line.match(/Why:\s*(.+)$/i) || [])[1] || '').trim();
    tasks.push({ platform: platform.slice(0, 60), topic, skill, why: /\d/.test(why) ? '' : why.slice(0, 200) });
    if (tasks.length >= MAX_TASKS) break;
  }
  // Bold markers ("**How to review:**") are dropped before matching.
  const review = (String(output || '').replace(/[*_`]/g, '').match(/^\s*How to review:\s*(.+)$/im) || [])[1] || '';
  return { tasks, review: review.trim().slice(0, 400) };
}

function createPlans({ root, clientsDir }) {
  const fileFor = (business) => (business
    ? path.join(clientsDir, business, 'weekly-plans.json')
    : path.join(root, 'memory', 'weekly-plans.json'));

  function readAll(business) {
    try { return JSON.parse(fs.readFileSync(fileFor(business), 'utf8')); } catch (err) { return {}; }
  }

  function writeAll(business, all) {
    const file = fileFor(business);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    writeSafe(file, JSON.stringify(all, null, 2) + '\n');
  }

  // A video post's Words step is its caption (15 Dec 2026, the owner's
  // choice): a task asked for with script-writing is written by
  // caption-writing and keeps `video` so it still gets the Video step.
  const VIDEO_RE = /reels|tiktok|youtube|shorts|video/i;
  const newTask = (t) => ({
    video: Boolean(t.video || /script-writing|video-production/.test(t.skill || '') || VIDEO_RE.test(String(t.platform || ''))),
    id: crypto.randomBytes(6).toString('hex'),
    platform: postApps(t.platform).slice(0, 60),
    topic: String(t.topic || '').slice(0, 200),
    // What the owner asked for on Home (the brief the Words step is written
    // from), and why the plan picked this post.
    brief: String(t.brief || '').slice(0, 1500),
    why: String(t.why || '').slice(0, 200),
    skill: t.skill === 'script-writing' ? 'caption-writing' : t.skill,
    draft: '',
    pictureDraft: '',
    checkDraft: '',
    whenDraft: '',
    media: '',
    campaign: cleanCampaign(t.campaign),
    done: false,
    source: t.source || 'plan',
    // When it was added: a post saved for later and never started is
    // brought up again in Needs you after two days.
    addedAt: new Date().toISOString(),
    // Who on the team started it ('' with sign-in off).
    ...(t.by ? { by: String(t.by).slice(0, 80) } : {}),
    // A title made from a competitor point or a saved ad that does not read
    // like a topic: the caption's opening line takes its place once written
    // (topic-clean.js, 22 Dec 2026).
    ...(t.topicFromDraft ? { topicFromDraft: true } : {}),
    // A test post: the same post as testOf with one thing changed (`test`,
    // e.g. 'hook'), compared on Insights after the same number of days.
    ...(TASK_ID_RE.test(t.testOf || '') ? { testOf: t.testOf, test: String(t.test || '').slice(0, 20) } : {}),
  });

  function current(business) {
    const start = planningWeekStart();
    const week = isoDate(start);
    // upcoming: the week hasn't started yet (planning on a weekend).
    return { week, label: weekLabel(start), upcoming: start > new Date(), plan: readAll(business)[week] || null };
  }

  // A new plan for this week. Tasks already drafted or ticked done are kept,
  // so planning again never loses work. So are the posts the owner started
  // (Save for later, 23 Dec 2026: they were dropped while still empty).
  function savePlan(business, { tasks, review, planDraft, posts, notes }) {
    const all = readAll(business);
    const week = isoDate(planningWeekStart());
    const kept = ((all[week] && all[week].tasks) || []).filter((t) => t.draft || t.done || t.pictureDraft || t.media || t.source === 'owner');
    all[week] = {
      week,
      createdAt: new Date().toISOString(),
      posts,
      notes: String(notes || '').slice(0, 500),
      planDraft,
      review,
      tasks: [...kept, ...tasks.map(newTask)].slice(0, MAX_WEEK),
    };
    writeAll(business, all);
    return all[week];
  }

  function withPlan(business, fn) {
    const all = readAll(business);
    const week = isoDate(planningWeekStart());
    if (!all[week]) all[week] = { week, createdAt: new Date().toISOString(), posts: null, notes: '', planDraft: '', review: '', tasks: [] };
    const result = fn(all[week]);
    if (result && result.error) return result;
    writeAll(business, all);
    return { plan: all[week] };
  }

  // The week that holds post `id`, whichever week it is (19 Dec 2026: the
  // Posts page and the Calendar show posts of every week, so a change must
  // find a post wherever it was planned).
  function withTask(business, id, fn) {
    const all = readAll(business);
    const week = Object.keys(all).find((w) => ((all[w] && all[w].tasks) || []).some((t) => t.id === id));
    if (!week) return { error: 'Unknown task.' };
    const result = fn(all[week]);
    if (result && result.error) return result;
    writeAll(business, all);
    return { plan: all[week] };
  }

  function addTask(business, task) {
    let made = null;
    const out = withPlan(business, (plan) => {
      if (plan.tasks.length >= MAX_WEEK) return { error: `This week already has ${MAX_WEEK} posts, the most it can hold.` };
      made = newTask({ ...task, source: 'owner' });
      plan.tasks.push(made);
      return null;
    });
    return out.error ? out : { ...out, newId: made.id };
  }

  // done: ticked as posted. media: the photo or video for this post ('' to
  // take it off). campaign: the campaign it belongs to ('' for none).
  // postAt: when the owner plans to post it (ISO time, '' for no date).
  // A copy of post `id` for a test that changes one thing (`changed`), with
  // its own photo or video. Same campaign and platform; its words are
  // written again from the same brief, so its own results stay its own.
  function addTestTask(business, id, { media, changed } = {}) {
    if (!TASK_ID_RE.test(id || '')) return { error: 'Unknown task.' };
    if (!MEDIA_ID_RE.test(String(media || ''))) return { error: 'Unknown photo or video.' };
    let made = null;
    // The test post goes in the same week as the post it tests.
    const out = withTask(business, id, (plan) => {
      const a = plan.tasks.find((t) => t.id === id);
      if (!a) return { error: 'Unknown task.' };
      if (a.testOf) return { error: 'This post is already a test. Start the test from the first post.' };
      if (plan.tasks.some((t) => t.testOf === id && t.test === changed)) return { error: 'This post already has a test post for that.' };
      if (plan.tasks.length >= MAX_WEEK) return { error: `This week already has ${MAX_WEEK} posts, the most it can hold.` };
      const what = /^hook/.test(changed) ? 'the hook (the first shot of the video)' : 'one thing';
      // An Ad film has three openings: the second test of the hook is C.
      const letter = changed === 'hook-c' ? 'C' : 'B';
      made = newTask({
        platform: a.platform, topic: `${a.topic} (test ${letter})`.slice(0, 200), skill: a.skill, video: a.video, campaign: a.campaign,
        brief: `${a.brief || a.topic}\n\nThis is test post ${letter}. Use the same words as the first post; only ${what} is different.`.slice(0, 1500),
        source: 'owner', testOf: id, test: changed,
      });
      made.media = String(media);
      plan.tasks.push(made);
      return null;
    });
    return out.error ? out : { ...out, testId: made.id };
  }

  // Use again (Past posts, 15 Dec 2026): a new post with the same app, topic
  // and kind as post `src`, holding a copy of its words (`draft`, written
  // by the server and not yet accepted) and its photo or video.
  function addCopyTask(business, src, { draft = '', media = '', by = '' } = {}) {
    if (!src || !TASK_ID_RE.test(src.id || '')) return { error: 'Unknown task.' };
    if (src.platform && !postApps(src.platform)) return { error: 'Marketing OS no longer makes posts for this app.' };
    if (media && !MEDIA_ID_RE.test(String(media))) return { error: 'Unknown photo or video.' };
    let made = null;
    const out = withPlan(business, (plan) => {
      if (plan.tasks.length >= MAX_WEEK) return { error: `This week already has ${MAX_WEEK} posts, the most it can hold.` };
      made = newTask({ platform: src.platform, topic: src.topic, skill: src.skill, video: src.video, campaign: src.campaign, brief: src.brief || src.topic, source: 'owner', by });
      made.againOf = src.id;
      if (draft) made.draft = String(draft);
      if (media) made.media = String(media);
      plan.tasks.push(made);
      return null;
    });
    return out.error ? out : { ...out, newId: made.id };
  }

  // link: where the post is, typed by a person for an app Marketing OS
  // can't post to itself (a TikTok or YouTube link), so it can be advertised.
  function updateTask(business, id, { done, media, campaign, postAt, link } = {}) {
    if (!TASK_ID_RE.test(id || '')) return { error: 'Unknown task.' };
    if (link !== undefined && link !== '' && !/^https:\/\/[^\s]{4,300}$/i.test(String(link))) return { error: 'The link must start with https://' };
    if (media !== undefined && media !== '' && !MEDIA_ID_RE.test(String(media))) return { error: 'Unknown photo or video.' };
    if (postAt !== undefined && postAt !== '' && Number.isNaN(Date.parse(postAt))) return { error: 'Pick a date and time.' };
    return withTask(business, id, (plan) => {
      const task = plan.tasks.find((t) => t.id === id);
      if (!task) return { error: 'Unknown task.' };
      if (done !== undefined) {
        if (done && !task.done) task.doneAt = new Date().toISOString();
        if (!done) delete task.doneAt;
        task.done = Boolean(done);
      }
      if (media !== undefined) task.media = String(media);
      if (campaign !== undefined) task.campaign = cleanCampaign(campaign);
      if (postAt !== undefined) task.postAt = postAt ? new Date(postAt).toISOString() : '';
      if (link !== undefined) { if (link) task.link = String(link); else delete task.link; }
      return null;
    });
  }

  function removeTask(business, id) {
    if (!TASK_ID_RE.test(id || '')) return { error: 'Unknown task.' };
    return withTask(business, id, (plan) => {
      const before = plan.tasks.length;
      plan.tasks = plan.tasks.filter((t) => t.id !== id);
      return plan.tasks.length === before ? { error: 'Unknown task.' } : null;
    });
  }

  // The draft a run started from a post produced, in the step its skill
  // fills. Looks in every week, so a task drafted just after midnight on
  // Monday still gets its draft.
  // retitle(task): a new title for a post waiting for one (topicFromDraft).
  function linkDraft(business, id, draft, skill, retitle) {
    if (!TASK_ID_RE.test(id || '')) return;
    const all = readAll(business);
    for (const plan of Object.values(all)) {
      const task = (plan.tasks || []).find((t) => t.id === id);
      if (task) {
        const slot = slotFor(task, skill);
        if (!slot) return;
        task[slot] = draft;
        if (slot === 'draft' && task.topicFromDraft && typeof retitle === 'function') {
          const title = String(retitle(task) || '').slice(0, 200);
          if (title) { task.topic = title; delete task.topicFromDraft; }
        }
        writeAll(business, all);
        return;
      }
    }
  }

  // Every draft that belongs to a post, in any week: { draft: { id, topic } }.
  function postsByDraft(business) {
    const out = {};
    for (const plan of Object.values(readAll(business))) {
      for (const t of plan.tasks || []) {
        for (const f of [t.draft, t.pictureDraft, t.checkDraft, t.whenDraft]) if (f) out[f] = { id: t.id, topic: t.topic, media: t.media || '' };
      }
    }
    return out;
  }

  // The week before the one being planned, so a new plan can build on what
  // went out (and what didn't). Null when there was no plan that week.
  function previous(business, now = new Date()) {
    const start = planningWeekStart(now);
    start.setDate(start.getDate() - 7);
    const plan = readAll(business)[isoDate(start)];
    return plan && plan.tasks && plan.tasks.length ? { label: weekLabel(start), plan } : null;
  }

  // Results the owner typed in for a post they posted themselves (Meta
  // numbers for posts Marketing OS published come from Meta instead). Any week, so a
  // post from last week can still get its numbers. null clears them.
  function setResults(business, id, results, by = '') {
    if (!TASK_ID_RE.test(id || '')) return { error: 'Unknown task.' };
    let clean = null;
    if (results) {
      const num = (v, label) => {
        if (v === undefined || v === null || v === '') return { value: null };
        const n = Number(v);
        if (!Number.isInteger(n) || n < 0 || n > 1e9) return { error: `${label} must be a whole number.` };
        return { value: n };
      };
      const views = num(results.views, 'Views');
      const likes = num(results.likes, 'Likes');
      const comments = num(results.comments, 'Comments');
      // Replies and orders: how a WhatsApp broadcast or email is measured,
      // and any post that brought messages or sales.
      const replies = num(results.replies, 'Replies');
      const orders = num(results.orders, 'Orders');
      const bad = [views, likes, comments, replies, orders].find((x) => x.error);
      if (bad) return { error: bad.error };
      if ([views, likes, comments, replies, orders].every((x) => x.value === null)) return { error: 'Type at least one number.' };
      const link = String(results.link || '').trim().slice(0, 300);
      if (link && !/^https:\/\/[^\s]+$/i.test(link)) return { error: 'The link must start with https://' };
      clean = { views: views.value, likes: likes.value, comments: comments.value, replies: replies.value, orders: orders.value, link, at: new Date().toISOString(), ...(by ? { by: String(by).slice(0, 80) } : {}) };
    }
    const all = readAll(business);
    for (const plan of Object.values(all)) {
      const task = (plan.tasks || []).find((t) => t.id === id);
      if (task) {
        if (clean) task.results = clean; else delete task.results;
        writeAll(business, all);
        return { task };
      }
    }
    return { error: 'Unknown task.' };
  }

  // Every post in every week, newest week first, each with its week.
  function allTasks(business) {
    const all = readAll(business);
    return Object.keys(all).sort().reverse()
      .flatMap((week) => ((all[week] && all[week].tasks) || []).map((t) => ({ ...t, week })));
  }

  // The day a campaign is for, set by the owner ("12.12 sale" → 12 Dec).
  // Kept beside the plans because a campaign can run over several weeks.
  const datesFile = (business) => path.join(path.dirname(fileFor(business)), 'campaign-dates.json');
  function campaignDates(business) {
    try { return JSON.parse(fs.readFileSync(datesFile(business), 'utf8')) || {}; } catch (err) { return {}; }
  }
  function setCampaignDate(business, name, date) {
    const campaign = cleanCampaign(name);
    if (!campaign) return { error: 'Which campaign is it?' };
    if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)))) return { error: 'Pick a date.' };
    const dates = new Map(Object.entries(campaignDates(business)));
    if (date) dates.set(campaign, date); else dates.delete(campaign);
    fs.mkdirSync(path.dirname(datesFile(business)), { recursive: true });
    writeSafe(datesFile(business), `${JSON.stringify(Object.fromEntries(dates), null, 2)}\n`);
    return {};
  }

  // Video posts made before 15 Dec 2026 had a script as their words. Each
  // one not out yet becomes a caption post: the script moves to scriptDraft
  // (for the video's lines) and Words waits for the caption. isOut(draft)
  // says a draft already went out or is waiting to; those are left alone.
  function moveScripts(business, isOut = () => false) {
    const all = readAll(business);
    let moved = 0;
    for (const plan of Object.values(all)) {
      for (const t of plan.tasks || []) {
        if (t.skill !== 'script-writing' || t.done || (t.draft && isOut(t.draft))) continue;
        t.video = true;
        t.skill = 'caption-writing';
        if (t.draft) { t.scriptDraft = t.draft; t.draft = ''; }
        moved += 1;
      }
    }
    if (moved) writeAll(business, all);
    return moved;
  }

  return { moveScripts, campaignDates, setCampaignDate, current, previous, savePlan, addTask, addTestTask, addCopyTask, updateTask, removeTask, linkDraft, postsByDraft, setResults, allTasks };
}

module.exports = { postApps, createPlans, parsePlanTasks, weekStart, planningWeekStart, weekLabel, isoDate, slotFor, PICTURE_SKILLS };
