// Pulls stills at given seconds from the render into out/check, and reports loudness.
const { execFileSync } = require('child_process');
const fs = require('fs');
const bin = require('C:/Users/USER/OneDrive/Documents/VS Code Claude Test/Marketing OS/node_modules/ffmpeg-static');
const file = 'C:/Users/USER/marketing-os-video/out/marketing-os-guide.mp4';
fs.mkdirSync('C:/Users/USER/marketing-os-video/out/check', { recursive: true });
for (const s of process.argv.slice(2)) {
  execFileSync(bin, ['-y', '-loglevel', 'error', '-ss', s, '-i', file, '-frames:v', '1', '-vf', 'scale=1280:-1', `C:/Users/USER/marketing-os-video/out/check/t${s}.jpg`]);
}
const info = require('child_process').spawnSync(bin, ['-i', file, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
console.log((info.match(/Duration: [^,]+/) || [''])[0], (info.match(/mean_volume: .*/) || [''])[0], (info.match(/max_volume: .*/) || [''])[0]);
