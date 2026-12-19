/* ---------- Connect an app from Settings (19 Dec 2026) ----------
 * The owner pastes an app's keys in Settings → Apps and team → Connected
 * apps instead of editing .env by hand. Only the names an app lists in
 * connectors.json (requiredEnv, plus a few optional ones below) can be
 * written, values are never sent back to the page (only whether each one is
 * set), and the rest of .env is kept line for line. The new value is also
 * put in process.env, so the server uses it at once: every app reads its
 * keys when it runs.
 *
 * Facebook and Instagram keys belong to one business (settings.json
 * meta.postBusiness, as in connectors/meta-post/publisher.js); any other
 * business gets the same names ending in _<BUSINESS>.
 */
const fs = require('fs');
const path = require('path');

// Plain names for each key, and whether it is a secret (shown as dots).
const LABELS = {
  META_PAGE_ID: ['Page ID', false],
  META_PAGE_ACCESS_TOKEN: ['Page token', true],
  META_IG_USER_ID: ['Instagram account ID (to post on Instagram too)', false],
  META_APP_SECRET: ['App secret', true],
  META_VERIFY_TOKEN: ['Verify word (any word you choose)', true],
  GMAIL_USER: ['Gmail address', false],
  GMAIL_APP_PASSWORD: ['App password', true],
  WHATSAPP_TOKEN: ['Access token', true],
  WHATSAPP_PHONE_NUMBER_ID: ['Phone number ID', false],
  WHATSAPP_APP_SECRET: ['App secret', true],
  WHATSAPP_VERIFY_TOKEN: ['Verify word (any word you choose)', true],
  TIKTOK_CLIENT_KEY: ['Client key', false],
  TIKTOK_CLIENT_SECRET: ['Client secret', true],
  TIKTOK_POST_REFRESH_TOKEN: ['Refresh token', true],
  GOOGLE_OAUTH_CLIENT_ID: ['Client ID', false],
  GOOGLE_OAUTH_CLIENT_SECRET: ['Client secret', true],
  YOUTUBE_REFRESH_TOKEN: ['Refresh token', true],
  GOOGLE_SERVICE_ACCOUNT_PATH: ['Key file (where it is on this computer)', false],
  GOOGLE_DRIVE_FOLDER_ID: ['Drive folder ID', false],
  META_AD_ACCOUNT_ID: ['Ad account ID (to read ad results)', false],
  META_ADS_ACCESS_TOKEN: ['Ads read key (ads_read only)', true],
  GEMINI_API_KEY: ['Gemini API key', true],
};
// Keys that are not a connected app: the AI that makes photos, voices and
// watches ads (Settings → Apps and team → AI keys).
const EXTRA = {
  gemini: { name: 'Gemini (AI photos, voices, watching ads)', requiredEnv: ['GEMINI_API_KEY'] },
};
// Keys an app can use but does not need.
const OPTIONAL = { 'meta-post': ['META_IG_USER_ID'], meta: ['META_IG_USER_ID', 'META_AD_ACCOUNT_ID', 'META_ADS_ACCESS_TOKEN'] };
const PER_BUSINESS = /^META_(PAGE_ID|PAGE_ACCESS_TOKEN|IG_USER_ID)$/;

const suffixOf = (business) => `_${String(business).toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`;

function createEnvKeys({ root, catalog, settings = {}, writeSafe, env = process.env, envPath }) {
  const file = envPath || path.join(root, '.env');
  const postBusiness = () => (settings.meta && typeof settings.meta.postBusiness === 'string' ? settings.meta.postBusiness : '');
  const nameFor = (key, business) => (PER_BUSINESS.test(key) && (business || '') !== postBusiness() ? `${key}${suffixOf(business)}` : key);

  function entry(id) {
    const all = { ...EXTRA, ...(catalog() || {}) };
    const e = Object.prototype.hasOwnProperty.call(all, id) ? all[id] : null;
    if (!e || e.status === 'retired' || !Array.isArray(e.requiredEnv) || !e.requiredEnv.length) return null;
    return e;
  }

  // What the Connect box asks for: each key's plain name and whether it is set.
  function fields(id, business = '') {
    const e = entry(id);
    if (!e) return null;
    const keys = [...e.requiredEnv, ...(OPTIONAL[id] || []).filter((k) => !e.requiredEnv.includes(k))];
    return keys.map((key) => {
      const [label, secret] = LABELS[key] || [key, /TOKEN|SECRET|PASSWORD|KEY/.test(key)];
      return { key, label, secret, optional: !e.requiredEnv.includes(key), set: Boolean(env[nameFor(key, business)]) };
    });
  }

  // One line of .env for a value: quoted when it has spaces or a #.
  function line(name, value) {
    return /[\s#'"]/.test(value) ? `${name}="${value.replace(/"/g, '')}"` : `${name}=${value}`;
  }

  // Save the keys typed in. An empty box keeps the key as it is.
  function save(id, business = '', values = {}) {
    const asked = fields(id, business);
    if (!asked) return { error: 'This app has no keys to add here.' };
    const known = new Set(asked.map((f) => f.key));
    const out = {};
    for (const [key, raw] of Object.entries(values || {})) {
      if (!known.has(key)) return { error: 'That key is not one this app uses.' };
      const value = String(raw == null ? '' : raw).trim();
      if (!value) continue;
      if (/[\r\n\u0000]/.test(value) || value.length > 4000) return { error: `${(LABELS[key] || [key])[0]} does not look right: paste it again on one line.` };
      if (key.endsWith('_PATH') && !fs.existsSync(value)) return { error: 'No file was found at that place on this computer.' };
      out[nameFor(key, business)] = value;
    }
    const names = Object.keys(out);
    if (!names.length) return { error: 'Paste at least one key first.' };
    let text = '';
    try { text = fs.readFileSync(file, 'utf8'); } catch { text = ''; }
    const lines = text ? text.split(/\r?\n/) : [];
    for (const name of names) {
      const at = lines.findIndex((l) => new RegExp(`^\\s*(export\\s+)?${name}\\s*=`).test(l));
      if (at >= 0) lines[at] = line(name, out[name]);
      else {
        if (lines.length && lines[lines.length - 1] === '') lines.pop();
        lines.push(line(name, out[name]), '');
      }
    }
    writeSafe(file, lines.join('\n'));
    for (const name of names) env[name] = out[name];
    return { ok: true, saved: names.length, fields: fields(id, business) };
  }

  // An extra key set (not a connected app) is ready once every key is set.
  function extra(business = '') {
    return Object.entries(EXTRA).map(([id, e]) => ({ id, name: e.name, keys: true, status: e.requiredEnv.every((k) => env[nameFor(k, business)]) ? 'ready' : 'needs-setup' }));
  }

  return { fields, save, nameFor, extra };
}

module.exports = { createEnvKeys, LABELS, EXTRA };
