// Does a video fit what Instagram takes for a Reel? Checked at Post's Check
// step (22 Dec 2026, the owner's point: "it should know what format we need
// when we click post"), by fixed rules from Meta's Reels specifications, read
// from the file itself with ffmpeg (ffmpeg-static). A video that can be made to
// fit (another codec, colour format, frame rate, too wide, sound) is made again
// in the format Instagram takes; one that can't (too short or too long, a
// shape Instagram refuses, too big) is named as a reason it can't go out.
const fs = require('fs');

const RULES = {
  minSecs: 3, maxSecs: 15 * 60, minFps: 23, maxFps: 60, maxWidth: 1920,
  minRatio: 0.01, maxRatio: 10, maxBytes: 300 * 1024 * 1024,
};

function ffmpegBin() {
  try { return require('ffmpeg-static'); } catch (err) { return ''; }
}

// What "ffmpeg -i file" says about it (there is no ffprobe in ffmpeg-static).
function readInfo(file) {
  const bin = ffmpegBin();
  if (!bin) return Promise.resolve('');
  const { execFile } = require('child_process');
  return new Promise((resolve) => {
    execFile(bin, ['-hide_banner', '-i', file], { windowsHide: true, timeout: 60000 }, (err, stdout, stderr) => resolve(String(stderr || '')));
  });
}

function parse(text) {
  const t = String(text || '');
  const dur = /Duration: (\d+):(\d+):([\d.]+)/.exec(t);
  const v = /Stream #[^\n]*Video: (\w+)[^\n]*/.exec(t);
  const a = /Stream #[^\n]*Audio: (\w+)[^\n]*/.exec(t);
  const line = v ? v[0] : '';
  const size = /, (\d{2,5})x(\d{2,5})[ ,\[]/.exec(line);
  const fps = /, ([\d.]+) fps/.exec(line) || /, ([\d.]+) tbr/.exec(line);
  const pix = /Video: \w+[^,]*, (\w+)[(,]/.exec(line);
  const rate = a && /(\d+) Hz/.exec(a[0]);
  return {
    read: Boolean(v),
    container: (/Input #0, ([\w,]+), from/.exec(t) || [])[1] || '',
    secs: dur ? Number(dur[1]) * 3600 + Number(dur[2]) * 60 + Number(dur[3]) : 0,
    video: v ? v[1] : '', pix: pix ? pix[1] : '',
    width: size ? Number(size[1]) : 0, height: size ? Number(size[2]) : 0,
    fps: fps ? Number(fps[1]) : 0,
    audio: a ? a[1] : '', audioHz: rate ? Number(rate[1]) : 0,
  };
}

// Reasons in plain words. `fixable`: making the file again would mend it.
function problems(info, bytes) {
  const out = [];
  const add = (fixable, text) => out.push({ fixable, text });
  if (!info.read) { add(false, "the file could not be read as a video"); return out; }
  if (!/mov|mp4/.test(info.container)) add(true, 'it is not an MP4 or MOV file');
  if (!/^(h264|hevc)$/.test(info.video)) add(true, `its picture is ${info.video || 'an unknown kind'}, not H.264`);
  if (info.pix && info.pix !== 'yuv420p') add(true, `its colour format is ${info.pix}, not the usual 4:2:0`);
  if (info.fps && (info.fps < RULES.minFps || info.fps > RULES.maxFps)) add(true, `it plays at ${Math.round(info.fps)} frames a second (Instagram takes 23 to 60)`);
  if (info.width > RULES.maxWidth) add(true, `it is ${info.width} pixels wide (at most ${RULES.maxWidth})`);
  if (info.audio && (info.audio !== 'aac' || info.audioHz > 48000)) add(true, `its sound is ${info.audio}${info.audioHz ? ` at ${info.audioHz} Hz` : ''}, not AAC up to 48 kHz`);
  if (info.secs && info.secs < RULES.minSecs) add(false, `it is ${info.secs.toFixed(1)} seconds long (at least ${RULES.minSecs})`);
  if (info.secs > RULES.maxSecs) add(false, 'it is longer than 15 minutes');
  const ratio = info.height ? info.width / info.height : 1;
  if (ratio < RULES.minRatio || ratio > RULES.maxRatio) add(false, 'its shape is too long and thin for Instagram');
  if (bytes > RULES.maxBytes) add(false, 'it is bigger than 300 MB');
  return out;
}

// Makes the file again in the format Instagram takes: H.264 (High), 4:2:0,
// 30 frames a second when outside 23-60, at most 1080 wide, AAC 48 kHz sound,
// the index at the front of the file.
function remake(file, out, info) {
  const bin = ffmpegBin();
  if (!bin) return Promise.reject(new Error('ffmpeg is not installed'));
  const { execFile } = require('child_process');
  const args = ['-hide_banner', '-loglevel', 'error', '-y', '-i', file,
    '-map', '0:v:0', '-map', '0:a:0?',
    '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '20',
    '-vf', "scale='min(1080,iw)':-2",
    ...(info.fps && (info.fps < RULES.minFps || info.fps > RULES.maxFps) ? ['-r', '30'] : []),
    '-c:a', 'aac', '-ar', '48000', '-b:a', '128k',
    '-movflags', '+faststart', out];
  return new Promise((resolve, reject) => {
    execFile(bin, args, { windowsHide: true, timeout: 10 * 60000, maxBuffer: 8 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) reject(new Error(String(stderr || err.message).trim().slice(0, 200)));
      else resolve();
    });
  });
}

// Checks the saved file and mends it in place when it can be mended.
// Returns { ok, fixed, was: [reasons before], problems: [reasons left] }.
async function fitForInstagram(file) {
  const before = parse(await readInfo(file));
  const found = problems(before, fs.statSync(file).size);
  if (!found.length) return { ok: true, fixed: false, was: [], problems: [] };
  if (found.some((p) => !p.fixable)) return { ok: false, fixed: false, was: found.map((p) => p.text), problems: found.filter((p) => !p.fixable).map((p) => p.text) };
  const tmp = `${file}.fit.mp4`;
  try {
    await remake(file, tmp, before);
    const after = problems(parse(await readInfo(tmp)), fs.statSync(tmp).size);
    if (after.length) return { ok: false, fixed: false, was: found.map((p) => p.text), problems: after.map((p) => p.text) };
    fs.renameSync(tmp, file);
    return { ok: true, fixed: true, was: found.map((p) => p.text), problems: [] };
  } catch (err) {
    return { ok: false, fixed: false, was: found.map((p) => p.text), problems: [`it could not be changed to the format Instagram takes (${err.message})`] };
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

module.exports = { fitForInstagram, parse, problems, RULES };
