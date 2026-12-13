// One pot of ad money a month, with a cap for each app inside it (13 Dec
// 2026, the owner's decisions). Every app's ad code asks here first:
// connectors/meta-ads (Facebook, Instagram), connectors/tiktok-ads,
// connectors/google-ads and the guided apps in app-ads.js (Shopee, Lazada,
// Xiaohongshu). No skill or model reaches any of this.
//
// The rules:
// - The month's pot is the hard limit for the whole business. Going over it
//   is never one click: the owner raises it in Settings first.
// - Each app has a cap and a most-for-one-ad. Going over either is allowed
//   only with the owner's own Approve, and the log says so. A worker's
//   Approve is refused (server.js checks it before anything runs).
// - Caps may add up to more than the pot; no cap may be higher than it.
//   An app with no cap is off.
// - An ad counts with its whole budget from the moment it is approved; once
//   its real spend is final, that replaces it. Test ads count against a test
//   pot of the same size, so Test behaves like Real without real money.
// - Below the app's own smallest ad is refused before anyone approves.
//
// Ideas from spendcap (Wilybrave, MIT: one monthly pot, "the most that
// fits", typed spend for apps without an API) and adops-guard (deegitech,
// MIT: a second lock set inside each app). No code was copied.
//
// Money is in sen everywhere.
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('./safe-write');

const APPS = {
  meta: { label: 'Facebook and Instagram', short: 'Meta', way: 'server', test: true },
  tiktok: { label: 'TikTok', short: 'TikTok', way: 'server', test: true },
  google: { label: 'YouTube (Google Ads)', short: 'Google', way: 'server', test: true },
  shopee: { label: 'Shopee', short: 'Shopee', way: 'guided', test: false },
  lazada: { label: 'Lazada', short: 'Lazada', way: 'guided', test: false },
  xhs: { label: 'Xiaohongshu', short: 'Xiaohongshu', way: 'guided', test: false },
};
const APP_IDS = Object.keys(APPS);
const FIRST = { month: 20000, perAd: 10000 }; // RM200 a month, RM100 an ad
const MAX_LIMIT = 1000000; // RM10,000: more than this is a typing slip

