// Ad results for the dashboard: every number here is worked out by code from
// Meta's insights rows (or the sample ad account), never by the model.
//
// - goalOf: what a campaign is for, from Meta's objective: views (awareness),
//   traffic (visits to the website or Shopee), chats (messages), leads, or
//   sales. Each goal has its own result and its own measure.
// - Sales value and ROAS come only from what Meta tracks (website pixel). Shopee
//   sales Meta can't see are entered by the owner and only counted in the
//   month's "ROAS including sales you entered", never per campaign.
// - Verdicts follow the written rules in RULES below; the system only
//   advises. Budgets are changed by the owner in Ads Manager.
// - Per-business settings (monthly budget, targets, sales entered) live in
//   memory/ads-settings.json (Pixel & Co.) or clients/<name>/ads-settings.json.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const GOALS = {
  sales: { label: 'Sales', result: 'orders', unit: 'per order' },
  traffic: { label: 'Visits', result: 'link clicks', unit: 'per click' },
  chats: { label: 'Chats', result: 'chats started', unit: 'per chat' },
  leads: { label: 'Leads', result: 'leads', unit: 'per lead' },
  views: { label: 'Views', result: 'people reached', unit: 'per 1,000 reached' },
};

const PURCHASE = ['purchase', 'offsite_conversion.fb_pixel_purchase', 'omni_purchase', 'onsite_web_purchase'];
const CHAT = ['onsite_conversion.messaging_conversation_started_7d'];
const LEAD = ['lead', 'onsite_conversion.lead_grouped', 'offsite_conversion.fb_pixel_lead'];

// The rules behind each verdict, shown to the owner on the Results page.
const RULES = {
  minResults: 5, // fewer results than this: too early to judge
  overTarget: 1.2, // cost per result more than 20% over target: over target
  tiringFrequency: 3.5, // the average person has seen it this often: tiring
  raiseFrequency: 3, // only suggest raising when frequency is below this
  raiseMax: 0.2, // raise a working campaign by at most 20% at a time
  noResultSpend: 50, // RM spent with no result (when no target is set)
};

const num = (v) => (v === undefined || v === null || v === '' ? 0 : Number(v) || 0);
const round2 = (v) => Math.round(v * 100) / 100;

function actionValue(list, types) {
  if (!Array.isArray(list)) return 0;
  for (const t of types) {
    const hit = list.find((a) => a.action_type === t);
    if (hit) return num(hit.value);
  }
  return 0;
}

// What the campaign is for. Meta's newer objectives (OUTCOME_*) and older
// ones both map; an engagement campaign that starts chats counts as chats.
function goalOf(row) {
  const o = String(row.objective || '').toUpperCase();
  const chats = actionValue(row.actions, CHAT);
  if (['OUTCOME_SALES', 'CONVERSIONS', 'PRODUCT_CATALOG_SALES'].includes(o)) return 'sales';
  if (['OUTCOME_LEADS', 'LEAD_GENERATION'].includes(o)) return 'leads';
  if (['MESSAGES'].includes(o) || (['OUTCOME_ENGAGEMENT', 'POST_ENGAGEMENT'].includes(o) && chats > 0)) return 'chats';
  if (['OUTCOME_TRAFFIC', 'LINK_CLICKS'].includes(o)) return 'traffic';
  if (['OUTCOME_AWARENESS', 'REACH', 'BRAND_AWARENESS', 'VIDEO_VIEWS'].includes(o)) return 'views';
  if (chats > 0) return 'chats';
  return 'views';
}

function normaliseCampaign(row) {
  const goal = goalOf(row);
  const spend = num(row.spend);
  const reach = num(row.reach);
  let results;
  if (goal === 'sales') results = actionValue(row.actions, PURCHASE);
  else if (goal === 'chats') results = actionValue(row.actions, CHAT);
  else if (goal === 'leads') results = actionValue(row.actions, LEAD);
  else if (goal === 'traffic') results = actionValue(row.actions, ['link_click']) || num(row.clicks);
  else results = reach;
  const revenue = actionValue(row.action_values, PURCHASE);
  const roas = spend > 0 && revenue > 0 ? round2(revenue / spend) : (goal === 'sales' && spend > 0 ? 0 : null);
  const costPerResult = goal === 'views'
    ? (reach > 0 ? round2((spend / reach) * 1000) : null)
    : (results > 0 ? round2(spend / results) : null);
  return {
    id: row.campaign_id || row.ad_id || '',
    name: row.campaign_name || row.ad_name || 'Campaign',
    objective: row.objective || '',
    goal,
    spend: round2(spend),
    impressions: num(row.impressions),
    reach,
    frequency: num(row.frequency) || (reach ? round2(num(row.impressions) / reach) : 0),
    clicks: num(row.clicks),
    ctr: num(row.ctr),
    cpm: num(row.cpm),
    results,
    costPerResult,
    revenue: round2(revenue),
    roas,
  };
}

