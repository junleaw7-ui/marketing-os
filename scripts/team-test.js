// The team: first admin, sign-in, invites, roles, and which role each
// request needs. Temporary folder; nothing leaves this computer.
// Run: npm run test:team
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createTeam, needs, may, OPEN } = require('../team');
const { teamStats, nameOf } = require('../teamstats');

let passed = 0;
const queue = [];
function test(name, fn) { queue.push([name, fn]); }
const fresh = () => {
  let t = Date.UTC(2026, 11, 12);
  const clock = { now: () => t, add: (ms) => { t += ms; } };
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'team-test-')), 'team.json');
  return { team: createTeam({ file, now: clock.now }), clock, file };
};
const PW = 'a-long-password-1';

test('off until the first admin; the first admin is set once', () => {
  const { team, file } = fresh();
  assert.strictEqual(team.on(), false);
  assert.ok(team.setup({ name: 'Aisyah', email: 'a@shop.my', password: 'short' }).error);
  const out = team.setup({ name: 'Aisyah', email: 'A@Shop.my', password: PW });
  assert.ok(out.token && out.member.role === 'admin' && out.member.email === 'a@shop.my');
  assert.strictEqual(team.on(), true);
  assert.ok(team.setup({ name: 'B', email: 'b@shop.my', password: PW }).error);
  const saved = fs.readFileSync(file, 'utf8');
  assert.ok(!saved.includes(PW) && !saved.includes(out.token)); // only hashes are kept
  assert.strictEqual(team.whoFor(out.token).name, 'Aisyah');
});

test('sign-in: right password works, wrong ones are counted, sign-out ends it, sessions expire', () => {
  const { team, clock } = fresh();
  team.setup({ name: 'Aisyah', email: 'a@shop.my', password: PW });
  assert.ok(team.signIn({ email: 'a@shop.my', password: 'wrong-password' }).error);
  const ok = team.signIn({ email: 'a@shop.my', password: PW });
  assert.strictEqual(team.whoFor(ok.token).role, 'admin');
  team.signOut(ok.token);
  assert.strictEqual(team.whoFor(ok.token), null);
  for (let i = 0; i < 10; i += 1) team.signIn({ email: 'a@shop.my', password: 'nope-nope-nope' });
  assert.ok(/Too many/.test(team.signIn({ email: 'a@shop.my', password: PW }).error));
  clock.add(16 * 60000);
  const again = team.signIn({ email: 'a@shop.my', password: PW });
  assert.ok(again.token);
  clock.add(15 * 86400000);
  assert.strictEqual(team.whoFor(again.token), null);
});

test('invites: link works once for 7 days; roles change; the last admin stays', () => {
  const { team, clock } = fresh();
  const admin = team.setup({ name: 'Aisyah', email: 'a@shop.my', password: PW });
  assert.ok(team.invite({ name: 'Ben', email: 'ben@shop.my', role: 'boss' }).error);
  const inv = team.invite({ name: 'Ben', email: 'ben@shop.my', role: 'writer' }, 'Aisyah');
  assert.strictEqual(team.inviteFor(inv.token).name, 'Ben');
  assert.strictEqual(team.signIn({ email: 'ben@shop.my', password: PW }).error, 'That email and password do not match.');
  const joined = team.join({ token: inv.token, password: PW });
  assert.strictEqual(team.whoFor(joined.token).role, 'writer');
  assert.ok(team.join({ token: inv.token, password: PW }).error); // once only
  const late = team.invite({ name: 'Cai', email: 'cai@shop.my', role: 'viewer' });
  clock.add(8 * 86400000);
  assert.strictEqual(team.inviteFor(late.token), null);
  assert.ok(team.setRole(admin.member.id, 'writer').error);
  assert.ok(team.remove(admin.member.id).error);
  assert.strictEqual(team.setRole(joined.member.id, 'manager').member.role, 'manager');
  assert.ok(team.remove(joined.member.id).ok);
  assert.strictEqual(team.whoFor(joined.token), null);
});

