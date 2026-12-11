// Make cards: the fixed list of things a skill may ask the system to make
// after its text. The model never makes anything itself. It ends its draft
// with one ```make block of JSON; the server checks every card against this
// catalog, keeps the ones that pass, and drops the rest with a reason. The
// owner then presses a button (Make photo, Make video, ...) and the
// server, never the model, does the work.
//
// The pattern follows json-render (github.com/vercel-labs/json-render) and
// A2UI (github.com/a2ui-project/a2ui), both Apache-2.0: the AI may only use
// parts from a fixed catalog, its output is checked against a schema, and no
// code from the AI ever runs.
//
// Numbers are never written in a card. A chart or table card says WHERE the
// numbers are (an app's table and columns, or an attached file); the server
// reads them there, so a chart can't show a figure nobody measured.

const { PRESETS, MOTIONS, SHOTS, MAX_SPOKEN_WORDS } = require('./media');

const ASPECTS = ['1:1', '4:5', '9:16', '16:9'];
const DATA_APPS = ['google-sheets', 'meta', 'sample-data', 'file'];
const CANVA_FORMATS = ['instagram_post', 'instagram_carousel', 'story', 'presentation', 'document', 'youtube_thumbnail', 'facebook_post', 'shop_product_image'];
const MAX_CARDS = 6;
const MAX_BLOCK_CHARS = 20000;

// Field types. Each returns { value } or { error }.
const str = (max, { required = false } = {}) => ({
  kind: 'string', max, required,
  check(v) {
    if (v === undefined || v === null || v === '') return required ? { error: 'is missing' } : { value: undefined };
    if (typeof v !== 'string') return { error: 'must be text' };
    const t = v.replace(/\s+/g, ' ').trim();
    if (!t) return required ? { error: 'is missing' } : { value: undefined };
    if (t.length > max) return { error: `is longer than ${max} characters` };
    return { value: t };
  },
});
const oneOf = (values, { required = false } = {}) => ({
  kind: 'enum', values, required,
  check(v) {
    if (v === undefined || v === null || v === '') return required ? { error: 'is missing' } : { value: undefined };
    return values.includes(v) ? { value: v } : { error: `must be one of: ${values.join(', ')}` };
  },
});
const bool = () => ({
  kind: 'boolean', required: false,
  check(v) {
    if (v === undefined || v === null) return { value: undefined };
    return typeof v === 'boolean' ? { value: v } : { error: 'must be true or false' };
  },
});
const int = (min, max) => ({
  kind: 'number', min, max, required: false,
  check(v) {
    if (v === undefined || v === null) return { value: undefined };
    return Number.isInteger(v) && v >= min && v <= max ? { value: v } : { error: `must be a whole number from ${min} to ${max}` };
  },
});
const date = ({ required = false } = {}) => ({
  kind: 'date', required,
  check(v) {
    if (v === undefined || v === null || v === '') return required ? { error: 'is missing' } : { value: undefined };
    if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) return { error: 'must be a date like 2026-12-01' };
    return { value: v };
  },
});
// Words said in one 5-second shot: at most `maxWords` words.
const words = (maxWords, max, { required = false } = {}) => ({
  kind: 'words', maxWords, max, required,
  check(v) {
    const r = str(max, { required }).check(v);
    if (r.error || r.value === undefined) return r;
    const n = r.value.split(' ').filter(Boolean).length;
    return n > maxWords ? { error: `has ${n} words; a 5-second shot fits at most ${maxWords}` } : r;
  },
});
const list = (item, { min = 0, max }) => ({
  kind: 'list', item, min, max, required: min > 0,
  check(v, at) {
    if (v === undefined || v === null) return min > 0 ? { error: 'is missing' } : { value: undefined };
    if (!Array.isArray(v)) return { error: 'must be a list' };
    if (v.length < min) return { error: `needs at least ${min}` };
    if (v.length > max) return { error: `has more than ${max}` };
    const out = [];
    for (let i = 0; i < v.length; i += 1) {
      const r = item.check(v[i], `${at}[${i}]`);
      if (r.error) return { error: `${r.at || `item ${i + 1}`} ${r.error}` };
      out.push(r.value);
    }
    return { value: out };
  },
});
const obj = (fields) => ({
  kind: 'object', fields, required: true,
  check(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return { error: 'must be an object' };
    return checkFields(fields, v);
  },
});

function checkFields(fields, input) {
  const out = {};
  for (const [name, type] of Object.entries(fields)) {
    const r = type.check(input[name], name);
    if (r.error) return { error: r.error, at: name };
    if (r.value !== undefined) out[name] = r.value;
  }
  return { value: out };
}

// Where a chart's or table's numbers come from. The server reads them there.
const source = obj({
  app: oneOf(DATA_APPS, { required: true }),
  table: str(120, { required: true }),
  columns: list(str(60, { required: true }), { min: 1, max: 6 }),
});

