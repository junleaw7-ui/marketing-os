// The pretend Meta behind Test mode (and the tests): it answers the same ad
// calls as the real Marketing API, on this computer only. Nothing here reaches
// Meta, no money is spent and no person sees an ad, so it always reports zero
// spent and zero reached: numbers are never made up.
//
// It is strict where a mistake would cost money: a budget must be whole sen,
// and a total budget needs an end date.
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('../../safe-write');

const REVIEW_MS = 60 * 1000; // "Meta is checking it" for a minute

function createPretend({ file = '', now = () => Date.now(), currency = 'MYR', accountStatus = 1, minDaily = 100 } = {}) {
  let nodes = {};
  if (file) { try { nodes = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (err) { /* none yet */ } }
  const save = () => {
    if (!file) return;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    writeSafe(file, `${JSON.stringify(nodes, null, 2)}\n`);
  };
  const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
  const bad = (message) => json({ error: { message, code: 100 } }, 400);

  // Like Meta, an ad says when something above it is switched off.
  function statusOf(x) {
    if (x.status === 'PAUSED') return 'PAUSED';
    const set = x.type === 'ad' ? nodes[x.adset_id] : null;
    const camp = set ? nodes[set.campaign_id] : x.type === 'adset' ? nodes[x.campaign_id] : null;
    if (set && set.status === 'PAUSED') return 'ADSET_PAUSED';
    if (camp && camp.status === 'PAUSED') return 'CAMPAIGN_PAUSED';
    if (x.type === 'ad' && now() - x.onAt < REVIEW_MS) return 'PENDING_REVIEW';
    return 'ACTIVE';
  }

  function make(type, fields) {
    const id = `test_${type}_${Object.keys(nodes).length + 1}`;
    nodes[id] = { id, type, ...fields };
    save();
    return json({ id });
  }

  function get(p) {
    if (/^act_\w+$/.test(p)) return json({ id: p, currency, account_status: accountStatus, min_daily_budget: minDaily });
    const [id, edge] = p.split('/');
    if (!nodes[id]) return bad(`Unknown object ${id}.`);
    if (edge === 'insights') return json({ data: [{ spend: '0', reach: '0', clicks: '0', actions: [] }] });
    if (edge === 'ads') {
      const ads = Object.values(nodes).filter((x) => x.type === 'ad' && nodes[x.adset_id].campaign_id === id);
      return json({ data: ads.map((x) => ({ id: x.id, effective_status: statusOf(x) })) });
    }
    return json({ ...nodes[id], effective_status: statusOf(nodes[id]) });
  }

  function post(p, f) {
    const [id, edge] = p.split('/');
    if (edge === 'campaigns') {
      if (!f.objective || !f.status || f.special_ad_categories === undefined) return bad('The campaign is missing a required field.');
      return make('campaign', { name: f.name, objective: f.objective, status: f.status });
    }
    if (edge === 'adsets') {
      if (!nodes[f.campaign_id]) return bad('Unknown campaign.');
      if (!/^\d+$/.test(f.lifetime_budget || '')) return bad('lifetime_budget must be a whole number of sen.');
      const days = Math.round((Date.parse(f.end_time) - now()) / 864e5);
      if (!(days >= 1)) return bad('A total budget needs an end date at least a day ahead.');
      if (Number(f.lifetime_budget) < days * minDaily) return bad('The budget is too low.');
      return make('adset', { name: f.name, campaign_id: f.campaign_id, lifetime_budget: f.lifetime_budget, end_time: f.end_time, targeting: JSON.parse(f.targeting), status: f.status });
    }
    if (edge === 'adcreatives') {
      if (!f.object_story_id && !(f.source_instagram_media_id && f.instagram_user_id)) return bad('The creative needs a post.');
      return make('creative', { name: f.name, object_story_id: f.object_story_id || '', source_instagram_media_id: f.source_instagram_media_id || '' });
    }
    if (edge === 'ads') {
      const creative = JSON.parse(f.creative || '{}').creative_id;
      if (!nodes[f.adset_id] || !nodes[creative]) return bad('The ad needs an ad set and a creative.');
      return make('ad', { name: f.name, adset_id: f.adset_id, creative_id: creative, status: f.status });
    }
    if (!edge && nodes[id] && ['ACTIVE', 'PAUSED'].includes(f.status)) {
      if (f.status === 'ACTIVE' && nodes[id].status !== 'ACTIVE') nodes[id].onAt = now();
      nodes[id].status = f.status;
      save();
      return json({ success: true });
    }
    return bad(`Unknown call ${p}.`);
  }

  async function fetchImpl(url, opts = {}) {
    const p = new URL(url).pathname.replace(/^\/v[\d.]+\//, '');
    return opts.method === 'POST' ? post(p, Object.fromEntries(new URLSearchParams(opts.body))) : get(p);
  }
  return { fetchImpl, nodes: () => nodes };
}

module.exports = { createPretend };
