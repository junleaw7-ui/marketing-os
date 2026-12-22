// Does a video fit what Instagram takes for a Reel? Checked at Post's Check
// step (22 Dec 2026, the owner's point: "it should know what format we need
// when we click post"), by fixed rules from Meta's Reels specifications, read
// from the file itself with ffmpeg (ffmpeg-static). A video that can be made to
// fit (another codec, colour format, frame rate, too wide, sound) is made again
// in the format Instagram takes; one that can't (too short or too long, a
// shape Instagram refuses, too big) is named as a reason it can't go out.
const fs = require('fs');

// Instagram Reels (Meta's Reels specifications).
const RULES = {
  app: 'Instagram', minSecs: 3, maxSecs: 15 * 60, minFps: 23, maxFps: 60, maxWidth: 1920,
  minRatio: 0.01, maxRatio: 10, maxBytes: 300 * 1024 * 1024,
};
// TikTok's Content Posting API (inbox upload): 3 s to 10 min, 23-60 fps,
// at least 360 pixels on the short side, at most 4096 on the long side.
const TIKTOK = {
  app: 'TikTok', minSecs: 3, maxSecs: 10 * 60, minFps: 23, maxFps: 60, maxWidth: 4096,
  minSide: 360, minRatio: 0.01, maxRatio: 100, maxBytes: 64 * 1024 * 1024,
};
// Instagram photos (feed and carousel): 4:5 portrait to 1.91:1 wide.
const PHOTO = { minRatio: 0.8, maxRatio: 1.91 };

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
  const size = /, (\d{1,5})x(\d{1,5})[ ,\[]/.exec(line);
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
function problems(info, bytes, rules = RULES) {
  const R = rules;
  const out = [];
  const add = (fixable, text) => out.push({ fixable, text });
  if (!info.read) { add(false, "the file could not be read as a video"); return out; }
  if (!/mov|mp4/.test(info.container)) add(true, 'it is not an MP4 or MOV file');
  if (!/^(h264|hevc)$/.test(info.video)) add(true, `its picture is ${info.video || 'an unknown kind'}, not H.264`);
  if (info.pix && info.pix !== 'yuv420p') add(true, `its colour format is ${info.pix}, not the usual 4:2:0`);
  if (info.fps && (info.fps < R.minFps || info.fps > R.maxFps)) add(true, `it plays at ${Math.round(info.fps)} frames a second (${R.app} takes 23 to 60)`);
  if (info.width > R.maxWidth) add(true, `it is ${info.width} pixels wide (at most ${R.maxWidth})`);
  if (R.minSide && Math.min(info.width, info.height) < R.minSide) add(false, `it is only ${Math.min(info.width, info.height)} pixels on its short side (at least ${R.minSide})`);
  if (info.audio && (info.audio !== 'aac' || info.audioHz > 48000)) add(true, `its sound is ${info.audio}${info.audioHz ? ` at ${info.audioHz} Hz` : ''}, not AAC up to 48 kHz`);
  if (info.secs && info.secs < R.minSecs) add(false, `it is ${info.secs.toFixed(1)} seconds long (at least ${R.minSecs})`);
  if (info.secs > R.maxSecs) add(false, `it is longer than ${R.maxSecs / 60} minutes`);
  const ratio = info.height ? info.width / info.height : 1;
  if (ratio < R.minRatio || ratio > R.maxRatio) add(false, `its shape is too long and thin for ${R.app}`);
  if (bytes > R.maxBytes) add(false, `it is bigger than ${Math.round(R.maxBytes / 1048576)} MB`);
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

// Checks the file and mends it when it can be mended: in place, or into
// `into` when given (the original is then left as it is).
// Returns { ok, fixed, was: [reasons before], problems: [reasons left], file }.
async function fitVideo(file, rules = RULES, into = '') {
  const before = parse(await readInfo(file));
  const found = problems(before, fs.statSync(file).size, rules);
  if (!found.length) return { ok: true, fixed: false, was: [], problems: [], file };
  if (found.some((p) => !p.fixable)) return { ok: false, fixed: false, was: found.map((p) => p.text), problems: found.filter((p) => !p.fixable).map((p) => p.text) };
  const tmp = `${file}.fit.mp4`;
  try {
    await remake(file, tmp, before);
    const after = problems(parse(await readInfo(tmp)), fs.statSync(tmp).size, rules);
    if (after.length) return { ok: false, fixed: false, was: found.map((p) => p.text), problems: after.map((p) => p.text) };
    fs.renameSync(tmp, into || file);
    return { ok: true, fixed: true, was: found.map((p) => p.text), problems: [], file: into || file };
  } catch (err) {
    return { ok: false, fixed: false, was: found.map((p) => p.text), problems: [`it could not be changed to the format Instagram takes (${err.message})`] };
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

const fitForInstagram = (file) => fitVideo(file, RULES);

// An Instagram photo outside 4:5 to 1.91:1 (a 9:16 Story picture, an Ad film
// frame) is refused by Instagram. A copy for Instagram only is made at the
// nearest allowed shape: the whole picture, centred on a blurred, enlarged
// copy of itself, so nothing is cut off. Facebook keeps the original.
// Returns { ok, fixed, was, file } (file: the copy, or the original).
async function fitPhotoForInstagram(file, into) {
  const info = parse(await readInfo(file));
  if (!info.width || !info.height) return { ok: false, fixed: false, was: [], problems: ['the photo could not be read'], file };
  const ratio = info.width / info.height;
  if (ratio >= PHOTO.minRatio && ratio <= PHOTO.maxRatio) return { ok: true, fixed: false, was: [], file };
  const [W, H] = ratio < PHOTO.minRatio ? [1080, 1350] : [1080, 566];
  const bin = ffmpegBin();
  if (!bin) return { ok: false, fixed: false, was: [], problems: ['ffmpeg is not installed'], file };
  const { execFile } = require('child_process');
  const graph = `[0:v]split[a][b];[a]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},boxblur=40:2[bg];[b]scale=${W}:${H}:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,format=yuvj420p`;
  try {
    await new Promise((resolve, reject) => {
      execFile(bin, ['-hide_banner', '-loglevel', 'error', '-y', '-i', file, '-filter_complex', graph, '-frames:v', '1', '-q:v', '2', into], { windowsHide: true, timeout: 60000 }, (err, so, se) => (err ? reject(new Error(String(se || err.message).trim().slice(0, 200))) : resolve()));
    });
    const shape = ratio < PHOTO.minRatio ? 'taller than 4:5' : 'wider than 1.91:1';
    return { ok: true, fixed: true, was: [`the photo is ${shape}, which Instagram refuses`], file: into };
  } catch (err) {
    return { ok: false, fixed: false, was: [], problems: [`the photo could not be fitted to Instagram's shape (${err.message})`], file };
  }
}

module.exports = { fitVideo, fitForInstagram, fitPhotoForInstagram, parse, problems, RULES, TIKTOK, PHOTO };
