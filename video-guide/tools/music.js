// A quiet chord bed made from plain tones (no one else's music), 175 s.
const { execFileSync } = require('child_process');
const bin = require('C:/Users/USER/OneDrive/Documents/VS Code Claude Test/Marketing OS/node_modules/ffmpeg-static');
const chords = [[261.63, 329.63, 392, 493.88], [220, 261.63, 329.63, 392], [174.61, 220, 261.63, 329.63], [196, 246.94, 293.66, 392]];
const ch = (f) => `(${f.map((x) => `sin(2*PI*${x}*t)+0.3*sin(2*PI*${x * 2}*t)`).join('+')})`;
// pick chord by 8-second bar, with a soft swell inside each bar
let expr = ch(chords[3]);
for (let i = 2; i >= 0; i--) expr = `if(lt(mod(t,32),${(i + 1) * 8}),${ch(chords[i])},${expr})`;
expr = `0.05*(0.55+0.45*sin(PI*mod(t,8)/8))*${expr}`;
execFileSync(bin, ['-y', '-f', 'lavfi', '-i', `aevalsrc='${expr}':s=44100:d=175`, '-af', 'lowpass=f=1800,aecho=0.7:0.6:300|600:0.3|0.2,afade=t=in:d=3,afade=t=out:st=168:d=7', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '160k', 'public/music.mp3'], { stdio: 'inherit' });
