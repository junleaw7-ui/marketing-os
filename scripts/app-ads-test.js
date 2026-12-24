// Tests for the one monthly pot (ad-budget.js) and ads on TikTok, YouTube
// and the guided apps (app-ads.js), against pretend apps: nothing reaches
// TikTok, Google, Shopee or Lazada and no money is spent.
// Run: npm run test:app-ads
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createActions } = require('../actions');
const { createAdBudget } = require('../ad-budget');
const { createAppAds } = require('../app-ads');
const { createBoosts } = require('../connectors/meta-ads/boosts');
const { createPretend } = require('../connectors/meta-ads/pretend');
const { createTiktokAds, videoIdOf: tiktokId } = require('../connectors/tiktok-ads/api');
const { createTiktokPretend } = require('../connectors/tiktok-ads/pretend');
const { createGoogleAds, videoIdOf: youtubeId } = require('../connectors/google-ads/api');
const { createGooglePretend } = require('../connectors/google-ads/pretend');
const { createFxRate } = require('../fx-rate');
const { createAppPosts } = require('../app-posts');

let passed = 0;
let failed = 0;
function check(name, cond) {
  if (cond) { passed += 1; console.log(`  ok  ${name}`); } else { failed += 1; console.log(`  FAIL ${name}`); }
}
const DAY = 864e5;
['TIKTOK_ADVERTISER_ID', 'TIKTOK_ADS_ACCESS_TOKEN', 'GOOGLE_ADS_CUSTOMER_ID', 'GOOGLE_ADS_DEVELOPER_TOKEN', 'META_AD_ACCOUNT_ID', 'META_ADS_MANAGE_TOKEN'].forEach((k) => { delete process.env[k]; });

const TT = 'https://www.tiktok.com/@apshop/video/7300000000000000001';
const YT = 'https://youtu.be/abcdefghijk';

function setup({ rate = 4.4, tiktok = {}, google = {} } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mos-appads-'));
  fs.mkdirSync(path.join(root, 'clients', 'shop-b'), { recursive: true });
  fs.mkdirSync(path.join(root, 'actions'));
  fs.mkdirSync(path.join(root, 'memory'));
  const t = { time: Date.parse('2026-12-10T02:00:00Z'), paused: false, calls: [] };
  const now = () => t.time;
  const actions = createActions(root);
  const fx = createFxRate({ root, now, fetchImpl: async () => { throw new Error('offline'); } });
  if (rate) fx.set(rate);
  const ttPretend = createTiktokPretend({ now, minDayRm: () => 20 * rate, ...tiktok });
  const gPretend = createGooglePretend(google);
  const watch = (p) => ({ fetchImpl: async (url, o = {}) => { t.calls.push({ url, method: o.method, body: o.body }); return p.fetchImpl(url, o); } });
  const adapters = {
    tiktok: createTiktokAds({ fx, pretend: watch(ttPretend) }),
    google: createGoogleAds({ pretend: watch(gPretend), mediaFile: (b, id) => (id === 'logo1' ? { data: Buffer.from('png') } : null) }),
  };
  let appAds;
  let boosts;
  const budget = createAdBudget({
    root, clientsDir: path.join(root, 'clients'), now,
    sources: [(b) => boosts.rows(b), (b) => appAds.rows(b)],
    minimums: { tiktok: (b, m) => adapters.tiktok.minDaySen(b, m) },
    liveReady: { meta: () => ({ ready: true }), tiktok: (b) => adapters.tiktok.account(b), google: (b) => adapters.google.account(b) },
  });
  appAds = createAppAds({ root, actions, budget, adapters, paused: () => t.paused, now });
  const metaPretend = createPretend({ now });
  boosts = createBoosts({
    root, clientsDir: path.join(root, 'clients'), settings: {}, actions, budget, labelFor: () => 'AP Hair', paused: () => t.paused, now,
    pretend: metaPretend, fetchImpl: async (url) => ({ ok: true, status: 200, json: async () => (url.includes('published_posts') ? { data: [{ id: 'PAGE_1', message: 'Hi', created_time: '2026-12-09T02:00:00+0000' }] } : { data: [] }) }),
    scheduler: { credsFor: () => ({ pageId: 'PAGE', token: 'K', igUserId: '' }), status: () => ({ linked: true }) },
  });
  const approve = (id) => actions.decide(id, 'approve', (a) => (appAds.isAppAd(a) ? appAds.run(a) : boosts.run(a)), 'owner');
  const go = async (body, business = '') => {
    const out = await appAds.prepare(business, body);
    if (out.error) return out;
    const done = await approve(out.action.id);
    return { ...out, done, ad: appAds.list(business).find((x) => x.id === out.action.payload.ad) };
  };
  const setPot = (body, business = '') => budget.save(business, body);
  return { root, t, actions, budget, appAds, boosts, adapters, ttPretend, gPretend, approve, go, setPot, fx };
}
const tiktokAd = (f = {}) => ({ app: 'tiktok', link: TT, spark: '#SparkCode7300000000000000001', total: '300', days: 3, ...f });
const googleAd = (f = {}) => ({ app: 'google', link: YT, landing: 'https://aphair.my/shop', headline: 'Dry hair? Start here', description: 'Our shampoo for dry hair, explained.', logo: 'logo1', total: '60', days: 3, ...f });

