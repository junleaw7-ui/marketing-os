// Ads on every app but Meta (13 Dec 2026). Meta stays in
// connectors/meta-ads/boosts.js; both ask ad-budget.js first, so every
// ringgit on any app comes out of the one monthly pot.
//
// Two ways out:
// - Server: TikTok (Spark Ads, connectors/tiktok-ads) and YouTube (Google
//   Ads, connectors/google-ads). After a person's Approve the server makes
//   the ad switched off, reads the budget and end date back, then switches it
//   on. It may stop an ad by itself (past its budget, the pause switch, a stop
//   half-way) but never starts one again or raises a budget.
// - Guided: Shopee, Lazada and Xiaohongshu keep their ad tools for approved
//   partners, so a person puts the money in inside the app. Approve holds the
//   money in the pot; the person types what they put in, then what it really
//   spent when it ended. The pot counts the typed amounts like any other ad.
//
// Each ad is one line in actions/app-ads.json. It is saved before any app is
// called, so a stop half-way still counts. No skill or model reaches this.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { writeSafe } = require('./safe-write');
const { APPS, toSen, rm } = require('./ad-budget');

const CONNECTOR = 'app-ads';
const ACTION = 'run_ad';
const DAY = 864e5;
const MAX_DAYS = 30;
const ON = ['making', 'review', 'running', 'unsure']; // may be spending (server apps)
const SYNC_MS = 5 * 60 * 1000;
const GUIDED = {
  shopee: { url: 'https://seller.shopee.com.my/portal/marketing/pas/index', where: 'Shopee Ads in Seller Centre' },
  lazada: { url: 'https://sellercenter.lazada.com.my/', where: 'Sponsored Solutions in Lazada Seller Center' },
  xhs: { url: 'https://ad.xiaohongshu.com/', where: 'Xiaohongshu\'s ad tool (聚光)' },
};

