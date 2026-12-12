// Live updates (live.js): only pages of the business that changed hear it.
const assert = require('assert');
const { EventEmitter } = require('events');
const { createLive } = require('../live');

let passed = 0;
const test = (name, fn) => { fn(); passed += 1; console.log(`ok - ${name}`); };

function page(live, business) {
  const req = new EventEmitter();
  const res = { out: '', set() {}, flushHeaders() {}, write(s) { this.out += s; }, end() { this.ended = true; } };
  live.open(req, res, business);
  return { req, res };
}

test('a change reaches only that business, and * reaches every one', () => {
  const live = createLive();
  const a = page(live, '');
  const b = page(live, 'tsh');
  live.tell('', 'change');
  assert.match(a.res.out, /event: change\ndata: change\n\n/);
  assert.doesNotMatch(b.res.out, /event: change/);
  live.tell('*', 'actions');
  assert.match(b.res.out, /data: actions/);
  a.req.emit('close'); b.req.emit('close');
});

test('only a plain kind word goes out', () => {
  const live = createLive();
  const a = page(live, '');
  live.tell('', 'x\ndata: <script>');
  assert.doesNotMatch(a.res.out, /<script>|\ndata: x\ndata/);
  a.req.emit('close');
});

test('a closed page is forgotten', () => {
  const live = createLive();
  const a = page(live, '');
  assert.strictEqual(live.size(), 1);
  a.req.emit('close');
  assert.strictEqual(live.size(), 0);
});

console.log(`\n${passed} passed`);
