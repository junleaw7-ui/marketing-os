// Reads each voice WAV's length and word times, lines them up with the
// script's words (keeping punctuation for the captions) and writes src/timing.json.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const script = JSON.parse(fs.readFileSync(path.join(root, 'src/script.json'), 'utf8'));
const norm = (w) => w.toLowerCase().replace(/[^a-z0-9]/g, '');
const out = script.map((s) => {
  const wav = fs.readFileSync(path.join(root, 'public/voice', s.id + '.wav'));
  // find "data" chunk and byte rate from "fmt "
  let i = 12, byteRate = 0, dataLen = 0;
  while (i < wav.length) { const id = wav.toString('latin1', i, i + 4); const len = wav.readUInt32LE(i + 4); if (id === 'fmt ') byteRate = wav.readUInt32LE(i + 16); if (id === 'data') { dataLen = len; break; } i += 8 + len + (len % 2); }
  const secs = dataLen / byteRate;
  const cues = JSON.parse(fs.readFileSync(path.join(root, 'public/voice', s.id + '.json'), 'utf8').replace(/^\uFEFF/, ''));
  const words = s.text.split(/\s+/).map((w) => w.replace(/O\.S\./, 'OS'));
  let c = 0, last = 0;
  const timed = words.map((w) => {
    const n = norm(w);
    let k = c; while (k < cues.length && norm(cues[k].text) !== n && k < c + 3) k++;
    if (k < cues.length && norm(cues[k].text) === n) { c = k + 1; last = cues[k].ms; }
    return { w, ms: last };
  });
  return { id: s.id, name: s.name, secs: Math.round(secs * 1000) / 1000, words: timed, matched: c };
});
fs.writeFileSync(path.join(root, 'src/timing.json'), JSON.stringify(out, null, 1));
for (const o of out) console.log(o.id, o.secs.toFixed(2) + 's', 'words', o.words.length, 'cues used', o.matched);
console.log('total voice', out.reduce((a, o) => a + o.secs, 0).toFixed(1));
