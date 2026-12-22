// Advertise: pays Meta to show a post that is already out to more people.
// Done by the dashboard server for the owner. No skill or model can reach any
// of this: the owner sets the money and the days, and one approval
// (actions.js) starts it.
//
// What keeps the money safe, and where each idea was learned from:
// - Test mode until the owner switches it off: same steps, pretend Meta
//   (attainmentlabs/meta-ads-mcp, MIT: a practice run is the default).
// - The money limits live in ad-budget.js (13 Dec 2026), shared with every
//   app's ads: the month's pot, Meta's cap and the most for one ad, checked
//   when the ad is prepared and again when it is approved (same project,
//   where the limit is optional). Over Meta's cap or the most for one ad,
//   only the owner approves; over the pot, nobody does.
// - Everything is made paused. The budget and end date are read back from
//   Meta, and only an exact match is switched on, the campaign last
//   (byadsco/meta-ads-mcp, MIT: paused-only writes, careful money units).
// - A total budget with an end date, both kept at Meta: the ad stops by
//   itself even when this computer is off.
// - Marketing OS may stop an ad by itself but never start one or raise a
//   budget (oratis/adex, MIT: automation may only cut or pause).
// - What the page says is Meta's own answer, never what was hoped for.
// - A short form and one ad per post at a time, so a double click can't make
//   two (the idea of DeepVisor's quick ad; no licence, so no code was used).
//
// Money is kept in sen everywhere. Meta takes budgets in sen too, but gives
// back what was spent in ringgit.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { writeSafe } = require('../../safe-write');
const { createGraph } = require('../meta-post/graph');
const { createPretend } = require('./pretend');
const { createAdBudget } = require('../../ad-budget');

const CONNECTOR = 'meta-ads';
const ACTION = 'boost_post';
const DAY = 864e5;
const MAX_DAYS = 30;
const KM = [5, 10, 25];
const ON = ['making', 'review', 'running', 'unsure']; // may be spending
const SYNC_MS = 5 * 60 * 1000;

