// Chooses which MEMORY.md entries go into a skill run's prompt.
//
// "tail" mode sends the last N entries (the first design). That always recalls
// recent runs, but anything older than N entries is invisible, however
// relevant. "retrieval" mode keeps a few recent entries for continuity and
// fills the rest of the same budget with the older entries that best match
// this run's skill and brief (BM25 keyword scoring). If too few older entries
// match, the remaining slots go to the next most recent entries, so retrieval
// never shows less recent context than it has room for.

const STOPWORDS = new Set((
  // English
  'the a an and or but if then so of to in on at by for with from into about as is are was were be been being ' +
  'this that these those it its we our us you your they their them he she his her i me my not no yes can will ' +
  'would should could do does did done have has had just also more most very than too all any some each per ' +
  'what which who whom when where why how there here out up down over under again only own same such ' +
  // Bahasa Malaysia
  'dan yang untuk di ke dari ini itu ada akan dengan pada juga atau tidak tak kami kita anda saya mereka ' +
  'dia ialah adalah oleh dalam lagi sudah boleh nak je lah ' +
  // Boilerplate in auto-written memory entries
  'run via dashboard status success failed output memory obsidian vault md brief apps used'
).split(/\s+/));

// Lower-case words of 2+ characters (keeps "bm", "pj", "q1"), "F&B" as one
// word, and a light plural fold so "captions" matches "caption".
function tokenize(text) {
  const words = String(text).toLowerCase().replace(/f\s*&\s*b/g, 'fnb').match(/[\p{L}\p{N}]+/gu) || [];
  return words
    .filter((t) => t.length > 1 && !STOPWORDS.has(t))
    .map((t) => (t.length > 4 && t.endsWith('s') && !t.endsWith('ss') ? t.slice(0, -1) : t));
}

