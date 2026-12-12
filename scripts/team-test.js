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

(async () => {
  for (const [name, fn] of queue) {
    try { await fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.stack}`); process.exitCode = 1; }
  }
  console.log(`\n${passed} passed`);
})();
