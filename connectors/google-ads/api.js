// Google Ads for a YouTube video the business already put up (13 Dec 2026):
// a Demand Gen video ad with a total budget and an end date, both kept at
// Google, so it stops by itself even when this computer is off. Run only by
// app-ads.js after a person's Approve; no skill or model reaches it.
// Everything is made paused, the budget and end date are read back, and only
// then is the campaign switched on. Marketing OS may pause an ad but never
// start one again or raise a budget.
//
// Google Ads API (REST). The resource and field names follow Google's guides
// (campaignBudgets with period CUSTOM_PERIOD and total_amount_micros,
// DEMAND_GEN campaigns, demandGenVideoResponsiveAd, googleAds:search), checked
// against Google's published v26 schema on 23 Dec 2026 (v21 stopped on 5 Aug
// 2026). No Real ad has been made yet: only the pretend Google in pretend.js.
//
// Money: Google uses micros (1 ringgit = 1,000,000). Marketing OS keeps sen.
const MALAYSIA = 'geoTargetConstants/2458';
const MICROS = 10000; // per sen

const API_VERSION = 'v26';

const ymd = (ms) => new Date(ms + 8 * 3600e3).toISOString().slice(0, 10); // Malaysia date
const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

// A YouTube link → its video id.
function videoIdOf(link) {
  const s = String(link || '').trim();
  const m = s.match(/^https:\/\/(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/)([\w-]{11})/) || s.match(/^https:\/\/youtu\.be\/([\w-]{11})/);
  return m ? m[1] : '';
}

