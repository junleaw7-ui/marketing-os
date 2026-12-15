// Date ranges for every dashboard (Ad results and the Insights tabs): the
// range the owner picked and what to compare it with, worked out the same
// way everywhere (the Plausible / Umami pattern: pick a range first, then
// previous period, a custom range, or no comparison).
//
// Ad results keep their own presets and Meta's 37-month limit; the Insights
// tabs also offer the last 7 and 30 days.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PERIODS = { this_month: 'This month', last_month: 'Last month', this_quarter: 'This quarter', last_quarter: 'Last quarter', custom: 'Custom range' };
const DASHBOARD_PERIODS = { last_7: 'Last 7 days', last_30: 'Last 30 days', last_90: 'Last 90 days', ...PERIODS };

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayNum = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
const dayCount = (a, b) => dayNum(b) - dayNum(a) + 1;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const minDate = (a, b) => (a < b ? a : b);
const maxDate = (a, b) => (a > b ? a : b);
const today0 = (now) => new Date(now.getFullYear(), now.getMonth(), now.getDate());

function parseDate(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) return null;
  const [y, m, d] = v.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getMonth() === m - 1 && dt.getDate() === d ? dt : null;
}

function rangeLabel(a, b) {
  const dm = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  if (iso(a) === iso(b)) return `${dm(a)} ${a.getFullYear()}`;
  if (a.getFullYear() !== b.getFullYear()) return `${dm(a)} ${a.getFullYear()} – ${dm(b)} ${b.getFullYear()}`;
  if (a.getMonth() === b.getMonth()) return `${a.getDate()}–${dm(b)} ${b.getFullYear()}`;
  return `${dm(a)} – ${dm(b)} ${b.getFullYear()}`;
}

// limit: { months, error } — the oldest start date allowed (Meta keeps ad
// insights for 37 months); none for the owner's own records.
function checkRange(period, since, until, now, limit) {
  const today = today0(now);
  if (!since || !until) return { error: 'Pick a start and an end date.' };
  if (since > until) return { error: 'The start date is after the end date.' };
  if (since > today) return { error: 'That range is in the future.' };
  const end = minDate(until, today);
  if (limit && since < new Date(today.getFullYear(), today.getMonth() - limit.months, today.getDate() + 1)) return { error: limit.error };
  return { period, since: iso(since), until: iso(end), days: dayCount(since, end), label: rangeLabel(since, end) };
}

// The range the owner picked: a preset, or custom since/until.
function resolveRange(q = {}, now = new Date(), { periods = PERIODS, limit } = {}) {
  const today = today0(now);
  const period = periods[q.period] ? q.period : 'this_month';
  const qStart = (d) => new Date(d.getFullYear(), d.getMonth() - (d.getMonth() % 3), 1);
  const check = (p, a, b) => checkRange(p, a, b, now, limit);
  if (period === 'last_7') return check(period, addDays(today, -6), today);
  if (period === 'last_30') return check(period, addDays(today, -29), today);
  if (period === 'last_90') return check(period, addDays(today, -89), today);
  if (period === 'this_month') return check(period, new Date(today.getFullYear(), today.getMonth(), 1), today);
  if (period === 'last_month') return check(period, new Date(today.getFullYear(), today.getMonth() - 1, 1), new Date(today.getFullYear(), today.getMonth(), 0));
  if (period === 'this_quarter') return check(period, qStart(today), today);
  if (period === 'last_quarter') {
    const s = qStart(today);
    return check(period, new Date(s.getFullYear(), s.getMonth() - 3, 1), new Date(s.getFullYear(), s.getMonth(), 0));
  }
  return check('custom', parseDate(q.since), parseDate(q.until));
}

// What to compare with. "previous": for a month or quarter, the same days of
// the month or quarter before (1–29 Nov against 1–29 Oct, so part of a month
// is never set against a whole one); for any other range, the same number of
// days just before it. "custom": a range the owner picks. "none": off.
function resolveCompare(range, q = {}, now = new Date(), { limit } = {}) {
  const mode = ['none', 'custom'].includes(q.compare) ? q.compare : 'previous';
  if (mode === 'none') return null;
  if (mode === 'custom') {
    const r = checkRange('custom', parseDate(q.cSince), parseDate(q.cUntil), now, limit);
    return r.error ? { error: `Compare range: ${r.error.charAt(0).toLowerCase()}${r.error.slice(1)}` } : { ...r, mode };
  }
  const since = parseDate(range.since);
  const months = { this_month: 1, last_month: 1, this_quarter: 3, last_quarter: 3 }[range.period];
  if (months) {
    const s = new Date(since.getFullYear(), since.getMonth() - months, 1);
    const end = new Date(s.getFullYear(), s.getMonth() + months, 0);
    return { ...checkRange('previous', s, minDate(addDays(s, range.days - 1), end), now, limit), mode };
  }
  const u = addDays(since, -1);
  return { ...checkRange('previous', addDays(u, -(range.days - 1)), u, now, limit), mode };
}

// A date-ish value from a record ("2026-11-03", an ISO time, "3/11/2026",
// "3 Nov 2026") as YYYY-MM-DD in local time, or '' if it isn't a date.
// Day-first for slashes, as Malaysian sheets write them.
function dayOf(v) {
  const s = String(v ?? '').trim();
  if (!s) return '';
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|[T\s])/);
  if (m) {
    if (s.length > 10 && /T/.test(s) && !Number.isNaN(Date.parse(s))) return iso(new Date(s));
    const d = parseDate(`${m[1]}-${m[2]}-${m[3]}`);
    return d ? iso(d) : '';
  }
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (m) {
    const d = parseDate(`${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`);
    return d ? iso(d) : '';
  }
  m = s.match(/^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?\s+(\d{4})$/);
  if (m) {
    const mi = MONTHS.findIndex((x) => x.toLowerCase() === m[2].toLowerCase());
    const d = mi >= 0 ? parseDate(`${m[3]}-${String(mi + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`) : null;
    return d ? iso(d) : '';
  }
  return '';
}

const inRange = (day, r) => Boolean(day && r && !r.error && day >= r.since && day <= r.until);

// Every day of a range, oldest first (for one point per day on a chart).
function daysOf(r) {
  const out = [];
  if (!r || r.error) return out;
  for (let d = parseDate(r.since); iso(d) <= r.until; d = addDays(d, 1)) out.push(iso(d));
  return out;
}

module.exports = {
  MONTHS, PERIODS, DASHBOARD_PERIODS, iso, dayNum, dayCount, addDays, minDate, maxDate, today0,
  parseDate, rangeLabel, checkRange, resolveRange, resolveCompare, dayOf, inRange, daysOf,
};
