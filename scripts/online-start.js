// Starts the online copy (Dockerfile). The host replaces the app folder on
// every update, so everything people make is kept on the host's disk
// (DATA_DIR) and linked into the app folder.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DIRS = ['memory', 'clients', 'actions', 'logs'];
// connectors.local.json holds the Connected apps switches: without it here an
// update switched Facebook and Instagram posting off (23 Dec 2026).
const FILES = { 'BRAND.md': '', 'MEMORY.md': '# Memory Log\n\nAppend-only. One entry per skill run, newest at the bottom.\n', 'connectors.local.json': '{}\n' };

function isLink(p) { try { return fs.lstatSync(p).isSymbolicLink(); } catch (err) { return false; } }

function linkData(root, dataDir, { files = FILES } = {}) {
  fs.mkdirSync(dataDir, { recursive: true });
  for (const name of DIRS) {
    const here = path.join(root, name);
    const kept = path.join(dataDir, name);
    if (isLink(here)) continue;
    fs.mkdirSync(here, { recursive: true });
    // First start: begin with what came with the app. Later: never overwrite.
    if (!fs.existsSync(kept)) fs.cpSync(here, kept, { recursive: true });
    fs.rmSync(here, { recursive: true, force: true });
    fs.symlinkSync(kept, here, 'junction');
  }
  for (const [name, empty] of Object.entries(files)) {
    const here = path.join(root, name);
    const kept = path.join(dataDir, name);
    if (isLink(here)) continue;
    if (!fs.existsSync(kept)) fs.writeFileSync(kept, fs.existsSync(here) ? fs.readFileSync(here) : empty);
    fs.rmSync(here, { force: true });
    fs.symlinkSync(kept, here);
  }
}

if (require.main === module) {
  // Replaces folders with links, so never on the owner's computer.
  if (process.env.ONLINE !== '1' || !process.env.DATA_DIR) {
    console.error('Only for the online copy: set ONLINE=1 and DATA_DIR. On your own computer use npm start.');
    process.exit(1);
  }
  if (process.platform === 'win32') { console.error('This runs on the host only.'); process.exit(1); }
  linkData(ROOT, path.resolve(process.env.DATA_DIR));
  require('../server.js');
}

module.exports = { linkData, FILES };
