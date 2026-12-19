// The server's source as one text for the tests that look for a rule in it:
// server.js and every routes/*.js file (split out on 20 Dec 2026). Route
// files are written back in server.js's own form (app.get, no d. before the
// shared names, no extra indent), so a check works wherever the route lives.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

function serverSource() {
  const parts = [fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8')];
  const dir = path.join(ROOT, 'routes');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort() : [];
  for (const f of files) {
    parts.push(fs.readFileSync(path.join(dir, f), 'utf8')
      .split(/\r?\n/).map((l) => l.replace(/^ {2}/, '')).join('\n')
      .replace(/\brouter\.(get|post|put|delete|patch|use)\(/g, 'app.$1(')
      .replace(/\bd\.(?=[A-Za-z_$])/g, ''));
  }
  return parts.join('\n').replace(/\r\n/g, '\n');
}

module.exports = { serverSource };