const dayWord = (n) => `${n} day${n === 1 ? '' : 's'}`;
const localTime = (ms) => new Date(ms).toLocaleString('en-MY', { timeZone: 'Asia/Kuala_Lumpur', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const clean = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

// adapters: { tiktok, google } from connectors/*-ads/api.js.
function createAppAds({ root, actions, budget, adapters = {}, labelFor = (b) => b || 'AP Hair', paused = () => false, now = () => Date.now(), log = () => {} }) {
  const storeFile = path.join(root, 'actions', 'app-ads.json');

  /* ---------- What is kept ---------- */
  // A damaged file stops everything here: the pot is counted from it.
  function readAll() {
    let text;
    try { text = fs.readFileSync(storeFile, 'utf8'); } catch (err) { if (err.code === 'ENOENT') return []; throw err; }
    return JSON.parse(text);
  }
  function save(ad) {
    const all = readAll();
    const i = all.findIndex((x) => x.id === ad.id);
    if (i < 0) all.push(ad); else all[i] = ad;
    fs.mkdirSync(path.dirname(storeFile), { recursive: true });
    writeSafe(storeFile, `${JSON.stringify(all, null, 2)}\n`);
    return ad;
  }
  const ofBusiness = (business) => readAll().filter((x) => x.business === (business || ''));
  const find = (business, id) => ofBusiness(business).find((x) => x.id === String(id || ''));

  // What an ad counts for in the pot: all of it while it could be spent,
  // what was typed as put in (guided), and the real spend once final.
  const counts = (x) => (['failed', 'cancelled'].includes(x.state) ? 0 : x.finalAt ? x.spentSen : x.way === 'guided' && x.putInSen != null ? x.putInSen : x.totalSen);
  const rows = (business) => ofBusiness(business).map((x) => ({ app: x.app, mode: x.mode, startAt: x.startAt, counts: counts(x) }));

  /* ---------- Step 1: check it, nothing is spent ---------- */
  async function prepare(business, body = {}) {
    const app = String(body.app || '');
    if (!APPS[app] || app === 'meta') return { error: 'Pick where the ad goes.' };
    const way = APPS[app].way;
    const adapter = adapters[app];
    if (way === 'server' && !adapter) return { error: `${APPS[app].label} ads are not set up here.` };
    const totalSen = toSen(body.total);
    if (!totalSen) return { error: 'Type how much to spend, for example 50.' };
    const days = Number(body.days);
    const least = (adapter && adapter.minDays) || 1;
    if (!Number.isInteger(days) || days < least || days > MAX_DAYS) return { error: `Pick ${least} to ${MAX_DAYS} days${least > 1 ? ` (${APPS[app].short} needs at least ${least})` : ''}.` };
    const mode = budget.modeOf(business, app);
    if (way === 'server' && app === 'tiktok' && !adapter.minDaySen(business, mode)) return { error: 'Today\'s US dollar rate could not be read, so TikTok\'s smallest ad (more than USD 20 a day) can\'t be worked out. Try again in a minute.' };
    const over = budget.check(business, app, totalSen, { days, mode });
    if (over.error) return { error: over.error };

    let plan = {};
    if (way === 'server') {
      plan = adapter.readPost(body);
      if (plan.error) return plan;
      if (ofBusiness(business).some((x) => x.app === app && x.mode === mode && x.post && x.post.ref === plan.post.ref && x.endAt > now() && ON.includes(x.state))) return { error: 'This post already has an ad. Wait for it to end first.' };
      const api = adapter.client(business, mode);
      const bad = await adapter.checkAccount(api);
      if (bad) return { error: bad };
    } else {
      const link = clean(body.link, 400);
      if (link && !/^https:\/\/\S+$/.test(link)) return { error: 'The link must start with https://, or leave it empty.' };
      plan = { post: { ref: '', url: link } };
    }
    const text = clean(body.text, 300);
    const what = way === 'guided' ? `${GUIDED[app].where}` : APPS[app].label;
    const id = crypto.randomBytes(6).toString('hex');
    const item = actions.propose({
      business, connector: CONNECTOR, action: ACTION, source: 'owner', draft: clean(body.draft, 200),
      summary: `${mode === 'test' ? 'Test ad' : 'Ad'}: ${rm(totalSen)} for ${dayWord(days)} on ${APPS[app].short}`,
      preview: [
        mode === 'test' ? 'Test ad: no money is spent' : way === 'guided' ? `Holds ${rm(totalSen)} of this month's ad money for ${APPS[app].short}` : `Spends up to ${rm(totalSen)}`,
        way === 'guided' ? `You put the money in yourself, in ${what}, then type here how much you put in.` : `Runs: ${dayWord(days)} from when you approve, then stops by itself`,
        way === 'server' ? 'Shown to: people 18 and over in Malaysia' : '',
        `On: ${APPS[app].label}`,
        plan.post.url ? `Post: ${plan.post.url}` : '',
        ...(over.owner ? [over.owner] : []),
        app === 'google' ? `\nHeadline: ${plan.headline}\n${plan.description}\nGoes to: ${plan.landing}` : '',
        text ? `\n${text}` : '',
      ].filter(Boolean).join('\n').trim(),
      payload: {
        ad: id, app, way, mode, totalSen, days, post: { ...plan.post, text }, spark: plan.spark || '',
        landing: plan.landing || '', headline: plan.headline || '', description: plan.description || '', logo: plan.logo || '',
      },
    });
    return { action: item, check: { app, way, mode, total: totalSen / 100, days, who: way === 'server' ? 'People 18 and over in Malaysia' : '', ends: new Date(now() + days * DAY).toISOString(), ad: id, owner: over.owner || '', openUrl: way === 'guided' ? GUIDED[app].url : '' } };
  }

  /* ---------- Step 2: approved ---------- */
  // Runs inside actions.decide(): once, on exactly what was checked.
  async function run(action) {
    const p = action.payload || {};
    const business = action.business || '';
    if (budget.modeOf(business, p.app) !== p.mode) throw new Error('Test or Real was changed after this was checked. Check it again.');
    if (paused()) throw new Error('Sending is paused. Switch it back on in Settings first.');
    const over = budget.check(business, p.app, p.totalSen, { days: p.days, mode: p.mode });
    if (over.error) throw new Error(over.error);
    const startAt = now();
    const ad = save({
      id: p.ad, action: action.id, business, app: p.app, way: p.way, mode: p.mode, state: p.way === 'guided' ? 'opened' : 'making',
      post: p.post, totalSen: p.totalSen, days: p.days, startAt, endAt: startAt + p.days * DAY, spentSen: 0, putInSen: null, reach: 0, ext: {}, note: '',
    });
    if (p.way === 'guided') return `Approved. ${rm(p.totalSen)} is held for ${APPS[p.app].short}. Put it in on ${APPS[p.app].short}, then type here how much you put in.`;

    const adapter = adapters[p.app];
    const api = adapter.client(business, p.mode);
    const keep = (key, value) => { if (value) { ad.ext[key] = value; save(ad); } };
    const flags = { asked: false, paused };
    try {
      await adapter.create(api, { ...p, id: ad.id, business, startAt: ad.startAt, endAt: ad.endAt, businessName: labelFor(business) }, keep, flags);
    } catch (err) {
      // Switch it off and make sure, then say so. Never tried again by itself.
      let off = !flags.asked;
      if (ad.ext.campaign) { try { off = (await adapter.switchOff(api, ad.ext)) || off; } catch (e) { /* still not sure */ } }
      ad.state = off ? 'failed' : 'unsure';
      ad.note = off ? `The ad did not start and nothing was spent. ${err.message}` : `${APPS[p.app].short} did not answer, so this ad may be running. Look in its ads page now. ${err.message}`;
      save(ad);
      throw new Error(ad.note);
    }
    ad.state = 'review';
    save(ad);
    await refresh(ad).catch((err) => log(`ad ${ad.id}: ${err.message}`));
    return p.mode === 'test' ? `Test ad made. No money is spent. It ends ${localTime(ad.endAt)}.` : `The ad is made. It spends up to ${rm(ad.totalSen)} and stops ${localTime(ad.endAt)}.`;
  }

  /* ---------- Guided: what a person typed ---------- */
  function putIn(business, id, amount, by) {
    const ad = find(business, id);
    if (!ad || ad.way !== 'guided') return { error: 'That ad was not found.' };
    if (ad.state !== 'opened') return { error: 'The amount for this ad is already in.' };
    const sen = toSen(amount);
    if (sen === null) return { error: 'Type how much you put in, in ringgit, for example 50.' };
    if (sen > ad.totalSen) return { error: `That is more than the ${rm(ad.totalSen)} approved. Put in at most that, and make a new ad for the rest.` };
    const next = save({ ...ad, putInSen: sen, state: sen ? 'running' : 'cancelled', note: sen ? '' : 'Nothing was put in.' });
    actions.note(ad.action, sen ? 'amount put in' : 'nothing put in', { by, result: `${rm(sen)} on ${APPS[ad.app].short}` });
    return { ad: view(next) };
  }
  function ended(business, id, spent, by) {
    const ad = find(business, id);
    if (!ad || ad.way !== 'guided') return { error: 'That ad was not found.' };
    if (ad.state !== 'running') return { error: 'This ad is not running.' };
    const sen = spent === '' || spent == null ? ad.putInSen : toSen(spent);
    if (sen === null) return { error: 'Type what it really spent, in ringgit, or leave it empty for all of it.' };
    if (sen > ad.putInSen) return { error: `That is more than the ${rm(ad.putInSen)} you put in.` };
    const next = save({ ...ad, spentSen: sen, state: 'finished', finalAt: now(), endAt: Math.min(ad.endAt, now()), note: '' });
    actions.note(ad.action, 'ad finished', { by, result: `${rm(sen)} spent on ${APPS[ad.app].short}` });
    return { ad: view(next) };
  }

  /* ---------- Server apps while they run ---------- */
  async function stop(business, id, by, why = '') {
    const ad = find(business, id);
    if (!ad) return { error: 'That ad was not found.' };
    if (ad.way === 'guided') return { error: `Stop it in ${APPS[ad.app].short} itself, then mark it ended here.` };
    if (!ON.includes(ad.state) || !ad.ext.campaign) return { error: 'This ad is not running.' };
    const adapter = adapters[ad.app];
    let off = false;
    let said = '';
    try { off = await adapter.switchOff(adapter.client(business, ad.mode), ad.ext); } catch (err) { said = ` ${err.message}`; }
    if (!off) {
      const note = `The ad could not be stopped from here. Stop it in ${APPS[ad.app].short}'s ads page now.${said}`;
      save({ ...find(business, id), note });
      return { error: note };
    }
    const stopped = save({ ...find(business, id), state: 'stopped', note: why });
    actions.note(ad.action, 'ad stopped', { by, result: why });
    await refresh(stopped).catch((err) => log(`ad ${ad.id}: ${err.message}`));
    return { ad: view(find(business, id)) };
  }

  // What the app says about one ad. Only reads, except that an ad past its
  // budget is stopped.
  async function refresh(ad) {
    const adapter = adapters[ad.app];
    const got = await adapter.read(adapter.client(ad.business, ad.mode), ad.ext);
    const fresh = find(ad.business, ad.id);
    if (!fresh || fresh.state !== ad.state) return;
    const was = fresh.state;
    fresh.spentSen = got.spentSen;
    fresh.reach = got.reach;
    if (got.clicks !== undefined) fresh.clicks = got.clicks;
    fresh.checkedAt = now();
    if (fresh.endAt <= now()) fresh.state = 'finished';
    else if (was !== 'stopped') fresh.state = got.state;
    if (got.note) fresh.note = got.note;
    else if (fresh.state !== was && ['running', 'review', 'finished'].includes(fresh.state)) fresh.note = '';
    if (now() > fresh.endAt + 2 * DAY) fresh.finalAt = now(); // the app's numbers settle after an ad ends
    save(fresh);
    if (fresh.state !== was && ['rejected', 'finished'].includes(fresh.state)) actions.note(ad.action, `ad ${fresh.state}`, { by: APPS[ad.app].short, result: fresh.note });
    if (ON.includes(fresh.state) && fresh.spentSen > fresh.totalSen) await stop(ad.business, ad.id, 'Marketing OS', `Marketing OS stopped it: it passed its ${rm(fresh.totalSen)} budget.`);
  }

  let syncing = null;
  async function sync({ maxAge = SYNC_MS } = {}) {
    if (syncing) return syncing;
    const due = readAll().filter((x) => x.way === 'server' && x.ext.campaign && !x.finalAt && !['making', 'failed'].includes(x.state) && (x.mode === 'test' || now() - (x.checkedAt || 0) >= maxAge));
    syncing = (async () => {
      for (const ad of due) {
        try { await refresh(ad); } catch (err) { log(`ad ${ad.id}: ${err.message}`); } // eslint-disable-line no-await-in-loop
      }
    })();
    try { await syncing; } finally { syncing = null; }
    return undefined;
  }

  // The pause switch: server ads are switched off at their app and stay off.
  async function pauseAll(by) {
    const out = { stopped: 0, failed: 0 };
    for (const ad of readAll().filter((x) => x.way === 'server' && ON.includes(x.state) && x.ext.campaign)) {
      const one = await stop(ad.business, ad.id, by, 'Stopped because sending was paused.'); // eslint-disable-line no-await-in-loop
      out[one.error ? 'failed' : 'stopped'] += 1;
    }
    return out;
  }

  // On start: an ad cut off while it was being made is switched off, never
  // finished by itself.
  async function recover() {
    const stuck = readAll().filter((x) => x.state === 'making');
    for (const ad of stuck) {
      Object.assign(ad, { state: 'unsure', note: `Marketing OS stopped while this ad was being made. Look in ${APPS[ad.app].short}'s ads page.` });
      save(ad);
      try {
        const adapter = adapters[ad.app];
        const off = ad.ext.campaign ? await adapter.switchOff(adapter.client(ad.business, ad.mode), ad.ext) : true; // eslint-disable-line no-await-in-loop
        if (off) save({ ...ad, state: 'failed', note: 'Marketing OS stopped while this ad was being made, so it was left switched off.' });
      } catch (err) { log(`ad ${ad.id}: ${err.message}`); }
    }
    return stuck.length;
  }

  function view(x) {
    return {
      id: x.id, app: x.app, way: x.way, mode: x.mode, state: x.state, post: x.post, total: x.totalSen / 100, spent: x.spentSen / 100,
      putIn: x.putInSen == null ? null : x.putInSen / 100, reach: x.way === 'guided' ? null : x.reach, clicks: x.clicks ?? null, messages: null, action: x.action, days: x.days,
      startAt: new Date(x.startAt).toISOString(), endAt: new Date(x.endAt).toISOString(), checkedAt: x.checkedAt ? new Date(x.checkedAt).toISOString() : '', note: x.note || '',
      canStop: x.way === 'server' && ON.includes(x.state) && Boolean(x.ext.campaign), canPutIn: x.state === 'opened', canEnd: x.way === 'guided' && x.state === 'running',
      openUrl: x.way === 'guided' ? GUIDED[x.app].url : '', manageUrl: x.way === 'server' && x.mode === 'live' && x.ext.campaign ? adapters[x.app].manageUrl() : '',
    };
  }
  const list = (business) => ofBusiness(business).sort((a, b) => b.startAt - a.startAt).map(view);
  const isAppAd = (a) => Boolean(a && a.connector === CONNECTOR && a.action === ACTION);
  const ownerNeeded = (a) => (isAppAd(a) ? budget.check(a.business || '', a.payload.app, a.payload.totalSen, { days: a.payload.days, mode: a.payload.mode }).owner || '' : '');

  return { CONNECTOR, prepare, run, putIn, ended, stop, sync, pauseAll, recover, list, rows, isAppAd, ownerNeeded, GUIDED };
}

module.exports = { createAppAds, GUIDED };
