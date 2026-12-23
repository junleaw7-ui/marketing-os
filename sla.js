// Service standard for messages (15 Dec 2026, the owner's choice): one
// "Reply within" time the owner sets, counted only in the opening hours the
// owner sets, in Malaysian time (UTC+8, no daylight saving). Every number
// here is counted by the server from the Inbox; no model is asked.
//
// A message is:
//   waiting  new, drafted or being sent, with no reply yet
//   replied  a reply went out (repliedAt), on time or late
//   done     closed without a reply (not counted for time)
// Late: waiting longer than the standard, or replied after it.

const MY_OFFSET = 8 * 3600000; // Malaysia is UTC+8 all year
const DAY = 86400000;
const DEFAULT = { minutes: 60, days: [1, 2, 3, 4, 5, 6], start: '09:00', end: '18:00' };
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

// The owner's standard, with safe defaults for anything missing or odd.
function slaOf(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const minutes = Math.round(Number(r.minutes));
  const days = Array.isArray(r.days) ? [...new Set(r.days.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort() : null;
  const start = TIME_RE.test(String(r.start || '')) ? r.start : DEFAULT.start;
  const end = TIME_RE.test(String(r.end || '')) ? r.end : DEFAULT.end;
  const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const ok = toMin(end) > toMin(start);
  return {
    minutes: Number.isFinite(minutes) && minutes >= 5 && minutes <= 4320 ? minutes : DEFAULT.minutes,
    days: days && days.length ? days : DEFAULT.days.slice(),
    start: ok ? start : DEFAULT.start,
    end: ok ? end : DEFAULT.end,
  };
}

// Opening-hours minutes between two moments (ms since epoch).
function workMinutes(fromMs, toMs, sla) {
  if (!(toMs > fromMs)) return 0;
  const s = slaOf(sla);
  const open = Number(s.start.slice(0, 2)) * 60 + Number(s.start.slice(3));
  const close = Number(s.end.slice(0, 2)) * 60 + Number(s.end.slice(3));
  // Work in Malaysian wall-clock time.
  const a = fromMs + MY_OFFSET;
  const b = toMs + MY_OFFSET;
  let total = 0;
  for (let dayStart = Math.floor(a / DAY) * DAY; dayStart < b; dayStart += DAY) {
    if (!s.days.includes(new Date(dayStart).getUTCDay())) continue;
    const lo = Math.max(a, dayStart + open * 60000);
    const hi = Math.min(b, dayStart + close * 60000);
    if (hi > lo) total += (hi - lo) / 60000;
  }
  return Math.round(total);
}

// Which app a message came on (the same groups the Inbox shows).
function appOf(m) {
  const ch = `${m.channel || ''} ${m.source || ''}`.toLowerCase();
  if (/whatsapp/.test(ch)) return 'whatsapp';
  if (/gmail|email/.test(ch)) return 'gmail';
  if (/insta/.test(ch)) return 'instagram';
  if (/facebook|messenger/.test(ch)) return 'facebook';
  return 'other';
}

const WAITING = ['new', 'drafted', 'waiting'];
function median(list) {
  if (!list.length) return null;
  const s = list.slice().sort((x, y) => x - y);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
}

// Everything the Inbox overview page shows, for messages received in
// [from, to) (ms). Messages still waiting are counted whenever they came in.
function summary(messages, rawSla, { now = Date.now(), from = 0, to = Infinity } = {}) {
  const sla = slaOf(rawSla);
  const rows = [];
  for (const m of messages || []) {
    const got = Date.parse(m.receivedAt);
    if (!Number.isFinite(got)) continue;
    const waiting = WAITING.includes(m.status);
    if (!waiting && !(got >= from && got < to)) continue;
    const replied = m.status === 'replied' && Number.isFinite(Date.parse(m.repliedAt));
    if (!waiting && !replied) continue; // done with no reply: not timed
    const end = replied ? Date.parse(m.repliedAt) : now;
    const mins = workMinutes(got, end, sla);
    rows.push({ id: m.id, app: appOf(m), from: m.from || '', text: String(m.text || '').replace(/\s+/g, ' ').slice(0, 140), receivedAt: m.receivedAt, waiting, mins, late: mins > sla.minutes, left: waiting ? sla.minutes - mins : null });
  }
  const repliedRows = rows.filter((r) => !r.waiting);
  const onTime = repliedRows.filter((r) => !r.late).length;
  // Of the messages whose time is up: replied to, or still waiting past the
  // standard (23 Dec 2026: 2 replies on time and 10 left waiting read 100%).
  const lateWaiting = rows.filter((r) => r.waiting && r.late).length;
  const judged = repliedRows.length + lateWaiting;
  const apps = ['whatsapp', 'instagram', 'facebook', 'gmail', 'other'];
  const byApp = apps.map((app) => {
    const mine = rows.filter((r) => r.app === app);
    const rep = mine.filter((r) => !r.waiting);
    return { app, waiting: mine.filter((r) => r.waiting).length, late: mine.filter((r) => r.late).length, replied: rep.length, onTime: rep.filter((r) => !r.late).length, typical: median(rep.map((r) => r.mins)) };
  }).filter((a) => a.waiting || a.replied);
  return {
    sla,
    waiting: rows.filter((r) => r.waiting).length,
    late: rows.filter((r) => r.late).length,
    lateWaiting,
    replied: repliedRows.length,
    onTime,
    judged,
    // null when no message's time is up yet: shown as "–", never 0%.
    onTimePct: judged ? Math.round((onTime / judged) * 100) : null,
    typical: median(repliedRows.map((r) => r.mins)),
    byApp,
    // Waiting, the ones closest to (or past) the standard first.
    queue: rows.filter((r) => r.waiting).sort((x, y) => x.left - y.left).slice(0, 50),
    // Replied late in the period, the slowest first.
    lateReplied: repliedRows.filter((r) => r.late).sort((x, y) => y.mins - x.mins).slice(0, 20),
  };
}

module.exports = { slaOf, workMinutes, summary, appOf, DEFAULT };
