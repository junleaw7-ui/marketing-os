// The Save to Marketing OS button in Chrome (16 Dec 2026, the owner's
// choice; the add-on is in chrome-addon/). The owner makes a code in
// Settings and types it into the add-on once; after that each ad they press
// Save on comes to this computer. The add-on can only add an ad to the
// library with this code: it can read no posts, customers or keys.
//
// The code itself is shown once and kept only as a hash. A new code ends the
// old one. Nobody is signed in by it.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { writeSafe } = require('./safe-write');

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no I, O, 0 or 1
const LENGTH = 12; // 60 bits
const MAX_WRONG = 20;
const WAIT_MS = 10 * 60 * 1000;

const tidy = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const hash = (code) => crypto.createHash('sha256').update(`marketing-os-chrome:${tidy(code)}`).digest();

function createChromeLink({ file, now = () => Date.now() }) {
  const read = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) || {}; } catch (e) { return {}; } };
  const write = (d) => { fs.mkdirSync(path.dirname(file), { recursive: true }); writeSafe(file, `${JSON.stringify(d, null, 2)}\n`); };
  let wrong = [];

  function newCode(by = '') {
    const raw = Array.from({ length: LENGTH }, () => LETTERS[crypto.randomInt(LETTERS.length)]).join('');
    write({ hash: hash(raw).toString('hex'), at: new Date(now()).toISOString(), by });
    wrong = [];
    return { code: raw.match(/.{4}/g).join('-') };
  }
  function off() { write({}); return { ok: true }; }
  function status() {
    const d = read();
    return { on: Boolean(d.hash), at: d.at || '', usedAt: d.usedAt || '' };
  }
  // Right code? Wrong ones are counted, and 20 in 10 minutes closes the door
  // for a while. The code is too long to guess anyway.
  function check(code) {
    const t = now();
    wrong = wrong.filter((x) => t - x < WAIT_MS);
    if (wrong.length >= MAX_WRONG) return { error: 'Too many wrong codes. Wait 10 minutes.' };
    const d = read();
    const want = Buffer.from(String(d.hash || ''), 'hex');
    const got = hash(code);
    if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) {
      wrong.push(t);
      return { error: 'That code is not right. Get a new one in Marketing OS: Settings, Save from Chrome.' };
    }
    if (!d.usedAt || t - new Date(d.usedAt).getTime() > 60000) write({ ...d, usedAt: new Date(t).toISOString() });
    return { ok: true };
  }
  return { newCode, off, status, check };
}

module.exports = { createChromeLink };
