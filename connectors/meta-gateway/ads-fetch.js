// Meta ad results, read only. Shared by the Meta gateway's ads_results tool
// (what skills see) and the dashboard server's Results page, so both read the
// same numbers. Only GET requests, only to the Graph API host (or a local
// test server on 127.0.0.1), only to the ad account's /insights endpoint,
// with the ads_read token. It cannot create, edit, pause or re-budget ads.
const VERSION = () => process.env.META_GRAPH_VERSION || 'v23.0';
const BASE = () => (/^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.META_GRAPH_BASE || '') ? process.env.META_GRAPH_BASE : 'https://graph.facebook.com');

const PRESETS = ['this_month', 'last_month', 'this_quarter', 'last_quarter', 'last_7d', 'last_30d'];
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const LEVELS = ['account', 'campaign', 'ad'];
// What each row carries. objective tells views apart from sales; actions and
// action_values hold results and sales value; purchase_roas is Meta's own
// ROAS for tracked purchases (website pixel, or a catalogue Meta can see).
const FIELDS = {
  account: 'spend,impressions,reach,frequency,clicks,ctr,cpm,actions,action_values,purchase_roas',
  campaign: 'campaign_id,campaign_name,objective,spend,impressions,reach,frequency,clicks,ctr,cpm,actions,action_values,purchase_roas',
  ad: 'campaign_name,ad_id,ad_name,objective,spend,impressions,reach,frequency,clicks,ctr,cpm,actions,action_values,purchase_roas',
};

function adsConfigured() {
  return Boolean(process.env.META_ADS_ACCESS_TOKEN && process.env.META_AD_ACCOUNT_ID);
}

// Either a date_preset, or an exact range (since/until, YYYY-MM-DD, as
// Meta's time_range) for the Results page's custom and compare ranges.
async function adsInsights({ preset = 'this_month', since, until, level = 'campaign', daily = false } = {}) {
  const token = process.env.META_ADS_ACCESS_TOKEN || '';
  const account = String(process.env.META_AD_ACCOUNT_ID || '').replace(/^act_/, '');
  if (!token || !account) throw new Error('No ad account is set up (META_AD_ACCOUNT_ID and META_ADS_ACCESS_TOKEN).');
  if (!/^\d+$/.test(account)) throw new Error('META_AD_ACCOUNT_ID must be the numeric ad account ID.');
  const range = since || until;
  if (range && !(DAY.test(since || '') && DAY.test(until || '') && since <= until)) throw new Error('since and until must be dates (YYYY-MM-DD), since first.');
  if (!range && !PRESETS.includes(preset)) throw new Error(`date_preset must be one of ${PRESETS.join(', ')}.`);
  if (!LEVELS.includes(level)) throw new Error(`level must be one of ${LEVELS.join(', ')}.`);
  const url = new URL(`${BASE()}/${VERSION()}/act_${account}/insights`);
  url.searchParams.set('level', level);
  url.searchParams.set('fields', FIELDS[level]);
  if (range) url.searchParams.set('time_range', JSON.stringify({ since, until }));
  else url.searchParams.set('date_preset', preset);
  url.searchParams.set('limit', '200');
  if (daily) url.searchParams.set('time_increment', '1');
  url.searchParams.set('access_token', token);
  const res = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(20000) });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) {
    const msg = (body.error && body.error.message) || `HTTP ${res.status}`;
    throw new Error(`Meta returned an error: ${String(msg).split(token).join('[token]')}`);
  }
  return body.data || [];
}

module.exports = { adsInsights, adsConfigured, PRESETS, LEVELS };
