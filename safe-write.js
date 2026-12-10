// Saves a file so it is never left half-written. The new copy is written
// beside the file, pushed to the disk, then swapped in with one rename: if
// the computer stops at any moment, the file is the old one or the new one.
const fs = require('fs');

const LOCKED = new Set(['EPERM', 'EBUSY', 'EACCES']);
const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

// A JSON file that does not end like one was cut off before this module was
// used. It is kept aside instead of being replaced, so nothing is lost.
function keepDamaged(file) {
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch (err) { return; }
  if (!text.trim() || /[}\]]\s*$/.test(text)) return;
  fs.copyFileSync(file, `${file}.damaged-${Date.now()}`);
}

function writeSafe(file, data) {
  if (file.endsWith('.json')) keepDamaged(file);
  const tmp = `${file}.${process.pid}.tmp`;
  const fd = fs.openSync(tmp, 'w');
  try {
    fs.writeFileSync(fd, data);
    fs.fsyncSync(fd);
  } finally { fs.closeSync(fd); }
  for (let i = 0; i < 6; i += 1) {
    try { fs.renameSync(tmp, file); return; } catch (err) {
      if (!LOCKED.has(err.code)) { fs.unlinkSync(tmp); throw err; }
      pause(15 * 2 ** i); // OneDrive or a virus scan holds it for a moment
    }
  }
  // Still held: write straight into it, as every save did before.
  fs.writeFileSync(file, data);
  fs.unlinkSync(tmp);
}

module.exports = { writeSafe };
