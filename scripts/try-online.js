// npm run try — a short try for friends from this computer. Makes a separate
// copy of the app (no customers, posts, photos or run history), opens a
// cloudflared link to it and prints the link and the access code. Ctrl+C
// closes the link. Friends' work is kept in the copy for the next try.
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const COPY = path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), '.local', 'share'), 'marketing-os-try');
const PORT = Number(process.env.TRY_PORT) || 3900;
// Never copied: private records, run history and what the try itself makes.
const KEEP_OUT = /^(MEMORY\.md|BRAND\.previous\.md|clients\/|actions\/|logs\/|evaluation\/|cp2_report\/|logbook\/|\.claude\/|\.env|memory\/(?!active-todos\.md$|business\.json$))/;

// Only files Git tracks, so nothing in .gitignore (keys, customers) can come along.
function appFiles(root) {
  return execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0')
    .filter((f) => f && !KEEP_OUT.test(f) && fs.existsSync(path.join(root, f)));
}

function makeCopy(root, copy) {
  fs.mkdirSync(copy, { recursive: true });
  for (const f of appFiles(root)) {
    const to = path.join(copy, f);
    // What friends changed in an earlier try stays.
    if ((f === 'BRAND.md' || f.startsWith('memory/')) && fs.existsSync(to)) continue;
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(path.join(root, f), to);
  }
  const mem = path.join(copy, 'MEMORY.md');
  if (!fs.existsSync(mem)) fs.writeFileSync(mem, '# Memory Log\n\nAppend-only. One entry per skill run, newest at the bottom.\n');
  const mods = path.join(copy, 'node_modules');
  if (!fs.existsSync(mods)) fs.symlinkSync(path.join(root, 'node_modules'), mods, 'junction');
}

function main() {
  require('dotenv').config({ path: path.join(ROOT, '.env') });
  makeCopy(ROOT, COPY);
  const code = process.env.ACCESS_CODE || `try-${crypto.randomBytes(5).toString('hex')}`;
  const kids = [];
  let closing = false;
  const stop = (why) => {
    if (closing) return;
    closing = true;
    if (why) console.error(why);
    kids.forEach((k) => k.kill());
    process.exitCode = why ? 1 : 0;
  };
  process.on('SIGINT', () => stop());
  process.on('SIGTERM', () => stop());

  console.log('Opening the link...');
  const tunnel = spawn('cloudflared', ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${PORT}`], { stdio: ['ignore', 'ignore', 'pipe'] });
  kids.push(tunnel);
  tunnel.on('error', () => stop('cloudflared could not start. Install it, then try again.'));
  tunnel.on('exit', () => stop('The link closed.'));
  const slow = setTimeout(() => stop('No link came back from Cloudflare. Check the internet and try again.'), 45000);
  let seen = '';
  let url = '';
  tunnel.stderr.on('data', (d) => {
    if (url) return;
    seen += d;
    const m = seen.match(/https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com/);
    if (!m) return;
    [url] = m;
    clearTimeout(slow);
    // Only the photo key goes along: no Meta, Gmail or Higgsfield keys.
    const own = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(META_|GMAIL_|HIGGSFIELD_|HF_|GOOGLE_|WHATSAPP_|PENDPOST_)/i.test(k)));
    const server = spawn(process.execPath, ['server.js'], {
      cwd: COPY,
      env: { ...own, ONLINE: '1', ONLINE_HOST: '127.0.0.1', PORT: String(PORT), ACCESS_CODE: code, PUBLIC_URL: url, DAILY_RUNS: process.env.DAILY_RUNS || '30', DATA_DIR: '' },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    kids.push(server);
    server.on('exit', () => stop('The server stopped.'));
    server.stdout.once('data', () => console.log(`\n  Link:         ${url}\n  Access code:  ${code}\n\nKeep this window open and the computer awake. Press Ctrl+C to close the link.`));
  });
}

if (require.main === module) main();
module.exports = { makeCopy, appFiles };
