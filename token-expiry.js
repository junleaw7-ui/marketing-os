// When the Meta tokens in .env stop working, shown on the Apps page so the
// owner can make a new one before skills and the Results page fail.
//
// Asks Meta's debug_token endpoint (a read). Checked when the server starts
// and then at most every 6 hours. A token's value is never logged, returned,
// or put in an error message: only its label, dates and whether it works.
const TOKENS = {
  meta: [
    { env: 'META_PAGE_ACCESS_TOKEN', label: 'Page token' },
    // An ads token from Marketing API Tools may answer neither debug_token
    // nor /me, yet read its ad account: that read is the last try.
    { env: 'META_ADS_ACCESS_TOKEN', label: 'Ads token', also: () => (process.env.META_AD_ACCOUNT_ID ? `act_${String(process.env.META_AD_ACCOUNT_ID).replace(/^act_/, '')}?fields=id` : '') },
  ],
};
const WARN_DAYS = 14;
const MAX_AGE_MS = 6 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const version = () => process.env.META_GRAPH_VERSION || 'v23.0';
const base = () => (/^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.META_GRAPH_BASE || '') ? process.env.META_GRAPH_BASE : 'https://graph.facebook.com');
const isoDay = (sec) => new Date(sec * 1000).toISOString().slice(0, 10);

// Meta's error codes that mean the token itself is no good (190: invalid or
// expired, 102: session ended). Anything else, a busy Meta above all (#4,
// 17, 32, 613, is_transient), says nothing about the token (22 Dec 2026: a
// rate limit showed "Ads token stopped working" on Home for a working token).
const REFUSED = [190, 102];
const BUSY = [1, 2, 4, 17, 32, 341, 613];

// One token's state. `fetchFn` is swappable for tests; `also` is one more
// read that shows the token works (its ad account).
async function checkToken(token, { fetchFn = fetch, now = Date.now(), also = '' } = {}) {
  const get = async (pathAndQuery) => {
    const res = await fetchFn(`${base()}/${version()}/${pathAndQuery}&access_token=${encodeURIComponent(token)}`, { signal: AbortSignal.timeout(10000) });
    return res.json();
  };
  try {
    const dbg = await get(`debug_token?input_token=${encodeURIComponent(token)}`);
    const d = dbg && dbg.data;
    if (d && typeof d.is_valid === 'boolean') {
      if (!d.is_valid) return { works: false, note: 'Meta says this token no longer works.' };
      // 0 means it never expires on its own; data access still ends.
      const ends = [d.expires_at, d.data_access_expires_at].filter((s) => Number(s) > 0).map(Number);
      const until = ends.length ? Math.min(...ends) : null;
      const daysLeft = until ? Math.floor((until * 1000 - now) / DAY_MS) : null;
      return { works: true, until: until ? isoDay(until) : null, daysLeft, known: true };
    }
    // Some tokens (e.g. from Marketing API Tools) may not debug themselves:
    // fall back to asking whether the token still works at all.
    const me = await get('me?fields=id');
    if (me && me.id) return { works: true, until: null, daysLeft: null, known: false };
    if (also) {
      const own = await get(also);
      if (own && own.id) return { works: true, until: null, daysLeft: null, known: false };
    }
    const e = (me && me.error) || {};
    if (REFUSED.includes(Number(e.code))) return { works: false, note: 'Meta refused this token.' };
    if (e.is_transient || BUSY.includes(Number(e.code))) return { works: null, note: 'Meta was busy, so it could not be checked; it is checked again later.' };
    return { works: null, note: 'Meta did not say whether this token works.' };
  } catch (err) {
    return { works: null, note: 'Could not reach Meta to check.' };
  }
}

function describe(label, s) {
  if (s.works === false) return { label, level: 'bad', text: `${label}: ${s.note} Make a new one and update .env.` };
  if (s.works === null) return { label, level: 'unknown', text: `${label}: ${s.note}` };
  if (!s.known) return { label, level: 'ok', text: `${label}: works. Meta doesn't share its end date; it stops if you change your Facebook password or remove the app.` };
  if (!s.until) return { label, level: 'ok', text: `${label}: works, no end date.` };
  if (s.daysLeft < 0) return { label, level: 'bad', text: `${label}: ended on ${s.until}. Make a new one and update .env.` };
  const level = s.daysLeft <= WARN_DAYS ? 'warn' : 'ok';
  const when = s.daysLeft === 0 ? 'today' : `in ${s.daysLeft} day${s.daysLeft === 1 ? '' : 's'}`;
  return { label, level, text: `${label}: works until ${s.until} (${when}).${level === 'warn' ? ' Make a new one soon.' : ''}` };
}

function createTokenExpiry({ fetchFn = fetch, nowFn = Date.now } = {}) {
  let cache = {};
  let checkedAt = 0;
  let running = null;

  async function refresh() {
    if (running) return running;
    running = (async () => {
      const next = {};
      for (const [appId, list] of Object.entries(TOKENS)) {
        next[appId] = [];
        for (const t of list) {
          const value = process.env[t.env];
          if (!value) continue;
          next[appId].push(describe(t.label, await checkToken(value, { fetchFn, now: nowFn(), also: t.also ? t.also() : '' })));
        }
      }
      cache = next;
      checkedAt = nowFn();
    })().finally(() => { running = null; });
    return running;
  }

  // Lines for one app's card; starts a background refresh when stale.
  function forApp(appId) {
    if (nowFn() - checkedAt > MAX_AGE_MS) refresh().catch(() => {});
    return cache[appId] || [];
  }

  return { refresh, forApp };
}

module.exports = { createTokenExpiry, checkToken, describe, WARN_DAYS };