// The verdict for one campaign against the owner's targets, with the rule
// that decided it. daysElapsed turns spend into a daily figure for "raise".
function verdict(c, targets, daysElapsed) {
  const flags = [];
  const t = targets || {};
  const costTarget = t.costPer && num(t.costPer[c.goal]) > 0 ? num(t.costPer[c.goal]) : null;
  const roasTarget = num(t.roas) > 0 ? num(t.roas) : null;
  const tiring = c.frequency > RULES.tiringFrequency;
  if (tiring) flags.push({ code: 'tiring', text: `The average person has seen it ${c.frequency.toFixed(1)} times (over ${RULES.tiringFrequency}). People stop responding to an ad they keep seeing: try a new image or first line.` });
  const daily = daysElapsed > 0 ? c.spend / daysElapsed : 0;
  const raise = () => (c.frequency < RULES.raiseFrequency && daily > 0
    ? `You could raise it by up to ${RULES.raiseMax * 100}% (about RM ${daily.toFixed(2)} → RM ${(daily * (1 + RULES.raiseMax)).toFixed(2)} a day). You change budgets in Ads Manager.`
    : 'Keep it running as it is.');

  if (c.goal !== 'views' && c.results === 0) {
    const limit = costTarget ? costTarget * 2 : RULES.noResultSpend;
    if (c.spend >= limit) return { status: 'bad', label: 'No results yet', reason: `RM ${c.spend.toFixed(2)} spent and no ${GOALS[c.goal].result} yet (rule: no result after RM ${limit.toFixed(2)}${costTarget ? ', twice your target' : ''}). Pause it or change the ad.`, flags };
    return { status: 'wait', label: 'Too early to judge', reason: `No ${GOALS[c.goal].result} yet, but only RM ${c.spend.toFixed(2)} spent.`, flags };
  }
  if (c.goal !== 'views' && c.results < RULES.minResults && c.goal !== 'sales') {
    return { status: 'wait', label: 'Too early to judge', reason: `Only ${c.results} ${GOALS[c.goal].result} so far (rule: wait for ${RULES.minResults}).`, flags };
  }
  if (c.goal === 'sales') {
    if (!roasTarget) return { status: 'none', label: 'Set a ROAS target', reason: `ROAS ${c.roas ?? '–'} on sales Meta tracked. Set your target ROAS to get a verdict.`, flags };
    if (c.results < RULES.minResults && c.roas >= 1) return { status: 'wait', label: 'Too early to judge', reason: `ROAS ${c.roas} from only ${c.results} orders (rule: wait for ${RULES.minResults}).`, flags };
    if (c.roas < 1) return { status: 'bad', label: 'Losing money', reason: `Tracked sales RM ${c.revenue.toFixed(2)} are less than the RM ${c.spend.toFixed(2)} spent (ROAS ${c.roas}, below 1). Pause it or change the ad, unless you know of sales Meta can't see.`, flags };
    if (c.roas < roasTarget) return { status: tiring ? 'bad' : 'warn', label: 'Below ROAS target', reason: `ROAS ${c.roas} against your target ${roasTarget}.`, flags };
    return { status: tiring ? 'warn' : 'good', label: tiring ? 'On target, tiring' : 'On target', reason: `ROAS ${c.roas} meets your target ${roasTarget}. ${tiring ? '' : raise()}`.trim(), flags };
  }
  if (!costTarget) {
    return { status: 'none', label: 'Set a target', reason: `RM ${c.costPerResult == null ? "–" : Number(c.costPerResult).toFixed(2)} ${GOALS[c.goal].unit}. Set a target ${GOALS[c.goal].unit} to get a verdict.`, flags };
  }
  if (c.costPerResult > costTarget * RULES.overTarget) return { status: 'bad', label: 'Over target', reason: `RM ${Number(c.costPerResult).toFixed(2)} ${GOALS[c.goal].unit} against your target RM ${costTarget.toFixed(2)} (more than ${Math.round((RULES.overTarget - 1) * 100)}% over).`, flags };
  if (c.costPerResult > costTarget) return { status: 'warn', label: 'Slightly over', reason: `RM ${Number(c.costPerResult).toFixed(2)} ${GOALS[c.goal].unit} against your target RM ${costTarget.toFixed(2)}.`, flags };
  return { status: tiring ? 'warn' : 'good', label: tiring ? 'On target, tiring' : 'On target', reason: `RM ${Number(c.costPerResult).toFixed(2)} ${GOALS[c.goal].unit}, within your target RM ${costTarget.toFixed(2)}. ${tiring ? '' : raise()}`.trim(), flags };
}

