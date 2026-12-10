// One backup a day of what the owner made: posts, messages, customers,
// brand profiles, photos and the record of what was sent. Kept on this
// computer, outside OneDrive (owner's choice, 11 Dec 2026), for 14 days.
//
// Each day is a full folder that can be opened and read. A file that has not
// changed since the day before is linked, not copied, so photos take space
// only once. Keys (.env) are never copied.
// Bring one back with: npm run restore-backup
const fs = require('fs');
const os = require('os');
const path = require('path');

const KEEP = 14;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const WHAT = ['MEMORY.md', 'BRAND.md', 'settings.json', 'connectors.local.json', 'actions', 'clients', 'memory', 'logs/actions.log'];
const SKIP = /(\.tmp$)|(^|[\\/])(node_modules|\.git)([\\/]|$)/;

function defaultDir() {
  if (process.env.BACKUP_DIR) return path.resolve(process.env.BACKUP_DIR);
  const base = process.platform === 'win32' && process.env.LOCALAPPDATA ? process.env.LOCALAPPDATA : os.homedir();
  return path.join(base, 'MarketingOS', 'backups');
}

const dayOf = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

function createBackups({ root, dir = defaultDir(), now = () => Date.now(), keep = KEEP }) {
  let running = null;
  let lastError = '';

  function list() {
    let names = [];
    try { names = fs.readdirSync(dir).filter((n) => DAY_RE.test(n)); } catch (err) { return []; }
    return names.sort().reverse().map((day) => {
      let info = {};
      try { info = JSON.parse(fs.readFileSync(path.join(dir, day, 'backup.json'), 'utf8')); } catch (err) { /* still readable */ }
      return { day, at: info.at || '', files: info.files || 0, bytes: info.bytes || 0 };
    });
  }

  async function copyInto(rel, dest, before, total) {
    const from = path.join(root, rel);
    let st;
    try { st = await fs.promises.stat(from); } catch (err) { return; }
    if (st.isDirectory()) {
      for (const name of await fs.promises.readdir(from)) {
        const next = path.join(rel, name);
        if (!SKIP.test(next)) await copyInto(next, dest, before, total); // eslint-disable-line no-await-in-loop
      }
      return;
    }
    const to = path.join(dest, rel);
    await fs.promises.mkdir(path.dirname(to), { recursive: true });
    total.files += 1;
    total.bytes += st.size;
    if (before) {
      const old = path.join(before, rel);
      try {
        const o = await fs.promises.stat(old);
        if (o.size === st.size && Math.abs(o.mtimeMs - st.mtimeMs) < 2) { await fs.promises.link(old, to); return; }
      } catch (err) { /* new or changed: copied below */ }
    }
    try {
      await fs.promises.copyFile(from, to);
      await fs.promises.utimes(to, st.atime, st.mtime);
    } catch (err) {
      if (err.code !== 'ENOENT') throw err; // deleted while backing up
    }
  }

  // Makes (or makes again) today's backup. It is built under another name
  // and renamed once complete, so a half-made one is never kept.
  function run() {
    if (running) return running;
    running = (async () => {
      const day = dayOf(now());
      const part = path.join(dir, `${day}.part`);
      const done = path.join(dir, day);
      try {
        await fs.promises.rm(part, { recursive: true, force: true });
        await fs.promises.mkdir(part, { recursive: true });
        const last = list()[0];
        const total = { files: 0, bytes: 0 };
        for (const rel of WHAT) await copyInto(rel, part, last ? path.join(dir, last.day) : null, total); // eslint-disable-line no-await-in-loop
        if (!total.files) throw new Error('There was nothing to back up.');
        await fs.promises.writeFile(path.join(part, 'backup.json'), JSON.stringify({ at: new Date(now()).toISOString(), ...total }, null, 2));
        await fs.promises.rm(done, { recursive: true, force: true });
        await fs.promises.rename(part, done);
        for (const old of list().slice(keep)) await fs.promises.rm(path.join(dir, old.day), { recursive: true, force: true }); // eslint-disable-line no-await-in-loop
        lastError = '';
        return list()[0];
      } catch (err) {
        lastError = err.message;
        throw err;
      }
    })().finally(() => { running = null; });
    return running;
  }

  // Called on start and every hour: does nothing once today's is made.
  async function daily() {
    const last = list()[0];
    if (last && last.day === dayOf(now())) return null;
    return run();
  }

  // Puts one day's files back over the current ones. Files made since then
  // are left alone; what is replaced is saved first in "before-restore".
  async function restore(day) {
    const from = path.join(dir, String(day));
    if (!DAY_RE.test(String(day)) || !fs.existsSync(from)) throw new Error(`There is no backup for ${day}.`);
    const aside = path.join(dir, `before-restore-${new Date(now()).toISOString().replace(/[:.]/g, '-')}`);
    const total = { files: 0, bytes: 0 };
    for (const rel of WHAT) await copyInto(rel, aside, null, total); // eslint-disable-line no-await-in-loop
    let files = 0;
    const walk = async (rel) => {
      for (const e of await fs.promises.readdir(path.join(from, rel), { withFileTypes: true })) {
        const next = path.join(rel, e.name);
        if (e.isDirectory()) await walk(next); // eslint-disable-line no-await-in-loop
        else if (next !== 'backup.json') {
          await fs.promises.mkdir(path.dirname(path.join(root, next)), { recursive: true }); // eslint-disable-line no-await-in-loop
          await fs.promises.copyFile(path.join(from, next), path.join(root, next)); // eslint-disable-line no-await-in-loop
          files += 1;
        }
      }
    };
    await walk('');
    return { files, aside };
  }

  const status = () => { const all = list(); return { dir, keep, last: all[0] || null, count: all.length, error: lastError }; };
  return { run, daily, list, restore, status };
}

module.exports = { createBackups, KEEP };