// The text an entry is scored on: everything after its "## date — skill"
// heading. The skill name is left out because every run of a skill shares
// it; matching skills get a separate, smaller bonus instead.
function entryBody(entry) {
  return entry.replace(/^## .*\n?/, '');
}

// The text meaning search reads (memory.mode "hybrid"): the entry body
// without the lines every entry shares ("Run via dashboard. Status: ...",
// the output file and the apps used), which would make all notes look alike.
function meaningText(entry) {
  return entryBody(entry)
    .split('\n')
    .filter((l) => !/^(Run via dashboard\.|Output: |Apps used: )/.test(l.trim()))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Reciprocal Rank Fusion: each list gives an entry 1 / (RRF_K + its place).
// Word scores and meaning scores sit on different scales, so places are
// merged, not scores (Supabase and Neon hybrid search guides; 60 is the
// usual constant).
const RRF_K = 60;
// "layered": places kept for the owner's corrections, then for word matches.
const CORRECTION_PLACES = 4;
const WORD_PLACES = 6;
function fuse(lists) {
  const total = new Map();
  for (const list of lists) list.forEach((r, k) => total.set(r.i, (total.get(r.i) || 0) + 1 / (RRF_K + k + 1)));
  return [...total].map(([i, score]) => ({ i, score })).sort((a, b) => b.score - a.score || b.i - a.i);
}

// Splits MEMORY.md into its header and its "## " entries (kept verbatim).
function parseMemory(fullMemory) {
  const blocks = fullMemory.split(/(?=^## )/m);
  return { header: blocks[0].trimEnd(), entries: blocks.slice(1) };
}

function entrySkill(entry) {
  const m = entry.match(/^## .*? — ([a-z0-9-]+)/);
  return m ? m[1] : '';
}

// BM25 score of each entry against the query tokens.
function bm25Scores(entries, queryTokens, k1 = 1.2, b = 0.75) {
  const docs = entries.map(tokenize);
  const avgLen = docs.reduce((s, d) => s + d.length, 0) / (docs.length || 1) || 1;
  const df = new Map();
  for (const d of docs) for (const t of new Set(d)) df.set(t, (df.get(t) || 0) + 1);
  const terms = [...new Set(queryTokens)];
  return docs.map((d) => {
    const tf = new Map();
    for (const t of d) tf.set(t, (tf.get(t) || 0) + 1);
    let score = 0;
    for (const t of terms) {
      const f = tf.get(t);
      if (!f) continue;
      const n = df.get(t);
      const idf = Math.log(1 + (docs.length - n + 0.5) / (n + 0.5));
      score += idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * d.length / avgLen));
    }
    return score;
  });
}

// Returns { text, label, selected } where selected lists the chosen entry
// indexes (oldest first) and why each was chosen, for logs and tests.
// options.mode: "tail" (last entries only, the first design), "retrieval"
// (recent + word matching), "hybrid" (recent + words and meaning merged) or
// "layered" (21 Dec 2026): the owner's corrections first, then the best word
// matches, then meaning for the places left (see below).
// options.meaning: for "hybrid" and "layered", one meaning score per entry
// (meaning.js, same order as parseMemory's entries); without it "hybrid"
// works as "retrieval" and "layered" as corrections first, then words.
function selectMemory(fullMemory, { skillName = '', brief = '' } = {}, options = {}) {
  const mode = options.mode || 'retrieval';
  const budget = options.budget || 15;
  const recentCount = Math.min(options.recent ?? 5, budget);
  const { header, entries } = parseMemory(fullMemory);
  const total = entries.length;

  const chosen = new Map(); // index -> reason
  let usedMeaning = false;
  if (mode === 'tail' || total <= budget) {
    for (let i = Math.max(0, total - budget); i < total; i++) chosen.set(i, 'recent');
  } else {
    for (let i = total - recentCount; i < total; i++) chosen.set(i, 'recent');
    const older = entries.slice(0, total - recentCount);
    const scores = bm25Scores(older.map(entryBody), tokenize(brief));
    // A small bonus for earlier runs of the same skill, only when the text
    // also matches, so a skill name alone never outranks a real match.
    const byWords = older
      .map((entry, i) => ({ i, score: scores[i] > 0 && entrySkill(entry) === skillName ? scores[i] * 1.25 : scores[i] }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score || b.i - a.i);
    // Hybrid: the closest older entries in meaning, as many as there are
    // places left, merged with the word list by their places in each.
    const meaning = (mode === 'hybrid' || mode === 'layered') && Array.isArray(options.meaning) && options.meaning.length === total ? options.meaning : null;
    const allByMeaning = meaning
      ? older.map((entry, i) => ({ i, score: meaning[i] }))
        .filter((r) => Number.isFinite(r.score))
        .sort((a, b) => b.score - a.score || b.i - a.i)
      : [];
    let ranked;
    if (mode === 'layered') {
      // Layered (21 Dec 2026). Meaning search scores a new brief closest to
      // old briefs of the same shape ("WhatsApp broadcast to ... clients"),
      // not to the owner's standing rule it needs ("open with Hi semua"),
      // and merging both lists favoured notes both found. So: the owner's
      // corrections (few, and rules for every later draft) compete only with
      // each other for up to CORRECTION_PLACES, ranked by words and meaning;
      // then the best WORD_PLACES word matches, which are rarely wrong; then
      // meaning for the places left, which finds reworded notes.
      const isCorrection = (i) => /^## .*\(correction\)/.test(older[i]);
      // Without meaning (model not ready), places a word match leaves go to
      // the newest corrections, so they still get in.
      const newest = older.map((e, i) => i).filter(isCorrection).reverse().map((i) => ({ i }));
      const corrections = [...fuse([byWords.filter((r) => isCorrection(r.i)), allByMeaning.filter((r) => isCorrection(r.i))]), ...newest]
        .filter((r, k, a) => a.findIndex((x) => x.i === r.i) === k)
        .slice(0, CORRECTION_PLACES);
      ranked = [...corrections, ...byWords.slice(0, WORD_PLACES), ...allByMeaning, ...byWords.slice(WORD_PLACES)];
    } else {
      ranked = meaning ? fuse([byWords, allByMeaning.slice(0, budget - recentCount)]) : byWords;
    }
    usedMeaning = Boolean(meaning);
    // Skip entries whose text repeats one already chosen (the same brief run
    // twice adds nothing), so repeats don't crowd out other matches.
    const seen = new Set([...chosen.keys()].map((i) => entryBody(entries[i]).trim()));
    for (const r of ranked) {
      if (chosen.size >= budget) break;
      const body = entryBody(older[r.i]).trim();
      if (seen.has(body)) continue;
      seen.add(body);
      chosen.set(r.i, 'relevant');
    }
    for (let i = total - recentCount - 1; i >= 0 && chosen.size < budget; i--) {
      if (!chosen.has(i)) chosen.set(i, 'recent');
    }
  }

  const selected = [...chosen.keys()].sort((a, b) => a - b).map((i) => ({ index: i, reason: chosen.get(i) }));
  const relevantCount = selected.filter((s) => s.reason === 'relevant').length;
  const label = mode === 'tail' || relevantCount === 0
    ? `MEMORY.md, last ${selected.length} of ${total} entries`
    : `MEMORY.md, ${selected.length - relevantCount} most recent plus ${relevantCount} older entries relevant to this brief${usedMeaning ? ' (by words and meaning)' : ''}, of ${total} entries; oldest first`;
  const body = selected.map((s) => (s.reason === 'relevant'
    ? entries[s.index].replace(/^(## .*)$/m, '$1 [older, relevant]')
    : entries[s.index]));
  return { text: [header, ...body].join('\n').trimEnd(), label, selected, total, usedMeaning };
}

// One line from the brief, for the memory entry, so later runs can find it.
function briefExcerpt(brief, max = 240) {
  const oneLine = String(brief || '').replace(/\s+/g, ' ').trim();
  return oneLine.length > max ? `${oneLine.slice(0, max - 1)}…` : oneLine;
}

// Memory holds past briefs, and their offers can be over or not meant for
// this draft (the draft test, 18 Dec 2026: an old RM99 offer reached 6 drafts whose
// brief never named it). Added to every draft's prompt rules in server.js.
const PAST_OFFER_RULE = [
  'Past briefs in SESSION MEMORY are background only: never put a price,',
  'discount, offer, promo code, deadline or date from them into this draft',
  'unless this brief names it. If this draft needs one the brief does not',
  'give, write [NEED: ...] instead.',
].join('\n');

module.exports = { selectMemory, briefExcerpt, tokenize, parseMemory, meaningText, fuse, RRF_K, CORRECTION_PLACES, WORD_PLACES, PAST_OFFER_RULE };
