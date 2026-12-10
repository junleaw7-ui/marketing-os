// npm test — every test:* script in package.json, one after another.
// None of them reaches the internet, Claude, Meta or Gmail.
const { spawnSync } = require('child_process');
const path = require('path');
const { scripts } = require('../package.json');

const bad = [];
const names = Object.keys(scripts).filter((n) => n.startsWith('test:'));
for (const name of names) {
  const [cmd, ...args] = scripts[name].split(' ');
  const out = spawnSync(cmd, args, { cwd: path.join(__dirname, '..'), encoding: 'utf8', timeout: 180000 });
  const ok = out.status === 0;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`);
  if (!ok) { bad.push(name); console.log(`${out.stdout || ''}${out.stderr || ''}${out.error || ''}`); }
}
console.log(`\n${names.length - bad.length} of ${names.length} passed${bad.length ? `. Failed: ${bad.join(', ')}` : ''}`);
process.exitCode = bad.length ? 1 : 0;
