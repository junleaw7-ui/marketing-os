// The pretend Google Ads behind Test mode (and the tests): it answers the
// same calls as the Google Ads API, on this computer only. Nothing reaches
// Google, no money is spent and nobody sees an ad, so it always reports zero
// spent and zero shown: numbers are never made up.
//
// Strict where a mistake would cost money: a total budget must have
// CUSTOM_PERIOD, a campaign must be made paused and have an end date. It also
// refuses the field names Google removed in v23 and a place on the campaign.
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('../../safe-write');

function createGooglePretend({ file = '', currency = 'MYR', status = 'ENABLED' } = {}) {
  let nodes = {};
  if (file) { try { nodes = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (err) { /* none yet */ } }
  const save = () => {
    if (!file) return;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    writeSafe(file, `${JSON.stringify(nodes, null, 2)}\n`);
  };
  const json = (body, code = 200) => ({ ok: code < 400, status: code, json: async () => body });
  const bad = (message) => json({ error: { code: 400, message, details: [{ errors: [{ message }] }] } }, 400);
  let n = Object.keys(nodes).length;

  function mutate(customer, what, ops) {
    const results = [];
    for (const op of ops) {
      if (op.update) {
        const x = nodes[op.update.resourceName];
        if (!x) return bad('Unknown resource.');
        if (op.updateMask !== 'status' || !['ENABLED', 'PAUSED'].includes(op.update.status)) return bad('Only the status may be changed here.');
        x.status = op.update.status;
        results.push({ resourceName: x.resourceName });
        continue;
      }
      const c = op.create || {};
      if (what === 'campaignBudgets' && (c.period !== 'CUSTOM_PERIOD' || !/^\d+$/.test(c.totalAmountMicros || ''))) return bad('A total budget needs CUSTOM_PERIOD and whole micros.');
      if (what === 'campaigns' && (c.status !== 'PAUSED' || !/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(c.endDateTime || '') || !nodes[c.campaignBudget])) return bad('A campaign must be made paused, with a budget and an end date.');
      if (what === 'campaigns' && (c.startDate || c.endDate)) return bad('startDate and endDate were removed. Use startDateTime and endDateTime.');
      if (what === 'campaignCriteria' && c.location) return bad('Demand Gen takes its location on the ad group.');
      if (what === 'adGroupAds' && !((c.ad || {}).demandGenVideoResponsiveAd || {}).videos) return bad('The ad needs a video.');
      n += 1;
      const resourceName = `customers/${customer}/${what}/${n}`;
      nodes[resourceName] = { resourceName, what, ...c };
      results.push({ resourceName });
    }
    save();
    return json({ results });
  }

  function search(query) {
    if (/FROM customer\b/.test(query)) return json({ results: [{ customer: { currencyCode: currency, status } }] });
    const name = (query.match(/resource_name = '([^']+)'/) || [])[1];
    const c = nodes[name];
    if (!c) return bad('Unknown campaign.');
    const b = nodes[c.campaignBudget] || {};
    return json({ results: [{
      campaign: { resourceName: name, status: c.status, endDateTime: c.endDateTime, primaryStatus: c.status === 'ENABLED' ? 'ELIGIBLE' : 'PAUSED' },
      campaignBudget: { totalAmountMicros: b.totalAmountMicros, period: b.period },
      metrics: { costMicros: '0', impressions: '0' },
    }] });
  }

  async function fetchImpl(url, opts = {}) {
    const m = new URL(url).pathname.match(/^\/v\d+\/customers\/(\d+)\/(.+)$/);
    if (!m) return bad('Unknown call.');
    const body = JSON.parse(opts.body || '{}');
    if (m[2] === 'googleAds:search') return search(body.query || '');
    const what = (m[2].match(/^(\w+):mutate$/) || [])[1];
    return what ? mutate(m[1], what, body.operations || []) : bad('Unknown call.');
  }
  return { fetchImpl, nodes: () => nodes };
}

module.exports = { createGooglePretend };