function createGoogleAds({ settings = {}, fetchImpl, pretend, mediaFile = () => null, labelFor = (b) => b || 'this business', tokenFor }) {
  function account(business) {
    const own = (business || '') === ((settings.ads && settings.ads.liveBusiness) || '');
    const suffix = own ? '' : `_${String(business).toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`;
    const id = String(process.env[`GOOGLE_ADS_CUSTOMER_ID${suffix}`] || '').replace(/-/g, '');
    const names = [`GOOGLE_ADS_CUSTOMER_ID${suffix}`, `GOOGLE_ADS_REFRESH_TOKEN${suffix}`, 'GOOGLE_OAUTH_CLIENT_ID', 'GOOGLE_OAUTH_CLIENT_SECRET'];
    const missing = names.filter((n) => (n.startsWith('GOOGLE_ADS_CUSTOMER_ID') ? !/^\d{10}$/.test(id) : !process.env[n]));
    return { ready: !missing.length, id, suffix, reason: missing.length ? `${labelFor(business)} has no Google Ads account connected yet (${missing.join(', ')} in .env). The steps are in docs/APP_SETUP.md, under YouTube and Google Ads.` : '' };
  }

  function client(business, mode) {
    const acc = mode === 'live' ? account(business) : { ready: true, id: '1234567890', suffix: '' };
    if (!acc.ready) throw new Error(acc.reason);
    const doFetch = mode === 'live' ? (fetchImpl || globalThis.fetch) : pretend.fetchImpl;
    const custom = process.env.GOOGLE_ADS_API_BASE || '';
    const base = /^http:\/\/127\.0\.0\.1:\d+$/.test(custom) ? custom : 'https://googleads.googleapis.com'; // custom: tests only
    const version = process.env.GOOGLE_ADS_API_VERSION || API_VERSION;
    async function call(p, body) {
      const token = mode === 'live' ? await tokenFor(`GOOGLE_ADS_REFRESH_TOKEN${acc.suffix}`) : 'test-mode';
      const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
      // Google retired developer tokens in September 2026 (access now belongs to the Cloud project); sent only if someone still has one.
      if (mode === 'live' && process.env.GOOGLE_ADS_DEVELOPER_TOKEN) headers['developer-token'] = process.env.GOOGLE_ADS_DEVELOPER_TOKEN;
      if (process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID) headers['login-customer-id'] = process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID.replace(/-/g, '');
      const res = await doFetch(`${base}/${version}/customers/${acc.id}/${p}`, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(45000) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.error) {
        const e = data.error || {};
        const detail = (((e.details || [])[0] || {}).errors || [])[0];
        throw new Error(String((detail && detail.message) || e.message || `Google answered HTTP ${res.status}`).split(token).join('[key]').slice(0, 400));
      }
      return data;
    }
    const search = async (query) => (await call('googleAds:search', { query })).results || [];
    const mutate = async (what, operations) => ((await call(`${what}:mutate`, { operations })).results || []).map((r) => r.resourceName);
    return { id: acc.id, search, mutate };
  }

  async function checkAccount(api) {
    const c = ((await api.search('SELECT customer.currency_code, customer.status FROM customer'))[0] || {}).customer || {};
    if (c.currencyCode !== 'MYR') return `The Google Ads account pays in ${c.currencyCode || 'an unknown currency'}. Ads from here need an account in ringgit (MYR).`;
    if (c.status !== 'ENABLED') return 'Google says this Google Ads account can\'t run ads right now. Google Ads shows why.';
    return '';
  }

  async function create(api, ad, keep, flags) {
    const name = `Marketing OS ${ad.id}`;
    const logo = mediaFile(ad.business, ad.logo);
    if (!logo) throw new Error('The logo photo was not found. Pick it again.');
    const endsAt = `${ymd(ad.endAt)} 23:59:59`;
    const [budget] = await api.mutate('campaignBudgets', [{ create: { name, totalAmountMicros: String(ad.totalSen * MICROS), period: 'CUSTOM_PERIOD', deliveryMethod: 'STANDARD', explicitlyShared: false } }]);
    keep('budget', budget);
    const [campaign] = await api.mutate('campaigns', [{
      create: {
        name, status: 'PAUSED', advertisingChannelType: 'DEMAND_GEN', campaignBudget: budget, targetSpend: {},
        startDateTime: `${ymd(ad.startAt)} 00:00:00`, endDateTime: endsAt, // whole days, in the account's time zone
        containsEuPoliticalAdvertising: 'DOES_NOT_CONTAIN_EU_POLITICAL_ADVERTISING',
      },
    }]);
    keep('campaign', campaign);
    const [group] = await api.mutate('adGroups', [{ create: { name, campaign, status: 'ENABLED' } }]);
    // Demand Gen takes its place on the ad group, not on the campaign.
    await api.mutate('adGroupCriteria', [{ create: { adGroup: group, location: { geoTargetConstant: MALAYSIA } } }]);
    const [video, logoAsset] = await api.mutate('assets', [
      { create: { name: `${name} video`, youtubeVideoAsset: { youtubeVideoId: ad.post.ref } } },
      { create: { name: `${name} logo`, imageAsset: { data: logo.data.toString('base64') } } },
    ]);
    await api.mutate('adGroupAds', [{
      create: {
        adGroup: group, status: 'ENABLED',
        // Since v26 Google writes text over the video unless told not to: show only the video that was approved.
        adGroupAdAssetAutomationSettings: [{ assetAutomationType: 'OVERLAY_TEXT_ON_VIDEOS', assetAutomationStatus: 'OPTED_OUT' }],
        ad: {
          name, finalUrls: [ad.landing],
          demandGenVideoResponsiveAd: {
            headlines: [{ text: clip(ad.headline, 40) }], longHeadlines: [{ text: clip(ad.headline, 90) }], descriptions: [{ text: clip(ad.description, 90) }],
            videos: [{ asset: video }], logoImages: [{ asset: logoAsset }], businessName: { text: clip(ad.businessName, 25) },
          },
        },
      },
    }]);

    // What Google kept must be what was approved.
    const row = (await api.search(`SELECT campaign.status, campaign.end_date_time, campaign_budget.total_amount_micros, campaign_budget.period FROM campaign WHERE campaign.resource_name = '${campaign}'`))[0] || {};
    const kept = Number((row.campaignBudget || {}).totalAmountMicros) / MICROS;
    if ((row.campaignBudget || {}).period !== 'CUSTOM_PERIOD' || kept !== ad.totalSen) throw new Error(`Google kept a different budget (RM${(kept / 100 || 0).toFixed(2)}, not RM${(ad.totalSen / 100).toFixed(2)}).`);
    if ((row.campaign || {}).endDateTime !== endsAt) throw new Error('Google kept a different end date.');
    if ((row.campaign || {}).status !== 'PAUSED') throw new Error('Google did not keep the campaign paused while it was made.');
    if (flags.paused()) throw new Error('Sending was paused while the ad was being made.');
    flags.asked = true;
    await api.mutate('campaigns', [{ update: { resourceName: campaign, status: 'ENABLED' }, updateMask: 'status' }]);
  }

  async function switchOff(api, ext) {
    await api.mutate('campaigns', [{ update: { resourceName: ext.campaign, status: 'PAUSED' }, updateMask: 'status' }]);
    const row = (await api.search(`SELECT campaign.status FROM campaign WHERE campaign.resource_name = '${ext.campaign}'`))[0] || {};
    return (row.campaign || {}).status === 'PAUSED';
  }

  async function read(api, ext) {
    const row = (await api.search(`SELECT campaign.status, campaign.primary_status, metrics.cost_micros, metrics.impressions, metrics.clicks FROM campaign WHERE campaign.resource_name = '${ext.campaign}'`))[0] || {};
    const c = row.campaign || {};
    const m = row.metrics || {};
    const p = String(c.primaryStatus || '');
    const state = c.status !== 'ENABLED' ? 'stopped' : p === 'NOT_ELIGIBLE' ? 'rejected' : p === 'PENDING' ? 'review' : 'running';
    return { state, spentSen: Math.round((Number(m.costMicros) || 0) / MICROS), reach: Number(m.impressions) || 0, clicks: m.clicks === undefined ? null : Number(m.clicks) || 0, note: state === 'rejected' ? 'Google did not allow this ad. Google Ads shows why.' : '' };
  }

  function readPost({ link, landing, headline, description, logo }) {
    const ref = videoIdOf(link);
    if (!ref) return { error: 'Paste the YouTube link of the video, for example https://youtu.be/abcdefghijk.' };
    const url = String(landing || '').trim();
    if (!/^https:\/\/[^\s/]+\.[^\s]+$/.test(url)) return { error: 'Type where people go when they tap, for example your shop\'s https:// address.' };
    const h = clip(headline, 40);
    if (h.length < 3) return { error: 'Type a short headline, up to 40 letters.' };
    const d = clip(description, 90);
    if (d.length < 3) return { error: 'Type one line about it, up to 90 letters.' };
    if (!/^[a-z0-9]{4,40}$/i.test(String(logo || ''))) return { error: 'Pick your logo from Photos & videos. Google shows it beside the ad.' };
    return { post: { ref, url: `https://youtu.be/${ref}` }, landing: url, headline: h, description: d, logo: String(logo) };
  }

  const manageUrl = () => 'https://ads.google.com/aw/campaigns';

  return { app: 'google', account, minDaySen: () => null, client, checkAccount, create, switchOff, read, readPost, manageUrl, minDays: 3 };
}

module.exports = { createGoogleAds, videoIdOf };
