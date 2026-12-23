// Post cards: which step of a post each skill's draft fills, and the fields
// the owner can change on a post. Uses a temporary folder, no server.
// Run: npm run test:plans
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createPlans, slotFor, postApps } = require('../plans');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`ok   ${name}`);
  } catch (err) {
    console.log(`FAIL ${name}\n     ${err.message}`);
    process.exitCode = 1;
  }
}

function setup() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'plans-test-'));
  const clientsDir = path.join(root, 'clients');
  fs.mkdirSync(path.join(clientsDir, 'sunrise-cafe'), { recursive: true });
  const plans = createPlans({ root, clientsDir });
  plans.savePlan('sunrise-cafe', {
    tasks: [
      { platform: 'Instagram', topic: 'Christmas brunch set', skill: 'caption-writing' },
      { platform: 'Email newsletter', topic: 'Closed on 25 Dec', skill: 'newsletter-and-broadcast' },
      { platform: 'Instagram Story', topic: 'Opening hours', skill: 'image-generation' },
    ],
    review: '', planDraft: '', posts: 3, notes: '',
  });
  const tasks = () => plans.current('sunrise-cafe').plan.tasks;
  return { plans, tasks, root };
}

test('each skill fills its own step of the post', () => {
  const t = { skill: 'caption-writing', draft: '' };
  assert.strictEqual(slotFor(t, 'caption-writing'), 'draft');
  assert.strictEqual(slotFor(t, 'image-generation'), 'pictureDraft');
  assert.strictEqual(slotFor(t, 'video-production'), 'pictureDraft');
  assert.strictEqual(slotFor(t, 'final-publish-approval'), 'checkDraft');
  assert.strictEqual(slotFor(t, 'publishing'), 'whenDraft');
  assert.strictEqual(slotFor(t, 'hook-writing'), 'draft', 'empty words step: the first writing draft fills it');
  assert.strictEqual(slotFor({ ...t, draft: 'x.md' }, 'carousel-production'), null, 'a carousel from the caption never replaces the caption');
});

test('linkDraft puts the picture plan and the deeper check on the post, not over the words', () => {
  const { plans, tasks } = setup();
  const id = tasks()[0].id;
  plans.linkDraft('sunrise-cafe', id, 'sunrise-cafe__caption-writing-1764400000001.md', 'caption-writing');
  plans.linkDraft('sunrise-cafe', id, 'sunrise-cafe__image-generation-1764400000002.md', 'image-generation');
  plans.linkDraft('sunrise-cafe', id, 'sunrise-cafe__final-publish-approval-1764400000003.md', 'final-publish-approval');
  plans.linkDraft('sunrise-cafe', id, 'sunrise-cafe__carousel-production-1764400000004.md', 'carousel-production');
  const t = tasks()[0];
  assert.strictEqual(t.draft, 'sunrise-cafe__caption-writing-1764400000001.md');
  assert.strictEqual(t.pictureDraft, 'sunrise-cafe__image-generation-1764400000002.md');
  assert.strictEqual(t.checkDraft, 'sunrise-cafe__final-publish-approval-1764400000003.md');
});

test('a week takes the owner\'s posts past a full plan, and says which one is new', () => {
  const { plans } = setup();
  const b = 'sunrise-cafe';
  plans.savePlan(b, { tasks: Array.from({ length: 12 }, (_, i) => ({ platform: 'Instagram', topic: `Planned ${i}`, skill: 'caption-writing' })), review: '', planDraft: '', posts: 12, notes: '' });
  const out = plans.addTask(b, { platform: 'Facebook', topic: 'The 13th post', skill: 'caption-writing', brief: '' });
  assert.ok(!out.error, out.error);
  assert.strictEqual(plans.allTasks(b).find((t) => t.id === out.newId).topic, 'The 13th post');
  for (let i = 0; i < 47; i += 1) assert.ok(!plans.addTask(b, { platform: 'Facebook', topic: `More ${i}`, skill: 'caption-writing' }).error);
  assert.match(plans.addTask(b, { platform: 'Facebook', topic: 'Too many', skill: 'caption-writing' }).error, /already has 60 posts/);
});

