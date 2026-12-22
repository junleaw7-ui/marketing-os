// Memory retrieval test (offline, no model calls).
//
// Builds synthetic MEMORY.md logs of different sizes, plants one known fact
// at a chosen depth (entries from the end), then asks: for a later run whose
// brief needs that fact, does the entry reach the prompt? Compares "tail"
// (last 15 entries, the first design) with "retrieval" (memory.js).
//
// All entries here are synthetic test fixtures, not real business history.
//
// Usage: node scripts/memory-retrieval-test.js [--json out.json] [--hybrid]
//
// --hybrid adds "hybrid" (words and meaning, memory.mode since 20 Dec 2026)
// with the real local meaning model (meaning.js). It downloads the model once
// (about 120 MB), so it is not part of npm test, which stays offline.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { selectMemory, parseMemory, meaningText } = require('../memory');
const HYBRID = process.argv.includes('--hybrid') || process.argv.includes('--layered');
// --layered adds "layered" (21 Dec 2026: corrections, then words, then meaning).
const LAYERED = process.argv.includes('--layered');
const MODES = [...(HYBRID || LAYERED ? ['tail', 'retrieval', 'hybrid'] : ['tail', 'retrieval']), ...(LAYERED ? ['layered'] : [])];

const SIZES = [15, 50, 150];
const DEPTHS = [3, 10, 20, 40, 80, 140];
const OPTIONS = { budget: 15, recent: 5 };

// Ordinary runs that fill the log. Several share words with the facts below
// (Raya, LinkedIn, WhatsApp, newsletter, Meta ads), so retrieval has to rank,
// not just match.
const FILLER = [
  ['caption-writing', 'Instagram caption for a Hari Raya greeting post, warm and short'],
  ['caption-writing', 'Instagram caption showing behind the scenes at the PJ office'],
  ['hook-writing', 'Hooks for a Reel about three mistakes SMEs make with Google reviews'],
  ['carousel-production', 'Carousel explaining what CTR means for cafe owners'],
  ['newsletter-and-broadcast', 'WhatsApp broadcast reminding past clients about Chinese New Year opening hours'],
  ['newsletter-and-broadcast', 'Monthly email newsletter recap of October tips'],
  ['ad-creative', 'Meta ads for the free 30-minute marketing audit, three variations'],
  ['ad-creative', 'TikTok ad script for retail SMEs about short videos'],
  ['competitor-analysis', 'Compare how three PJ agencies present their packages on Instagram'],
  ['performance-mining', 'What did our September Instagram posts tell us about saves and shares'],
  ['audience-analysis', 'Common questions education centre owners ask about Facebook ads'],
  ['content-strategy-and-bets', 'Content bets for December with year-end sale angles'],
  ['cross-platform-adaptation', 'Turn the blog on Google Business Profile into a LinkedIn post'],
  ['lead-magnet-builds', 'Checklist lead magnet: 10 things to fix on a retail website'],
  ['deck-production', 'Pitch deck outline for a wellness studio prospect'],
  ['final-publish-approval', 'Check the Merdeka post for claims before publishing'],
  ['trend-monitoring', 'Trends in Malaysian F&B TikTok this month'],
  ['clip-extraction', 'Pick clips from the Facebook Live on local SEO'],
  ['thumbnail-and-cover-design', 'Reels cover ideas for the SEO tips series'],
  ['sponsor-relationships', 'Cross-promo idea with a PJ coworking space'],
  ['social-post-generator', 'LinkedIn post about why consistency beats viral posts'],
  ['social-post-generator', 'Facebook post celebrating Deepavali with clients'],
  ['image-generation', 'Image prompt for a flat-lay of a cafe menu shoot'],
  ['publishing', 'Weekly posting checklist for next week'],
];

// Facts a later run should remember. "easy" probes share key words with the
// fact; "hard" probes paraphrase it, which keyword retrieval can miss.
const FACTS = [
  {
    id: 'whatsapp-opening',
    difficulty: 'easy',
    entry: ['newsletter-and-broadcast (correction)', 'Founder asked for: no formal openings like "Dear valued customers" in WhatsApp broadcasts; start with "Hi semua".'],
    probe: ['newsletter-and-broadcast', 'WhatsApp broadcast to past clients about our December workshop'],
  },
  {
    id: 'seo-price-linkedin',
    difficulty: 'easy',
    entry: ['social-post-generator (correction)', 'Founder asked for: never state the SEO audit price on LinkedIn; pricing is only shared on the discovery call.'],
    probe: ['social-post-generator', 'LinkedIn post promoting the SEO audit service'],
  },
  {
    id: 'raya-code',
    difficulty: 'easy',
    entry: ['caption-writing', 'Brief: Hari Raya promo caption, discount code RAYA20 valid until 30 March only'],
    probe: ['caption-writing', 'Reminder caption for the Hari Raya discount code before it ends'],
  },
  {
    id: 'bm-mix-fnb',
    difficulty: 'easy',
    entry: ['caption-writing (correction)', 'Founder asked for: captions aimed at F&B owners should mix BM and English, not English only.'],
    probe: ['caption-writing', 'Instagram caption for F&B owners about better menu photos'],
  },
  {
    id: 'meta-budget',
    difficulty: 'medium',
    entry: ['ad-creative', 'Brief: Q1 ad budget capped at RM1,500 a month on Meta; split between lead ads and retargeting'],
    probe: ['ad-creative', 'Plan Meta lead ads for January'],
  },
  {
    id: 'newsletter-day',
    difficulty: 'medium',
    entry: ['newsletter-and-broadcast', 'Brief: email newsletter goes out on the first Tuesday of each month at 9am'],
    probe: ['content-strategy-and-bets', 'Plan next quarter including the monthly newsletter dates'],
  },
  {
    id: 'banned-words',
    difficulty: 'hard',
    entry: ['social-post-generator (correction)', 'Founder asked for: stop using "synergy" and "leverage" — sounds corporate.'],
    probe: ['social-post-generator', 'Thought-leadership post about working with other agencies'],
  },
  {
    id: 'workshop-venue',
    difficulty: 'hard',
    entry: ['newsletter-and-broadcast', 'Brief: workshop moved to the Level 3 meeting room at our office'],
    probe: ['newsletter-and-broadcast', 'Event reminder for the social media masterclass next week'],
  },
];

