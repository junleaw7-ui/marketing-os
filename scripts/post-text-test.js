// The words that go out with a post never carry the notes for the owner
// (Platform, Language), with or without a "Caption:" section (22 Dec 2026:
// a draft with no Caption section kept "Platform: Instagram, Facebook and
// TikTok" as its first line). Lifts postText (server.js) and postableText
// (public/app.js) out of the source and runs them.
const fs = require('fs');
const path = require('path');

function lift(file, name) {
  const src = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  const start = src.indexOf(`function ${name}(`);
  if (start < 0) throw new Error(`${name} not found in ${file}`);
  const end = src.indexOf('\n}', start);
  return new Function(`${src.slice(start, end + 2)}\nreturn ${name};`)();
}
const postText = lift('server.js', 'postText');
const postableText = (b) => lift('public/app.js', 'postableText')(b).text;

let failed = 0;
const check = (label, ok) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`); if (!ok) failed++; };

const noCaption = 'Platform: Instagram, Facebook and TikTok\nLanguage: English\n\nNew in the shop: our scalp brush.\nWhatsApp us to order.';
const withCaption = 'Platform: Instagram\nLanguage: English\nCaption: New in the shop.\nHashtags: #APHair\nCheck before posting: price';
const late = 'Our scalp brush is here.\n' + 'Soft pins.\n'.repeat(8) + 'Platform: works on any scalp type';

for (const [name, fn] of [['server postText', postText], ['page postableText', postableText]]) {
  const a = fn(noCaption);
  check(`${name}: no Caption, the Platform line is gone`, !/Platform:/i.test(a));
  check(`${name}: no Caption, the Language line is gone`, !/Language:/i.test(a));
  check(`${name}: no Caption, the post's own words stay`, /New in the shop: our scalp brush\.\nWhatsApp us to order\./.test(a));
  const b = fn(withCaption);
  check(`${name}: with Caption, only caption and hashtags`, /^New in the shop\.\s+#APHair$/.test(b));
  check(`${name}: a "Platform:" far down in the words stays`, /Platform: works on any scalp type/.test(fn(late)));
}

console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exitCode = failed ? 1 : 0;
