// The team: first admin, sign-in, invites, roles, and which role each
// request needs. Temporary folder; nothing leaves this computer.
// Run: npm run test:team
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createTeam, needs, may, OPEN } = require('../team');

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
  const inv = team.invite({ name: 'Ben', email: 'ben@shop.my', role: 'worker' }, 'Aisyah');
  assert.strictEqual(team.inviteFor(inv.token).name, 'Ben');
  assert.strictEqual(team.signIn({ email: 'ben@shop.my', password: PW }).error, 'That email and password do not match.');
  const joined = team.join({ token: inv.token, password: PW });
  assert.strictEqual(team.whoFor(joined.token).role, 'worker');
  assert.ok(team.join({ token: inv.token, password: PW }).error); // once only
  const late = team.invite({ name: 'Cai', email: 'cai@shop.my', role: 'worker' });
  clock.add(8 * 86400000);
  assert.strictEqual(team.inviteFor(late.token), null);
  assert.ok(team.setRole(admin.member.id, 'worker').error);
  assert.ok(team.remove(admin.member.id).error);
  assert.strictEqual(team.setRole(joined.member.id, 'admin').member.role, 'admin');
  assert.ok(team.setRole(joined.member.id, 'manager').error); // only Owner or Worker
  assert.strictEqual(team.setRole(joined.member.id, 'worker').member.role, 'worker');
  assert.ok(team.remove(joined.member.id).ok);
  assert.strictEqual(team.whoFor(joined.token), null);
});

test('roles: a worker does everything but the money limits and the set-up', () => {
  assert.strictEqual(needs('GET', '/plan?client='), 'worker');
  assert.strictEqual(needs('POST', '/schedule/prepare'), 'worker');
  assert.strictEqual(needs('POST', '/inbox/abc/send'), 'worker');
  assert.strictEqual(needs('POST', '/actions/abc123/decide'), 'worker');
  assert.strictEqual(needs('POST', '/actions/pause'), 'worker');
  assert.strictEqual(needs('POST', '/boosts/prepare'), 'worker'); // within the owner's limits
  assert.strictEqual(needs('POST', '/boosts/x/stop'), 'worker');
  assert.strictEqual(needs('PUT', '/profile'), 'worker');
  assert.strictEqual(needs('PUT', '/boosts/limits'), 'admin');
  assert.strictEqual(needs('PUT', '/ads/targets'), 'admin');
  assert.strictEqual(needs('PUT', '/connectors/meta-post'), 'admin');
  assert.strictEqual(needs('POST', '/team/invite'), 'admin');
  assert.strictEqual(needs('POST', '/backups/run'), 'admin');
  assert.ok(may('admin', 'worker') && may('worker', 'worker') && !may('worker', 'admin') && !may('viewer', 'worker'));
  assert.ok(OPEN.some((r) => r.test('/webhooks/whatsapp')) && OPEN.some((r) => r.test('/team/signin')) && !OPEN.some((r) => r.test('/team/invite')));
});

test('an older team file with Manager, Writer or Viewer reads as Worker', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mos-team-old-'));
  const file = path.join(dir, 'team.json');
  fs.writeFileSync(file, JSON.stringify({ members: [{ id: 'a', name: 'A', email: 'a@x.my', role: 'admin', hash: 'h', salt: 's' }, { id: 'b', name: 'B', email: 'b@x.my', role: 'manager', hash: 'h', salt: 's' }, { id: 'c', name: 'C', email: 'c@x.my', role: 'viewer' }], sessions: [] }));
  const team = createTeam({ file });
  assert.deepStrictEqual(team.list().map((m) => [m.name, m.role, m.roleLabel]), [['A', 'admin', 'Owner'], ['B', 'worker', 'Worker'], ['C', 'worker', 'Worker']]);
});



(async () => {
  for (const [name, fn] of queue) {
    try { await fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.stack}`); process.exitCode = 1; }
  }
  console.log(`\n${passed} passed`);
})();