test('owner sets a campaign and a photo; bad photo ids are refused', () => {
  const { plans, tasks } = setup();
  const id = tasks()[0].id;
  assert.ok(!plans.updateTask('sunrise-cafe', id, { campaign: '  Christmas   brunch ' }).error);
  assert.strictEqual(tasks()[0].campaign, 'Christmas brunch');
  assert.ok(!plans.updateTask('sunrise-cafe', id, { media: 'a1b2c3d4e5f6' }).error);
  assert.strictEqual(tasks()[0].media, 'a1b2c3d4e5f6');
  assert.match(plans.updateTask('sunrise-cafe', id, { media: '../x' }).error, /Unknown photo/);
  assert.strictEqual(tasks()[0].done, false, 'changing the campaign or photo leaves done alone');
  assert.ok(!plans.updateTask('sunrise-cafe', id, { media: '' }).error);
  assert.strictEqual(tasks()[0].media, '');
});

test('owner picks when to post; a bad date is refused and it can be cleared', () => {
  const { plans, tasks } = setup();
  const id = tasks()[0].id;
  assert.ok(!plans.updateTask('sunrise-cafe', id, { postAt: '2026-12-05T07:00:00.000Z' }).error);
  assert.strictEqual(tasks()[0].postAt, '2026-12-05T07:00:00.000Z');
  assert.match(plans.updateTask('sunrise-cafe', id, { postAt: 'soon' }).error, /date/);
  assert.ok(!plans.updateTask('sunrise-cafe', id, { postAt: '' }).error);
  assert.strictEqual(tasks()[0].postAt, '');
});

test('planning again keeps posts that already have a picture', () => {
  const { plans, tasks } = setup();
  const id = tasks()[2].id;
  plans.updateTask('sunrise-cafe', id, { media: 'a1b2c3d4e5f6' });
  plans.savePlan('sunrise-cafe', { tasks: [{ platform: 'Facebook', topic: 'New menu', skill: 'caption-writing' }], review: '', planDraft: '', posts: 2, notes: '' });
  assert.deepStrictEqual(tasks().map((t) => t.topic), ['Opening hours', 'New menu']);
});

test('planning again keeps a post the owner started, even with no words yet', () => {
  const { plans, tasks } = setup();
  plans.addTask('sunrise-cafe', { platform: 'Facebook', topic: 'Saved for later', skill: 'caption-writing' });
  plans.savePlan('sunrise-cafe', { tasks: [{ platform: 'Facebook', topic: 'New menu', skill: 'caption-writing' }], review: '', planDraft: '', posts: 1, notes: '' });
  assert.deepStrictEqual(tasks().map((t) => t.topic), ['Saved for later', 'New menu']);
});

test('postsByDraft finds the post for every draft it holds', () => {
  const { plans, tasks } = setup();
  const id = tasks()[0].id;
  plans.linkDraft('sunrise-cafe', id, 'sunrise-cafe__caption-writing-1764400000001.md', 'caption-writing');
  plans.linkDraft('sunrise-cafe', id, 'sunrise-cafe__image-generation-1764400000002.md', 'image-generation');
  const map = plans.postsByDraft('sunrise-cafe');
  assert.strictEqual(map['sunrise-cafe__caption-writing-1764400000001.md'].id, id);
  assert.strictEqual(map['sunrise-cafe__image-generation-1764400000002.md'].topic, 'Christmas brunch set');
  assert.deepStrictEqual(createPlans({ root: fs.mkdtempSync(path.join(os.tmpdir(), 'plans-test-')), clientsDir: '/nope' }).postsByDraft('other'), {}, 'businesses never see each other\'s posts');
});

test('previous finds the week before the one being planned', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'plans-test-'));
  fs.mkdirSync(path.join(root, 'memory'));
  fs.writeFileSync(path.join(root, 'memory', 'weekly-plans.json'), JSON.stringify({
    '2026-11-23': { week: '2026-11-23', tasks: [{ id: 'aaaaaaaaaaaa', topic: 'Kaya set', platform: 'Instagram', done: true }] },
  }));
  const plans = createPlans({ root, clientsDir: '/nope' });
  const last = plans.previous('', new Date(2026, 10, 30, 10)); // Monday 30 Nov
  assert.strictEqual(last.label, 'Mon 23 Nov – Sun 29 Nov 2026');
  assert.strictEqual(last.plan.tasks[0].topic, 'Kaya set');
  assert.strictEqual(plans.previous('', new Date(2026, 11, 10, 10)), null, 'no plan the week before');
});

