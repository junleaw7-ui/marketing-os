// Ad campaigns (13 Dec 2026, the owner's choice): a campaign is a group of
// ads on any app, with a name, a goal, its own money and its dates. It
// replaces the old post "Campaign" (a name on posts). Every ad started from
// Marketing OS belongs to one campaign; the link is the ad's approval id
// (actions.js), so the app code (connectors/meta-ads/boosts.js, app-ads.js)
// stays as it is.
//
// - Money: an ad waiting for approval or running holds its whole budget
//   inside its campaign. No ad may need more than the campaign has left; the
//   monthly pot and each app's cap (ad-budget.js) still apply on top.
// - Numbers come only from the apps (spend, reach, clicks, messages), added
//   up here. A number no app gave stays null, never 0.
// - What to do (Keep, Stop, Add money) is picked by fixed rules below, never
//   by a model. Stop stops every ad in it; Add money is the owner's.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { writeSafe } = require('./safe-write');

const GOALS = {
  see: { label: 'More people see it', result: 'people reached', key: 'reach' },
  messages: { label: 'More messages', result: 'messages', key: 'messages' },
  visits: { label: 'More visits', result: 'clicks', key: 'clicks' },
};
const ON = ['making', 'review', 'running', 'unsure', 'opened'];
const MAX_SEN = 10000000; // RM 100,000
const DAY = 86400000;
const toSen = (v) => {
  const n = Number(String(v == null ? '' : v).replace(/[^\d.]/g, ''));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0;
};
const clean = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const isDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`));

function createAdCampaigns({ root, now = () => Date.now() }) {
  const file = path.join(root, 'actions', 'ad-campaigns.json');
  function readAll() {
    try { const d = JSON.parse(fs.readFileSync(file, 'utf8')); return Array.isArray(d.campaigns) ? d : { campaigns: [] }; } catch (err) { return { campaigns: [] }; }
  }
  function writeAll(d) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    writeSafe(file, `${JSON.stringify(d, null, 2)}\n`);
  }
  const ofBusiness = (d, business) => d.campaigns.filter((c) => c.business === (business || ''));
  const today = () => new Date(now()).toISOString().slice(0, 10);

  function create(business, body = {}, by = '') {
    const name = clean(body.name, 60);
    if (name.length < 2) return { error: 'Give the campaign a name, for example "Year-end serum sale".' };
    if (!GOALS[body.goal]) return { error: 'Pick what the campaign is for.' };
    const totalSen = toSen(body.total);
    if (!totalSen || totalSen > MAX_SEN) return { error: 'Type how much the whole campaign may spend, for example 200.' };
    const start = isDay(body.start) ? body.start : today();
    if (!isDay(body.end)) return { error: 'Pick the day it ends.' };
    if (body.end < start) return { error: 'It must end on or after the day it starts.' };
    if (body.end < today()) return { error: 'That end day has passed.' };
    const d = readAll();
    if (ofBusiness(d, business).some((c) => c.name.toLowerCase() === name.toLowerCase())) return { error: 'There is already a campaign with that name.' };
    const c = { id: crypto.randomBytes(5).toString('hex'), business: business || '', name, goal: body.goal, totalSen, start, end: body.end, state: 'on', actions: [], createdAt: new Date(now()).toISOString(), by: clean(by, 80) };
    d.campaigns.push(c);
    writeAll(d);
    return { campaign: c };
  }

  const find = (business, id) => ofBusiness(readAll(), business).find((c) => c.id === id) || null;

  // The money an ad holds: a made ad its whole budget until it is stopped or
  // finished (then what it really spent); an ad waiting for approval its
  // whole budget. ads: the ad views of every app; actions: actions.list().
  function held(c, ads, actions, skipAction = '') {
    let sen = 0;
    for (const id of c.actions) {
      if (id === skipAction) continue;
      const ad = ads.find((a) => a.action === id);
      if (ad) { sen += Math.round((ON.includes(ad.state) ? Math.max(ad.total, ad.spent || 0) : ad.spent || 0) * 100); continue; }
      const a = actions.find((x) => x.id === id);
      if (a && ['pending', 'running'].includes(a.status)) sen += Number(a.payload && a.payload.totalSen) || 0;
    }
    return sen;
  }

  // Can an ad of totalSen go in this campaign? '' or the reason it can't.
  function room(business, id, totalSen, ads, actions, actionId = '') {
    const c = find(business, id);
    if (!c) return 'Pick a campaign for this ad, or start a new one.';
    if (c.state !== 'on') return `The campaign "${c.name}" is stopped. Start a new one.`;
    if (c.end < today()) return `The campaign "${c.name}" has ended. Start a new one.`;
    const left = c.totalSen - held(c, ads, actions, actionId);
    if (totalSen > left) return `The campaign "${c.name}" has RM ${(Math.max(0, left) / 100).toFixed(2)} left. Spend less, or the owner adds money to it.`;
    return '';
  }

  function attach(business, id, actionId) {
    const d = readAll();
    const c = ofBusiness(d, business).find((x) => x.id === id);
    if (!c || !actionId) return;
    if (!c.actions.includes(actionId)) c.actions.push(actionId);
    writeAll(d);
  }

  function addMoney(business, id, amount) {
    const add = toSen(amount);
    if (!add) return { error: 'Type how much to add, for example 50.' };
    const d = readAll();
    const c = ofBusiness(d, business).find((x) => x.id === id);
    if (!c) return { error: 'That campaign is not here.' };
    if (c.totalSen + add > MAX_SEN) return { error: 'That is more than one campaign may have.' };
    c.totalSen += add;
    if (c.state === 'stopped') c.state = 'on';
    writeAll(d);
    return { campaign: c };
  }

  // Stopped: no new ads go in. The server stops its running ads itself.
  function markStopped(business, id) {
    const d = readAll();
    const c = ofBusiness(d, business).find((x) => x.id === id);
    if (!c) return { error: 'That campaign is not here.' };
    c.state = 'stopped';
    writeAll(d);
    return { campaign: c };
  }

  // Each campaign with its ads and its numbers, newest first.
  function summarize(business, ads = [], actions = []) {
    const list = ofBusiness(readAll(), business).slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const rows = list.map((c) => {
      const mine = ads.filter((a) => c.actions.includes(a.action));
      const waiting = c.actions.filter((id) => !mine.some((a) => a.action === id) && actions.some((x) => x.id === id && x.status === 'pending')).length;
      const sum = (k) => (mine.some((a) => typeof a[k] === 'number') ? mine.reduce((s, a) => s + (typeof a[k] === 'number' ? a[k] : 0), 0) : null);
      const spent = mine.reduce((s, a) => s + (a.spent || 0), 0);
      const numbers = { spent: Math.round(spent * 100) / 100, reach: sum('reach'), clicks: sum('clicks'), messages: sum('messages') };
      const result = numbers[GOALS[c.goal].key];
      const cost = result ? Math.round((spent / result) * 100) / 100 : null;
      const running = mine.filter((a) => ON.includes(a.state)).length;
      const ended = c.end < today() || (c.state === 'stopped' && !running);
      const heldSen = held(c, ads, actions);
      return {
        id: c.id, name: c.name, goal: c.goal, goalLabel: GOALS[c.goal].label, resultLabel: GOALS[c.goal].result, start: c.start, end: c.end,
        state: ended ? 'ended' : c.state, total: c.totalSen / 100, left: Math.max(0, c.totalSen - heldSen) / 100, apps: [...new Set(mine.map((a) => a.app))],
        ads: mine.map((a) => a.id), running, waiting, ...numbers, result, costPerResult: cost,
      };
    });
    for (const r of rows) r.next = nextFor(r, rows);
    return rows;
  }

  // Keep, Stop or Add money, by fixed rules (no model, no new number).
  function nextFor(r, all) {
    if (r.state === 'ended') return { kind: 'done', label: 'Ended', why: '' };
    if (r.state === 'stopped') return { kind: 'done', label: 'Stopped', why: '' };
    if (!r.ads.length || !r.spent) return { kind: 'wait', label: 'Too early', why: r.waiting ? 'An ad is waiting for approval.' : 'Nothing spent yet.' };
    const usedShare = r.total ? (r.total - r.left) / r.total : 0;
    if (r.result === null) return { kind: 'wait', label: 'Too early', why: `The app has not said how many ${r.resultLabel} yet.` };
    if (r.result === 0 && r.spent >= r.total * 0.5) return { kind: 'stop', label: 'Stop', why: `Half its money is spent and no ${r.resultLabel} yet.` };
    const others = all.filter((x) => x !== r && x.goal === r.goal && x.costPerResult !== null).map((x) => x.costPerResult);
    const better = others.length ? r.costPerResult !== null && r.costPerResult <= others.sort((a, b) => a - b)[Math.floor(others.length / 2)] : r.result > 0;
    if (usedShare >= 0.8 && better) return { kind: 'add', label: 'Add money', why: others.length ? `Most of its money is used, and each of its ${r.resultLabel} cost less than in your other campaigns.` : `Most of its money is used, and it is bringing ${r.resultLabel}.` };
    return { kind: 'keep', label: 'Keep', why: '' };
  }

  // A campaign made for an ad whose check did not go through.
  function remove(business, id) {
    const d = readAll();
    const c = ofBusiness(d, business).find((x) => x.id === id);
    if (!c || c.actions.length) return;
    d.campaigns = d.campaigns.filter((x) => x !== c);
    writeAll(d);
  }

  return { create, remove, find, room, attach, addMoney, markStopped, summarize, GOALS, list: (business) => ofBusiness(readAll(), business) };
}

module.exports = { createAdCampaigns, GOALS };