// The catalog. `skills` = the only skills that may ask for this card;
// `where` = where the result shows (Insights for reading skills, the draft
// or post for everything meant to go out).
const CATALOG = {
  chart: {
    label: 'Chart',
    where: 'insights',
    skills: ['performance-mining', 'audience-analysis'],
    about: 'A chart for the Insights page. Name the measure and where its numbers are; never write the numbers.',
    fields: {
      title: str(80, { required: true }),
      kind: oneOf(['line', 'bar'], { required: true }),
      source,
      x: str(60, { required: true }),
      y: list(str(60, { required: true }), { min: 1, max: 3 }),
    },
  },
  table: {
    label: 'Table',
    where: 'insights',
    skills: ['performance-mining', 'audience-analysis', 'competitor-analysis'],
    about: 'A table for the Insights page, read from an app or attached file. Never write the rows yourself.',
    fields: {
      title: str(80, { required: true }),
      source,
    },
  },
  calendar_rows: {
    label: 'Calendar rows',
    where: 'insights',
    skills: ['content-strategy-and-bets'],
    about: 'Planned posts the owner can add to their content calendar with one click. Only items in this draft.',
    fields: {
      rows: list(obj({
        date: date({ required: true }),
        platform: str(40, { required: true }),
        format: str(40),
        post_idea: str(200, { required: true }),
        notes: str(300),
      }), { min: 1, max: 31 }),
    },
  },
  canva_design: {
    label: 'Canva design',
    retired: true, // not offered since 11 Dec 2026; kept so older drafts still read
    where: 'draft',
    skills: ['carousel-production', 'thumbnail-and-cover-design', 'deck-production', 'lead-magnet-builds'],
    about: 'A new Canva design made when the owner clicks Make in Canva. Page text comes only from this draft.',
    fields: {
      title: str(80, { required: true }),
      format: oneOf(CANVA_FORMATS, { required: true }),
      pages: list(obj({ heading: str(120), text: str(400) }), { min: 1, max: 15 }),
      uses_product_photo: bool(),
    },
  },
  photo: {
    label: 'Photo',
    where: 'draft',
    skills: ['image-generation'],
    about: 'A photo Gemini makes from the owner\'s real product photo when they click Make photo. Only the scene is new; the product is never invented.',
    fields: {
      preset: oneOf(Object.keys(PRESETS), { required: true }),
      scene: str(400),
      aspect: oneOf(ASPECTS, { required: true }),
      count: int(1, 4),
    },
  },
  // A 15-second video in 3 shots of 5 seconds (media.js, shot plans). The
  // owner approves the plan before any clip is paid for; AI shots are made
  // one at a time from a checked photo, owner shots are filmed and uploaded.
  video_plan: {
    label: 'Video plan',
    where: 'draft',
    skills: ['video-production'],
    about: `A 15-second video in exactly 3 shots of 5 seconds, in this order: hook, show, ask. Each shot is made by AI from the owner's checked product photo (maker "ai") or filmed by the owner on their phone (maker "owner"). "words" is said in that shot and shown as its subtitle: at most ${MAX_SPOKEN_WORDS} words. hook_b is a second hook line for a test that changes only the hook.`,
    fields: {
      title: str(80, { required: true }),
      shots: list(obj({
        role: oneOf(Object.keys(SHOTS), { required: true }),
        maker: oneOf(['ai', 'owner'], { required: true }),
        picture: str(200, { required: true }),
        motion: oneOf(Object.keys(MOTIONS)),
        words: words(MAX_SPOKEN_WORDS, 90, { required: true }),
      }), { min: 3, max: 3 }),
      hook_b: words(MAX_SPOKEN_WORDS, 90),
    },
    // The shots are hook, show, ask in that order, and every AI shot says
    // how the camera moves.
    validate(v) {
      const roles = v.shots.map((s) => s.role).join(',');
      if (roles !== 'hook,show,ask') return 'shots must be hook, show, ask in that order';
      const n = v.shots.findIndex((s) => s.maker === 'ai' && !s.motion);
      if (n >= 0) return `shots[${n}] is made by AI but has no motion`;
      return '';
    },
  },
  video: {
    label: 'Video',
    where: 'draft',
    skills: ['video-production'],
    about: 'A short clip Higgsfield makes from a checked photo when the owner clicks Make video (the price is shown first).',
    fields: {
      motion: oneOf(Object.keys(MOTIONS), { required: true }),
      note: str(300),
      aspect: oneOf(ASPECTS),
    },
  },
};

function typesFor(skillName) {
  return Object.keys(CATALOG).filter((t) => !CATALOG[t].retired && CATALOG[t].skills.includes(skillName));
}

// Checks one card. Returns { card } or { error }.
function checkCard(raw, skillName) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { error: 'is not a card' };
  const type = raw.type;
  const def = CATALOG[type];
  if (!def) return { error: `"${String(type).slice(0, 40)}" is not in the catalog` };
  if (!def.skills.includes(skillName)) return { error: `${type} cards are not allowed for ${skillName}` };
  const extra = Object.keys(raw).filter((k) => k !== 'type' && !(k in def.fields));
  if (extra.length) return { error: `${type} card has unknown fields: ${extra.slice(0, 5).join(', ')}` };
  const r = checkFields(def.fields, raw);
  if (r.error) return { error: `${type} card: ${r.at} ${r.error}` };
  const bad = def.validate ? def.validate(r.value) : '';
  if (bad) return { error: `${type} card: ${bad}` };
  return { card: { type, ...r.value } };
}

