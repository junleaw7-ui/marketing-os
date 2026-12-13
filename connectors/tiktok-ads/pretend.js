// The pretend TikTok behind Test mode (and the tests): it answers the same
// calls as TikTok API for Business, on this computer only. Nothing reaches
// TikTok, no money is spent and nobody sees an ad, so it always reports
// zero spent and zero reached: numbers are never made up.
//
// Strict where a mistake would cost money: a total budget needs a start and
// end, must be at least the smallest ad a day, and everything must be made
// switched off.
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('../../safe-write');

const REVIEW_MS = 60 * 1000;

function createTiktokPretend({ file = '', now = () => Date.now(), currency = 'MYR', status = 'STATUS_ENABLE', minDayRm = () => 0 } = {}) {
  let nodes = {};
  if (file) { try { nodes = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (err) { /* none yet */ } }
  const save = () => {
    if (!file) return;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    writeSafe(file, `${JSON.stringify(nodes, null, 2)}\n`);
  };
  const ok = (data) => ({ ok: true, status: 200, json: async () => ({ code: 0, message: 'OK', data }) });
  const bad = (message) => ({ ok: true, status: 200, json: async () => ({ code: 40002, message, data: {} }) });
  let n = Object.keys(nodes).length;
  const make = (type, fields) => {
    n += 1;
    const id = `${1800000000000000 + n}`;
    nodes[id] = { id, type, ...fields };
    save();
    return id;
  };
  const list = (ids) => ids.map((id) => nodes[id]).filter(Boolean);
  const parse = (v) => { try { return JSON.parse(v); } catch (err) { return v; } };

  function get(p, q) {
    if (p === 'advertiser/info') return ok({ list: [{ advertiser_id: q.advertiser_id, currency, status, name: 'Test account' }] });
    if (p === 'tt_video/info') {
      if (!nodes[`code:${q.auth_code}`]) return bad('The auth code is not authorized.');
      return ok({ item_info: { item_id: (String(q.auth_code).match(/\d{8,}/) || ['7300000000000000001'])[0] }, user_info: { identity_id: 'test_identity' } });
    }
    const f = parse(q.filtering || '{}');
    if (p === 'campaign/get') return ok({ list: list(f.campaign_ids || []).map((x) => ({ campaign_id: x.id, budget_mode: x.budget_mode, operation_status: x.operation_status })) });
    if (p === 'adgroup/get') return ok({ list: list(f.adgroup_ids || []).map((x) => ({ adgroup_id: x.id, budget_mode: x.budget_mode, budget: x.budget, schedule_end_time: x.schedule_end_time, operation_status: x.operation_status })) });
    if (p === 'ad/get') return ok({ list: list(f.ad_ids || []).map((x) => ({ ad_id: x.id, secondary_status: x.operation_status === 'ENABLE' && now() - (x.onAt || 0) < REVIEW_MS ? 'AD_STATUS_IN_AUDIT' : 'AD_STATUS_DELIVERY_OK' })) });
    if (p === 'report/integrated/get') return ok({ list: [{ metrics: { spend: '0.00', reach: '0' } }] });
    return bad(`Unknown call ${p}.`);
  }

  function post(p, b) {
    if (p === 'tt_video/authorize') {
      if (!/^#?[A-Za-z0-9+/=_-]{8,}$/.test(b.auth_code || '')) return bad('Invalid auth code.');
      nodes[`code:${b.auth_code}`] = { type: 'code' };
      save();
      return ok({});
    }
    if (p === 'campaign/create') {
      if (!b.objective_type || b.operation_status !== 'DISABLE') return bad('A campaign must be made switched off here.');
      return ok({ campaign_id: make('campaign', { budget_mode: b.budget_mode, operation_status: b.operation_status }) });
    }
    if (p === 'adgroup/create') {
      if (!nodes[b.campaign_id]) return bad('Unknown campaign.');
      if (b.budget_mode !== 'BUDGET_MODE_TOTAL' || b.schedule_type !== 'SCHEDULE_START_END') return bad('A total budget needs a start and an end.');
      const days = Math.round((Date.parse(`${b.schedule_end_time}Z`) - Date.parse(`${b.schedule_start_time}Z`)) / 864e5);
      if (!(days >= 1)) return bad('The schedule is too short.');
      if (!(Number(b.budget) >= days * minDayRm())) return bad('The budget is below the minimum.');
      if (b.operation_status !== 'DISABLE') return bad('An ad group must be made switched off here.');
      return ok({ adgroup_id: make('adgroup', { campaign_id: b.campaign_id, budget_mode: b.budget_mode, budget: Number(b.budget), schedule_end_time: b.schedule_end_time, operation_status: 'DISABLE' }) });
    }
    if (p === 'ad/create') {
      const c = (b.creatives || [])[0] || {};
      if (!nodes[b.adgroup_id] || !c.tiktok_item_id || c.identity_type !== 'AUTH_CODE') return bad('The ad needs an ad group and a Spark Ads post.');
      return ok({ ad_ids: [make('ad', { adgroup_id: b.adgroup_id, operation_status: c.operation_status || 'DISABLE' })] });
    }
    const flip = { 'campaign/status/update': 'campaign_ids', 'adgroup/status/update': 'adgroup_ids', 'ad/status/update': 'ad_ids' }[p];
    if (flip) {
      if (!['ENABLE', 'DISABLE'].includes(b.operation_status)) return bad('Unknown status.');
      for (const id of b[flip] || []) {
        if (!nodes[id]) return bad(`Unknown ${id}.`);
        if (b.operation_status === 'ENABLE' && nodes[id].operation_status !== 'ENABLE') nodes[id].onAt = now();
        nodes[id].operation_status = b.operation_status;
      }
      save();
      return ok({});
    }
    return bad(`Unknown call ${p}.`);
  }

  async function fetchImpl(url, opts = {}) {
    const u = new URL(url);
    const p = u.pathname.replace(/^\/open_api\/v[\d.]+\//, '').replace(/\/$/, '');
    if (opts.method === 'POST') return post(p, JSON.parse(opts.body || '{}'));
    return get(p, Object.fromEntries(u.searchParams));
  }
  return { fetchImpl, nodes: () => nodes };
}

module.exports = { createTiktokPretend };
