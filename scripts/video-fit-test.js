// Tests for the Instagram video check (connectors/meta-post/video-fit.js) on
// small clips made here with ffmpeg. Run: npm run test:video-fit
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { fitForInstagram, fitPhotoForInstagram, fitVideo, parse, problems, TIKTOK } = require('../connectors/meta-post/video-fit');

let passed = 0;
let failed = 0;
function check(name, cond) {
  if (cond) { passed += 1; console.log(`  ok  ${name}`); } else { failed += 1; console.log(`  FAIL ${name}`); }
}

const bin = require('ffmpeg-static');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mos-video-fit-'));
const make = (name, args) => {
  const f = path.join(dir, name);
  execFileSync(bin, ['-hide_banner', '-loglevel', 'error', '-y', ...args, f], { windowsHide: true });
  return f;
};

(async () => {
  console.log('Reading what ffmpeg says');
  {
    const info = parse(`Input #0, mov,mp4,m4a,3gp,3g2,mj2, from 'a.mp4':
  Duration: 00:00:15.00, start: 0.000000, bitrate: 2198 kb/s
  Stream #0:0[0x1](und): Video: h264 (High) (avc1 / 0x31637661), yuv420p(tv, bt709, progressive), 1080x1920 [SAR 1:1 DAR 9:16], 2066 kb/s, 30 fps, 30 tbr, 15360 tbn (default)
  Stream #0:1[0x2](und): Audio: aac (LC) (mp4a / 0x6134706D), 48000 Hz, stereo, fltp, 121 kb/s (default)`);
    check('an Ad film reads as H.264, 4:2:0, 1080x1920, 30 fps, AAC 48 kHz, 15 s', info.video === 'h264' && info.pix === 'yuv420p' && info.width === 1080 && info.height === 1920 && info.fps === 30 && info.audio === 'aac' && info.audioHz === 48000 && info.secs === 15);
    check('and fits Instagram', problems(info, 4e6).length === 0);
  }

  console.log('Real clips');
  {
    const good = make('good.mp4', ['-f', 'lavfi', '-i', 'testsrc=size=540x960:rate=30:duration=4', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest']);
    const before = fs.readFileSync(good);
    const r = await fitForInstagram(good);
    check('a clip that fits is left as it is', r.ok && !r.fixed && fs.readFileSync(good).equals(before));

    const odd = make('odd.mp4', ['-f', 'lavfi', '-i', 'testsrc=size=540x960:rate=15:duration=4', '-c:v', 'mpeg4']);
    const r2 = await fitForInstagram(odd);
    check('a clip in another codec at 15 fps is made again to fit', r2.ok && r2.fixed && r2.was.some((w) => /mpeg4/.test(w)) && r2.was.some((w) => /15 frames/.test(w)));
    const after = parse(String(spawnSync(bin, ['-hide_banner', '-i', odd], { windowsHide: true }).stderr));
    check('the new file is H.264 4:2:0 at 30 fps', after.video === 'h264' && after.pix === 'yuv420p' && after.fps === 30);

    const short = make('short.mp4', ['-f', 'lavfi', '-i', 'testsrc=size=540x960:rate=30:duration=1', '-c:v', 'libx264', '-pix_fmt', 'yuv420p']);
    const r3 = await fitForInstagram(short);
    check('a 1-second clip can\'t go: too short is named', !r3.ok && r3.problems.some((p) => /at least 3/.test(p)));

    const notVideo = path.join(dir, 'x.mp4');
    fs.writeFileSync(notVideo, 'hello');
    const r4 = await fitForInstagram(notVideo);
    check('a file that is not a video can\'t go', !r4.ok && /could not be read/.test(r4.problems.join(' ')));
  }

  console.log('TikTok rules');
  {
    const ok = make('tt.mp4', ['-f', 'lavfi', '-i', 'testsrc=size=540x960:rate=30:duration=4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p']);
    const into = path.join(dir, 'tt-copy.mp4');
    const r = await fitVideo(ok, TIKTOK, into);
    check('a clip that fits TikTok needs no copy', r.ok && !r.fixed && !fs.existsSync(into));
    const small = make('small.mp4', ['-f', 'lavfi', '-i', 'testsrc=size=200x356:rate=30:duration=4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p']);
    const r2 = await fitVideo(small, TIKTOK, into);
    check('a clip under 360 pixels can\'t go to TikTok', !r2.ok && r2.problems.some((p) => /360/.test(p)));
    const odd = make('odd2.mp4', ['-f', 'lavfi', '-i', 'testsrc=size=540x960:rate=15:duration=4', '-c:v', 'mpeg4']);
    const before = fs.readFileSync(odd);
    const r3 = await fitVideo(odd, TIKTOK, into);
    check('a 15 fps clip gets a TikTok copy, and the original stays as it was', r3.ok && r3.fixed && fs.existsSync(into) && fs.readFileSync(odd).equals(before));
  }

  console.log('Instagram photo shapes');
  {
    const tall = make('tall.png', ['-f', 'lavfi', '-i', 'testsrc=size=1080x1920', '-frames:v', '1']);
    const out = path.join(dir, 'tall-ig.jpg');
    const r = await fitPhotoForInstagram(tall, out);
    const info = parse(String(spawnSync(bin, ['-hide_banner', '-i', out], { windowsHide: true }).stderr));
    check('a 9:16 photo gets an Instagram copy at 4:5 (1080x1350)', r.ok && r.fixed && info.width === 1080 && info.height === 1350);
    check('and says why', /taller than 4:5/.test(r.was.join(' ')));
    const wide = make('wide.png', ['-f', 'lavfi', '-i', 'testsrc=size=1920x800', '-frames:v', '1']);
    const r2 = await fitPhotoForInstagram(wide, path.join(dir, 'wide-ig.jpg'));
    check('a very wide photo gets a 1.91:1 copy', r2.ok && r2.fixed && /wider than 1.91/.test(r2.was.join(' ')));
    const square = make('square.png', ['-f', 'lavfi', '-i', 'testsrc=size=1080x1080', '-frames:v', '1']);
    const r3 = await fitPhotoForInstagram(square, path.join(dir, 'sq-ig.jpg'));
    check('a square photo is left as it is', r3.ok && !r3.fixed && !fs.existsSync(path.join(dir, 'sq-ig.jpg')));
  }

  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
