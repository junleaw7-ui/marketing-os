// Joins lines the model broke in the middle of a sentence. Some drafts come
// back hard-wrapped at about 75 characters, so on a wide screen every
// sentence stopped halfway across the box. A line is joined to the one
// before it only when that line is long and stops mid-sentence, and the
// new line does not start its own item (a list point, heading, table row,
// quote or "Label: value" line). Short lines, sentence ends, blank lines
// and code blocks are kept as they are, so deliberate breaks in a caption
// stay.

const MIN_WRAPPED = 45; // a hard-wrapped line is nearly full width
const NEW_ITEM = /^\s*([-*•+]\s|\d{1,2}[.)]\s|#|>|\||```|[A-Z][\w &/()'’.-]{0,40}:(\s|$)|\[[A-Z]+[\]:]|(?:Week|Day|Month|Slide|Step|Clip|Shot|Variation|Minggu|Hari|Langkah) \d|[A-Z][^.!?]{0,70}:\s*$)/;
const SENTENCE_END = /([.!?:;)\]"”’]|\p{Extended_Pictographic}|️)$/u;

function unwrapLines(text) {
  const lines = String(text || '').split('\n');
  const out = [];
  let inFence = false;
  for (const raw of lines) {
    const line = raw.replace(/\r$/, '');
    if (/^\s*```/.test(line)) inFence = !inFence;
    const prev = out.length ? out[out.length - 1] : '';
    const prevTrim = prev.trimEnd();
    const join = !inFence
      && line.trim() !== ''
      && prevTrim.trim().length >= MIN_WRAPPED
      && !/^\s*```/.test(prevTrim)
      && !SENTENCE_END.test(prevTrim)
      && !NEW_ITEM.test(line)
      && !/^\s*\|/.test(prevTrim); // never inside a table
    if (!join) { out.push(line); continue; }
    const next = line.trim();
    // "September–" + "November" and "well-" + "known": no space between.
    const glue = /\S[–-]$/.test(prevTrim) ? '' : ' ';
    out[out.length - 1] = prevTrim + glue + next;
  }
  return out.join('\n');
}

module.exports = { unwrapLines };
