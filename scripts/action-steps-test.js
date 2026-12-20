// The steps of anything that goes out (action-steps.js) and the approval
// store that follows them (actions.js): every allowed move works, every
// other move of the 9 x 9 is refused, and the store never writes a step the
// table does not allow.
//
// Run: npm run test:action-steps
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const STEPS = require('../action-steps');
const { createActions } = require('../actions');

let passed = 0;
const queue = [];
const test = (name, fn) => queue.push([name, fn]);

const ALL = Object.keys(STEPS.STEPS);

test('the table: 9 steps, 15 moves, each from and to a known step, none twice', () => {
  assert.strictEqual(ALL.length, 9);
  assert.strictEqual(STEPS.MOVES.length, 15);
  const seen = new Set();
  for (const [from, to, why] of STEPS.MOVES) {
    assert.ok(ALL.includes(from) && ALL.includes(to), `${from} > ${to}`);
    assert.ok(why && why.length > 5, 'each move says why');
    assert.ok(!seen.has(`${from}>${to}`), `${from} > ${to} twice`);
    seen.add(`${from}>${to}`);
  }
});

test('every one of the 81 from-to pairs: allowed exactly when it is in the table', () => {
  let allowed = 0;
  for (const from of ALL) {
    for (const to of ALL) {
      const listed = STEPS.MOVES.some((m) => m[0] === from && m[1] === to);
      assert.strictEqual(STEPS.canMove(from, to), listed, `${from} > ${to}`);
      const item = { status: from };
      const out = STEPS.move(item, to);
      if (listed) { assert.ok(out.ok); assert.strictEqual(item.status, to); allowed += 1; }
      else { assert.ok(out.error, `${from} > ${to} refused`); assert.strictEqual(item.status, from, 'a refused move changes nothing'); }
    }
  }
  assert.strictEqual(allowed, 15);
});

test('ends: done, published, rejected, expired and cancelled never move again', () => {
  for (const s of ['done', 'published', 'rejected', 'expired', 'cancelled']) {
    assert.ok(STEPS.isEnd(s), s);
    assert.deepStrictEqual(STEPS.nextOf(s), []);
  }
  for (const s of ['pending', 'running', 'scheduled', 'failed']) assert.ok(!STEPS.isEnd(s), s);
  assert.ok(!STEPS.isEnd('made-up'));
  assert.ok(STEPS.move({ status: 'made-up' }, 'done').error, 'an unknown step goes nowhere');
});

test('nothing goes out without a person: the only way out of pending to running is approve', () => {
  assert.deepStrictEqual(STEPS.nextOf('pending').sort(), ['expired', 'failed', 'rejected', 'running']);
  assert.ok(!STEPS.canMove('pending', 'done') && !STEPS.canMove('pending', 'published') && !STEPS.canMove('pending', 'scheduled'));
  assert.ok(!STEPS.canMove('rejected', 'running') && !STEPS.canMove('expired', 'running'), 'a no or an expiry is final');
});

// The store, in a new folder.
const roots = [];
function store() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'action-steps-'));
  roots.push(root);
  return { root, actions: createActions(root) };
}
const draft = (actions) => actions.propose({ connector: 'gmail', action: 'send_email', preview: 'Hello', payload: { to: 'a@example.com' }, source: 'owner' });

test('store: approve runs it once; a second decision is refused', async () => {
  const { actions } = store();
  const a = draft(actions);
  let runs = 0;
  const out = await actions.decide(a.id, 'approve', async () => { runs += 1; return 'Sent.'; }, 'owner');
  assert.strictEqual(out.action.status, 'done');
  assert.strictEqual((await actions.decide(a.id, 'approve', async () => { runs += 1; }, 'owner')).status, 409);
  assert.strictEqual((await actions.decide(a.id, 'reject', async () => {}, 'owner')).status, 409);
  assert.strictEqual(runs, 1);
});

test('store: a later step that is not in the table is refused and nothing is written', () => {
  const { actions } = store();
  const a = draft(actions);
  for (const to of ['published', 'scheduled', 'cancelled', 'done']) {
    const out = actions.update(a.id, to);
    assert.strictEqual(out.status, 409, `pending > ${to} by update`);
  }
  assert.strictEqual(actions.read(a.id).status, 'pending');
});

test('store: scheduled → published, then nothing more', async () => {
  const { actions } = store();
  const a = draft(actions);
  await actions.decide(a.id, 'approve', async () => ({ status: 'scheduled', result: 'At 9 am.' }), 'owner');
  assert.strictEqual(actions.read(a.id).status, 'scheduled');
  assert.ok(actions.update(a.id, 'scheduled', { result: 'At 10 am.' }).action, 'a new time');
  assert.strictEqual(actions.update(a.id, 'published', { result: 'Posted.' }).action.status, 'published');
  assert.strictEqual(actions.update(a.id, 'failed').status, 409);
  assert.strictEqual(actions.update(a.id, 'cancelled').status, 409);
});

test('store: failed can be tried again or cancelled', async () => {
  const { actions } = store();
  const a = draft(actions);
  await actions.decide(a.id, 'approve', async () => { throw new Error('The app said no.'); }, 'owner');
  assert.strictEqual(actions.read(a.id).status, 'failed');
  assert.strictEqual(actions.update(a.id, 'scheduled').action.status, 'scheduled');
  assert.strictEqual(actions.update(a.id, 'cancelled').action.status, 'cancelled');
  assert.strictEqual(actions.update(a.id, 'scheduled').status, 409, 'cancelled is the end');
});

test('store: a stop half-way marks it failed, never sent again by itself', () => {
  const { root, actions } = store();
  const a = draft(actions);
  const file = path.join(root, 'actions', `${a.id}.json`);
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  raw.status = 'running';
  fs.writeFileSync(file, JSON.stringify(raw));
  assert.strictEqual(actions.recover(), 1);
  assert.strictEqual(actions.read(a.id).status, 'failed');
});

test('store: a step written by hand that the table does not know is left alone, not moved on', async () => {
  const { root, actions } = store();
  const a = draft(actions);
  const file = path.join(root, 'actions', `${a.id}.json`);
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  raw.status = 'sending-now';
  fs.writeFileSync(file, JSON.stringify(raw));
  assert.strictEqual(actions.update(a.id, 'published').status, 409);
  assert.strictEqual((await actions.decide(a.id, 'approve', async () => 'x', 'owner')).status, 409);
  assert.strictEqual(actions.read(a.id).status, 'sending-now');
});

test('actions.js writes a status only through the table', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'actions.js'), 'utf8');
  assert.doesNotMatch(src, /\.status = /, 'no direct status writes');
  assert.match(src, /require\('\.\/action-steps'\)/);
});

(async () => {
  for (const [name, fn] of queue) {
    try { await fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}`); console.log(err); process.exitCode = 1; }
  }
  for (const r of roots) fs.rmSync(r, { recursive: true, force: true });
  console.log(`\n${passed} of ${queue.length} passed`);
})();
