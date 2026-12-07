// What the business library is missing, most asked first.
//
// Counted from this business's own drafts: every [NEED: ...] a draft had to
// leave blank, and every "Save to library:" line a customer reply added
// (reply-and-route). Like Chatwoot Captain's FAQ suggestions
// (github.com/chatwoot/chatwoot): similar questions are grouped, counted,
// listed most asked first, and the owner answers or dismisses each one.
// The server counts; no AI is used here.
const fs = require('fs');
const path = require('path');

const FILE_RE = /^(?:([a-z0-9-]+)__)?([a-z0-9-]+)-(\d+)\.md$/;
const STOP = new Set('a an the and or of for to in on at by with from our your their its is are be this that these those what which who how any all each per e g eg etc details detail info information contact number please e.g. we us it'.split(' '));

const words = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9À-￿\s]/g, ' ').split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
function similar(a, b) {
  const A = new Set(words(a));
  const B = new Set(words(b));
  if (!A.size || !B.size) return false;
  let both = 0;
  for (const w of A) if (B.has(w)) both += 1;
  return both / Math.min(A.size, B.size) >= 0.6;
}
const keyOf = (s) => words(s).sort().join(' ');

// The [NEED: ...] gaps and "Save to library:" lines in one draft.
function gapsInDraft(text) {
  const out = [];
  for (const m of String(text || '').matchAll(/\[NEED:\s*([^\]]{1,200})\]/gi)) out.push({ text: m[1].trim(), from: 'draft' });
  const save = (String(text || '').match(/^Save to library:\s*(.+)$/im) || [])[1];
  if (save && !/^none\b/i.test(save.trim())) out.push({ text: save.trim().replace(/\.$/, ''), from: 'reply' });
  return out;
}

// Already in the library? A gap that shares most words with an item is
// treated as answered.
function inLibrary(gap, lib) {
  const items = [
    ...lib.contacts.map((c) => `${c.label} ${c.value}`),
    ...lib.answers.map((a) => a.question || a.answer),
    ...lib.products.map((p) => `${p.name} ${p.price ? 'price' : ''}`),
    ...lib.facts.map((f) => f.text),
  ];
  return items.some((it) => similar(gap, it));
}

function libraryGaps({ outputDir, business, lib, now = Date.now(), days = 90, limit = 12 }) {
  let files = [];
  try { files = fs.readdirSync(outputDir); } catch (e) { return []; }
  const since = now - days * 864e5;
  const dismissed = new Set((lib.dismissed || []).map(keyOf));
  const groups = [];
  for (const f of files) {
    const m = f.match(FILE_RE);
    if (!m || (m[1] || '') !== (business || '')) continue;
    const at = Number(m[3]);
    if (at < since) continue;
    let text = '';
    try { text = fs.readFileSync(path.join(outputDir, f), 'utf8'); } catch (e) { continue; }
    for (const gap of gapsInDraft(text)) {
      if (!words(gap.text).length || inLibrary(gap.text, lib) || dismissed.has(keyOf(gap.text))) continue;
      const g = groups.find((x) => similar(x.text, gap.text));
      if (g) {
        g.count += 1;
        g.last = Math.max(g.last, at);
        if (gap.from === 'reply') g.fromReplies += 1;
        if (gap.text.length < g.text.length) g.text = gap.text;
      } else groups.push({ text: gap.text, count: 1, last: at, fromReplies: gap.from === 'reply' ? 1 : 0 });
    }
  }
  return groups
    .sort((a, b) => b.count - a.count || b.last - a.last)
    .slice(0, limit)
    .map((g) => ({ ...g, section: /whatsapp|phone|number|e-?mail|link|url|website|contact|address/i.test(g.text) ? 'contacts' : 'answers' }));
}

module.exports = { libraryGaps, gapsInDraft, similar };