test('setResults: whole numbers only, a link must be https, null clears', () => {
  const { plans, tasks } = setup();
  const id = tasks()[0].id;
  assert.match(plans.setResults('sunrise-cafe', id, { views: '1.5' }).error, /whole number/);
  assert.match(plans.setResults('sunrise-cafe', id, { views: '' }).error, /at least one/);
  assert.match(plans.setResults('sunrise-cafe', id, { views: 10, link: 'javascript:alert(1)' }).error, /https/);
  assert.ok(!plans.setResults('sunrise-cafe', id, { views: '1200', likes: 40, link: 'https://www.instagram.com/p/x' }).error);
  const t = plans.allTasks('sunrise-cafe').find((x) => x.id === id);
  assert.deepStrictEqual([t.results.views, t.results.likes, t.results.comments], [1200, 40, null]);
  assert.ok(t.week);
  plans.setResults('sunrise-cafe', id, null);
  assert.strictEqual(plans.allTasks('sunrise-cafe').find((x) => x.id === id).results, undefined);
});

test('a campaign date is kept per business, can be cleared, and bad ones are refused', () => {
  const { plans } = setup();
  assert.deepStrictEqual(plans.campaignDates('sunrise-cafe'), {});
  assert.ok(!plans.setCampaignDate('sunrise-cafe', 'Christmas', '2026-12-25').error);
  assert.strictEqual(plans.campaignDates('sunrise-cafe').Christmas, '2026-12-25');
  assert.ok(plans.setCampaignDate('sunrise-cafe', 'Christmas', '25 Dec').error);
  assert.ok(plans.setCampaignDate('sunrise-cafe', '', '2026-12-25').error);
  plans.setCampaignDate('sunrise-cafe', '__proto__', '2026-12-25');
  assert.strictEqual({}.date, undefined);
  plans.setCampaignDate('sunrise-cafe', 'Christmas', '');
  assert.strictEqual(plans.campaignDates('sunrise-cafe').Christmas, undefined);
});

test('an old video post: its script leaves Words for the video, unless it went out', () => {
  const { plans, root } = setup();
  const file = path.join(root, 'clients', 'sunrise-cafe', 'weekly-plans.json');
  const all = JSON.parse(fs.readFileSync(file, 'utf8'));
  const week = Object.keys(all)[0];
  all[week].tasks.push(
    { id: 'old-reel', platform: 'Instagram Reels', topic: 'Latte art', skill: 'script-writing', draft: 'sunrise-cafe__script-writing-1.md' },
    { id: 'out-reel', platform: 'TikTok', topic: 'Brunch', skill: 'script-writing', draft: 'sunrise-cafe__script-writing-2.md' },
  );
  fs.writeFileSync(file, JSON.stringify(all));
  assert.strictEqual(plans.moveScripts('sunrise-cafe', (d) => d.endsWith('-2.md')), 1);
  const old = plans.allTasks('sunrise-cafe').find((t) => t.id === 'old-reel');
  assert.strictEqual(old.skill, 'caption-writing');
  assert.strictEqual(old.video, true);
  assert.strictEqual(old.draft, '');
  assert.strictEqual(old.scriptDraft, 'sunrise-cafe__script-writing-1.md');
  assert.strictEqual(plans.allTasks('sunrise-cafe').find((t) => t.id === 'out-reel').skill, 'script-writing');
  assert.strictEqual(plans.moveScripts('sunrise-cafe'), 1);
  assert.strictEqual(plans.moveScripts('sunrise-cafe'), 0);
  assert.strictEqual(slotFor({ skill: 'caption-writing', draft: 'x.md' }, 'script-writing'), 'scriptDraft');
});