// Totals per goal: spend, results, cost per result. Used for the KPI cards,
// the budget suggestion, and the block skills get.
function byGoal(campaigns) {
  const out = {};
  for (const c of campaigns) {
    const g = out[c.goal] || (out[c.goal] = { goal: c.goal, spend: 0, results: 0, reach: 0, revenue: 0, campaigns: 0 });
    g.spend += c.spend; g.results += c.results; g.reach += c.reach; g.revenue += c.revenue; g.campaigns += 1;
  }
  for (const g of Object.values(out)) {
    g.spend = round2(g.spend); g.revenue = round2(g.revenue);
    g.costPerResult = g.goal === 'views' ? (g.reach ? round2((g.spend / g.reach) * 1000) : null) : (g.results ? round2(g.spend / g.results) : null);
    g.roas = g.goal === 'sales' && g.spend ? round2(g.revenue / g.spend) : null;
  }
  return out;
}

// Spend against the monthly budget, for the current month only.
function pacing(spend, monthlyBudget, now = new Date(), daysElapsedOverride) {
  if (!(num(monthlyBudget) > 0)) return null;
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const day = daysElapsedOverride || now.getDate();
  const expected = round2(monthlyBudget * (day / daysInMonth));
  const projected = round2((spend / day) * daysInMonth);
  const status = spend > expected * 1.1 ? 'over' : spend < expected * 0.8 ? 'under' : 'on';
  return { budget: num(monthlyBudget), spend, day, daysInMonth, expected, projected, status, pct: Math.min(100, Math.round((spend / monthlyBudget) * 100)) };
}

// "How much should I spend?" from the business's own past cost per result:
// budget = results wanted × past cost per result, or for sales, target sales
// ÷ past ROAS. Always shown with the maths and a caveat; never a promise.
function suggestBudget(history, goal, wanted) {
  const g = history[goal];
  const w = num(wanted);
  if (!GOALS[goal]) return { error: 'Unknown goal.' };
  if (!(w > 0)) return { error: 'Say how many you want.' };
  if (!g || (goal === 'sales' ? !g.roas : !g.costPerResult)) {
    return { budget: null, maths: `No past ${GOALS[goal].label.toLowerCase()} campaigns to learn from yet. Start with a small test (for example RM 10–15 a day for 7 days), then use its real cost per result.` };
  }
  if (goal === 'sales') {
    const budget = round2(w / g.roas);
    return { budget, maths: `RM ${w.toFixed(2)} in tracked sales ÷ your past ROAS ${g.roas} = about RM ${budget.toFixed(2)} of ads. That's what it would take at your past rate; new ads can do better or worse.` };
  }
  if (goal === 'views') {
    const budget = round2((w / 1000) * g.costPerResult);
    return { budget, maths: `${w} people ÷ 1,000 × your past RM ${g.costPerResult.toFixed(2)} per 1,000 reached = about RM ${budget.toFixed(2)}. Not a promise; reach costs change with season and audience.` };
  }
  const budget = round2(w * g.costPerResult);
  return { budget, maths: `${w} ${GOALS[goal].result} × your past RM ${g.costPerResult.toFixed(2)} ${GOALS[goal].unit} = about RM ${budget.toFixed(2)}. That's at your past rate; new ads can do better or worse.` };
}