test('roles: viewers read, writers prepare, managers approve, admins run the set-up', () => {
  assert.strictEqual(needs('GET', '/plan?client='), 'viewer');
  assert.strictEqual(needs('POST', '/schedule/prepare'), 'writer');
  assert.strictEqual(needs('POST', '/inbox/abc/send'), 'writer'); // prepares only
  assert.strictEqual(needs('POST', '/actions/abc123/decide'), 'manager');
  assert.strictEqual(needs('POST', '/actions/pause'), 'manager');
  assert.strictEqual(needs('POST', '/boosts/x/stop'), 'manager');
  assert.strictEqual(needs('POST', '/boosts/prepare'), 'admin'); // an ad's budget is the admin's
  assert.strictEqual(needs('PUT', '/boosts/limits'), 'admin');
  assert.strictEqual(needs('PUT', '/connectors/meta-post'), 'admin');
  assert.strictEqual(needs('POST', '/team/invite'), 'admin');
  assert.ok(may('admin', 'manager') && may('manager', 'manager') && !may('writer', 'manager') && !may('viewer', 'writer'));
  assert.ok(OPEN.some((r) => r.test('/webhooks/whatsapp')) && OPEN.some((r) => r.test('/team/signin')) && !OPEN.some((r) => r.test('/team/invite')));
});

test('team insights: who prepared, who approved, median time to approve, waiting now', () => {
  const a = (id, by, created, status, decidedBy = '', decided = '') => ({ id, source: 'owner', proposedBy: by, createdAt: created, status, decidedBy, decidedAt: decided, expiresAt: '2026-12-20T00:00:00Z', summary: `Post ${id}` });
  const actions = [
    a('1', 'Ben (Writer)', '2026-12-08T01:00:00Z', 'published', 'Aisyah (Manager)', '2026-12-08T03:00:00Z'),
    a('2', 'Ben (Writer)', '2026-12-09T01:00:00Z', 'scheduled', 'Aisyah (Manager), signed off', '2026-12-09T02:00:00Z'),
    a('3', 'Cai (Writer)', '2026-12-10T01:00:00Z', 'rejected', 'Aisyah (Manager)', '2026-12-10T05:00:00Z'),
    a('4', 'Cai (Writer)', '2026-12-11T01:00:00Z', 'pending'),
    a('5', 'Ben (Writer)', '2026-11-20T01:00:00Z', 'published', 'Aisyah (Manager)', '2026-11-20T09:00:00Z'), // before the range
    { ...a('6', '', '2026-12-09T01:00:00Z', 'pending'), source: 'skill' }, // a skill's, not the team's
  ];
  const tasks = [{ by: 'Ben', week: '2026-12-07' }, { by: 'Cai', postAt: '2026-12-10T02:00:00Z' }, { week: '2026-12-07' }];
  const range = { since: '2026-12-06', until: '2026-12-12' };
  const v = teamStats({ actions, tasks, range, compare: { since: '2026-11-29', until: '2026-12-05' }, now: Date.parse('2026-12-12T01:00:00Z') });
  assert.deepStrictEqual(v.kpis.approved, { now: 2, before: 0 });
  assert.deepStrictEqual(v.kpis.approveHours, { now: 1.5, before: null }); // 2 h and 1 h
  assert.deepStrictEqual(v.kpis.notApproved, { now: 1, before: 0 });
  assert.strictEqual(v.kpis.waiting, 1);
  assert.strictEqual(v.kpis.oldestWaitingHours, 24);
  assert.deepStrictEqual(v.people.map((p) => [p.name, p.started, p.prepared, p.approved, p.notApproved, p.approvals]), [
    ['Aisyah', 0, 0, 0, 0, 2], ['Ben', 1, 2, 2, 0, 0], ['Cai', 1, 2, 0, 1, 0],
  ].sort((x, y) => (y[1] + y[2] + y[5]) - (x[1] + x[2] + x[5]) || x[0].localeCompare(y[0])));
  assert.deepStrictEqual(v.waitingList.map((w) => [w.id, w.by]), [['4', 'Cai']]);
  assert.strictEqual(nameOf('owner (dashboard)'), 'Owner');
});

(async () => {
  for (const [name, fn] of queue) {
    try { await fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.stack}`); process.exitCode = 1; }
  }
  console.log(`\n${passed} passed`);
})();
