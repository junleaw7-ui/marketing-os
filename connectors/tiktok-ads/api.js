// TikTok Spark Ads: pays TikTok to show a TikTok post the business already
// made (13 Dec 2026). Run only by app-ads.js after a person's Approve; no
// skill or model reaches it. Same safety as Meta: everything is made
// switched off, the budget and end date are read back, only then is it
// switched on (campaign last), and Marketing OS may stop an ad but never
// start one again or raise a budget.
//
// TikTok API for Business v1.3. The field names follow TikTok's guides
// (campaign/create, adgroup/create with BUDGET_MODE_TOTAL and
// SCHEDULE_START_END, ad/create with identity_type AUTH_CODE, tt_video
// authorize/info for the Spark Ads code, report/integrated/get). They have
// only been tried against the pretend TikTok in pretend.js: check them in
// TikTok's own guide before the first Real ad.
//
// Money: TikTok takes budgets in the account's currency (ringgit, with
// decimals) and reports spend the same way. Marketing OS keeps sen.
const MALAYSIA = '1733045'; // TikTok location id for Malaysia (check in TikTok's location list)
const AGES = ['AGE_18_24', 'AGE_25_34', 'AGE_35_44', 'AGE_45_54', 'AGE_55_100'];
const MIN_USD_DAY = 20; // ad group: more than USD 20 a day (TikTok help page)

const toRm = (sen) => (sen / 100).toFixed(2);
const toSen = (rm) => Math.round((parseFloat(rm) || 0) * 100);
// TikTok wants "YYYY-MM-DD HH:MM:SS" in UTC.
const stamp = (ms) => new Date(ms).toISOString().replace('T', ' ').slice(0, 19);

// A TikTok video link → its id. Short links (vm.tiktok.com) can't be read
// without opening them, so the full link is asked for.
function videoIdOf(link) {
  const m = String(link || '').match(/^https:\/\/(?:www\.)?tiktok\.com\/@[\w.-]+\/video\/(\d{8,25})/);
  return m ? m[1] : '';
}