function createAds({ root, clientsDir, settings, connectors, adsFetch, sample }) {
  const fileFor = (business) => (business ? path.join(clientsDir, business, 'ads-settings.json') : path.join(root, 'memory', 'ads-settings.json'));
  const liveBusiness = () => ((settings.ads && typeof settings.ads.liveBusiness === 'string') ? settings.ads.liveBusiness : '');

  function readSettings(business) {
    try { return { monthlyBudget: 0, targets: { roas: 0, costPer: {} }, sales: [], ...JSON.parse(fs.readFileSync(fileFor(business), 'utf8')) }; } catch (err) {
      return { monthlyBudget: 0, targets: { roas: 0, costPer: {} }, sales: [] };
    }
  }
  function writeSettings(business, s) {
    const f = fileFor(business);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, JSON.stringify(s, null, 2) + '\n');
  }

  function saveTargets(business, { monthlyBudget, roas, costPer }) {
    const s = readSettings(business);
    const money = (v) => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n < 1e7 ? round2(n) : 0; };
    s.monthlyBudget = money(monthlyBudget);
    s.targets = { roas: money(roas), costPer: {} };
    for (const g of Object.keys(GOALS)) if (costPer && money(costPer[g]) > 0) s.targets.costPer[g] = money(costPer[g]);
    writeSettings(business, s);
    return s;
  }

  // Sales Meta can't see (Shopee, walk-in): one entry per week and channel.
  function addSale(business, { week, amount, channel, note }) {
    const a = Number(amount);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(week || '')) return { error: 'Pick the week.' };
    if (!Number.isFinite(a) || a <= 0 || a > 1e7) return { error: 'Enter the sales amount in RM.' };
    const ch = ['shopee', 'lazada', 'walk-in', 'other'].includes(channel) ? channel : 'other';
    const s = readSettings(business);
    s.sales.push({ id: crypto.randomBytes(5).toString('hex'), week, amount: round2(a), channel: ch, note: String(note || '').slice(0, 120), addedAt: new Date().toISOString() });
    writeSettings(business, s);
    return { settings: s };
  }
  function removeSale(business, id) {
    const s = readSettings(business);
    const before = s.sales.length;
    s.sales = s.sales.filter((x) => x.id !== id);
    if (s.sales.length === before) return { error: 'Not found.' };
    writeSettings(business, s);
    return { settings: s };
  }

  // Where this business's numbers come from: the real ad account (only for
  // settings.ads.liveBusiness, "" = Pixel & Co., with Meta switched on), the
  // sample ad account (Sample data app switched on), or nowhere yet.
  function sourceFor(business) {
    const linked = (id) => connectors.list(business).some((a) => a.id === id && a.linked);
    if ((business || '') === liveBusiness() && adsFetch.adsConfigured() && linked('meta')) return 'meta';
    if (linked('sample-data')) return 'sample';
    return 'none';
  }

  const cache = new Map();
  async function rows(source, period) {
    if (source === 'sample') {
      return { campaigns: sample[period] || [], daily: period === 'this_month' ? sample.this_month_daily || [] : [], daysElapsed: period === 'this_month' ? sample.daysElapsed : null };
    }
    const key = `${period}`;
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < 10 * 60 * 1000) return hit.data;
    const [campaigns, daily] = await Promise.all([
      adsFetch.adsInsights({ preset: period, level: 'campaign' }),
      period === 'this_month' ? adsFetch.adsInsights({ preset: period, level: 'account', daily: true }) : Promise.resolve([]),
    ]);
    const data = { campaigns, daily, daysElapsed: null };
    cache.set(key, { at: Date.now(), data });
    return data;
  }

  function monthBounds(period, now = new Date()) {
    const start = new Date(now.getFullYear(), now.getMonth() - (period === 'last_month' ? 1 : 0), 1);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 0);
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return { start: iso(start), end: iso(end), label: start.toLocaleString('en-MY', { month: 'long', year: 'numeric' }) };
  }

  // Everything the Results page shows, for this month or last month.
  async function results(business, period = 'this_month') {
    if (!['this_month', 'last_month'].includes(period)) period = 'this_month';
    const source = sourceFor(business);
    const s = readSettings(business);
    const bounds = monthBounds(period);
    const base = { source, period, month: bounds.label, settings: s, rules: RULES, goalDefs: GOALS };
    if (source === 'none') return base;
    const data = await rows(source, period);
    const daysElapsed = period === 'this_month' ? (data.daysElapsed || new Date().getDate()) : null;
    const campaigns = data.campaigns.map(normaliseCampaign).map((c) => ({ ...c, verdict: verdict(c, s.targets, daysElapsed || 30) }));
    const goals = byGoal(campaigns);
    const spend = round2(campaigns.reduce((a, c) => a + c.spend, 0));
    const tracked = round2(campaigns.reduce((a, c) => a + c.revenue, 0));
    const entered = round2(s.sales.filter((x) => x.week >= bounds.start && x.week <= bounds.end).reduce((a, x) => a + x.amount, 0));
    const daily = data.daily.map((d, i) => ({ day: i + 1, date: d.date_start, spend: num(d.spend), revenue: actionValue(d.action_values, PURCHASE) }));
    // Previous month, for "against last month" on this month's cards.
    let previous = null;
    if (period === 'this_month') {
      try {
        const prev = (await rows(source, 'last_month')).campaigns.map(normaliseCampaign);
        previous = { spend: round2(prev.reduce((a, c) => a + c.spend, 0)), goals: byGoal(prev) };
      } catch (err) { previous = null; }
    }
    const ORDER = ['bad', 'warn', 'good', 'wait', 'none'];
    const rank = (x) => Math.min(ORDER.indexOf(x.status), x.flags.length ? 1 : 9);
    const recs = campaigns
      .filter((c) => c.verdict.status !== 'none' || c.verdict.flags.length)
      .map((c) => ({ campaign: c.name, status: c.verdict.status, label: c.verdict.label, text: c.verdict.reason, flags: c.verdict.flags.map((f) => f.text) }))
      // Anything flagged (e.g. tiring) ranks with the warnings.
      .sort((a, b) => rank(a) - rank(b));
    return {
      ...base,
      daysElapsed,
      totals: {
        spend,
        trackedRevenue: tracked,
        trackedRoas: spend ? round2(tracked / spend) : null,
        enteredSales: entered,
        blendedRoas: spend ? round2((tracked + entered) / spend) : null,
      },
      pacing: period === 'this_month' ? pacing(spend, s.monthlyBudget, new Date(), data.daysElapsed) : null,
      goals,
      previous,
      campaigns,
      recommendations: recs,
      daily,
    };
  }

  // Budget suggestion from the last two months of this business's results.
  async function suggest(business, goal, wanted) {
    const source = sourceFor(business);
    if (source === 'none') return { error: 'Connect an ad account (or the sample data) first.' };
    const all = [...(await rows(source, 'this_month')).campaigns, ...(await rows(source, 'last_month')).campaigns].map(normaliseCampaign);
    return suggestBudget(byGoal(all), goal, wanted);
  }

  // A short block of these numbers for skills that plan or write ads, so the
  // model cites exact figures instead of working them out. Marked as sample
  // data when it is.
  async function promptBlock(business) {
    try {
      const r = await results(business, 'this_month');
      if (r.source === 'none' || !r.campaigns || !r.campaigns.length) return '';
      const label = r.source === 'sample' ? '[SAMPLE AD ACCOUNT: made-up numbers for testing, not this business]' : '[EXTERNAL: Meta ad account, read only]';
      const lines = Object.values(r.goals).map((g) => `- ${GOALS[g.goal].label}: RM ${g.spend.toFixed(2)} spent, ${g.goal === 'views' ? `${g.reach} people reached, RM ${Number(g.costPerResult).toFixed(2)} per 1,000 reached` : `${g.results} ${GOALS[g.goal].result}, RM ${g.costPerResult == null ? "–" : Number(g.costPerResult).toFixed(2)} ${GOALS[g.goal].unit}`}${g.roas !== null ? `, ROAS ${g.roas} on tracked sales` : ''}`);
      const t = r.settings.targets;
      const targets = [t.roas ? `ROAS ${t.roas}` : '', ...Object.entries(t.costPer || {}).map(([g, v]) => `RM ${Number(v).toFixed(2)} ${GOALS[g].unit} (${GOALS[g].label})`)].filter(Boolean).join('; ');
      return [
        `--- AD RESULTS, ${r.month} so far (computed by the dashboard; use these figures as given) ${label} ---`,
        `Total spend RM ${r.totals.spend.toFixed(2)}${r.settings.monthlyBudget ? ` of a RM ${r.settings.monthlyBudget.toFixed(2)} monthly budget` : ''}.`,
        ...lines,
        `Owner's targets: ${targets || 'none set'}.`,
        'Sales on Shopee or other places Meta cannot see are not in these figures.',
        '--- END AD RESULTS ---',
      ].join('\n');
    } catch (err) { return ''; }
  }

  return { results, suggest, saveTargets, addSale, removeSale, readSettings, sourceFor, promptBlock };
}

module.exports = { createAds, normaliseCampaign, goalOf, verdict, byGoal, pacing, suggestBudget, RULES, GOALS };
