// Insights → Team: who prepared what, who approved it, and how long
// approval took (12 Dec 2026, for an in-house marketing team). Counted only
// from what the server already keeps: each waiting send's proposedBy,
// decidedBy, createdAt and decidedAt (actions.js), and who started each post
// (plans.js). Nothing is estimated; no model is asked.
const R = require('./ranges');

// "Ben (Writer)" → "Ben"; the owner before sign-in was on → "Owner".
const nameOf = (by) => {
  const s = String(by || '').replace(/,\s*signed off$/, '').replace(/\s*\([^)]*\)$/, '').trim();
  return /^owner$/i.test(s) ? 'Owner' : s;
};
const median = (list) => {
  if (!list.length) return null;
  const s = [...list].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const round1 = (h) => (h === null ? null : Math.round(h * 10) / 10);
const APPROVED = ['approved', 'done', 'scheduled', 'published', 'failed', 'running', 'cancelled'];

// actions: this business's actions. tasks: all its posts (with week/by).
// range, compare: from ranges.js.
function teamStats({ actions = [], tasks = [], range, compare = null, now = Date.now() }) {
  const day = (iso) => R.dayOf(iso);
  const inR = (a, r) => Boolean(r) && R.inRange(day(a.createdAt), r);
  const decided = (a) => Boolean(a.decidedAt) && APPROVED.includes(a.status) && a.decidedBy;
  const hours = (a) => Math.max(0, (Date.parse(a.decidedAt) - Date.parse(a.createdAt)) / 3600000);
  const sends = actions.filter((a) => a.source === 'owner' && a.createdAt);

  function summary(r) {
    const list = sends.filter((a) => inR(a, r));
    const ok = list.filter(decided);
    return {
      prepared: list.length,
      approved: ok.length,
      notApproved: list.filter((a) => ['rejected', 'expired'].includes(a.status)).length,
      approveHours: round1(median(ok.map(hours))),
    };
  }
  const now_ = summary(range);
  const before = compare ? summary(compare) : null;

  // One row a person: posts started, sends prepared, approved, not approved,
  // and approvals they gave.
  const people = new Map();
  const row = (name) => {
    if (!people.has(name)) people.set(name, { name, started: 0, prepared: 0, approved: 0, notApproved: 0, approvals: 0 });
    return people.get(name);
  };
  for (const t of tasks) {
    if (!t.by) continue;
    const d = R.dayOf(t.postAt) || R.dayOf(t.week);
    if (d && R.inRange(d, range)) row(t.by).started += 1;
  }
  for (const a of sends.filter((x) => inR(x, range))) {
    if (a.proposedBy) {
      const p = row(nameOf(a.proposedBy));
      p.prepared += 1;
      if (decided(a)) p.approved += 1;
      if (['rejected', 'expired'].includes(a.status)) p.notApproved += 1;
    }
    if (decided(a)) row(nameOf(a.decidedBy)).approvals += 1;
  }
  const waiting = sends.filter((a) => a.status === 'pending' && Date.parse(a.expiresAt || 0) > now);
  return {
    kpis: {
      waiting: waiting.length,
      oldestWaitingHours: waiting.length ? round1(Math.max(...waiting.map((a) => (now - Date.parse(a.createdAt)) / 3600000))) : null,
      approved: { now: now_.approved, before: before ? before.approved : null },
      approveHours: { now: now_.approveHours, before: before ? before.approveHours : null },
      notApproved: { now: now_.notApproved, before: before ? before.notApproved : null },
      prepared: { now: now_.prepared, before: before ? before.prepared : null },
    },
    people: [...people.values()].sort((a, b) => (b.prepared + b.started + b.approvals) - (a.prepared + a.started + a.approvals) || a.name.localeCompare(b.name)),
    waitingList: waiting.sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map((a) => ({ id: a.id, summary: a.summary || '', by: a.proposedBy ? nameOf(a.proposedBy) : '', createdAt: a.createdAt })),
  };
}

module.exports = { teamStats, nameOf };
