// Short-lived keys for Google (YouTube, Google Ads) and TikTok (posting),
// made from the long-lived refresh keys in .env when the server needs them.
// Kept in memory only. A refresh key that TikTok replaces is written to
// actions/app-tokens.json (like .env, never committed, never in a log,
// action or preview), and read before .env next time.
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('../safe-write');

function createAppTokens({ root, fetchImpl = (...a) => globalThis.fetch(...a), now = () => Date.now() }) {
  const file = path.join(root, 'actions', 'app-tokens.json');
  const cache = new Map();
  const stored = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) || {}; } catch (err) { return {}; } };
  const keep = (name, value) => {
    const d = stored();
    d[name] = value;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    writeSafe(file, `${JSON.stringify(d, null, 2)}\n`);
  };

  async function exchange(name, url, form, read) {
    const hit = cache.get(name);
    if (hit && hit.until > now() + 60e3) return hit.token;
    const res = await fetchImpl(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(form), signal: AbortSignal.timeout(20000) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.access_token) throw new Error(`The sign-in key was refused (${data.error_description || data.error || `HTTP ${res.status}`}). Connect the app again: docs/APP_SETUP.md.`);
    cache.set(name, { token: data.access_token, until: now() + (Number(data.expires_in) || 3000) * 1000 });
    if (read) read(data);
    return data.access_token;
  }

  // name: the .env name of a Google refresh key, e.g. YOUTUBE_REFRESH_TOKEN.
  function google(name) {
    const refresh = process.env[name];
    if (!refresh || !process.env.GOOGLE_OAUTH_CLIENT_ID || !process.env.GOOGLE_OAUTH_CLIENT_SECRET) return Promise.reject(new Error(`${name}, GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET are needed in .env.`));
    return exchange(name, 'https://oauth2.googleapis.com/token', { client_id: process.env.GOOGLE_OAUTH_CLIENT_ID, client_secret: process.env.GOOGLE_OAUTH_CLIENT_SECRET, refresh_token: refresh, grant_type: 'refresh_token' });
  }

  // TikTok gives a new refresh key with each answer; the newest is kept.
  function tiktok(name) {
    const refresh = stored()[name] || process.env[name];
    if (!refresh || !process.env.TIKTOK_CLIENT_KEY || !process.env.TIKTOK_CLIENT_SECRET) return Promise.reject(new Error(`${name}, TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET are needed in .env.`));
    return exchange(name, 'https://open.tiktokapis.com/v2/oauth/token/', { client_key: process.env.TIKTOK_CLIENT_KEY, client_secret: process.env.TIKTOK_CLIENT_SECRET, grant_type: 'refresh_token', refresh_token: refresh }, (d) => {
      if (d.refresh_token && d.refresh_token !== refresh) keep(name, d.refresh_token);
    });
  }

  return { google, tiktok };
}

module.exports = { createAppTokens };
