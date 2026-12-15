// Music for Ad films (15 Dec 2026): a few free beds and the owner's own
// music file.
//
// The free beds are made on this computer by ffmpeg from plain tones (a
// soft chord, a slow pulse), so nobody else owns them and nothing is
// downloaded. They are simple background beds, not songs. The owner's
// own file (MP3, M4A or WAV they have the right to use) is kept in the
// business's media folder as music/own.<ext>.
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

const SECS = 16;
// Chords as frequencies; each bed is the chord with a gentle swell.
const BEDS = {
  calm: { label: 'Calm', expr: chord([220, 277.18, 329.63, 440], 0.12, '0.6+0.4*sin(2*PI*0.25*t)') },
  warm: { label: 'Warm', expr: chord([196, 246.94, 293.66, 392], 0.12, '0.7+0.3*sin(2*PI*0.5*t)') },
  upbeat: { label: 'Upbeat', expr: chord([261.63, 329.63, 392, 523.25], 0.1, '0.35+0.65*pow(abs(sin(2*PI*1*t)),4)') },
  luxe: { label: 'Luxe', expr: chord([146.83, 220, 261.63, 349.23], 0.11, '0.6+0.4*sin(2*PI*0.125*t)') },
};
function chord(freqs, gain, env) {
  return `${gain}*(${env})*(${freqs.map((f) => `sin(2*PI*${f}*t)`).join('+')})/${freqs.length}`;
}
const OWN = ['mp3', 'm4a', 'wav'];
const MAX_BYTES = 15 * 1024 * 1024;

function sniffAudio(buf) {
  if (buf.length < 12) return '';
  if (buf.slice(0, 3).toString('latin1') === 'ID3' || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)) return 'mp3';
  if (buf.slice(4, 8).toString('latin1') === 'ftyp') return 'm4a';
  if (buf.slice(0, 4).toString('latin1') === 'RIFF' && buf.slice(8, 12).toString('latin1') === 'WAVE') return 'wav';
  return '';
}

function createMusic({ dirFor, root, run = runFfmpeg }) {
  const bedDir = path.join(root, 'memory', 'media', 'music');
  const ownFile = (b) => OWN.map((e) => path.join(dirFor(b), 'music', `own.${e}`)).find((f) => fs.existsSync(f)) || '';

  function list(b) {
    return [
      ...Object.entries(BEDS).map(([id, m]) => ({ id, label: m.label, own: false })),
      ...(ownFile(b) ? [{ id: 'own', label: 'Your music', own: true }] : []),
      { id: 'none', label: 'No music', own: false },
    ];
  }
  // The file for a film: made once for a free bed.
  async function fileFor(b, id) {
    if (id === 'none' || !id) return '';
    if (id === 'own') return ownFile(b);
    const bed = BEDS[id];
    if (!bed) return '';
    const out = path.join(bedDir, `${id}.m4a`);
    if (!fs.existsSync(out)) {
      fs.mkdirSync(bedDir, { recursive: true });
      await run(['-f', 'lavfi', '-i', `aevalsrc='${bed.expr}':s=48000:d=${SECS}`, '-af', 'afade=t=in:d=0.6,aecho=0.6:0.5:120:0.25,lowpass=f=3000', '-ac', '2', '-c:a', 'aac', '-b:a', '128k', out]);
    }
    return out;
  }
  function saveOwn(b, base64) {
    const buf = Buffer.from(String(base64 || ''), 'base64');
    if (!buf.length) return { error: 'Pick a music file.' };
    if (buf.length > MAX_BYTES) return { error: 'That file is too big (15 MB at most).' };
    const ext = sniffAudio(buf);
    if (!ext) return { error: 'Use an MP3, M4A or WAV file.' };
    const d = path.join(dirFor(b), 'music');
    fs.mkdirSync(d, { recursive: true });
    for (const e of OWN) fs.rmSync(path.join(d, `own.${e}`), { force: true });
    fs.writeFileSync(path.join(d, `own.${ext}`), buf);
    return { list: list(b) };
  }
  function removeOwn(b) {
    for (const e of OWN) fs.rmSync(path.join(dirFor(b), 'music', `own.${e}`), { force: true });
    return { list: list(b) };
  }
  return { list, fileFor, saveOwn, removeOwn, ownFile };
}

function runFfmpeg(args) {
  const bin = require('ffmpeg-static');
  return new Promise((resolve, reject) => {
    execFile(bin, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { windowsHide: true, timeout: 120000 }, (err, so, se) => (err ? reject(new Error(`ffmpeg: ${String(se || err.message).slice(0, 200)}`)) : resolve()));
  });
}

module.exports = { createMusic, BEDS, sniffAudio };
