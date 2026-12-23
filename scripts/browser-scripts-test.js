// Every dashboard script (public/*.js) must load in a browser (23 Dec 2026:
// two lines staged outside their function left a bare `return` at the top of
// app.js; Node's own --check allows that, a browser refuses the whole file).
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const dir = path.join(__dirname, '..', 'public');
let passed = 0;
let failed = 0;
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.js')).sort()) {
  try {
    new vm.Script(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f }); // eslint-disable-line no-new
    passed += 1;
  } catch (err) {
    failed += 1;
    console.log(`FAIL public/${f}: ${err.message}`);
  }
}
console.log(`${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
