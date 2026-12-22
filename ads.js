// Ad results for the dashboard: every number here is worked out by code from
// Meta's insights rows (or the sample ad account), never by the model.
//
// - goalOf: what a campaign is for, from Meta's objective: views (awareness),
//   traffic (visits to the website or Shopee), chats (messages), leads, or
//   sales. Each goal has its own result and its own measure.
// - Sales value and ROAS come only from what Meta tracks (website pixel). Shopee
//   sales Meta can't see are entered by the owner and only counted in the
//   month's "ROAS including sales you entered", never per campaign.
// - The Results page judges each campaign against the business's own other
//   campaigns with the same goal (assess), by the written rules in RULES;
//   the system only advises. Budgets are changed by the owner in Ads Manager.
// - Any date range: this or last month or quarter, or custom, compared with
//   the previous period or a range the owner picks.
// - Per-business settings (monthly budget, targets, sales entered) live in
//   memory/ads-settings.json (root profile, AP Hair) or clients/<name>/ads-settings.json.
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('./safe-write');
const crypto = require('crypto');

const GOALS = {
  sales: { label: 'Sales', result: 'orders', one: 'order', unit: 'per order' },
  traffic: { label: 'Visits', result: 'link clicks', one: 'link click', unit: 'per click' },
  chats: { label: 'Chats', result: 'chats started', one: 'chat started', unit: 'per chat' },
  leads: { label: 'Leads', result: 'leads', one: 'lead', unit: 'per lead' },
  views: { label: 'Views', result: 'people reached', one: 'person reached', unit: 'per 1,000 reached' },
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
  better: 0.85, // cost per result at most 85% of the others' average: working well
  worse: 1.25, // cost per result at least 125% of that average: costing more than the rest
  lowCtr: 0.6, // CTR below 60% of the account's CTR: few people click
  minImpressions: 1000, // only judge CTR after this many impressions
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
    // Leads for the Results page: lead forms plus chats started (for a small
    // Malaysian business a WhatsApp or Messenger chat is usually the lead).
    leads: actionValue(row.actions, LEAD) + actionValue(row.actions, CHAT),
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

/* ---------- Date ranges ---------- */

const RANGES = require('./ranges');
const { PERIODS, iso, dayNum, dayCount, addDays, minDate, maxDate, today0, parseDate } = RANGES;

// Meta keeps ad insights for 37 months.
const META_LIMIT = { months: 37, error: 'Meta keeps ad results for 37 months. Pick a later start date.' };
const resolveRange = (q = {}, now = new Date()) => RANGES.resolveRange(q, now, { periods: RANGES.DASHBOARD_PERIODS, limit: META_LIMIT });
const resolveCompare = (range, q = {}, now = new Date()) => RANGES.resolveCompare(range, q, now, { limit: META_LIMIT });

/* ---------- Sample ad account over any range ---------- */
// The sample holds one month's totals per campaign for this month (up to
// today) and last month. Each campaign's month is spread over its days with a
// fixed uneven weight, so any range gets its share; months before last month
// reuse last month's campaigns, a little smaller each month back. A whole
// month gives exactly the sample's figures.

const COUNT_FIELDS = ['impressions', 'reach', 'clicks'];

function dayWeight(seed, d) {
  return 1 + 0.35 * Math.sin(dayNum(d) * 1.7 + seed) + 0.15 * Math.sin(dayNum(d) * 0.45 + seed * 2);
}

function shareOf(seed, mStart, mEnd, s, u) {
  let all = 0, part = 0;
  for (let d = mStart; d <= mEnd; d = addDays(d, 1)) {
    const w = dayWeight(seed, d);
    all += w;
    if (d >= s && d <= u) part += w;
  }
  return all ? part / all : 0;
}

function scaleRow(row, f) {
  const out = { ...row, spend: String(round2(num(row.spend) * f)), _scaled: true };
  for (const k of COUNT_FIELDS) out[k] = String(Math.round(num(row[k]) * f));
  out.actions = (row.actions || []).map((a) => ({ ...a, value: String(Math.round(num(a.value) * f)) }));
  out.action_values = (row.action_values || []).map((a) => ({ ...a, value: String(round2(num(a.value) * f)) }));
  return out;
}

// One row per campaign: sums spend, counts, actions and sales value, then
// works out frequency, CTR and CPM again from the sums. Rows that were not
// scaled or merged are returned exactly as they came.
function mergeRows(list) {
  const by = new Map();
  for (const row of list) {
    const key = row.campaign_id || row.campaign_name;
    const m = by.get(key);
    if (!m) { by.set(key, { row, n: 1 }); continue; }
    if (m.n === 1) m.row = { ...m.row, actions: (m.row.actions || []).map((a) => ({ ...a })), action_values: (m.row.action_values || []).map((a) => ({ ...a })) };
    m.n += 1;
    const t = m.row;
    t.spend = String(round2(num(t.spend) + num(row.spend)));
    for (const k of COUNT_FIELDS) t[k] = String(num(t[k]) + num(row[k]));
    for (const field of ['actions', 'action_values']) {
      for (const a of row[field] || []) {
        const hit = t[field].find((x) => x.action_type === a.action_type);
        if (hit) hit.value = String(round2(num(hit.value) + num(a.value)));
        else t[field].push({ ...a });
      }
    }
  }
  return [...by.values()].map(({ row, n }) => {
    if (n === 1 && !row._scaled) return row;
    const { _scaled, purchase_roas: _roas, ...m } = row;
    const imp = num(m.impressions), reach = num(m.reach);
    return { ...m, frequency: reach ? (imp / reach).toFixed(2) : '0', ctr: imp ? ((num(m.clicks) / imp) * 100).toFixed(2) : '0', cpm: imp ? ((num(m.spend) / imp) * 1000).toFixed(2) : '0' };
  }).filter((m) => num(m.spend) > 0 || num(m.impressions) > 0);
}

function sampleRows(sample, sinceIso, untilIso, now = new Date()) {
  const since = parseDate(sinceIso), until = parseDate(untilIso), today = today0(now);
  const out = [];
  for (let k = 0; k <= 37; k += 1) {
    const mStart = new Date(today.getFullYear(), today.getMonth() - k, 1);
    const mEnd = k === 0 ? today : new Date(mStart.getFullYear(), mStart.getMonth() + 1, 0);
    if (mEnd < since) break;
    const s = maxDate(since, mStart), u = minDate(until, mEnd);
    if (s > u) continue;
    const scale = k <= 1 ? 1 : Math.pow(0.92, k - 1);
    for (const row of (k === 0 ? sample.this_month : sample.last_month) || []) {
      const f = shareOf(Number(String(row.campaign_id).slice(-3)) || 1, mStart, mEnd, s, u) * scale;
      if (f > 0) out.push(f === 1 ? row : scaleRow(row, f));
    }
  }
  return mergeRows(out);
}

/* ---------- Totals and campaign checks for the Results page ---------- */

// Total Ads Spend, Total Sales (Meta tracked + entered), and the leads
// numbers: Total Leads and Total Cost are from lead and chat campaigns, so
// Cost per Lead is what those campaigns cost per lead. CTR is all campaigns.
function summarise(campaigns, sales, range) {
  const sum = (f, list = campaigns) => round2(list.reduce((a, c) => a + f(c), 0));
  const spend = sum((c) => c.spend);
  const tracked = sum((c) => c.revenue);
  const entered = round2((sales || []).filter((x) => x.week >= range.since && x.week <= range.until).reduce((a, x) => a + x.amount, 0));
  const leadCamps = campaigns.filter((c) => c.goal === 'leads' || c.goal === 'chats');
  const leads = leadCamps.reduce((a, c) => a + c.leads, 0);
  const leadCost = sum((c) => c.spend, leadCamps);
  const impressions = campaigns.reduce((a, c) => a + c.impressions, 0);
  const clicks = campaigns.reduce((a, c) => a + c.clicks, 0);
  return {
    spend,
    trackedRevenue: tracked,
    enteredSales: entered,
    // No sale tracked by an app or typed in: unknown ("–"), never RM 0.00
    // back for every RM 1 (22 Dec 2026).
    totalSales: tracked + entered > 0 ? round2(tracked + entered) : null,
    roas: spend && tracked + entered > 0 ? round2((tracked + entered) / spend) : null,
    trackedRoas: spend ? round2(tracked / spend) : null,
    leads,
    leadCost,
    leadCampaigns: leadCamps.length,
    cpl: leads ? round2(leadCost / leads) : null,
    impressions,
    clicks,
    ctr: impressions ? round2((clicks / impressions) * 100) : null,
    campaigns: campaigns.length,
  };
}

const costText = (goal, v) => `RM ${Number(v).toFixed(2)} ${GOALS[goal].unit}`;

// Cost per result (or ROAS for sales) of the other campaigns with this goal.
function othersBenchmark(c, g) {
  if (!g || g.campaigns < 2) return null;
  const spend = g.spend - c.spend;
  if (c.goal === 'sales') return spend > 0 ? round2((g.revenue - c.revenue) / spend) : null;
  if (c.goal === 'views') { const reach = g.reach - c.reach; return reach > 0 ? round2((spend / reach) * 1000) : null; }
  const results = g.results - c.results;
  return results > 0 ? round2(spend / results) : null;
}

// The best campaign per goal (lowest cost per result, highest ROAS for
// sales), among those with enough results to judge.
function bestByGoal(campaigns) {
  const out = {};
  for (const c of campaigns) {
    if (c.goal !== 'views' && c.results < RULES.minResults) continue;
    const score = c.goal === 'sales' ? -(c.roas || 0) : c.costPerResult;
    if (score == null) continue;
    if (!out[c.goal] || score < out[c.goal].score) out[c.goal] = { id: c.id, name: c.name, score };
  }
  return out;
}

// How one campaign is doing, without targets: against the business's other
// campaigns with the same goal in this range, or, if it is the only one, the
// same goal in the compare range. Returns status (good, ok, warn, bad,
// wait), a short label, why, what to do, and flags (tiring, few clicks).
function assess(c, { goals = {}, prevGoals = null, ctr = null, days = 0, best = {} } = {}) {
  const flags = [];
  const G = GOALS[c.goal];
  if (c.frequency > RULES.tiringFrequency) flags.push({ code: 'tiring', text: `Seen ${c.frequency.toFixed(1)} times by the average person (over ${RULES.tiringFrequency}): people stop responding to an ad they keep seeing. Try a new image or first line.` });
  if (c.impressions >= RULES.minImpressions && ctr && c.ctr < ctr * RULES.lowCtr) flags.push({ code: 'low-ctr', text: `CTR ${c.ctr.toFixed(2)}% is well below your account's ${ctr.toFixed(2)}%: few people who see it click. The image or first line may not be catching attention.` });
  // A daily figure only for a month or less: over longer ranges a campaign
  // may not have run every day, so its average a day would be too low.
  const daily = days > 0 && days <= 31 ? c.spend / days : 0;
  const moveTo = best[c.goal] && best[c.goal].id !== c.id ? ` Its budget could go to "${best[c.goal].name}", your best ${G.label.toLowerCase()} campaign in this range.` : '';
  const done = (status, label, why, todo) => {
    const warned = flags.length && ['good', 'ok', 'wait'].includes(status);
    const extra = flags[0] && flags[0].code === 'tiring' ? 'tiring' : 'few clicks';
    return { status: warned ? 'warn' : status, label: warned ? `${label}, but ${extra}` : label, why, todo, flags };
  };
  const losing = () => done('bad', 'Losing money', `Tracked sales RM ${c.revenue.toFixed(2)} are less than the RM ${c.spend.toFixed(2)} spent (ROAS ${c.roas}, below 1).`, `Pause it or change the ad, unless it brings sales Meta can't see (for example Shopee).${moveTo}`);

  if (c.goal !== 'views' && c.results === 0) {
    if (c.spend >= RULES.noResultSpend) return done('bad', 'No results', `RM ${c.spend.toFixed(2)} spent and no ${G.result} (rule: none after RM ${RULES.noResultSpend}).`, `Pause it, or change the ad and test again.${moveTo}`);
    return done('wait', 'Too early to judge', `No ${G.result} yet, but only RM ${c.spend.toFixed(2)} spent.`, 'Leave it a few more days.');
  }
  if (c.goal !== 'views' && c.results < RULES.minResults) {
    if (c.goal === 'sales' && c.roas < 1 && c.spend >= RULES.noResultSpend) return losing();
    return done('wait', 'Too early to judge', `Only ${c.results} ${c.results === 1 ? G.one : G.result} so far (rule: wait for ${RULES.minResults}).`, 'Leave it a few more days.');
  }
  if (c.goal === 'sales' && c.roas < 1) return losing();

  let bench = othersBenchmark(c, goals[c.goal]);
  let against = `your other ${G.label.toLowerCase()} campaigns`;
  if (bench == null && prevGoals && prevGoals[c.goal]) {
    bench = c.goal === 'sales' ? prevGoals[c.goal].roas : prevGoals[c.goal].costPerResult;
    against = `your ${G.label.toLowerCase()} campaigns in the compare range`;
  }
  const keep = c.frequency >= RULES.raiseFrequency ? 'Keep it running as it is.'
    : `Keep it running. For more, raise its budget by up to ${RULES.raiseMax * 100}% at a time${daily > 0 ? ` (about RM ${daily.toFixed(2)} → RM ${(daily * (1 + RULES.raiseMax)).toFixed(2)} a day)` : ''} and check again after a week.`;
  if (!(bench > 0)) {
    if (c.goal === 'sales') return done('ok', 'Earning more than it costs', `ROAS ${c.roas}: RM ${c.roas} of tracked sales for each RM 1 spent. No other sales campaign to compare with.`, 'Keep it running and check again next week.');
    return done('ok', 'Nothing to compare with', `${costText(c.goal, c.costPerResult)}. It's your only ${G.label.toLowerCase()} campaign here.`, 'Keep it running and check again next week.');
  }
  // Below 1 is better: this cost against the average, or the average ROAS against this ROAS.
  const ratio = c.goal === 'sales' ? bench / c.roas : c.costPerResult / bench;
  const mine = c.goal === 'sales' ? `ROAS ${c.roas}` : costText(c.goal, c.costPerResult);
  const theirs = c.goal === 'sales' ? `ROAS ${bench}` : costText(c.goal, bench);
  if (ratio <= RULES.better) return done('good', 'Working well', `${mine}, better than ${against} (${theirs}).`, keep);
  if (ratio >= RULES.worse) return done('bad', 'Costing more than the rest', `${mine}, worse than ${against} (${theirs}).`, `Change the image or first line and test again, or pause it.${moveTo}`);
  return done('ok', 'About average', `${mine}, close to ${against} (${theirs}).`, 'Keep it running and check again next week.');
}

function createAds({ root, clientsDir, settings, connectors, adsFetch, sample }) {
  // A business with its own records folder may keep its own ad results
  // there (records/ads.json); otherwise the shared sample ad account is used.
  function sampleFor(business) {
    const dir = connectors.recordsDir ? connectors.recordsDir(business) : '';
    const own = dir && path.join(dir, 'ads.json');
    const ownFolder = business || /[\\/]memory[\\/]records$/.test(dir);
    if (own && ownFolder && fs.existsSync(own)) {
      try { return JSON.parse(fs.readFileSync(own, 'utf8')); } catch (err) { /* fall back to the shared sample */ }
    }
    return sample;
  }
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
    writeSafe(f, JSON.stringify(s, null, 2) + '\n');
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
  // The owner approved copying a working campaign. Only a note for the
  // dashboard ("Approved on ..."): the copy itself is made by the owner in
  // Ads Manager (Duplicate). Nothing is sent to Meta.
  function approveCampaign(business, { campaignId, name }) {
    const id = String(campaignId || '');
    if (!/^\d{1,30}$/.test(id)) return { error: 'Unknown campaign.' };
    const s = readSettings(business);
    s.approved = (s.approved || []).filter((x) => x.id !== id);
    s.approved.push({ id, name: String(name || '').slice(0, 200), at: new Date().toISOString() });
    writeSettings(business, s);
    return { approved: s.approved };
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
  // settings.ads.liveBusiness, "" = the root profile, AP Hair, with Meta switched on), the
  // sample ad account (Sample data app switched on), or nowhere yet.
  function sourceFor(business) {
    const linked = (id) => connectors.list(business).some((a) => a.id === id && a.linked);
    // The business's own ad results file (records/ads.json) comes first while
    // it is there; take it away to read the real ad account instead.
    const dir = connectors.recordsDir ? connectors.recordsDir(business) : '';
    const ownFolder = business || /[\\/]memory[\\/]records$/.test(dir);
    if (ownFolder && dir && fs.existsSync(path.join(dir, 'ads.json')) && linked('sample-data')) return 'sample';
    if ((business || '') === liveBusiness() && adsFetch.adsConfigured() && linked('meta')) return 'meta';
    if (linked('sample-data')) return 'sample';
    return 'none';
  }

  // Rows per campaign for a range. Real ad account: one Meta request with the
  // exact range, cached for 10 minutes. Sample: spread over the range.
  const cache = new Map();
  async function rows(source, range, business) {
    if (source === 'sample') return sampleRows(sampleFor(business), range.since, range.until);
    const key = `${range.since}|${range.until}`;
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < 10 * 60 * 1000) return hit.data;
    const data = await adsFetch.adsInsights({ since: range.since, until: range.until, level: 'campaign' });
    cache.set(key, { at: Date.now(), data });
    return data;
  }

  // Everything the Results page shows for a range, and the same totals for
  // the compare range. query: { period, since, until, compare, cSince,
  // cUntil }; a period name alone also works.
  async function results(business, query = {}) {
    const q = typeof query === 'string' ? { period: query } : (query || {});
    const range = resolveRange(q);
    if (range.error) return { error: range.error };
    const cmp = resolveCompare(range, q);
    if (cmp && cmp.error) return { error: cmp.error };
    const source = sourceFor(business);
    const s = readSettings(business);
    // The ad account ID (not a secret) lets Approve open the campaign in Ads Manager.
    const adAccountId = source === 'meta' ? String(process.env.META_AD_ACCOUNT_ID || '').replace(/^act_/, '') : '';
    const base = { source, periods: RANGES.DASHBOARD_PERIODS, range, compare: cmp, month: range.label, settings: s, rules: RULES, goalDefs: GOALS, adAccountId };
    if (source === 'none') return base;
    const list = (await rows(source, range, business)).map(normaliseCampaign);
    let prev = null;
    if (cmp) {
      try { prev = (await rows(source, cmp, business)).map(normaliseCampaign); } catch (err) { prev = null; }
    }
    const goals = byGoal(list);
    const totals = summarise(list, s.sales, range);
    // Benchmarks only from campaigns with enough results to judge.
    const judged = (l) => byGoal(l.filter((c) => c.goal === 'views' || c.results >= RULES.minResults));
    const ctx = { goals: judged(list), prevGoals: prev ? judged(prev) : null, ctr: totals.ctr, days: range.days, best: bestByGoal(list) };
    const campaigns = list.map((c) => ({ ...c, check: assess(c, ctx) })).sort((a, b) => b.spend - a.spend);
    const item = (c) => ({ id: c.id, campaign: c.name, goal: c.goal, status: c.check.status, label: c.check.label, why: c.check.why, todo: c.check.todo, flags: c.check.flags.map((f) => ({ code: f.code, text: f.text })) });
    const pick = (...st) => campaigns.filter((c) => st.includes(c.check.status));
    return {
      ...base,
      totals,
      compareTotals: prev ? summarise(prev, s.sales, cmp) : null,
      goals,
      campaigns,
      recommendations: {
        good: pick('good').map(item),
        attention: [...pick('bad'), ...pick('warn')].map(item),
        ok: pick('ok').map(item),
        wait: pick('wait').map(item),
      },
    };
  }

  // Budget suggestion from the last two months of this business's results.
  async function suggest(business, goal, wanted) {
    const source = sourceFor(business);
    if (source === 'none') return { error: 'Connect an ad account (or the sample data) first.' };
    const all = [...(await rows(source, resolveRange({ period: 'this_month' }), business)), ...(await rows(source, resolveRange({ period: 'last_month' }), business))].map(normaliseCampaign);
    return suggestBudget(byGoal(all), goal, wanted);
  }

  // A short block of these numbers for skills that plan or write ads, so the
  // model cites exact figures instead of working them out. Marked as sample
  // data when it is.
  async function promptBlock(business) {
    try {
      const r = await results(business, { period: 'this_month', compare: 'none' });
      if (r.source === 'none' || !r.campaigns || !r.campaigns.length) return '';
      const label = r.source === 'sample' ? '[EXTERNAL: ad account results kept on this computer]' : '[EXTERNAL: Meta ad account, read only]';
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

  return { results, suggest, saveTargets, addSale, removeSale, approveCampaign, readSettings, sourceFor, promptBlock };
}

module.exports = {
  createAds, normaliseCampaign, goalOf, verdict, byGoal, pacing, suggestBudget, RULES, GOALS,
  PERIODS, resolveRange, resolveCompare, sampleRows, mergeRows, summarise, assess, bestByGoal,
};