// Pulls the ```make block(s) out of a skill's output. Returns the text with
// the blocks removed, and the checked cards. Anything that is not valid JSON
// or not in the catalog is dropped with a reason; it never reaches the page.
const BLOCK_RE = /\n?```make[ \t]*\r?\n([\s\S]*?)```[ \t]*/g;

function extractMakeCards(output, skillName) {
  const text = String(output || '');
  const blocks = [];
  const stripped = text.replace(BLOCK_RE, (_, body) => { blocks.push(body); return ''; }).replace(/\n{3,}/g, '\n\n').trimEnd();
  const cards = [];
  const dropped = [];
  for (const body of blocks) {
    if (body.length > MAX_BLOCK_CHARS) { dropped.push({ reason: 'make block is too long' }); continue; }
    let parsed;
    try { parsed = JSON.parse(body); } catch { dropped.push({ reason: 'make block is not valid JSON' }); continue; }
    const items = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.cards) ? parsed.cards : [parsed]);
    for (const raw of items) {
      if (cards.length >= MAX_CARDS) { dropped.push({ type: raw && raw.type, reason: `more than ${MAX_CARDS} cards` }); continue; }
      const r = checkCard(raw, skillName);
      if (r.error) dropped.push({ type: raw && typeof raw.type === 'string' ? raw.type.slice(0, 40) : undefined, reason: r.error });
      else cards.push(r.card);
    }
  }
  return { text: blocks.length ? stripped : text, cards, dropped };
}

// The part of a run's prompt that teaches the model the cards this skill may
// use. Generated from the catalog, so the prompt and the check can't drift.
function describeType(t) {
  if (t.kind === 'string') return `text, up to ${t.max} characters`;
  if (t.kind === 'words') return `text, at most ${t.maxWords} words`;
  if (t.kind === 'enum') return `one of ${t.values.map((v) => `"${v}"`).join(', ')}`;
  if (t.kind === 'boolean') return 'true or false';
  if (t.kind === 'number') return `whole number ${t.min}-${t.max}`;
  if (t.kind === 'date') return 'date "YYYY-MM-DD"';
  if (t.kind === 'list') return `list of ${t.min}-${t.max}: ${describeType(t.item)}`;
  if (t.kind === 'object') return `{ ${Object.entries(t.fields).map(([n, f]) => `${n}${f.required ? '' : '?'}: ${describeType(f)}`).join('; ')} }`;
  return t.kind;
}

function promptBlock(skillName) {
  const types = typesFor(skillName);
  if (!types.length) return '';
  const lines = [
    '--- MAKE CARDS ---',
    'After your draft, you may add ONE fenced block so the owner can have the',
    'system make something from it with one click. Write it as the very last',
    'thing in your reply, after your draft:',
    '```make',
    '{"cards": [ { "type": "...", ... } ]}',
    '```',
    'Rules:',
    '- Only these card types, only these fields; anything else is dropped.',
    '- Every fact in a card must already be in your draft or the brief.',
    '- Never write numbers, figures or data rows in a chart or table card: say',
    '  which app table (or attached file) and which columns hold them. If the',
    '  numbers came only from the brief, leave the chart or table card out.',
    '- Leave the block out when nothing should be made, or when you are asking',
    '  for missing inputs. The owner never sees the block itself.',
    '',
    'Card types for this skill:',
  ];
  for (const t of types) {
    const def = CATALOG[t];
    lines.push(`- "${t}": ${def.about}`);
    for (const [name, f] of Object.entries(def.fields)) lines.push(`    ${name}${f.required ? '' : ' (optional)'}: ${describeType(f)}`);
  }
  lines.push('--- END MAKE CARDS ---');
  return lines.join('\n');
}

// Make cards are stored as one line in the draft's frontmatter.
function encodeCards(cards) {
  return cards && cards.length ? JSON.stringify(cards) : null;
}

function decodeCards(line, skillName) {
  if (!line) return [];
  let parsed;
  try { parsed = JSON.parse(line); } catch { return []; }
  if (!Array.isArray(parsed)) return [];
  // Checked again on the way out: a hand-edited file can't smuggle a card in.
  return parsed.map((c) => checkCard(c, skillName)).filter((r) => r.card).map((r) => r.card);
}

function catalogView() {
  return Object.fromEntries(Object.entries(CATALOG).map(([t, d]) => [t, { label: d.label, where: d.where, skills: d.skills }]));
}

module.exports = { CATALOG, ASPECTS, DATA_APPS, CANVA_FORMATS, typesFor, checkCard, extractMakeCards, promptBlock, encodeCards, decodeCards, catalogView };
