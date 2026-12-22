// Tests for Advertise (connectors/meta-ads) against a pretend Meta: nothing
// reaches Meta and no money is spent. Run: npm run test:boosts
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createActions } = require('../actions');
const { createBoosts, toSen } = require('../connectors/meta-ads/boosts');
const { createPretend } = require('../connectors/meta-ads/pretend');

let passed = 0;
let failed = 0;
function check(name, cond) {
  if (cond) { passed += 1; console.log(`  ok  ${name}`); } else { failed += 1; console.log(`  FAIL ${name}`); }
}

const DAY = 864e5;
const ENV = ['META_AD_ACCOUNT_ID', 'META_ADS_MANAGE_TOKEN', 'META_AD_ACCOUNT_ID_SHOP_B', 'META_ADS_MANAGE_TOKEN_SHOP_B', 'META_GRAPH_BASE'];
ENV.forEach((k) => { delete process.env[k]; });

const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });

// Everything a business needs, in its own empty folder. `hook(method, path,
// fields)` may answer (or break) an ad call before the pretend Meta does.
function setup(opts = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mos-boosts-'));
  fs.mkdirSync(path.join(root, 'clients', 'shop-b'), { recursive: true });
  fs.mkdirSync(path.join(root, 'actions'));
  const t = { root, time: Date.parse('2026-12-10T02:00:00Z'), paused: false, calls: [], hook: null };
  const now = () => t.time;
  const actions = createActions(root);
  const pretend = createPretend({ now, ...opts });
  const watched = async (url, o = {}) => {
    const p = new URL(url).pathname.replace(/^\/v[\d.]+\//, '');
    const fields = o.body ? Object.fromEntries(new URLSearchParams(o.body)) : {};
    t.calls.push({ method: o.method, path: p, fields, url, auth: (o.headers || {}).Authorization });
    const answer = t.hook && await t.hook(o.method, p, fields);
    return answer || pretend.fetchImpl(url, o);
  };
  // The Page's and Instagram's own posts, and (for real ads) the ad calls.
  const fetchImpl = async (url, o = {}) => {
    const p = new URL(url).pathname.replace(/^\/v[\d.]+\//, '');
    if (p === 'PAGE/published_posts') {
      if (opts.oldKey && url.includes('is_eligible')) return json({ error: { message: 'unknown field' } }, 400);
      return json({ data: [
        { id: 'PAGE_1', message: 'New shampoo is here', created_time: '2026-12-09T02:00:00+0000', full_picture: 'https://x/1.jpg', permalink_url: 'https://fb/1' },
        { id: 'PAGE_2', message: 'Old post', created_time: '2026-12-01T02:00:00+0000', is_eligible_for_promotion: false },
        { id: 'PAGE_3', message: 'Third', created_time: '2026-11-30T02:00:00+0000' },
        { id: 'PAGE_4', message: 'Fourth', created_time: '2026-11-29T02:00:00+0000' },
      ] });
    }
    if (p === 'IG/media') return json({ data: [{ id: 'IGM1', caption: 'Hello', media_type: 'IMAGE', media_url: 'https://x/2.jpg', permalink: 'https://ig/1', timestamp: '2026-12-08T02:00:00+0000' }] });
    return watched(url, o);
  };
  const boosts = createBoosts({
    root, clientsDir: path.join(root, 'clients'), settings: {}, actions, labelFor: (b) => b || 'AP Hair', paused: () => t.paused, now, fetchImpl,
    pretend: { fetchImpl: watched },
    scheduler: { credsFor: () => ({ pageId: 'PAGE', token: 'PAGEKEY', igUserId: 'IG' }), status: () => ({ linked: true }) },
  });
  const approve = (id, b = boosts) => actions.decide(id, 'approve', (a) => b.run(a), 'owner');
  const go = async (fields = {}, business = '') => {
    const out = await boosts.prepare(business, { postId: 'PAGE_1', total: '50', days: 5, ...fields });
    if (out.error) return out;
    const done = await approve(out.action.id);
    return { ...done, id: out.action.payload.boost, boost: boosts.list(business).find((x) => x.id === out.action.payload.boost) };
  };
  const posted = () => t.calls.filter((c) => c.method === 'POST');
  return { t, root, actions, boosts, pretend, approve, go, posted };
}

(async () => {
  console.log('Money');
  check('RM50 is 5000 sen', toSen('50') === 5000);
  check('RM49.90 is 4990 sen', toSen('49.90') === 4990);
  check('RM0.29 has no rounding slip', toSen('0.29') === 29);
  check('letters, minus, three decimals and empty are refused', ['abc', '-5', '1.234', '', null, undefined, '1e3', '5,000'].every((v) => toSen(v) === null));

  console.log('Posts to pick from');
  {
    const { boosts } = setup();
    const { items } = await boosts.posts('');
    check('Facebook and Instagram posts, newest first', items.map((x) => x.id).join() === 'PAGE_1,IGM1,PAGE_2,PAGE_3,PAGE_4');
    check('a post Meta does not allow says so', Boolean(items.find((x) => x.id === 'PAGE_2').blocked));
    const old = await setup({ oldKey: true }).boosts.posts('');
    check('a detail the key can\'t read does not hide the posts', old.items.length === 5 && !old.notes.length);
  }

  console.log('Check step');
  {
    const { boosts, actions, posted } = setup();
    const p = (f) => boosts.prepare('', { postId: 'PAGE_1', total: '50', days: 5, ...f });
    const ok = await p();
    check('saves a waiting action and makes nothing at Meta', ok.action.status === 'pending' && posted().length === 0 && boosts.list('').length === 0);
    check('says it is a test and what is spent', /no money is spent/.test(ok.action.preview) && ok.check.mode === 'test' && ok.check.total === 50);
    const big = await p({ total: '100.01' });
    check('over the most for one ad: saved, but only the owner may approve it', /Only the owner/.test(big.check.owner) && /most for one Meta ad, RM100/.test(big.action.preview) && /most for one/.test(boosts.ownerNeeded(big.action)));
    check('within the limits anyone on the team may approve', boosts.ownerNeeded(ok.action) === '');
    check('no amount, zero, part days, too many days', (await Promise.all([p({ total: '' }), p({ total: '0' }), p({ days: 1.5 }), p({ days: 31 }), p({ days: 0 })])).every((x) => x.error));
    check('a post that is not on this Page', /not found/.test((await p({ postId: 'OTHER_9' })).error));
    check('a post Meta does not allow', /does not allow/.test((await p({ postId: 'PAGE_2' })).error));
    check('near a place needs the place and a distance', (await p({ who: { where: 'near', place: '', km: 5 } })).error && (await p({ who: { where: 'near', place: 'SS15 Subang Jaya', km: 3 } })).error);
    check('only good checks were saved', actions.list('').length === 2);
    check('too little a day for Meta', /at least RM100/.test((await setup({ minDaily: 1000 }).boosts.prepare('', { postId: 'PAGE_1', total: '50', days: 10 })).error));
    check('an account not in ringgit', /USD/.test((await setup({ currency: 'USD' }).boosts.prepare('', { postId: 'PAGE_1', total: '50', days: 5 })).error));
    check('an account Meta switched off', /can't run ads/.test((await setup({ accountStatus: 2 }).boosts.prepare('', { postId: 'PAGE_1', total: '50', days: 5 })).error));
  }

  console.log('Approve');
  {
    const { go, posted, pretend, t, boosts, actions, approve } = setup();
    const a = await go({ who: { where: 'near', place: 'SS15 Subang Jaya', km: 10 } });
    check('the action is done', a.action.status === 'done' && /No money is spent/.test(a.action.result));
    const made = posted().slice(0, 4);
    check('campaign, ad set, creative, ad, in that order', made.map((c) => c.path.split('/')[1]).join() === 'campaigns,adsets,adcreatives,ads');
    check('everything is made switched off', made.filter((c) => !/creatives/.test(c.path)).every((c) => c.fields.status === 'PAUSED'));
    const on = posted().slice(4);
    check('switched on last, the campaign at the very end', on.map((c) => c.path.split('_')[1]).join() === 'ad,adset,campaign' && on.every((c) => c.fields.status === 'ACTIVE'));
    check('the budget is checked again before it is switched on', t.calls.findIndex((c) => c.method === 'GET' && /adset/.test(c.path)) < t.calls.indexOf(on[0]));
    const set = made[1].fields;
    check('total budget in sen with an end date', set.lifetime_budget === '5000' && Date.parse(set.end_time) === t.time + 5 * DAY && !set.daily_budget);
    const who = JSON.parse(set.targeting);
    check('only adults, only there, only on that app', who.age_min === 18 && who.geo_locations.custom_locations[0].radius === 10 && who.publisher_platforms.join() === 'facebook' && who.targeting_automation.advantage_audience === 0);
    check('the post itself is used', made[2].fields.object_story_id === 'PAGE_1');
    check('first Meta checks it', a.boost.state === 'review');
    t.time += 2 * 60 * 1000;
    await boosts.sync();
    check('then it runs, with zero spent in a test', boosts.list('')[0].state === 'running' && boosts.list('')[0].spent === 0 && boosts.list('')[0].reach === 0);
    const before = posted().length;
    check('approving twice does nothing', (await approve(a.action.id)).error && posted().length === before);
    check('one ad per post at a time', /already has an ad/.test((await go()).error));
    t.time += 5 * DAY;
    await boosts.sync();
    check('finished after its last day', boosts.list('')[0].state === 'finished');
    check('then the post can have a new ad', (await go()).boost.state === 'review');
    check('the pretend Meta kept it all', Object.keys(pretend.nodes()).length === 8 && actions.list('').length === 2);
  }
  {
    const { go, posted } = setup();
    await go({ postId: 'IGM1' });
    const c = posted()[2].fields;
    check('an Instagram post uses Instagram\'s own ids', c.source_instagram_media_id === 'IGM1' && c.instagram_user_id === 'IG' && !c.object_story_id && JSON.parse(posted()[1].fields.targeting).publisher_platforms.join() === 'instagram');
  }

  console.log('Limits');
  {
    const { go, boosts, approve, t } = setup();
    await go({ total: '100' });
    await go({ postId: 'PAGE_3', total: '60' });
    check('what is left this month', boosts.status('').left === 40);
    check('over what is left', /Only RM40 is left/.test((await go({ postId: 'IGM1', total: '41' })).error));
    const one = await boosts.prepare('', { postId: 'IGM1', total: '40', days: 2 });
    const two = await boosts.prepare('', { postId: 'PAGE_4', total: '40', days: 2 });
    const both = await Promise.all([approve(one.action.id), approve(two.action.id)]);
    check('two approved together can\'t pass the limit', both.map((x) => x.action.status).sort().join() === 'done,failed' && boosts.status('').left === 0);
    t.time += 25 * DAY;
    check('a new month starts again', boosts.status('').left === 200);
  }
  {
    const { boosts, root, go } = setup();
    check('limits can be changed', boosts.saveLimits('', { perAd: '150', perMonth: '300' }).status.perAd === 150);
    check('not empty, not zero, not huge, not upside down', [{ perAd: '', perMonth: '300' }, { perAd: '0', perMonth: '300' }, { perAd: '100', perMonth: '99999' }, { perAd: '300', perMonth: '100' }].every((x) => boosts.saveLimits('', x).error));
    check('each business has its own', boosts.status('shop-b').perAd === 100);
    fs.writeFileSync(path.join(root, 'memory', 'ad-limits.json'), '{"perAd":null,"mode":"live"}');
    check('a damaged limit means the small first limits and Test', boosts.status('').perAd === 100 && boosts.status('').mode === 'test');
    fs.writeFileSync(path.join(root, 'actions', 'boosts.json'), '[{"id"');
    let threw = false;
    try { await go(); } catch (err) { threw = true; }
    check('a damaged ad list stops new ads', threw);
  }

  console.log('When something goes wrong');
  for (const step of ['campaigns', 'adsets', 'adcreatives', 'ads']) {
    const x = setup();
    x.t.hook = (m, p) => (m === 'POST' && p.endsWith(`/${step}`) ? json({ error: { message: 'Post was made by an app in development mode. test-mode' } }, 400) : null);
    const r = await x.go(); // eslint-disable-line no-await-in-loop
    const on = Object.values(x.pretend.nodes()).filter((n) => n.status === 'ACTIVE');
    check(`${step} refused: failed, nothing on, not counted`, r.action.status === 'failed' && r.boost.state === 'failed' && !on.length && x.boosts.status('').left === 200 && /development mode/.test(r.boost.note) && !/test-mode/.test(r.boost.note));
  }
  {
    const x = setup();
    x.t.hook = (m, p) => (m === 'GET' && /adset/.test(p) ? json({ lifetime_budget: '500000', end_time: new Date(x.t.time + 5 * DAY).toISOString(), status: 'PAUSED' }) : null);
    const r = await x.go();
    check('a different budget at Meta is never switched on', r.boost.state === 'failed' && /RM5,000, not RM50/.test(r.boost.note) && !x.posted().some((c) => c.fields.status === 'ACTIVE'));
    const y = setup();
    y.t.hook = (m, p) => (m === 'GET' && /adset/.test(p) ? json({ lifetime_budget: '5000', status: 'PAUSED' }) : null);
    check('no end date at Meta is never switched on', (await y.go()).boost.state === 'failed' && !y.posted().some((c) => c.fields.status === 'ACTIVE'));
  }
  {
    const x = setup();
    x.t.hook = (m, p, f) => { if (m === 'POST' && /campaign_/.test(p) && f.status === 'ACTIVE') throw new Error('timeout'); return null; };
    const r = await x.go();
    check('no answer to the last switch: switched off and checked', r.boost.state === 'failed' && x.pretend.nodes().test_campaign_1.status === 'PAUSED');
    const y = setup();
    y.t.hook = (m, p) => { if (/campaign_/.test(p) && m === 'POST') throw new Error('timeout'); return null; };
    const s = await y.go();
    check('still no answer: the owner is told to look, and it counts', s.boost.state === 'unsure' && /Look in Ads Manager/.test(s.boost.note) && y.boosts.status('').left === 150);
    y.t.hook = null;
    await y.boosts.sync();
    check('later Meta\'s real answer is shown', y.boosts.list('')[0].state === 'stopped');
  }

  console.log('Stop, continue, pause');
  {
    const { go, boosts, t, pretend, posted, actions, root } = setup();
    const a = await go();
    const b = await go({ postId: 'PAGE_3' });
    const s = await boosts.stop('', a.id, 'owner');
    check('stop switches it off at Meta', s.boost.state === 'stopped' && pretend.nodes().test_campaign_1.status === 'PAUSED');
    check('a stopped ad still holds its budget', boosts.status('').left === 100);
    check('another business can\'t touch it', (await boosts.stop('shop-b', b.id, 'owner')).error && (await boosts.resume('shop-b', a.id, 'owner')).error);
    check('continue switches it on again', (await boosts.resume('', a.id, 'owner')).boost.state === 'review' && pretend.nodes().test_campaign_1.status === 'ACTIVE');
    t.paused = true;
    const all = await boosts.pauseAll('owner');
    check('pausing stops every ad', all.stopped === 2 && boosts.list('').every((x) => x.state === 'stopped'));
    const before = posted().length;
    check('nothing starts while paused', (await boosts.resume('', a.id, 'owner')).error && (await go({ postId: 'PAGE_4', total: '10' })).action.status === 'failed' && posted().length === before);
    t.paused = false;
    await boosts.sync();
    check('switching back on does not start them by itself', boosts.list('').filter((x) => x.state === 'stopped').length === 2);
    t.time += 6 * DAY;
    check('not after its last day', /last day/.test((await boosts.resume('', a.id, 'owner')).error));
    const lines = fs.readFileSync(path.join(root, 'logs', 'actions.log'), 'utf8');
    check('every step is in the log', ['proposed', 'approved', 'done', 'ad stopped', 'ad continued'].every((e) => lines.includes(`"event":"${e}"`)) && actions.read(a.action.id).status === 'done');
  }
  {
    const x = setup();
    const a = await x.go();
    x.t.hook = (m, p) => (m === 'POST' ? json({ error: { message: 'down' } }, 500) : null);
    const s = await x.boosts.stop('', a.id, 'owner');
    check('when Meta does not stop it, the page does not say stopped', /Ads Manager/.test(s.error) && x.boosts.list('')[0].state !== 'stopped');
    check('and pausing counts it', (await x.boosts.pauseAll('owner')).failed === 1);
    x.t.hook = (m, p) => (/insights/.test(p) ? json({ data: [{ spend: '50.40', reach: '900' }] }) : null);
    await x.boosts.sync();
    const b = x.boosts.list('')[0];
    check('an ad past its budget is stopped', b.state === 'stopped' && b.spent === 50.4 && b.reach === 900 && /passed its RM50/.test(b.note));
    x.t.time += 8 * DAY;
    await x.boosts.sync();
    check('after it ends, what was really spent counts', x.boosts.status('').left === 149.6);
  }
  {
    const x = setup();
    const a = await x.go();
    x.t.hook = (m, p) => (/\/ads$/.test(p) ? json({ data: [{ effective_status: 'DISAPPROVED', ad_review_feedback: { global: { CLAIMS: 'Personal health claim.' } } }] }) : null);
    await x.boosts.sync();
    check('Meta said no: the reason is shown', x.boosts.list('')[0].state === 'rejected' && /Personal health claim/.test(x.boosts.list('')[0].note) && a.id);
  }
  {
    const x = setup();
    await x.go();
    const file = path.join(x.root, 'actions', 'boosts.json');
    const kept = JSON.parse(fs.readFileSync(file, 'utf8'));
    kept[0].state = 'making';
    fs.writeFileSync(file, JSON.stringify(kept));
    await x.boosts.recover();
    check('cut off half-way: switched off, not finished by itself', x.boosts.list('')[0].state === 'failed' && x.pretend.nodes().test_campaign_1.status === 'PAUSED');
  }

  console.log('Test and Real');
  {
    const { boosts, go, t, root, approve } = setup();
    check('Real needs the ad account first', /META_AD_ACCOUNT_ID and META_ADS_MANAGE_TOKEN/.test(boosts.saveLimits('', { mode: 'live' }).error));
    await go({ total: '100' });
    const waiting = await boosts.prepare('', { postId: 'PAGE_3', total: '20', days: 2 });
    process.env.META_AD_ACCOUNT_ID = 'act_123';
    process.env.META_ADS_MANAGE_TOKEN = 'SPENDKEY';
    check('then it can be switched', boosts.saveLimits('', { mode: 'live' }).status.mode === 'live');
    check('another business does not get this account', /META_AD_ACCOUNT_ID_SHOP_B/.test(boosts.saveLimits('shop-b', { mode: 'live' }).error));
    check('a test approved after the switch does not become a real ad', (await approve(waiting.action.id)).action.status === 'failed');
    check('test ads do not use up the real limit', boosts.status('').left === 200);
    t.calls.length = 0;
    const real = await go({ postId: 'PAGE_3', total: '30' });
    check('a real ad uses the business\'s own account', real.boost.mode === 'live' && t.calls.some((c) => c.path === 'act_123/campaigns') && /act=123/.test(real.boost.manageUrl));
    check('the key is never in an address or a file', t.calls.every((c) => !c.url.includes('SPENDKEY') && c.auth === 'Bearer SPENDKEY')
      && !fs.readdirSync(path.join(root, 'actions')).some((f) => fs.readFileSync(path.join(root, 'actions', f), 'utf8').includes('SPENDKEY')) && !fs.readFileSync(path.join(root, 'logs', 'actions.log'), 'utf8').includes('SPENDKEY'));
    check('the real ad says what it can spend', /spends up to RM30/.test(real.action.result));
  }

  console.log('Made-up ads (demo)');
  {
    const { t, root, boosts } = setup();
    const file = path.join(root, 'actions', 'boosts.json');
    const ad = (id, endAt) => ({ id, demo: true, business: '', mode: 'live', state: 'running', post: { id: 'P', platform: 'facebook', text: 'x' }, totalSen: 5000, days: 5, startAt: t.time - 86400000, endAt, spentSen: 1000, reach: 50, meta: { campaign: `C_${id}`, adset: 'S', creative: 'R', ad: 'A' }, note: '', checkedAt: 0 });
    fs.writeFileSync(file, JSON.stringify([ad('d1', t.time + 86400000), ad('d2', t.time - 1000)]));
    t.calls.length = 0;
    await boosts.sync();
    const all = JSON.parse(fs.readFileSync(file, 'utf8'));
    check('a made-up ad is never asked about at Meta', t.calls.length === 0);
    check('a made-up ad past its last day finishes here, numbers kept', all.find((b) => b.id === 'd2').state === 'finished' && all.find((b) => b.id === 'd2').spentSen === 1000);
    check('a made-up ad still within its days stays running', all.find((b) => b.id === 'd1').state === 'running');
    const out = await boosts.stop('', 'd1', 'owner', 'test');
    check('stopping a made-up ad never calls Meta', !out.error && t.calls.length === 0 && boosts.list('').find((b) => b.id === 'd1').state === 'stopped');
  }

  ENV.forEach((k) => { delete process.env[k]; });
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
