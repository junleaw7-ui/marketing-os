// Team chat alerts (12 Dec 2026): the bell's news also goes to the team's own
// chat, after DLMI Spare Parts' Microsoft Teams alert. The admin pastes an
// incoming-webhook link from Microsoft Teams, Slack, Google Chat or Discord in
// Settings → Team. Only the team is told, never a customer, and nothing about
// a customer is in the message: what happened, the post's summary, who, and a
// link back to Activity. A failed alert never stops a post or an approval.
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('./safe-write');

// Only the chat apps' own webhook hosts: the server never posts anywhere else.
const HOSTS = [
  { app: 'teams', re: /(^|\.)webhook\.office\.com$|(^|\.)logic\.azure\.com$|(^|\.)environment\.api\.powerplatform\.com$/ },
  { app: 'slack', re: /^hooks\.slack\.com$/ },
  { app: 'google-chat', re: /^chat\.googleapis\.com$/ },
  { app: 'discord', re: /^(discord|discordapp)\.com$/ },
];

function appOf(url) {
  let u;
  try { u = new URL(String(url || '')); } catch (err) { return ''; }
  if (u.protocol !== 'https:') return '';
  const hit = HOSTS.find((h) => h.re.test(u.hostname));
  return hit ? hit.app : '';
}

const who = (by) => String(by || '').replace(/^owner \(dashboard\)$/i, 'The owner').replace(/^Marketing OS$/i, 'Marketing OS');

// The line for one log step, or '' for steps the team need not hear about.
function messageFor(line, appUrl) {
  const s = line.summary ? `“${String(line.summary).slice(0, 120)}”` : 'a post';
  const text = {
    prepared: `${who(line.by)} sent ${s} for approval.`,
    approved: `${who(line.by)} approved ${s}.`,
    rejected: `${who(line.by)} did not approve ${s}.`,
    published: `Posted: ${s}.`,
    done: `Sent: ${s}.`,
    failed: `Did not go out: ${s}.`,
    expired: `${s} ran out of time without an answer.`,
  }[line.event];
  if (!text) return '';
  const link = appUrl && line.id ? ` ${appUrl.replace(/\/$/, '')}/#/activity?open=${line.id}` : '';
  return `Marketing OS: ${text}${link}`;
}

// The body each app expects: Google Chat refuses fields it does not know.
const bodyFor = (app, text) => (app === 'discord' ? { content: text } : { text });

function createTeamAlerts({ file, fetchImpl = (...a) => fetch(...a), disabled = false }) {
  const load = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) || {}; } catch (err) { return {}; } };
  function view() {
    const d = load();
    return { on: Boolean(d.on && d.url), app: appOf(d.url), hasUrl: Boolean(d.url), appUrl: d.appUrl || '', disabled };
  }
  function save({ url, on, appUrl } = {}) {
    const d = load();
    if (typeof url === 'string' && url.trim()) {
      if (!appOf(url.trim())) return { error: 'Paste an incoming webhook link from Microsoft Teams, Slack, Google Chat or Discord (it starts with https://).' };
      d.url = url.trim();
    }
    if (typeof appUrl === 'string') {
      const a = appUrl.trim();
      if (a && !/^https?:\/\/[^\s]+$/.test(a)) return { error: 'The Marketing OS address must start with http:// or https://' };
      d.appUrl = a;
    }
    if (on !== undefined) d.on = Boolean(on);
    if (d.on && !d.url) return { error: 'Paste the webhook link first.' };
    fs.mkdirSync(path.dirname(file), { recursive: true });
    writeSafe(file, `${JSON.stringify(d, null, 2)}\n`);
    return view();
  }
  async function post(text) {
    const d = load();
    const app = appOf(d.url);
    if (disabled || !d.on || !app || !text) return { sent: false };
    const res = await fetchImpl(d.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(bodyFor(app, text)), signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`The chat answered ${res.status}.`);
    return { sent: true };
  }
  // Called for every actions.log step; never throws.
  function fromLog(line, onError = () => {}) {
    const text = messageFor(line, load().appUrl);
    if (!text) return;
    post(text).catch((err) => onError(err));
  }
  const test = () => post('Marketing OS: this is a test alert. Your team will see approvals and posts here.');
  return { view, save, fromLog, test };
}

module.exports = { createTeamAlerts, messageFor, appOf, bodyFor };
