// A post's title, by fixed rules (22 Dec 2026, the owner's choice: a title
// made from a competitor point once read "a competitor Hub Sdn Bhd is listed
// ... with phone number 03-...", and every picture made for the post copied
// it). A title never carries a phone number, an email, a link or a
// competitor's name. When what is left does not read like a post topic (it
// still talks about the competitor, or starts mid-sentence), `weak` is true
// and the title is taken from the caption's opening line once it is written
// (fromDraft).

const PHONE = /(?:\+?60[ -]?|\b0)\d{1,2}[- ]?\d{3,4}[- ]?\d{3,4}\b/g;
const EMAIL = /\b[\w.+-]+@[\w-]+\.[\w.]+\b/g;
const LINK = /\b(?:https?:\/\/|www\.)\S+/gi;
// A company name: up to four capitalised words before a company ending.
const COMPANY = /(?:\b[A-Z0-9][\w&'.-]*\s+){1,4}(?:Sdn\.?\s*Bhd\.?|Bhd\.?|Berhad|PLT|Enterprise|Trading|Co\.|Ltd\.?)/g;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function cleanTopic(text, competitors = []) {
  let t = String(text || '').replace(/\s+/g, ' ').trim();
  t = t.replace(LINK, ' ').replace(EMAIL, ' ').replace(PHONE, ' ');
  for (const name of competitors.filter((n) => n && n.length > 2)) {
    // "Headgame Barbergear (hairdressing.com.my)": its name and the part in brackets.
    for (const part of [name, name.replace(/\s*\(.*\)\s*$/, ''), (name.match(/\(([^)]+)\)/) || [])[1]].filter((p) => p && p.length > 2)) {
      t = t.replace(new RegExp(`(^|[^\\p{L}\\p{N}])${esc(part)}('s)?(?=$|[^\\p{L}\\p{N}])`, 'giu'), '$1');
    }
  }
  t = t.replace(COMPANY, ' ')
    .replace(/,?\s*(?:with|at|on|call|whatsapp)?\s*(?:a |the |their )?(?:phone|contact|tel\.?|whatsapp|hp)\s*(?:number|no\.?)?\s*(?=[,.;]|$)/gi, '')
    .replace(/\s+/g, ' ').replace(/\s+([,.;:!?])/g, '$1').replace(/^[\s,.;:–-]+|[\s,;:–-]+$/g, '').trim();
  const aboutThem = /\b(?:a |the |one |our )?competitors?('s|s')?\b|\btheir\b|\bpesaing\b|对手/i.test(t);
  const midSentence = /^(?:is|are|was|were|has|have|had|does|do|did|posts?|posted|sells?|runs?|uses?|listed|offers?)\b/i.test(t);
  let topic = t.replace(/^(?:a |the |one )?competitors?('s|s')?\s*/i, '')
    .replace(/^(?:is|are|was|were|has|have|had|does|do|did)\s+(?:listed\s+as\s+)?/i, '').trim();
  if (topic.length > 90) topic = `${topic.slice(0, 90).replace(/\s+\S*$/, '')}…`;
  topic = topic.charAt(0).toUpperCase() + topic.slice(1);
  return { topic, weak: aboutThem || midSentence || topic.length < 4 };
}

// The caption's opening line as a title: the hook a person reads first,
// without emoji, hashtags, a phone number or a link.
function fromDraft(content, competitors = []) {
  const body = String(content || '').replace(/^---[\s\S]*?\n---\s*/, '');
  const cap = body.match(/^\s*(?:Caption|Post|Hook)\s*:\s*(.+)$/im);
  const first = cap ? cap[1] : body.split('\n').map((l) => l.trim()).find((l) => l && !/^[A-Za-z ]{2,20}:\s/.test(l));
  if (!first) return '';
  const line = first.replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '').replace(/#[\p{L}\p{N}_]+/gu, '').trim();
  const { topic, weak } = cleanTopic(line.replace(/[!?.…]+$/, ''), competitors);
  return weak ? '' : topic;
}

module.exports = { cleanTopic, fromDraft };
