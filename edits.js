// How much the owner changed a draft before marking it ready: the number of
// words added, removed or replaced (word-level edit distance). Used as the
// "edits per draft" measure: fewer edits means the draft was closer to what
// the owner would post. No model is involved.

const MAX_WORDS = 4000; // longer drafts are cut here so the count stays fast

function words(text) {
  return String(text || '').replace(/\r\n/g, '\n').trim().split(/\s+/).filter(Boolean).slice(0, MAX_WORDS);
}

// Levenshtein distance over words, two rows at a time.
function wordEdits(before, after) {
  const a = words(before);
  const b = words(after);
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

// Share of the first draft's words that changed, as a whole percent
// (capped at 100: a full rewrite).
function editShare(editWords, draftWords) {
  if (!draftWords) return null;
  return Math.min(100, Math.round((editWords / draftWords) * 100));
}

module.exports = { words, wordEdits, editShare };
