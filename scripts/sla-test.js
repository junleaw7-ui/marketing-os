// Tests for the messages service standard (sla.js). Run: node scripts/sla-test.js
const assert = require('assert');
const S = require('../sla');

const tests = [];
const test = (name, fn) => tests.push([name, fn]);
// A Malaysian wall-clock time as ms (UTC+8).
const my = (s) => Date.parse(`${s}+08:00`);

test('the standard: defaults, limits and bad times', () => {
  assert.deepStrictEqual(S.slaOf(null), S.DEFAULT);
  assert.strictEqual(S.slaOf({ minutes: 2 }).minutes, 60, 'under 5 minutes is not allowed');
  assert.strictEqual(S.slaOf({ minutes: 30 }).minutes, 30);
  assert.deepStrictEqual(S.slaOf({ start: '18:00', end: '09:00' }).start, '09:00', 'closing before opening falls back');
  assert.deepStrictEqual(S.slaOf({ days: [5, 1, 1, 9] }).days, [1, 5]);
});

test('opening-hours minutes: same day, overnight, weekend skipped', () => {
  const sla = { days: [1, 2, 3, 4, 5], start: '09:00', end: '18:00' };
  // Tue 15 Dec 2026 10:00 → 10:45 = 45 min.
  assert.strictEqual(S.workMinutes(my('2026-12-15T10:00:00'), my('2026-12-15T10:45:00'), sla), 45);
  // Tue 17:30 → Wed 09:30 = 30 + 30.
  assert.strictEqual(S.workMinutes(my('2026-12-15T17:30:00'), my('2026-12-16T09:30:00'), sla), 60);
  // Fri 17:00 → Mon 10:00 = 60 + 60 (Sat and Sun closed).
  assert.strictEqual(S.workMinutes(my('2026-12-18T17:00:00'), my('2026-12-21T10:00:00'), sla), 120);
  // A message at night, answered before opening: 0.
  assert.strictEqual(S.workMinutes(my('2026-12-15T22:00:00'), my('2026-12-16T08:00:00'), sla), 0);
});

test('summary: waiting, late, on time and the typical reply, all counted', () => {
  const sla = { minutes: 60, days: [1, 2, 3, 4, 5], start: '09:00', end: '18:00' };
  const now = my('2026-12-15T15:00:00');
  const msgs = [
    { id: 'a', channel: 'WhatsApp', status: 'replied', receivedAt: new Date(my('2026-12-15T09:00:00')).toISOString(), repliedAt: new Date(my('2026-12-15T09:20:00')).toISOString() },
    { id: 'b', channel: 'Email', source: 'gmail', status: 'replied', receivedAt: new Date(my('2026-12-15T09:00:00')).toISOString(), repliedAt: new Date(my('2026-12-15T11:00:00')).toISOString() },
    { id: 'c', channel: 'Instagram DM', status: 'new', receivedAt: new Date(my('2026-12-15T12:00:00')).toISOString() },
    { id: 'd', channel: 'WhatsApp', status: 'drafted', receivedAt: new Date(my('2026-12-15T14:30:00')).toISOString() },
    { id: 'e', channel: 'WhatsApp', status: 'done', receivedAt: new Date(my('2026-12-15T09:00:00')).toISOString() },
  ];
  const s = S.summary(msgs, sla, { now });
  assert.strictEqual(s.waiting, 2);
  assert.strictEqual(s.late, 2, 'b replied late, c has waited 3 hours');
  assert.strictEqual(s.lateWaiting, 1);
  assert.deepStrictEqual([s.judged, s.onTimePct], [3, 33], 'a on time; b late; c left waiting too long; d still has time');
  assert.strictEqual(s.typical, 70, 'median of 20 and 120');
  assert.deepStrictEqual(s.queue.map((r) => r.id), ['c', 'd'], 'the most overdue first');
  assert.strictEqual(s.byApp.find((a) => a.app === 'whatsapp').onTime, 1);
  // Picked dates: replies outside them are left out, waiting always counts.
  const past = S.summary(msgs, sla, { now, from: my('2026-12-01T00:00:00'), to: my('2026-12-11T00:00:00') });
  assert.deepStrictEqual([past.replied, past.waiting, past.onTimePct], [0, 2, 0]);
  // One message that still has time: no percentage yet, never 0%.
  assert.strictEqual(S.summary([msgs[3]], sla, { now }).onTimePct, null);
});

(async () => {
  let failed = 0;
  for (const [name, fn] of tests) {
    try { await fn(); console.log(`PASS ${name}`); } catch (err) { failed += 1; console.log(`FAIL ${name}\n  ${err.stack.split('\n').slice(0, 3).join('\n  ')}`); }
  }
  console.log(`\n${tests.length - failed}/${tests.length} passed`);
  process.exit(failed ? 1 : 0);
})();
