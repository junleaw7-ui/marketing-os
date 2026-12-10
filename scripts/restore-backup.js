// Bring a backup back. Close Marketing OS first.
//   npm run restore-backup                 lists the backups
//   npm run restore-backup -- 2026-12-10   puts that day's files back
// The files it replaces are saved beside the backups first.
const net = require('net');
const path = require('path');
const { createBackups } = require('../backup');

const backups = createBackups({ root: path.join(__dirname, '..') });
const day = process.argv[2];
const isOpen = (port) => new Promise((resolve) => {
  const s = net.connect(port, '127.0.0.1').once('connect', () => { s.destroy(); resolve(true); }).once('error', () => resolve(false));
});

(async () => {
  if (!day) {
    const all = backups.list();
    console.log(all.length ? `Backups in ${backups.status().dir}:` : 'No backups yet.');
    all.forEach((b) => console.log(`  ${b.day}  ${b.files} files  ${(b.bytes / 1e6).toFixed(1)} MB`));
    if (all.length) console.log('\nTo bring one back: npm run restore-backup -- <day>');
    return;
  }
  if (await isOpen(Number(process.env.PORT) || 3000)) throw new Error('Marketing OS is running. Close it first, then run this again.');
  const out = await backups.restore(day);
  console.log(`Put back ${out.files} files from ${day}.\nThe files before that are in ${out.aside}`);
})().catch((err) => { console.error(err.message); process.exitCode = 1; });