test('a post of an earlier week can still be changed, tested and removed (Posts and the Calendar list every week)', () => {
  const { plans, root } = setup();
  const file = path.join(root, 'clients', 'sunrise-cafe', 'weekly-plans.json');
  const all = JSON.parse(fs.readFileSync(file, 'utf8'));
  all['2026-11-02'] = { week: '2026-11-02', tasks: [{ id: 'aaaa1111bbbb', platform: 'Instagram Reels', topic: 'Kaya toast', skill: 'caption-writing', video: true }] };
  fs.writeFileSync(file, JSON.stringify(all));
  const thisWeek = plans.current('sunrise-cafe').week;
  const weekOf = (id) => plans.allTasks('sunrise-cafe').find((t) => t.id === id).week;
  assert.ok(!plans.updateTask('sunrise-cafe', 'aaaa1111bbbb', { postAt: '2026-12-20T01:00:00.000Z' }).error);
  assert.strictEqual(plans.allTasks('sunrise-cafe').find((t) => t.id === 'aaaa1111bbbb').postAt, '2026-12-20T01:00:00.000Z');
  assert.strictEqual(weekOf('aaaa1111bbbb'), '2026-11-02', 'it stays in its own week');
  const test = plans.addTestTask('sunrise-cafe', 'aaaa1111bbbb', { media: 'abcdef123456', changed: 'hook' });
  assert.ok(!test.error, test.error);
  assert.strictEqual(weekOf(test.testId), '2026-11-02', 'a test post sits beside the post it tests');
  assert.ok(!plans.removeTask('sunrise-cafe', 'aaaa1111bbbb').error);
  assert.ok(!plans.allTasks('sunrise-cafe').some((t) => t.id === 'aaaa1111bbbb'));
  assert.match(plans.updateTask('sunrise-cafe', 'ffff0000ffff', { postAt: '' }).error, /Unknown task/);
  assert.ok(!(JSON.parse(fs.readFileSync(file, 'utf8'))[thisWeek] || { tasks: [] }).tasks.some((t) => t.id === 'ffff0000ffff'));
});

test('Use again: a new post with the same app, a copy of the words and the same picture', () => {
  const { plans } = setup();
  const src = plans.allTasks('sunrise-cafe')[0];
  const out = plans.addCopyTask('sunrise-cafe', { ...src, video: true }, { draft: 'sunrise-cafe__caption-writing-9.md', media: 'abcdef123456', by: 'Aina' });
  assert.ok(!out.error, out.error);
  const made = plans.allTasks('sunrise-cafe').find((t) => t.id === out.newId);
  assert.strictEqual(made.platform, src.platform);
  assert.strictEqual(made.topic, src.topic);
  assert.strictEqual(made.againOf, src.id);
  assert.strictEqual(made.draft, 'sunrise-cafe__caption-writing-9.md');
  assert.strictEqual(made.media, 'abcdef123456');
  assert.strictEqual(made.video, true);
  assert.strictEqual(made.done, false);
  assert.ok(plans.addCopyTask('sunrise-cafe', src, { media: '../x' }).error);
  assert.ok(plans.addCopyTask('sunrise-cafe', { id: 'no such' }).error);
});

test('a post is never made for Shopee, Lazada or WhatsApp: Marketing OS cannot post there', () => {
  assert.strictEqual(postApps('Shopee'), '');
  assert.strictEqual(postApps('Shopee listing'), '');
  assert.strictEqual(postApps('Lazada'), '');
  assert.strictEqual(postApps('WhatsApp broadcast'), '');
  assert.strictEqual(postApps('Instagram, WhatsApp'), 'Instagram');
  assert.strictEqual(postApps('Shopee, Lazada, Xiaohongshu'), 'Xiaohongshu');
  assert.strictEqual(postApps('Instagram, Shopee'), 'Instagram');
  assert.strictEqual(postApps('Facebook and Shopee'), 'Facebook');
  assert.strictEqual(postApps('Instagram, Facebook'), 'Instagram, Facebook');
  const { plans } = setup();
  const src = plans.allTasks('sunrise-cafe')[0];
  const before = plans.allTasks('sunrise-cafe').length;
  assert.match(plans.addCopyTask('sunrise-cafe', { ...src, platform: 'Shopee' }).error, /no longer makes posts/);
  assert.strictEqual(plans.allTasks('sunrise-cafe').length, before);
  const out = plans.addTask('sunrise-cafe', { platform: 'Shopee', topic: 'Twin pack', skill: 'caption-writing' });
  assert.strictEqual(out.plan.tasks[out.plan.tasks.length - 1].platform, '');
});

console.log(`\n${passed} passed`);