(async () => {
  console.log('The pot and its limits');
  {
    const { budget, root, setPot } = setup();
    const s = budget.status('');
    check('first limits: RM200 a month, Meta only, all in Test', s.month === 200 && s.apps.meta.on && s.apps.meta.perAd === 100 && !s.apps.tiktok.on && !s.apps.shopee.on && s.apps.meta.mode === 'test');
    fs.writeFileSync(path.join(root, 'memory', 'ad-limits.json'), JSON.stringify({ perAd: 15000, perMonth: 30000, mode: 'test' }));
    const old = budget.status('');
    check('limits saved before 13 Dec become the pot and Meta\'s cap', old.month === 300 && old.apps.meta.cap === 300 && old.apps.meta.perAd === 150);
    check('caps may add up to more than the pot', !setPot({ month: '300', apps: { meta: { cap: '200' }, tiktok: { cap: '300' }, shopee: { cap: '100' } } }).error);
    check('no cap may be higher than the pot', /can't be more than the month's RM300/.test(setPot({ apps: { tiktok: { cap: '301' } } }).error));
    check('the pot is never empty or huge', setPot({ month: '' }).error && setPot({ month: '0' }).error && setPot({ month: '99999' }).error);
    check('an empty cap switches that app off', setPot({ apps: { shopee: { cap: '' } } }).status.apps.shopee.on === false);
    check('guided apps have no Test or Real to pick', /Only Facebook/.test(setPot({ mode: { shopee: 'test' } }).error));
    check('Real needs the app\'s own account first', /TIKTOK_ADVERTISER_ID/.test(setPot({ mode: { tiktok: 'live' } }).error));
    check('each business has its own pot', budget.status('shop-b').month === 200);
    fs.writeFileSync(path.join(root, 'memory', 'ad-limits.json'), '{"month":"lots"}');
    check('a damaged file means the small first limits', budget.status('').month === 200 && budget.status('').apps.meta.cap === 200);
  }

  console.log('TikTok\'s smallest ad');
  {
    const { budget, setPot, appAds } = setup({ rate: 4.4 });
    setPot({ month: '500', apps: { tiktok: { cap: '400' } } });
    const tk = budget.status('').apps.tiktok;
    check('smallest a day from today\'s rate: USD 20 × 4.4 = RM88', tk.minDay === 88);
    check('the most for one TikTok ad starts at 3 days of that, to whole RM10', tk.perAd === 270 && !tk.perAdSet);
    check('too little for the days is refused before anyone approves', /at least RM264/.test((await appAds.prepare('', tiktokAd({ total: '200' }))).error));
    const none = setup({ rate: 0 });
    none.setPot({ month: '500', apps: { tiktok: { cap: '400' } } });
    check('no rate read: TikTok is refused, nothing is guessed', /rate could not be read/.test((await none.appAds.prepare('', tiktokAd())).error));
  }

  console.log('Who may approve');
  {
    const { appAds, setPot, budget } = setup();
    setPot({ month: '500', apps: { meta: { cap: '200' }, tiktok: { cap: '300', perAd: '300' }, shopee: { cap: '50' } } });
    const fits = await appAds.prepare('', tiktokAd());
    check('within the limits: anyone on the team approves', fits.check.owner === '' && appAds.ownerNeeded(fits.action) === '');
    const overCap = await appAds.prepare('', { app: 'shopee', total: '80', days: 7 });
    check('over the app\'s cap: only the owner, and the check says by how much', /Only the owner/.test(overCap.check.owner) && /RM30 over this month's Shopee cap of RM50/.test(overCap.check.owner) && /Only the owner/.test(appAds.ownerNeeded(overCap.action)));
    check('over the pot: nobody, the owner raises it first', /raises the month's money in Settings first/.test((await appAds.prepare('', { app: 'shopee', total: '501', days: 7 })).error));
    check('an app with no cap is off', /are off/.test((await appAds.prepare('', { app: 'lazada', total: '20', days: 7 })).error));
    check('the status says how much each app has left', budget.status('').apps.shopee.capLeft === 50);
  }

  console.log('TikTok: made off, read back, then on');
  {
    const { go, setPot, t, ttPretend, appAds, budget } = setup();
    setPot({ month: '500', apps: { tiktok: { cap: '400', perAd: '400' } } });
    const r = await go(tiktokAd());
    check('the ad is made and the action done', r.done.action.status === 'done' && /No money is spent/.test(r.done.action.result));
    const posts = t.calls.filter((c) => c.method === 'POST').map((c) => [new URL(c.url).pathname.replace('/open_api/v1.3/', ''), JSON.parse(c.body)]);
    const creates = posts.filter(([p]) => /create/.test(p));
    check('the Spark Ads code is used first', posts[0][0] === 'tt_video/authorize/');
    check('campaign, ad group and ad are all made switched off', creates.length === 3 && creates.every(([p, b]) => b.operation_status === 'DISABLE' || (b.creatives || [])[0].operation_status === 'DISABLE'));
    const group = creates.find(([p]) => p === 'adgroup/create/')[1];
    check('a total budget in ringgit with a start and end', group.budget_mode === 'BUDGET_MODE_TOTAL' && group.budget === 300 && group.schedule_type === 'SCHEDULE_START_END');
    const ons = posts.filter(([p, b]) => /status\/update/.test(p) && b.operation_status === 'ENABLE').map(([p]) => p);
    check('switched on only after the read back, the campaign last', ons.join() === 'ad/status/update/,adgroup/status/update/,campaign/status/update/');
    check('it counts against the pot at once', budget.status('').test.left === 200 && budget.status('').apps.tiktok.capLeft === 100);
    check('Test reports nothing spent and nobody reached', r.ad.spent === 0 && r.ad.reach === 0);
    check('the same post can\'t get a second ad', /already has an ad/.test((await appAds.prepare('', tiktokAd({ total: '100', days: 1 }))).error));
    t.time += 2 * 60 * 1000;
    await appAds.sync();
    check('after TikTok\'s review it is running', appAds.list('')[0].state === 'running');
    const stopped = await appAds.stop('', r.ad.id, 'Aina (Worker)');
    check('a worker can stop it and TikTok says it is off', stopped.ad.state === 'stopped' && Object.values(ttPretend.nodes()).some((x) => x.type === 'campaign' && x.operation_status === 'DISABLE'));
    check('stopped is final here: there is no start again', !stopped.ad.canStop && appAds.list('')[0].state === 'stopped');
    check('a stopped ad still holds its budget until its spend is final', budget.status('').test.left === 200);
    t.time += 6 * DAY;
    await appAds.sync({ maxAge: 0 });
    check('after it ends, what was really spent counts (Test: nothing)', budget.status('').test.left === 500 && appAds.list('')[0].state === 'finished');
  }
  {
    const { go, setPot, t } = setup();
    setPot({ month: '500', apps: { tiktok: { cap: '400', perAd: '400' } } });
    check('a TikTok link the app can\'t read', /Paste the TikTok link/.test((await go(tiktokAd({ link: 'https://vm.tiktok.com/xyz' }))).error));
    check('no Spark Ads code', /Spark Ads code/.test((await go(tiktokAd({ spark: '' }))).error));
    const usd = setup({ tiktok: { currency: 'USD' } });
    usd.setPot({ month: '500', apps: { tiktok: { cap: '400', perAd: '400' } } });
    check('an account not in ringgit is refused', /pays in USD/.test((await usd.appAds.prepare('', tiktokAd())).error));
    check('reading links', tiktokId(TT) === '7300000000000000001' && !tiktokId('https://evil.com/@a/video/123456789') && youtubeId('https://www.youtube.com/shorts/abcdefghijk') === 'abcdefghijk' && youtubeId('https://youtu.be/abcdefghijk') === 'abcdefghijk' && !youtubeId('https://youtube.com.evil/watch?v=abcdefghijk'));
  }

  console.log('When something goes wrong');
  {
    const { setPot, appAds, actions, t, ttPretend, budget } = setup();
    setPot({ month: '500', apps: { tiktok: { cap: '400', perAd: '400' } } });
    const out = await appAds.prepare('', tiktokAd());
    t.paused = true;
    const r = await actions.decide(out.action.id, 'approve', (a) => appAds.run(a), 'owner');
    check('paused: nothing is made and nothing counts', r.action.status === 'failed' && /paused/.test(r.action.result) && !Object.keys(ttPretend.nodes()).some((k) => /^\d/.test(k)) && budget.status('').test.left === 500);
    t.paused = false;
    // A code for another video is refused in Real; here TikTok's own refusal
    // half-way: what was made so far is switched off and nothing counts.
    const two = await appAds.prepare('', tiktokAd());
    const keep = ttPretend.fetchImpl;
    const r2 = await actions.decide(two.action.id, 'approve', (a) => {
      ttPretend.fetchImpl = async (url, o) => (/ad\/create/.test(url) ? { ok: true, status: 200, json: async () => ({ code: 40002, message: 'Video not eligible' }) } : keep(url, o));
      return appAds.run(a);
    }, 'owner');
    ttPretend.fetchImpl = keep;
    const made = Object.values(ttPretend.nodes()).filter((x) => x.type === 'campaign');
    check('refused half-way: failed, switched off, not counted', r2.action.status === 'failed' && /did not start/.test(r2.action.result) && /Video not eligible/.test(r2.action.result) && made.every((x) => x.operation_status === 'DISABLE') && budget.status('').test.left === 500);
  }
  {
    // Damaged store: no new ads, because the pot can't be counted.
    const { setPot, appAds, root } = setup();
    setPot({ month: '500', apps: { shopee: { cap: '100' } } });
    fs.writeFileSync(path.join(root, 'actions', 'app-ads.json'), '[{"id"');
    let threw = false;
    try { await appAds.prepare('', { app: 'shopee', total: '20', days: 7 }); } catch (err) { threw = true; }
    check('a damaged ad list stops new ads', threw);
  }
  {
    // Cut off while being made: switched off on the next start, never finished.
    const { setPot, appAds, root, ttPretend, adapters } = setup();
    setPot({ month: '500', apps: { tiktok: { cap: '400', perAd: '400' } } });
    const api = adapters.tiktok.client('', 'test');
    const camp = await api.post('campaign/create', { campaign_name: 'x', objective_type: 'REACH', budget_mode: 'BUDGET_MODE_INFINITE', operation_status: 'DISABLE' });
    await api.post('campaign/status/update', { campaign_ids: [camp.campaign_id], operation_status: 'ENABLE' });
    fs.writeFileSync(path.join(root, 'actions', 'app-ads.json'), JSON.stringify([{ id: 'cut1', business: '', app: 'tiktok', way: 'server', mode: 'test', state: 'making', totalSen: 30000, days: 3, startAt: Date.parse('2026-12-10T02:00:00Z'), endAt: Date.parse('2026-12-13T02:00:00Z'), spentSen: 0, ext: { campaign: camp.campaign_id }, post: {} }]));
    check('recover finds it', (await appAds.recover()) === 1);
    check('it is switched off and marked failed', appAds.list('')[0].state === 'failed' && ttPretend.nodes()[camp.campaign_id].operation_status === 'DISABLE');
  }

  console.log('YouTube with Google Ads');
  {
    const { go, setPot, t, gPretend, budget } = setup();
    setPot({ month: '500', apps: { google: { cap: '100' } } });
    check('at least 3 days for a total budget', /Pick 3 to 30 days/.test((await go(googleAd({ days: 2 }))).error));
    check('needs the landing page, a headline, one line and the logo', /https:\/\//.test((await go(googleAd({ landing: 'aphair' }))).error) && /headline/.test((await go(googleAd({ headline: '' }))).error) && /logo/.test((await go(googleAd({ logo: '' }))).error));
    const r = await go(googleAd());
    check('the ad is made', r.done.action.status === 'done');
    const ops = t.calls.filter((c) => /:mutate/.test(c.url)).map((c) => [c.url.match(/(\w+):mutate/)[1], JSON.parse(c.body).operations[0]]);
    const bud = ops.find(([w]) => w === 'campaignBudgets')[1].create;
    check('a total budget in micros with CUSTOM_PERIOD', bud.period === 'CUSTOM_PERIOD' && bud.totalAmountMicros === '60000000');
    const camp = ops.find(([w, o]) => w === 'campaigns' && o.create)[1].create;
    check('the campaign is made paused with an end date, then switched on last', camp.status === 'PAUSED' && /^\d{4}-\d\d-\d\d 23:59:59$/.test(camp.endDateTime) && !camp.endDate && ops[ops.length - 1][0] === 'campaigns' && ops[ops.length - 1][1].update.status === 'ENABLED');
    check('Malaysia only, set on the ad group', ops.some(([w, o]) => w === 'adGroupCriteria' && ((o.create || {}).location || {}).geoTargetConstant === 'geoTargetConstants/2458') && !ops.some(([w]) => w === 'campaignCriteria'));
    check('Google writes no text over the video', ops.some(([w, o]) => w === 'adGroupAds' && ((o.create || {}).adGroupAdAssetAutomationSettings || []).some((x) => x.assetAutomationType === 'OVERLAY_TEXT_ON_VIDEOS' && x.assetAutomationStatus === 'OPTED_OUT')));
    check('it shows the YouTube video', ops.some(([w, o]) => w === 'assets' && ((o.create || {}).youtubeVideoAsset || {}).youtubeVideoId === 'abcdefghijk'));
    check('it counts against the pot', budget.status('').test.left === 440);
    check('the preview shows the headline and where people go', /Dry hair\? Start here/.test(r.action.preview) && /aphair\.my\/shop/.test(r.action.preview));
  }

  console.log('Guided: Shopee, Lazada, Xiaohongshu');
  {
    const { go, setPot, appAds, budget, actions } = setup();
    setPot({ month: '300', apps: { meta: { cap: '200' }, shopee: { cap: '100' } } });
    const r = await go({ app: 'shopee', total: '60', days: 7, link: 'https://shopee.com.my/product/1/2' });
    check('Approve holds the money and says to put it in on Shopee', r.done.action.status === 'done' && /is held for Shopee/.test(r.done.action.result) && r.ad.state === 'opened' && /seller\.shopee/.test(r.ad.openUrl));
    check('the held amount counts in the real pot (guided money is always real)', budget.status('').real.left === 240 && budget.status('').apps.shopee.mode === 'live');
    check('more than approved can\'t be typed', /more than the RM60 approved/.test(appAds.putIn('', r.ad.id, '61', 'Aina').error));
    const p = appAds.putIn('', r.ad.id, '50', 'Aina (Worker)');
    check('what was put in replaces the hold', p.ad.state === 'running' && budget.status('').real.left === 250);
    check('it can\'t be typed twice', /already in/.test(appAds.putIn('', r.ad.id, '10', 'Aina').error));
    check('it ended: more than put in is refused', /more than the RM50/.test(appAds.ended('', r.ad.id, '51', 'Aina').error));
    const e = appAds.ended('', r.ad.id, '42.50', 'Aina (Worker)');
    check('what it really spent settles it', e.ad.state === 'finished' && budget.status('').real.left === 257.5);
    check('server-only actions refuse guided ads', /Stop it in Shopee itself/.test((await appAds.stop('', r.ad.id, 'x')).error));
    const z = await go({ app: 'shopee', total: '20', days: 3 });
    check('nothing put in: the hold goes back to the pot', appAds.putIn('', z.ad.id, '0', 'Aina').ad.state === 'cancelled' && budget.status('').real.left === 257.5);
    check('a link that is not https is refused', /https:\/\//.test((await appAds.prepare('', { app: 'shopee', total: '10', days: 3, link: 'javascript:alert(1)' })).error));
  }

  console.log('One pot across every app');
  {
    const { go, setPot, boosts, budget, approve } = setup();
    setPot({ month: '300', apps: { meta: { cap: '200' }, tiktok: { cap: '300', perAd: '300' }, shopee: { cap: '100' } } });
    const meta = await boosts.prepare('', { postId: 'PAGE_1', total: '100', days: 5 });
    await approve(meta.action.id);
    await go(tiktokAd({ total: '190', days: 2 }));
    check('Meta and TikTok in Test share the test pot', budget.status('').test.left === 10);
    check('Meta now sees only what is left in the pot', /Only RM10 is left/.test((await boosts.prepare('', { postId: 'PAGE_1', total: '50', days: 5 })).error));
    const one = await go({ app: 'shopee', total: '100', days: 7 });
    check('real money (Shopee) has its own count', one.done.action.status === 'done' && budget.status('').real.left === 200);
  }

  console.log('Videos to the TikTok inbox and YouTube');
  {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mos-appposts-'));
    fs.mkdirSync(path.join(root, 'actions'));
    const video = path.join(root, 'v.mp4');
    fs.writeFileSync(video, Buffer.alloc(2048, 1));
    const items = [{ id: 'vid1', kind: 'video', file: 'v.mp4', check: 'real' }, { id: 'vid2', kind: 'video', file: 'v.mp4', check: 'pending' }, { id: 'pic1', kind: 'photo', file: 'p.jpg', check: 'real' }];
    const media = { list: () => items, fileOf: (b, id) => (items.some((i) => i.id === id) ? { path: video, mime: 'video/mp4' } : null) };
    const actions = createActions(root);
    const calls = [];
    let ytPrivacy = 'private';
    const fetchImpl = async (url, o = {}) => {
      calls.push({ url, method: o.method, headers: o.headers || {}, body: o.body });
      const res = (body, extra = {}) => ({ ok: true, status: 200, headers: { get: (h) => extra[h.toLowerCase()] || null }, json: async () => body });
      if (/inbox\/video\/init/.test(url)) return res({ data: { publish_id: 'p1', upload_url: 'https://open-upload.tiktokapis.com/video/?id=1' }, error: { code: 'ok' } });
      if (/open-upload\.tiktokapis/.test(url)) return res({});
      if (/uploadType=resumable/.test(url)) return res({}, { location: 'https://www.googleapis.com/upload/youtube/v3/videos?upload_id=abc' });
      if (/upload_id=abc/.test(url)) return res({ id: 'yt123', status: { privacyStatus: ytPrivacy } });
      return { ok: false, status: 404, headers: { get: () => null }, json: async () => ({}) };
    };
    const env = { TIKTOK_CLIENT_KEY: 'k', TIKTOK_CLIENT_SECRET: 's', TIKTOK_POST_REFRESH_TOKEN: 'r', GOOGLE_OAUTH_CLIENT_ID: 'c', GOOGLE_OAUTH_CLIENT_SECRET: 's', YOUTUBE_REFRESH_TOKEN: 'r' };
    let linked = false;
    const posts = createAppPosts({ actions, media, tokens: { tiktok: async () => 'TT-KEY', google: async () => 'G-KEY' }, isLinked: () => linked, fetchImpl, fitVideo: async (f) => ({ ok: true, fixed: false, was: [], problems: [], file: f }) });
    check('not connected: says which .env names are missing', /TIKTOK_POST_REFRESH_TOKEN/.test((await posts.prepare('', { app: 'tiktok', mediaId: 'vid1' })).error));
    Object.assign(process.env, env);
    check('keys but switched off in Connected apps: refused', /Connected apps/.test((await posts.prepare('', { app: 'tiktok', mediaId: 'vid1' })).error));
    linked = true;
    check('videos only, and only a checked one', /videos only/.test((await posts.prepare('', { app: 'tiktok', mediaId: 'pic1' })).error) && /Check the video first/.test((await posts.prepare('', { app: 'youtube', mediaId: 'vid2' })).error));
    const tt = (await posts.prepare('', { app: 'tiktok', mediaId: 'vid1', text: 'Dry hair? Try this.' }));
    check('preparing sends nothing', tt.action.status === 'pending' && calls.length === 0 && /inbox as a draft/.test(tt.action.preview));
    const ttDone = await actions.decide(tt.action.id, 'approve', (a) => posts.run(a), 'owner');
    check('TikTok: one upload to the inbox, the key never in the result', ttDone.action.status === 'done' && /inbox as a draft/.test(ttDone.action.result) && calls.some((c) => /open-upload/.test(c.url) && c.method === 'PUT') && !/TT-KEY/.test(JSON.stringify(ttDone.action)));
    // YouTube posts itself (23 Dec 2026): public, unlisted or private, now
    // or at a time YouTube keeps; the link comes back for the post.
    const ytPrep = (o) => posts.prepare('', { app: 'youtube', mediaId: 'vid1', ...o });
    const lastStart = () => JSON.parse(calls.filter((c) => /uploadType=resumable/.test(c.url)).pop().body);
    const yt = await ytPrep({ text: 'Dry hair? Try this.', draft: 'd1.md' });
    check('YouTube: public unless picked otherwise, and the preview says so', yt.action.payload.visibility === 'public' && /for everyone/.test(yt.action.preview));
    ytPrivacy = 'public';
    const ytDone = await actions.decide(yt.action.id, 'approve', (a) => posts.run(a), 'owner');
    const start = calls.find((c) => /uploadType=resumable/.test(c.url));
    check('YouTube: asked for public, and the result has the video\'s link', JSON.parse(start.body).status.privacyStatus === 'public' && ytDone.action.status === 'done' && /youtube\.com\/watch\?v=yt123/.test(ytDone.action.result));
    check('the same post\'s video is not sent to YouTube twice', /already on YouTube: https:\/\/www\.youtube\.com\/watch\?v=yt123/.test((await ytPrep({ draft: 'd1.md' })).error || ''));
    // Prepared twice before either was approved (24 Dec 2026).
    for (const app of ['youtube', 'tiktok']) {
      const twin = () => posts.prepare('', { app, mediaId: 'vid1', draft: 'twin.md' }); // eslint-disable-line no-loop-func
      const one = await twin(); const two = await twin();
      const both = await Promise.all([one, two].map((x) => actions.decide(x.action.id, 'approve', (a) => posts.run(a), 'owner')));
      check(`${app}: two approvals of the same video send it once`, both.filter((x) => x.action.status === 'done').length === 1 && both.some((x) => x.action.status === 'failed' && /not sent a second time/.test(x.action.result)));
    }
    check('who can see it must be Public, Unlisted or Private', /Public, Unlisted or Private/.test((await ytPrep({ draft: 'd3.md', visibility: 'everyone' })).error || ''));
    check('a time too soon, or a time with Unlisted, is refused', /at least 2 minutes/.test((await ytPrep({ draft: 'd3.md', publishAt: new Date(Date.now() + 30000).toISOString() })).error || '')
      && /For Unlisted or Private/.test((await ytPrep({ draft: 'd3.md', visibility: 'unlisted', publishAt: new Date(Date.now() + 864e5).toISOString() })).error || ''));
    ytPrivacy = 'private';
    const yt2 = await ytPrep({ draft: 'd2.md', visibility: 'unlisted' });
    const yt2Done = await actions.decide(yt2.action.id, 'approve', (a) => posts.run(a), 'owner');
    check('YouTube kept it private (an app Google has not reviewed): it is up, and the person is told to change it in Studio', lastStart().status.privacyStatus === 'unlisted' && yt2Done.action.status === 'done' && /kept it private/.test(yt2Done.action.result) && /studio\.youtube\.com\/video\/yt123/.test(yt2Done.action.result));
    const later = new Date(Date.now() + 864e5).toISOString();
    const yt4 = await ytPrep({ draft: 'd4.md', publishAt: later });
    const yt4Done = await actions.decide(yt4.action.id, 'approve', (a) => posts.run(a), 'owner');
    check('At a time: private now, and YouTube itself makes it public then', /public on/.test(yt4.action.summary) && lastStart().status.privacyStatus === 'private' && lastStart().status.publishAt === later && /private until/.test(yt4Done.action.result) && /watch\?v=yt123/.test(yt4Done.action.result));
    ytPrivacy = 'unlisted';
    const yt5 = await ytPrep({ draft: 'd5.md', visibility: 'private' });
    const yt5Done = await actions.decide(yt5.action.id, 'approve', (a) => posts.run(a), 'owner');
    check('YouTube made it something else: failed, and the person is told to look now', yt5Done.action.status === 'failed' && /made it unlisted, not private/.test(yt5Done.action.result));
    ytPrivacy = 'private';
    const old = await posts.run({ business: '', payload: { app: 'youtube', mediaId: 'vid1', title: 'Serum', text: '' } });
    check('an approval from before 23 Dec (no visibility) stays private', lastStart().status.privacyStatus === 'private' && /\(private\)/.test(old));
    check('a video not made with AI is not marked', JSON.parse(start.body).status.containsSyntheticMedia === undefined);
    // An Ad film version (15 Dec 2026): YouTube is told it is made with AI,
    // and the TikTok preview reminds the person to switch on its AI label.
    ytPrivacy = 'private';
    items.push({ id: 'film1', kind: 'video', file: 'v.mp4', check: 'ok', source: 'film', aiMade: true });
    const yt3 = (await posts.prepare('', { app: 'youtube', mediaId: 'film1' }));
    check('AI video: the YouTube preview says it is marked', /altered or synthetic/.test(yt3.action.preview));
    await actions.decide(yt3.action.id, 'approve', (a) => posts.run(a), 'owner');
    const start3 = calls.filter((c) => /uploadType=resumable/.test(c.url)).pop();
    check('AI video: YouTube is asked to mark it as synthetic', JSON.parse(start3.body).status.containsSyntheticMedia === true);
    // TikTok's own video rules (22 Dec 2026): a video it can't take is refused
    // before approval; one that was made again to fit is the one sent.
    const strict = createAppPosts({ actions, media, tokens: { tiktok: async () => 'TT-KEY', google: async () => 'G-KEY' }, isLinked: () => true, fetchImpl, fitVideo: async () => ({ ok: false, fixed: false, was: [], problems: ['it is 1.0 seconds long (at least 3)'] }) });
    check('TikTok: a video it can\'t take is refused before approval, with the reason', /TikTok can't take this video: it is 1.0 seconds long/.test((await strict.prepare('', { app: 'tiktok', mediaId: 'vid1' })).error || ''));
    check('YouTube does not use TikTok\'s rules', Boolean((await strict.prepare('', { app: 'youtube', mediaId: 'vid1' })).action));
    check('AI video: the TikTok preview asks for its AI label', /AI-generated content/.test((await posts.prepare('', { app: 'tiktok', mediaId: 'film1' })).action.preview));

    // Views of pasted video links, read only (13 Dec 2026).
    const { youtubeId, tiktokId } = require('../app-posts');
    check('video ids from YouTube and TikTok links', youtubeId('https://youtu.be/dQw4w9WgXcQ?t=3') === 'dQw4w9WgXcQ' && youtubeId('https://www.youtube.com/shorts/abc12345') === 'abc12345' && youtubeId('https://www.youtube.com/watch?v=zz99zz99') === 'zz99zz99' && tiktokId('https://www.tiktok.com/@aphair/video/7311111111111111111?lang=en') === '7311111111111111111' && !youtubeId('https://example.com/watch?v=x') && !tiktokId('https://www.tiktok.com/@aphair'));
    const reads = [];
    const viewsFetch = async (url, o = {}) => {
      reads.push({ url, method: o.method || 'GET', body: o.body || '' });
      const res = (body) => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => body });
      if (/youtube\/v3\/videos\?part=statistics/.test(url)) return res({ items: [{ id: 'dQw4w9WgXcQ', statistics: { viewCount: '1500', likeCount: '40', commentCount: '3' } }] });
      if (/v2\/video\/query/.test(url)) return res({ data: { videos: [{ id: '7311111111111111111', view_count: 900, like_count: 70, share_url: 'https://www.tiktok.com/@aphair/video/7311111111111111111' }] }, error: { code: 'ok' } });
      return { ok: false, status: 404, headers: { get: () => null }, json: async () => ({}) };
    };
    const viewer = createAppPosts({ actions, media, tokens: { tiktok: async () => 'TT-KEY', google: async () => 'G-KEY' }, isLinked: () => true, fetchImpl: viewsFetch });
    const got = await viewer.readViews('', ['https://youtu.be/dQw4w9WgXcQ', 'https://www.tiktok.com/@aphair/video/7311111111111111111', 'https://instagram.com/p/x']);
    const ytv = got.find((i) => i.platform === 'youtube'); const ttv = got.find((i) => i.platform === 'tiktok');
    check('YouTube views read by video id, numbers as numbers', ytv && ytv.metrics.views === 1500 && ytv.metrics.likes === 40 && ytv.metrics.comments === 3);
    check('TikTok views read; a number TikTok did not give is left out, never 0', ttv && ttv.metrics.views === 900 && ttv.metrics.likes === 70 && !('comments' in ttv.metrics));
    check('only reads: no upload, no post', reads.every((r) => !/upload|publish/.test(r.url)) && reads.length === 2);
    const { postResults } = require('../results');
    const r = postResults({ tasks: [{ id: 't1', topic: 'Serum', platform: 'YouTube', link: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', done: true }], insights: got })[0];
    check('a YouTube post with its link gets its views', r.results && r.results.views === 1500 && r.results.source === 'meta');
    Object.keys(env).forEach((k) => { delete process.env[k]; });
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
})();