function entryText(i, skill, body) {
  const day = String(1 + (i % 28)).padStart(2, '0');
  const month = String(1 + Math.floor(i / 28) % 12).padStart(2, '0');
  const brief = body.startsWith('Brief:') || body.startsWith('Founder') ? body : `Brief: ${body}`;
  return `## 2026-${month}-${day} 10:00 — ${skill}\nRun via dashboard. Status: success.\n${brief}\n`;
}

// Deterministic filler order, so results are repeatable.
function buildLog(size, fact, depth) {
  const factIndex = size - depth;
  const entries = [];
  for (let i = 0; i < size; i++) {
    if (i === factIndex) entries.push(entryText(i, fact.entry[0], fact.entry[1]));
    else {
      const [skill, brief] = FILLER[(i * 7 + 3) % FILLER.length];
      entries.push(entryText(i, skill, brief));
    }
  }
  return { text: `# Test — Memory Log\n\n${entries.join('\n')}`, factIndex };
}

(async () => {
let meaningOf = async () => null;
let tmp = '';
if (HYBRID) {
  const { createMeaning } = require('../meaning');
  const LOCAL_INDEX = require('../local-index');
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mos-studyc-'));
  const db = LOCAL_INDEX.openIndex(tmp);
  const m = createMeaning();
  meaningOf = (text, brief) => m.scores({ db, texts: parseMemory(text).entries.map(meaningText), query: brief, waitMs: 600000 });
}
const rows = [];
for (const size of SIZES) {
  for (const depth of DEPTHS.filter((d) => d <= size)) {
    for (const fact of FACTS) {
      const { text, factIndex } = buildLog(size, fact, depth);
      const query = { skillName: fact.probe[0], brief: fact.probe[1] };
      for (const mode of MODES) {
        const meaning = mode === 'hybrid' || mode === 'layered' ? await meaningOf(text, query.brief) : undefined;
        if ((mode === 'hybrid' || mode === 'layered') && !meaning) throw new Error('The meaning model did not load: hybrid can\'t be measured.');
        const result = selectMemory(text, query, { ...OPTIONS, mode, meaning });
        const hit = result.selected.some((s) => s.index === factIndex);
        rows.push({ size, depth, fact: fact.id, difficulty: fact.difficulty, mode, hit });
      }
    }
  }
}

function rate(filter) {
  const r = rows.filter(filter);
  const hits = r.filter((x) => x.hit).length;
  return `${String(Math.round((hits / r.length) * 100)).padStart(3)}% (${hits}/${r.length})`;
}

console.log('Recall: share of probes where the planted fact reached the prompt (budget 15 entries)\n');
console.log('Log size  Mode        All            Easy           Medium         Hard');
for (const size of SIZES) {
  for (const mode of MODES) {
    const base = (x) => x.size === size && x.mode === mode;
    console.log(`${String(size).padEnd(9)} ${mode.padEnd(11)} ${rate(base).padEnd(14)} ${rate((x) => base(x) && x.difficulty === 'easy').padEnd(14)} ${rate((x) => base(x) && x.difficulty === 'medium').padEnd(14)} ${rate((x) => base(x) && x.difficulty === 'hard')}`);
  }
}

console.log('\nBy depth (entries from the end), all log sizes');
console.log(`Depth  ${MODES.map((m) => m.padEnd(15)).join('')}`);
for (const depth of DEPTHS) {
  console.log(`${String(depth).padEnd(6)} ${MODES.map((mode) => rate((x) => x.depth === depth && x.mode === mode).padEnd(15)).join('')}`);
}

for (const mode of MODES.filter((m) => m !== 'tail')) {
  const misses = rows.filter((x) => x.mode === mode && !x.hit);
  if (!misses.length) continue;
  console.log(`\n${mode} misses:`);
  for (const m of misses) console.log(`  ${m.fact} (${m.difficulty}) size ${m.size} depth ${m.depth}`);
}

const jsonAt = process.argv.indexOf('--json');
if (jsonAt > -1 && process.argv[jsonAt + 1]) {
  fs.writeFileSync(process.argv[jsonAt + 1], JSON.stringify(rows, null, 2));
  console.log(`\nWrote ${rows.length} rows to ${process.argv[jsonAt + 1]}`);
}
if (tmp) { require('../local-index').closeAll(); fs.rmSync(tmp, { recursive: true, force: true }); }
})().catch((err) => { console.error(err.message || err); process.exitCode = 1; });

// Old offers in memory stay out of new drafts unless the brief names them
// (the draft test ratings, 18 Dec 2026).
{
  const assert = require('assert');
  const path = require('path');
  const { PAST_OFFER_RULE } = require('../memory');
  for (const word of ['price', 'discount', 'offer', 'promo code', 'unless this brief names it', '[NEED: ...]']) {
    assert.ok(PAST_OFFER_RULE.includes(word), `past-offer rule mentions ${word}`);
  }
  const server = require('./server-source').serverSource();
  assert.ok(/beyond what the brief says\.`,\s*PAST_OFFER_RULE,/.test(server), 'every draft prompt carries the past-offer rule');
  console.log('\nok   past offers in memory stay out unless the brief names them');
}