function createTiktokAds({ settings = {}, fx, fetchImpl, pretend, labelFor = (b) => b || 'this business' }) {
  // The ad account belongs to one business (settings.json ads.liveBusiness);
  // others use the same names ending in _<BUSINESS>.
  function account(business) {
    const own = (business || '') === ((settings.ads && settings.ads.liveBusiness) || '');
    const suffix = own ? '' : `_${String(business).toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`;
    const id = String(process.env[`TIKTOK_ADVERTISER_ID${suffix}`] || '');
    const token = process.env[`TIKTOK_ADS_ACCESS_TOKEN${suffix}`] || '';
    const missing = [!/^\d+$/.test(id) && `TIKTOK_ADVERTISER_ID${suffix}`, !token && `TIKTOK_ADS_ACCESS_TOKEN${suffix}`].filter(Boolean);
    return { ready: !missing.length, id, token, reason: missing.length ? `${labelFor(business)} has no TikTok ad account connected yet (${missing.join(' and ')} in .env). The steps are in docs/APP_SETUP.md, under TikTok.` : '' };
  }

  // The smallest ad a day in sen, from today's dollar rate; null while no
  // rate has been read.
  function minDaySen() {
    const r = fx && fx.usdToMyr();
    return r ? Math.ceil(MIN_USD_DAY * r.rate * 100) : null;
  }

  function client(business, mode) {
    const acc = mode === 'live' ? account(business) : { ready: true, id: '7000000000000000000', token: 'test-mode' };
    if (!acc.ready) throw new Error(acc.reason);
    const doFetch = mode === 'live' ? (fetchImpl || globalThis.fetch) : pretend.fetchImpl;
    const custom = process.env.TIKTOK_API_BASE || '';
    const base = /^http:\/\/127\.0\.0\.1:\d+$/.test(custom) ? custom : 'https://business-api.tiktok.com'; // custom: tests only
    async function call(method, p, fields = {}) {
      const enc = (v) => (typeof v === 'string' ? v : JSON.stringify(v));
      const query = method === 'GET' ? `?${new URLSearchParams(Object.entries({ advertiser_id: acc.id, ...fields }).map(([k, v]) => [k, enc(v)]))}` : '';
      const res = await doFetch(`${base}/open_api/v1.3/${p}/${query}`, {
        method, headers: { 'Access-Token': acc.token, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(45000),
        ...(method === 'POST' ? { body: JSON.stringify({ advertiser_id: acc.id, ...fields }) } : {}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.code !== 0) throw new Error(String(data.message || `TikTok answered HTTP ${res.status}`).split(acc.token).join('[key]').slice(0, 400));
      return data.data || {};
    }
    return { id: acc.id, get: (p, f) => call('GET', p, f), post: (p, f) => call('POST', p, f) };
  }

  // Before anyone approves: the account works and pays in ringgit.
  async function checkAccount(api) {
    const d = await api.get('advertiser/info', { advertiser_ids: [api.id], fields: ['currency', 'status', 'name'] });
    const a = (d.list || [])[0] || {};
    if (a.currency !== 'MYR') return `The TikTok ad account pays in ${a.currency || 'an unknown currency'}. Ads from here need an account in ringgit (MYR).`;
    if (a.status !== 'STATUS_ENABLE') return 'TikTok says this ad account can\'t run ads right now. TikTok Ads Manager shows why.';
    return '';
  }

  // Makes everything switched off, reads it back, then switches it on.
  // keep(key, id) saves each id as soon as TikTok gives it, so a stop half-way
  // leaves a trace. Returns { asked } through state for the caller's clean-up.
  async function create(api, ad, keep, flags) {
    // The Spark Ads code lets this ad account use the post. It must be for
    // the post in the link (a code for another video is refused).
    await api.post('tt_video/authorize', { auth_code: ad.spark });
    const info = await api.get('tt_video/info', { auth_code: ad.spark });
    const item = (info.item_info || {}).item_id || '';
    const identity = (info.user_info || {}).identity_id || '';
    if (ad.mode === 'live' && item !== ad.post.ref) throw new Error('That Spark Ads code is for another TikTok video. Make the code on the post in the link.');
    if (!identity) throw new Error('TikTok did not say whose post this is.');
    const name = `Marketing OS ${ad.id}`;
    const camp = await api.post('campaign/create', { campaign_name: name, objective_type: 'REACH', budget_mode: 'BUDGET_MODE_INFINITE', operation_status: 'DISABLE' });
    keep('campaign', camp.campaign_id);
    const set = await api.post('adgroup/create', {
      campaign_id: camp.campaign_id, adgroup_name: name, placement_type: 'PLACEMENT_TYPE_NORMAL', placements: ['PLACEMENT_TIKTOK'],
      location_ids: [MALAYSIA], age_groups: AGES, budget_mode: 'BUDGET_MODE_TOTAL', budget: Number(toRm(ad.totalSen)),
      schedule_type: 'SCHEDULE_START_END', schedule_start_time: stamp(ad.startAt), schedule_end_time: stamp(ad.endAt),
      optimization_goal: 'REACH', billing_event: 'CPM', bid_type: 'BID_TYPE_NO_BID', operation_status: 'DISABLE',
    });
    keep('adgroup', set.adgroup_id);
    const made = await api.post('ad/create', {
      adgroup_id: set.adgroup_id,
      creatives: [{ ad_name: name, ad_format: 'SINGLE_VIDEO', identity_type: 'AUTH_CODE', identity_id: identity, tiktok_item_id: item || ad.post.ref, operation_status: 'DISABLE' }],
    });
    keep('ad', (made.ad_ids || [])[0]);

    // What TikTok kept must be what was approved.
    const g = ((await api.get('adgroup/get', { filtering: { adgroup_ids: [set.adgroup_id] } })).list || [])[0] || {};
    const c = ((await api.get('campaign/get', { filtering: { campaign_ids: [camp.campaign_id] } })).list || [])[0] || {};
    if (g.budget_mode !== 'BUDGET_MODE_TOTAL' || toSen(g.budget) !== ad.totalSen || c.budget_mode !== 'BUDGET_MODE_INFINITE') throw new Error(`TikTok kept a different budget (RM${toRm(toSen(g.budget))}, not RM${toRm(ad.totalSen)}).`);
    if (!(Math.abs(Date.parse(`${g.schedule_end_time}Z`) - ad.endAt) < 2 * 60 * 1000)) throw new Error('TikTok kept a different end date.');
    if (c.operation_status !== 'DISABLE' || g.operation_status !== 'DISABLE') throw new Error('TikTok did not keep the ad switched off while it was made.');

    await api.post('ad/status/update', { ad_ids: [(made.ad_ids || [])[0]], operation_status: 'ENABLE' });
    await api.post('adgroup/status/update', { adgroup_ids: [set.adgroup_id], operation_status: 'ENABLE' });
    if (flags.paused()) throw new Error('Sending was paused while the ad was being made.');
    flags.asked = true;
    await api.post('campaign/status/update', { campaign_ids: [camp.campaign_id], operation_status: 'ENABLE' });
  }

  async function switchOff(api, ext) {
    await api.post('campaign/status/update', { campaign_ids: [ext.campaign], operation_status: 'DISABLE' });
    const c = ((await api.get('campaign/get', { filtering: { campaign_ids: [ext.campaign] } })).list || [])[0] || {};
    return c.operation_status === 'DISABLE';
  }

  // What TikTok says now: on or off, review, spend and reach so far.
  async function read(api, ext) {
    const c = ((await api.get('campaign/get', { filtering: { campaign_ids: [ext.campaign] } })).list || [])[0] || {};
    const a = ((await api.get('ad/get', { filtering: { ad_ids: [ext.ad] } })).list || [])[0] || {};
    const r = ((await api.get('report/integrated/get', {
      report_type: 'BASIC', data_level: 'AUCTION_CAMPAIGN', dimensions: ['campaign_id'], metrics: ['spend', 'reach', 'clicks'],
      filtering: [{ field_name: 'campaign_ids', filter_type: 'IN', filter_value: JSON.stringify([ext.campaign]) }], query_lifetime: true,
    })).list || [])[0] || {};
    const m = r.metrics || {};
    const s = String(a.secondary_status || '');
    const state = c.operation_status !== 'ENABLE' ? 'stopped' : /NOT_APPROVED|REJECT/.test(s) ? 'rejected' : /AUDIT|REVIEW/.test(s) ? 'review' : 'running';
    return { state, spentSen: toSen(m.spend), reach: Number(m.reach) || 0, clicks: m.clicks === undefined ? null : Number(m.clicks) || 0, note: state === 'rejected' ? `TikTok did not allow this ad. ${a.reject_reason || 'TikTok Ads Manager shows why.'}` : '' };
  }

  // A TikTok link and its Spark Ads code, before anything is asked of TikTok.
  function readPost({ link, spark }) {
    const ref = videoIdOf(link);
    if (!ref) return { error: 'Paste the TikTok link of the post, for example https://www.tiktok.com/@yourshop/video/7300000000000000000.' };
    const code = String(spark || '').trim();
    if (!/^#?[A-Za-z0-9+/=_-]{8,200}$/.test(code)) return { error: 'Paste the post\'s Spark Ads code: in TikTok, open the post → ⋯ → Ad settings → Generate code.' };
    return { post: { ref, url: String(link).trim().split('?')[0] }, spark: code };
  }

  const manageUrl = () => 'https://ads.tiktok.com/i18n/manage/campaign';

  return { app: 'tiktok', account, minDaySen, client, checkAccount, create, switchOff, read, readPost, manageUrl, minDays: 1 };
}

module.exports = { createTiktokAds, videoIdOf, MIN_USD_DAY };