const nice = (p) => p[0].toUpperCase() + p.slice(1);
const dayWord = (n) => `${n} day${n === 1 ? '' : 's'}`;
const rm = (sen) => `RM${(sen / 100).toLocaleString('en-MY', { minimumFractionDigits: sen % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
const localTime = (ms) => new Date(ms).toLocaleString('en-MY', { timeZone: 'Asia/Kuala_Lumpur', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
// "50" or "49.90" → sen. Anything else is null.
function toSen(v) {
  const s = String(v === undefined || v === null ? '' : v).trim();
  return /^\d{1,7}(\.\d{1,2})?$/.test(s) ? Math.round(Number(s) * 100) : null;
}

function createBoosts({ root, clientsDir, settings, actions, scheduler, labelFor, paused = () => false, fetchImpl, pretend, budget, now = () => Date.now(), log = () => {} }) {
  const storeFile = path.join(root, 'actions', 'boosts.json');
  const testMeta = pretend || createPretend({ file: path.join(root, 'actions', 'boosts-test.json'), now });

  /* ---------- What is kept ---------- */
  // A damaged file stops everything here: it must not look like "no ads",
  // because the limits are counted from it.
  function readAll() {
    let text;
    try { text = fs.readFileSync(storeFile, 'utf8'); } catch (err) { if (err.code === 'ENOENT') return []; throw err; }
    return JSON.parse(text);
  }
  function save(boost) {
    const all = readAll();
    const i = all.findIndex((b) => b.id === boost.id);
    if (i < 0) all.push(boost); else all[i] = boost;
    fs.mkdirSync(path.dirname(storeFile), { recursive: true });
    writeSafe(storeFile, `${JSON.stringify(all, null, 2)}\n`);
    return boost;
  }
  const ofBusiness = (business) => readAll().filter((b) => b.business === (business || ''));
  const find = (business, id) => ofBusiness(business).find((b) => b.id === String(id || ''));

  // Test or Real, and the money limits: ad-budget.js, shared by every app.
  // Without one given (the tests), a budget that knows only these ads.
  const BUDGET = budget || createAdBudget({ root, clientsDir, sources: [(b) => rows(b)], liveReady: { meta: (b) => account(b) }, now });
  const limits = (business) => ({ mode: BUDGET.modeOf(business, 'meta') });
  // What each ad counts for in the month's pot: all of its budget while it
  // could still be spent, and what it really spent once Meta's number is
  // final.
  const counts = (b) => (b.state === 'failed' ? 0 : b.finalAt ? b.spentSen : b.totalSen);
  const rows = (business) => ofBusiness(business).map((b) => ({ app: 'meta', mode: b.mode, startAt: b.startAt, counts: counts(b) }));
  // The limits as they were before the pot (Meta only): kept for older
  // callers and the tests.
  function saveLimits(business, { perAd, perMonth, mode }) {
    const body = {};
    if (perAd !== undefined || perMonth !== undefined) {
      const [ad, month] = [toSen(perAd), toSen(perMonth)];
      if (!ad || !month) return { error: 'Type both limits in ringgit, for example 100.' };
      if (ad > month) return { error: 'The limit for one ad can\'t be more than the limit for the month.' };
      Object.assign(body, { month: perMonth, apps: { meta: { cap: perMonth, perAd } } });
    }
    if (mode !== undefined) body.mode = { meta: mode };
    const out = BUDGET.save(business, body);
    return out.error ? out : { status: status(business) };
  }

  /* ---------- The ad account ---------- */
  // The ad account in .env belongs to one business (settings.json
  // ads.liveBusiness); others use the same names ending in _<BUSINESS>. The
  // key that can spend is its own key: the one for Ad results only reads.
  function account(business) {
    const own = (business || '') === ((settings.ads && settings.ads.liveBusiness) || '');
    const suffix = own ? '' : `_${String(business).toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`;
    const id = String(process.env[`META_AD_ACCOUNT_ID${suffix}`] || '').replace(/^act_/, '');
    const token = process.env[`META_ADS_MANAGE_TOKEN${suffix}`] || '';
    const missing = [!/^\d+$/.test(id) && `META_AD_ACCOUNT_ID${suffix}`, !token && `META_ADS_MANAGE_TOKEN${suffix}`].filter(Boolean);
    return { ready: !missing.length, id, token, reason: missing.length ? `${labelFor(business)} has no ad account connected yet (${missing.join(' and ')} in .env). The steps are in docs/APP_SETUP.md, under Advertise.` : '' };
  }

  function metaFor(business, mode) {
    const acc = mode === 'live' ? account(business) : { ready: true, id: 'test', token: 'test-mode' };
    if (!acc.ready) throw new Error(acc.reason);
    const doFetch = mode === 'live' ? (fetchImpl || globalThis.fetch) : testMeta.fetchImpl;
    const custom = process.env.META_GRAPH_BASE || '';
    const base = /^http:\/\/127\.0\.0\.1:\d+$/.test(custom) ? custom : 'https://graph.facebook.com'; // custom: tests only
    async function call(method, p, fields = {}) {
      const query = method === 'GET' && Object.keys(fields).length ? `?${new URLSearchParams(fields)}` : '';
      const res = await doFetch(`${base}/${process.env.META_GRAPH_VERSION || 'v23.0'}/${p}${query}`, {
        method, headers: { Authorization: `Bearer ${acc.token}` }, signal: AbortSignal.timeout(45000),
        ...(method === 'POST' ? { body: new URLSearchParams(fields) } : {}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.error) {
        const e = data.error || {};
        const said = [e.error_user_title, e.error_user_msg || e.message || `HTTP ${res.status}`].filter(Boolean).join(': ');
        throw new Error(String(said).split(acc.token).join('[key]').slice(0, 400));
      }
      return data;
    }
    return { act: `act_${acc.id}`, get: (p, fields) => call('GET', p, fields), post: (p, fields) => call('POST', p, fields) };
  }

  /* ---------- Limits ---------- */
  // { error } nobody may approve it, { owner } only the owner may, else {}.
  const overLimit = (business, mode, totalSen, days) => BUDGET.check(business, 'meta', totalSen, { mode, days });
  // The ad a post already has (also a stopped one that can be continued).
  const adOn = (business, mode, postId) => ofBusiness(business).find((b) => b.mode === mode && b.post.id === postId && b.endAt > now() && (ON.includes(b.state) || b.state === 'stopped'));

  function status(business) {
    const all = BUDGET.status(business);
    const app = all.apps.meta;
    const acc = account(business);
    return {
      mode: app.mode, perAd: app.perAd, perMonth: all.month, month: all.month, capLeft: app.capLeft,
      left: Math.min(app.capLeft, all[app.mode === 'live' ? 'real' : 'test'].left), potLeft: all[app.mode === 'live' ? 'real' : 'test'].left,
      on: app.on, live: { ready: acc.ready, reason: acc.reason }, maxDays: MAX_DAYS, km: KM, paused: paused(),
    };
  }

  /* ---------- Posts that can be advertised ---------- */
  // Read from the business's own Page and Instagram with the Page key (reads
  // only), so posts put up from a phone count too.
  const POSTS = new Map();
  function pageOf(business) {
    const creds = scheduler.credsFor(business);
    const s = scheduler.status(business);
    return creds && s.linked ? { creds } : { reason: s.reason || 'No Facebook Page is connected yet.' };
  }
  async function posts(business, { fresh = false } = {}) {
    const hit = POSTS.get(business || '');
    if (hit && !fresh && now() - hit.at < 60 * 1000) return hit.value;
    const { creds, reason } = pageOf(business);
    if (!creds) return { items: [], notes: [reason] };
    const g = createGraph({ token: creds.token, fetchImpl });
    // A detail this key can't read must not hide every post.
    const read = async (p, fields, extra) => {
      try { return await g.read(p, { fields: `${fields},${extra}`, limit: '24' }); } catch (err) { return g.read(p, { fields, limit: '24' }); }
    };
    const items = [];
    const notes = [];
    const jobs = {
      facebook: async () => {
        const d = await read(`${creds.pageId}/published_posts`, 'id,message,created_time,full_picture,permalink_url', 'is_eligible_for_promotion');
        for (const x of d.data || []) {
          items.push({ id: x.id, platform: 'facebook', text: x.message || '', picture: x.full_picture || '', url: x.permalink_url || '', at: x.created_time, blocked: x.is_eligible_for_promotion === false ? 'Facebook does not allow this post as an ad.' : '' });
        }
      },
      instagram: async () => {
        if (!creds.igUserId) return;
        const d = await read(`${creds.igUserId}/media`, 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp', 'boost_eligibility_info');
        for (const x of d.data || []) {
          const info = x.boost_eligibility_info;
          items.push({ id: x.id, platform: 'instagram', text: x.caption || '', picture: x.thumbnail_url || (x.media_type === 'VIDEO' ? '' : x.media_url) || '', url: x.permalink || '', at: x.timestamp, blocked: info && info.eligible_to_boost === false ? 'Instagram does not allow this post as an ad.' : '' });
        }
      },
    };
    await Promise.all(Object.entries(jobs).map(([name, job]) => job().catch((err) => notes.push(`${nice(name)}: ${err.message}`))));
    items.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
    const value = { items, notes };
    if (!notes.length) POSTS.set(business || '', { at: now(), value });
    return value;
  }

  /* ---------- Step 1: check it, nothing is spent ---------- */
  function readWho(who) {
    if (!who || who.where === 'malaysia') return { where: 'malaysia' };
    if (who.where !== 'near') return { error: 'Pick who sees it.' };
    const place = String(who.place || '').replace(/\s+/g, ' ').trim();
    if (place.length < 3 || place.length > 80) return { error: 'Type the area, for example SS15 Subang Jaya.' };
    if (!KM.includes(Number(who.km))) return { error: 'Pick how far from there.' };
    return { where: 'near', place, km: Number(who.km) };
  }
  const whoText = (w) => (w.where === 'near' ? `People 18 and over within ${w.km} km of ${w.place}` : 'People 18 and over in Malaysia');

  async function prepare(business, { postId, draft = '', total, days, who }) {
    const { mode } = limits(business);
    const totalSen = toSen(total);
    if (!totalSen) return { error: 'Type how much to spend, for example 50.' };
    const n = Number(days);
    if (!Number.isInteger(n) || n < 1 || n > MAX_DAYS) return { error: `Pick 1 to ${MAX_DAYS} days.` };
    const audience = readWho(who);
    if (audience.error) return audience;
    const over = overLimit(business, mode, totalSen, n);
    if (over.error) return { error: over.error };
    // The post must really be on this business's own Page or Instagram.
    const same = (x) => x.id === String(postId || '');
    const post = (await posts(business)).items.find(same) || (await posts(business, { fresh: true })).items.find(same);
    if (!post) return { error: 'That post was not found on your Facebook Page or Instagram. Open the list again.' };
    if (post.blocked) return { error: post.blocked };
    if (adOn(business, mode, post.id)) return { error: 'This post already has an ad. Wait for it to end first.' };

    // Meta's own answer on the account: working, in ringgit, and the least
    // it accepts a day.
    const meta = metaFor(business, mode);
    const acc = await meta.get(meta.act, { fields: 'currency,account_status,min_daily_budget' });
    if (acc.currency !== 'MYR') return { error: `The ad account pays in ${acc.currency || 'an unknown currency'}. Ads from here need an account in ringgit (MYR).` };
    if (Number(acc.account_status) !== 1) return { error: 'Meta says this ad account can\'t run ads right now. Ads Manager shows why.' };
    const least = (Number(acc.min_daily_budget) || 0) * n;
    if (totalSen < least) return { error: `Too little for ${dayWord(n)}: Meta needs at least ${rm(least)}. Spend more or pick fewer days.` };

    const { creds } = pageOf(business);
    const item = actions.propose({
      business, connector: CONNECTOR, action: ACTION, source: 'owner', draft,
      summary: `${mode === 'test' ? 'Test ad' : 'Ad'}: ${rm(totalSen)} for ${dayWord(n)} on ${nice(post.platform)}`,
      preview: [
        mode === 'test' ? 'Test ad: no money is spent' : `Spends up to ${rm(totalSen)}`,
        `Runs: ${dayWord(n)} from when you approve, then stops by itself`,
        `Shown to: ${whoText(audience)}`,
        `On: ${nice(post.platform)}`,
        ...(over.owner ? [over.owner] : []),
        '', post.text,
      ].join('\n').trim(),
      payload: { boost: crypto.randomBytes(6).toString('hex'), app: 'meta', mode, totalSen, days: n, who: audience, post, pageId: creds.pageId, igUserId: creds.igUserId || '' },
    });
    return { action: item, check: { app: 'meta', mode, total: totalSen / 100, days: n, who: whoText(audience), platform: post.platform, ends: new Date(now() + n * DAY).toISOString(), owner: over.owner || '' } };
  }

  /* ---------- Step 2: approved by the owner ---------- */
  const targeting = (p) => ({
    age_min: 18,
    geo_locations: p.who.where === 'near'
      ? { custom_locations: [{ address_string: `${p.who.place}, Malaysia`, radius: p.who.km, distance_unit: 'kilometer' }] }
      : { countries: ['MY'] },
    publisher_platforms: [p.post.platform],
    targeting_automation: { advantage_audience: 0 }, // only the people the owner picked
  });

  async function switchOff(meta, b) {
    await meta.post(b.meta.campaign, { status: 'PAUSED' });
    return (await meta.get(b.meta.campaign, { fields: 'status' })).status === 'PAUSED';
  }

  // Runs inside actions.decide(): an approval works once, on exactly what
  // the owner saw. Throws when the ad did not start.
  async function run(action) {
    const p = action.payload || {};
    const business = action.business || '';
    if (limits(business).mode !== p.mode) throw new Error('Test or Real was changed after this was checked. Check it again.');
    if (paused()) throw new Error('Sending is paused. Switch it back on in Settings first.');
    const over = overLimit(business, p.mode, p.totalSen, p.days);
    if (over.error) throw new Error(over.error);
    if (adOn(business, p.mode, p.post.id)) throw new Error('This post already has an ad.');
    const { creds, reason } = pageOf(business);
    if (!creds) throw new Error(reason);
    if (creds.pageId !== p.pageId) throw new Error('The Facebook Page changed after this was checked. Check it again.');
    const meta = metaFor(business, p.mode);
    const startAt = now();
    // Saved before the first call to Meta (and nothing above waits), so it
    // counts against the limits at once and a stop half-way leaves a trace.
    const b = save({
      id: p.boost, action: action.id, business, draft: action.draft || '', mode: p.mode, state: 'making', post: p.post, whoText: whoText(p.who),
      totalSen: p.totalSen, days: p.days, startAt, endAt: startAt + p.days * DAY, spentSen: 0, reach: 0, meta: {}, note: '',
    });
    const name = `Marketing OS ${b.id}: ${(p.post.text.split('\n')[0] || 'post').slice(0, 60)}`;
    const make = async (key, edge, fields) => {
      const out = await meta.post(`${meta.act}/${edge}`, { name, ...fields });
      if (!out.id) throw new Error('Meta did not say what it made.');
      b.meta[key] = out.id;
      save(b);
      return out.id;
    };
    let asked = false; // has Meta been asked to switch the campaign on
    try {
      const campaign = await make('campaign', 'campaigns', { objective: 'OUTCOME_AWARENESS', special_ad_categories: '[]', is_adset_budget_sharing_enabled: 'false', status: 'PAUSED' });
      const adset = await make('adset', 'adsets', {
        campaign_id: campaign, lifetime_budget: String(b.totalSen), end_time: new Date(b.endAt).toISOString(),
        billing_event: 'IMPRESSIONS', optimization_goal: 'REACH', bid_strategy: 'LOWEST_COST_WITHOUT_CAP',
        promoted_object: JSON.stringify({ page_id: p.pageId }), targeting: JSON.stringify(targeting(p)), status: 'PAUSED',
      });
      const creative = await make('creative', 'adcreatives', p.post.platform === 'facebook'
        ? { object_story_id: p.post.id }
        : { object_id: p.pageId, instagram_user_id: p.igUserId, source_instagram_media_id: p.post.id });
      const ad = await make('ad', 'ads', { adset_id: adset, creative: JSON.stringify({ creative_id: creative }), status: 'PAUSED' });

      // What Meta kept must be what the owner approved.
      const set = await meta.get(adset, { fields: 'lifetime_budget,daily_budget,end_time,status' });
      const camp = await meta.get(campaign, { fields: 'lifetime_budget,daily_budget,status' });
      if (Number(set.lifetime_budget) !== b.totalSen || Number(set.daily_budget || 0) || Number(camp.lifetime_budget || 0) || Number(camp.daily_budget || 0)) {
        throw new Error(`Meta kept a different budget (${rm(Number(set.lifetime_budget) || 0)}, not ${rm(b.totalSen)}).`);
      }
      if (!(Math.abs(Date.parse(set.end_time) - b.endAt) < 2 * 60 * 1000)) throw new Error('Meta kept a different end date.');
      if (camp.status !== 'PAUSED' || set.status !== 'PAUSED') throw new Error('Meta did not keep the ad switched off while it was made.');

      await meta.post(ad, { status: 'ACTIVE' });
      await meta.post(adset, { status: 'ACTIVE' });
      if (paused()) throw new Error('Sending was paused while the ad was being made.');
      asked = true;
      await meta.post(campaign, { status: 'ACTIVE' });
    } catch (err) {
      // Switch it off and make sure, then say so. Never tried again by itself.
      let off = !asked;
      if (b.meta.campaign) { try { off = await switchOff(meta, b) || off; } catch (e) { /* still not sure */ } }
      b.state = off ? 'failed' : 'unsure';
      b.note = off ? `The ad did not start and nothing was spent. ${err.message}` : `Meta did not answer, so this ad may be running. Look in Ads Manager now. ${err.message}`;
      save(b);
      throw new Error(b.note);
    }
    b.state = 'review';
    save(b);
    await refresh(b).catch((err) => log(`ad ${b.id}: ${err.message}`));
    return p.mode === 'test' ? `Test ad made. No money is spent. It ends ${localTime(b.endAt)}.` : `The ad is made. It spends up to ${rm(b.totalSen)} and stops ${localTime(b.endAt)}.`;
  }

  /* ---------- While it runs ---------- */
  async function stop(business, id, by, why = '') {
    const b = find(business, id);
    if (!b) return { error: 'That ad was not found.' };
    if (!ON.includes(b.state) || !b.meta.campaign) return { error: 'This ad is not running.' };
    // A made-up ad (demo: true, AP Hair's filled pages) was never at Meta:
    // it is stopped on this computer only.
    if (b.demo) {
      save({ ...b, state: 'stopped', note: why });
      actions.note(b.action, 'ad stopped', { by, result: why });
      return { boost: view(find(business, id)) };
    }
    let off = false;
    let said = '';
    try { off = await switchOff(metaFor(business, b.mode), b); } catch (err) { said = ` ${err.message}`; }
    if (!off) {
      // The page must not say stopped when Meta did not.
      const note = `The ad could not be stopped from here. Stop it in Ads Manager now.${said}`;
      save({ ...find(business, id), note });
      return { error: note };
    }
    const stopped = save({ ...find(business, id), state: 'stopped', note: why });
    actions.note(b.action, 'ad stopped', { by, result: why });
    await refresh(stopped).catch((err) => log(`ad ${b.id}: ${err.message}`));
    return { boost: view(find(business, id)) };
  }

  // Only the owner starts an ad again, inside the budget and end date
  // already approved.
  async function resume(business, id, by) {
    const b = find(business, id);
    if (!b) return { error: 'That ad was not found.' };
    if (b.state !== 'stopped') return { error: 'This ad is not stopped.' };
    if (paused()) return { error: 'Sending is paused. Switch it back on in Settings first.' };
    if (b.endAt <= now()) return { error: 'Its last day has passed. Make a new ad.' };
    if (b.mode !== limits(business).mode) return { error: `This is a ${b.mode === 'test' ? 'test' : 'real'} ad. Switch Settings back to ${b.mode === 'test' ? 'Test' : 'Real'} first.` };
    const meta = metaFor(business, b.mode);
    const set = await meta.get(b.meta.adset, { fields: 'lifetime_budget' });
    if (Number(set.lifetime_budget) !== b.totalSen) return { error: 'The budget was changed in Ads Manager, so continue it there.' };
    try { await meta.post(b.meta.campaign, { status: 'ACTIVE' }); } catch (err) {
      const note = `Meta did not answer, so this ad may be running. Look in Ads Manager. ${err.message}`;
      save({ ...find(business, id), state: 'unsure', note });
      return { error: note };
    }
    const on = save({ ...find(business, id), state: 'review', note: '' });
    actions.note(b.action, 'ad continued', { by });
    await refresh(on).catch((err) => log(`ad ${b.id}: ${err.message}`));
    return { boost: view(find(business, id)) };
  }

  // What Meta says about one ad. Only reads, except that an ad that passed
  // its budget is stopped.
  async function refresh(b) {
    const meta = metaFor(b.business, b.mode);
    const camp = await meta.get(b.meta.campaign, { fields: 'status' });
    const ads = await meta.get(`${b.meta.campaign}/ads`, { fields: 'effective_status,ad_review_feedback' });
    const sums = await meta.get(`${b.meta.campaign}/insights`, { fields: 'spend,reach,clicks,actions', date_preset: 'maximum' });
    const fresh = find(b.business, b.id);
    if (!fresh || fresh.state !== b.state) return; // stopped or continued meanwhile
    const ad = (ads.data || [])[0] || {};
    const row = (sums.data || [])[0] || {};
    const was = fresh.state;
    fresh.spentSen = Math.round((parseFloat(row.spend) || 0) * 100); // ringgit → sen
    fresh.reach = Number(row.reach) || 0;
    // Clicks and messages started (13 Dec 2026, for ad campaigns): null when
    // Meta gave none, never a guess.
    fresh.clicks = row.clicks === undefined ? null : Number(row.clicks) || 0;
    const msg = (row.actions || []).find((x) => /messaging_conversation_started/.test(x.action_type || ''));
    fresh.messages = msg ? Number(msg.value) || 0 : (row.actions ? 0 : null);
    fresh.checkedAt = now();
    if (fresh.endAt <= now()) fresh.state = 'finished';
    else if (camp.status !== 'ACTIVE') fresh.state = 'stopped';
    else if (['DISAPPROVED', 'WITH_ISSUES'].includes(ad.effective_status)) {
      fresh.state = 'rejected';
      const why = Object.values((ad.ad_review_feedback && ad.ad_review_feedback.global) || {}).join(' ').slice(0, 300);
      fresh.note = `Meta did not allow this ad. ${why || 'Ads Manager shows why.'}`;
    } else if (ad.effective_status === 'ACTIVE') fresh.state = 'running';
    else if (['PENDING_REVIEW', 'IN_PROCESS', 'PREAPPROVED'].includes(ad.effective_status)) fresh.state = 'review';
    if (fresh.state !== was && ['running', 'review', 'finished'].includes(fresh.state)) fresh.note = '';
    if (now() > fresh.endAt + 2 * DAY) fresh.finalAt = now(); // Meta's numbers settle after an ad ends
    save(fresh);
    if (fresh.state !== was && ['rejected', 'finished'].includes(fresh.state)) actions.note(b.action, `ad ${fresh.state}`, { by: 'Meta', result: fresh.note });
    if (ON.includes(fresh.state) && fresh.spentSen > fresh.totalSen) await stop(b.business, b.id, 'Marketing OS', `Marketing OS stopped it: it passed its ${rm(fresh.totalSen)} budget.`);
  }

  let syncing = null;
  async function sync({ maxAge = SYNC_MS } = {}) {
    if (syncing) return syncing;
    // Made-up ads (demo: true) have invented Meta IDs: never asked about at
    // Meta (22 Dec 2026, it logged an error every hour). One past its last
    // day is marked finished here, with the numbers it already holds.
    for (const b of readAll().filter((x) => x.demo && !x.finalAt && ON.includes(x.state) && x.endAt <= now())) {
      save({ ...b, state: 'finished', finalAt: now() });
    }
    const due = readAll().filter((b) => !b.demo && b.meta.campaign && !b.finalAt && !['making', 'failed'].includes(b.state) && (b.mode === 'test' || now() - (b.checkedAt || 0) >= maxAge));
    syncing = (async () => {
      for (const b of due) {
        try { await refresh(b); } catch (err) { log(`ad ${b.id}: ${err.message}`); } // eslint-disable-line no-await-in-loop
      }
    })();
    try { await syncing; } finally { syncing = null; }
    return undefined;
  }

  // The pause switch: ads already running are at Meta, so they are switched
  // off there. Each stays off until the owner continues it.
  async function pauseAll(by) {
    const out = { stopped: 0, failed: 0 };
    for (const b of readAll().filter((x) => ON.includes(x.state) && x.meta.campaign)) {
      const one = await stop(b.business, b.id, by, 'Stopped because sending was paused.'); // eslint-disable-line no-await-in-loop
      out[one.error ? 'failed' : 'stopped'] += 1;
    }
    return out;
  }

  // On start: an ad cut off while it was being made is switched off, never
  // finished by itself.
  async function recover() {
    const stuck = readAll().filter((b) => b.state === 'making');
    for (const b of stuck) {
      Object.assign(b, { state: 'unsure', note: 'Marketing OS stopped while this ad was being made. Look in Ads Manager.' });
      save(b);
      try {
        const off = b.meta.campaign ? await switchOff(metaFor(b.business, b.mode), b) : true; // eslint-disable-line no-await-in-loop
        if (off) save({ ...b, state: 'failed', note: 'Marketing OS stopped while this ad was being made, so it was left switched off.' });
      } catch (err) { log(`ad ${b.id}: ${err.message}`); }
    }
    return stuck.length;
  }

  function view(b) {
    return {
      id: b.id, draft: b.draft, mode: b.mode, state: b.state, post: b.post, who: b.whoText, total: b.totalSen / 100, spent: b.spentSen / 100, reach: b.reach, clicks: b.clicks ?? null, messages: b.messages ?? null, action: b.action,
      days: b.days, startAt: new Date(b.startAt).toISOString(), endAt: new Date(b.endAt).toISOString(), checkedAt: b.checkedAt ? new Date(b.checkedAt).toISOString() : '', note: b.note || '',
      canStop: ON.includes(b.state) && Boolean(b.meta.campaign), canContinue: b.state === 'stopped' && b.endAt > now(),
      manageUrl: b.mode === 'live' && b.meta.campaign ? `https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=${account(b.business).id}&selected_campaign_ids=${b.meta.campaign}` : '',
    };
  }
  const list = (business) => ofBusiness(business).sort((a, b) => b.startAt - a.startAt).map(view);
  const isBoost = (a) => Boolean(a && a.connector === CONNECTOR && a.action === ACTION);
  // Asked again when someone approves: only the owner may approve this one.
  const ownerNeeded = (a) => (isBoost(a) ? overLimit(a.business || '', a.payload.mode, a.payload.totalSen, a.payload.days).owner || '' : '');

  return { CONNECTOR, account, status, saveLimits, posts, prepare, run, stop, resume, sync, pauseAll, recover, list, isBoost, rows, ownerNeeded };
}

module.exports = { createBoosts, toSen };