const rm = (sen) => `RM${(sen / 100).toLocaleString('en-MY', { minimumFractionDigits: sen % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
// The month in Malaysia time.
const monthOf = (ms) => new Date(ms + 8 * 3600 * 1000).toISOString().slice(0, 7);
// "50" or "49.90" → sen. Anything else is null.
function toSen(v) {
  const s = String(v === undefined || v === null ? '' : v).trim();
  return /^\d{1,7}(\.\d{1,2})?$/.test(s) ? Math.round(Number(s) * 100) : null;
}
const okSen = (v) => Number.isInteger(v) && v >= 0 && v <= MAX_LIMIT;

// sources: [(business) => [{ app, mode, startAt, counts }]], one per ad
// store. minimums: { app: (business, mode) => sen a day or null }.
// liveReady: { app: (business) => { ready, reason } }.
function createAdBudget({ root, clientsDir, sources = [], minimums = {}, liveReady = {}, now = () => Date.now() }) {
  const fileOf = (business) => (business ? path.join(clientsDir, business, 'ad-limits.json') : path.join(root, 'memory', 'ad-limits.json'));

  // Missing or damaged: the small first limits, Meta only, all in Test.
  // Never "no limit". The file from before 13 Dec ({ perAd, perMonth, mode })
  // becomes the same limits for Meta, so nothing changes for it.
  function limits(business) {
    let kept = {};
    try { kept = JSON.parse(fs.readFileSync(fileOf(business), 'utf8')) || {}; } catch (err) { /* first limits */ }
    const out = { month: FIRST.month, apps: {}, mode: {} };
    for (const id of APP_IDS) out.apps[id] = { cap: id === 'meta' ? FIRST.month : 0, perAd: id === 'meta' ? FIRST.perAd : 0 };
    for (const id of APP_IDS) if (APPS[id].test) out.mode[id] = 'test';
    if (Number.isInteger(kept.perMonth) && kept.month === undefined) {
      if (okSen(kept.perMonth) && kept.perMonth > 0 && okSen(kept.perAd) && kept.perAd > 0) {
        out.month = kept.perMonth;
        out.apps.meta = { cap: kept.perMonth, perAd: kept.perAd };
        out.mode.meta = kept.mode === 'live' ? 'live' : 'test';
      }
      return out;
    }
    if (!(okSen(kept.month) && kept.month > 0)) return out;
    out.month = kept.month;
    for (const id of APP_IDS) {
      const a = (kept.apps || {})[id] || {};
      const cap = okSen(a.cap) ? Math.min(a.cap, kept.month) : 0;
      const perAd = okSen(a.perAd) ? a.perAd : 0;
      out.apps[id] = { cap, perAd };
      if (APPS[id].test) out.mode[id] = (kept.mode || {})[id] === 'live' ? 'live' : 'test';
    }
    return out;
  }

  // What an app's ads run in: Test or Real. Guided apps are always real
  // money, put in by a person.
  const modeOf = (business, app) => (APPS[app] && APPS[app].test ? limits(business).mode[app] : 'live');

  function rows(business) {
    const all = [];
    for (const src of sources) all.push(...(src(business) || []));
    return all;
  }
  // Used this month, in one mode: everything, and per app.
  function used(business, mode, app) {
    const month = monthOf(now());
    return rows(business).filter((r) => r.mode === mode && monthOf(r.startAt) === month && (!app || r.app === app)).reduce((s, r) => s + (r.counts || 0), 0);
  }

  // The rule every ad passes, when it is checked and again when approved.
  // Returns { error } when no one may approve it, { owner } when only the
  // owner may, else {}.
  function check(business, app, totalSen, { days = 1, mode } = {}) {
    const meta = APPS[app];
    if (!meta) return { error: 'Unknown app.' };
    if (!Number.isInteger(totalSen) || totalSen <= 0) return { error: 'Type how much to spend, for example 50.' };
    const l = limits(business);
    const m = mode || modeOf(business, app);
    const a = l.apps[app];
    if (!a.cap) return { error: `Ads on ${meta.label} are off. The owner sets money for them in Settings → Ads.` };
    const potLeft = l.month - used(business, m, '');
    if (totalSen > potLeft) {
      return { error: `Only ${rm(Math.max(0, potLeft))} is left of this month's ${rm(l.month)} for ads${m === 'test' ? ' (Test)' : ''}. To spend more, the owner raises the month's money in Settings first.`, most: Math.max(0, potLeft) / 100 };
    }
    const minDay = minimums[app] ? minimums[app](business, m) : null;
    if (minDay && totalSen < minDay * days) {
      return { error: `Too little for ${days} day${days === 1 ? '' : 's'}: ${meta.short}'s smallest ad is ${rm(minDay)} a day, so at least ${rm(minDay * days)}. Spend more or pick fewer days.` };
    }
    const reasons = [];
    const capLeft = a.cap - used(business, m, app);
    if (totalSen > capLeft) reasons.push(`it is ${rm(totalSen - Math.max(0, capLeft))} over this month's ${meta.short} cap of ${rm(a.cap)}`);
    const perAd = perAdOf(business, app, m);
    if (totalSen > perAd) reasons.push(`it is over the most for one ${meta.short} ad, ${rm(perAd)}`);
    return reasons.length ? { owner: `Only the owner can approve this: ${reasons.join(', and ')}.` } : {};
  }

  // The most for one ad: what the owner set, else the app's smallest ad for
  // 3 days (TikTok), else the first RM100.
  function perAdOf(business, app, mode) {
    const set = limits(business).apps[app].perAd;
    if (set) return set;
    const minDay = minimums[app] ? minimums[app](business, mode || modeOf(business, app)) : null;
    if (minDay && minDay * 3 > FIRST.perAd) return Math.ceil((minDay * 3) / 1000) * 1000; // up to whole RM10
    return FIRST.perAd;
  }

  function save(business, body = {}) {
    const l = limits(business);
    const next = { month: l.month, apps: JSON.parse(JSON.stringify(l.apps)), mode: { ...l.mode } };
    if (body.month !== undefined) {
      const m = toSen(body.month);
      if (!m) return { error: 'Type the month\'s ad money in ringgit, for example 300.' };
      if (m > MAX_LIMIT) return { error: `It can't be more than ${rm(MAX_LIMIT)}.` };
      next.month = m;
    }
    for (const [id, a] of Object.entries(body.apps || {})) {
      if (!APPS[id]) return { error: 'Unknown app.' };
      const label = APPS[id].label;
      if (a.cap !== undefined) {
        const cap = a.cap === '' || a.cap === null ? 0 : toSen(a.cap);
        if (cap === null) return { error: `Type the cap for ${label} in ringgit, or leave it empty to keep its ads off.` };
        next.apps[id].cap = cap;
      }
      if (a.perAd !== undefined) {
        const per = a.perAd === '' || a.perAd === null ? 0 : toSen(a.perAd);
        if (per === null) return { error: `Type the most for one ${label} ad in ringgit.` };
        next.apps[id].perAd = per;
      }
    }
    for (const id of APP_IDS) {
      const a = next.apps[id];
      if (a.cap > next.month) return { error: `The cap for ${APPS[id].label} can't be more than the month's ${rm(next.month)}.` };
      if (a.perAd > next.month) return { error: `The most for one ${APPS[id].label} ad can't be more than the month's ${rm(next.month)}.` };
    }
    for (const [id, mode] of Object.entries(body.mode || {})) {
      if (!APPS[id] || !APPS[id].test) return { error: 'Only Facebook and Instagram, TikTok and YouTube have Test and Real.' };
      if (!['test', 'live'].includes(mode)) return { error: 'Pick Test or Real.' };
      if (mode === 'live' && liveReady[id]) {
        const r = liveReady[id](business);
        if (!r.ready) return { error: r.reason };
      }
      next.mode[id] = mode;
    }
    fs.mkdirSync(path.dirname(fileOf(business)), { recursive: true });
    writeSafe(fileOf(business), `${JSON.stringify(next, null, 2)}\n`);
    return { status: status(business) };
  }

  function status(business) {
    const l = limits(business);
    const pot = (mode) => ({ used: used(business, mode, '') / 100, left: Math.max(0, l.month - used(business, mode, '')) / 100 });
    const apps = {};
    for (const id of APP_IDS) {
      const m = modeOf(business, id);
      const a = l.apps[id];
      const minDay = minimums[id] ? minimums[id](business, m) : null;
      const live = liveReady[id] ? liveReady[id](business) : { ready: true, reason: '' };
      apps[id] = {
        id, label: APPS[id].label, short: APPS[id].short, way: APPS[id].way, hasTest: APPS[id].test, mode: m,
        cap: a.cap / 100, perAd: perAdOf(business, id, m) / 100, perAdSet: a.perAd > 0, on: a.cap > 0,
        used: used(business, m, id) / 100, capLeft: Math.max(0, a.cap - used(business, m, id)) / 100,
        minDay: minDay ? minDay / 100 : null, live: { ready: live.ready, reason: live.reason || '' },
      };
    }
    return { month: l.month / 100, real: pot('live'), test: pot('test'), apps, order: APP_IDS };
  }

  return { limits, modeOf, check, save, status, used, perAdOf };
}

module.exports = { createAdBudget, APPS, APP_IDS, toSen, rm, monthOf };
