// Brand check before anything goes out (pendpost's brand_lint idea): simple,
// predictable checks on the exact text, no model. It points, the owner decides.
//
// Two kinds of rule. Some words are always worth a look (a gap, "guaranteed",
// "hurry", a cure). Others are compared with what the owner has given: the
// brief, BRAND.md and the Shop and facts. A phone number, discount, opening
// hour, count or price that is in none of them gets a warning; one the owner
// typed in the brief does not (17 Dec 2026, after the page test: the old check
// warned about every price from a brief, and had no rule for the rest).
// It cannot tell that a benefit in plain words ("smooth all day") was never
// stated; the owner's own reading is still needed.
const fs = require('fs');

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const PHONE = /(?<![\d.,/-])(?:\+?60[ -]?|0)\d[\d -]{6,12}\d(?!\d)/g;
const DISCOUNT = /\b\d{1,2}\s?%\s?(?:off|less|discount|diskaun|cheaper)|\b(?:save|jimat|diskaun|discount of)\s+(?:up to\s+)?\d{1,2}\s?%|\bhalf[- ]price\b|\b(?:buy|beli)\s+(?:\d|one|two|satu|dua)[, ]+(?:get\s+)?(?:\d|one|two|satu|dua)?\s*(?:free|percuma)(?:\s+(?:\d|one|satu))?|买一送一|半价|[\d.]+折/gi;
const MEDICAL = /\b(?:cur(?:e|es|ed|ing)|heal(?:s|ed|ing)?|re-?grow(?:s|th)?|grow(?:s)? back|eczema|psoriasis|infections?|menyembuhkan|sembuh(?:kan)?|doctors? (?:recommend|approved?)|clinically (?:proven|tested))\b|\b(?:stops?|ends?|prevents?|reverses?) (?:your )?(?:hair (?:loss|fall)|dandruff|balding)\b|\btreats (?!you)\w+|治愈|根治|治疗|医生推荐/gi;
const COUNT = /\b(\d{1,3}(?:,\d{3})+|\d{2,})\+?\s+(?:happy\s+|loyal\s+)?(?:customers?|clients?|salons?|people|women|men|reviews?|orders|followers|pelanggan|salun)\b|\b(\d+)\s+(?:out of|in|daripada)\s+(\d+)\s+(?:customers?|clients?|people|women|men|salons?|users?|pelanggan)\b|\b(\d{1,3})\s?% of (?:customers?|clients?|people|women|men|users?)/gi;
const CONTENTS = /\b(organic|halal|vegan|keratin|collagen|argan|vitamin [a-e]\d?|biotin|paraben[- ]free|sul(?:ph|f)ate[- ]free|chemical[- ]free|all[- ]natural)\b/gi;
const REVIEW = /^(?!\s*\d+[.)]).*["“][^"”\n]{8,200}["”]\s*[-–—~]\s*[A-Z][a-z]+/m;
const HOUR = /\b(\d{1,2})(?:[:.](\d{2}))?\s?(am|pm|pagi|petang|malam)\b/gi;

const digits = (s) => String(s).replace(/\D/g, '').replace(/^60/, '0');
const squash = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ');
const hourKey = (m) => `${Number(m[1])}:${m[2] || '00'}${/am|pagi/i.test(m[3]) ? 'am' : 'pm'}`;
const amount = (p) => Number(String(p).replace(/[^\d.]/g, ''));

// library: createLibrary(). brandPathOf(business) → BRAND.md. competitorsOf(business) → names.
function createBrandCheck({ library, brandPathOf, competitorsOf = () => [], now = () => new Date() }) {
  return function brandCheck(action) {
    const text = String(action.preview || '');
    const business = action.business || '';
    const warnings = [];
    let brand = '';
    try { brand = fs.readFileSync(brandPathOf(business), 'utf8'); } catch (err) { /* no brand profile */ }
    let lib = {};
    try { lib = library.get(business); } catch (err) { /* unknown business */ }
    const brief = String(action.brief || '');
    const given = [brief, brand, ...['facts', 'products', 'contacts', 'answers'].flatMap((k) => (lib[k] || []).flatMap((x) => Object.entries(x).filter(([f]) => !['link', 'image', 'source'].includes(f)).map(([, v]) => v)))].join('\n');
    const known = squash(given);
    const missing = (list) => [...new Set(list.map((x) => x.trim()))].filter((x) => !known.includes(squash(x)));

    if (/\[(NEED|your name|name|insert|tbc|todo)[^\]]*\]/i.test(text) || /\bTODO\b/.test(text)) warnings.push('Has an unfilled placeholder such as [NEED: ...] or [your name].');
    // "best" as advice ("the best size for you", "best regards") is not a claim (19 Dec 2026, the language test).
    const claim = text.match(/\b(best(?!\s+(?:size|way|time|regards|wishes|one for you|for you))|no\.?\s?1|#1|most popular|guaranteed?|cheapest|number one)\b/i);
    if (claim) warnings.push(`Makes a claim that may be hard to prove: "${claim[0]}".`);
    const pressure = text.match(/(limited slots|sells? out|hurry|last chance|act now|don't miss)/i);
    if (pressure) warnings.push(`Uses pressure wording: "${pressure[0]}". Check it fits your brand.`);
    if (/send_.*(message|template|campaign)|broadcast/i.test(`${action.action || ''} ${action.summary || ''}`) && !/(STOP|unsubscribe|keluar|opt[- ]?out)/i.test(text)) warnings.push('No way to opt out (e.g. "Reply STOP").');
    // A link from the business's own Shop, facts or brand profile is known; any other is worth one look (19 Dec 2026, the language test).
    const ownLinks = new Set([brand, brief, ...['facts', 'products', 'contacts', 'answers'].flatMap((k) => (lib[k] || []).flatMap((x) => [x.link, x.value, x.text, x.answer]))]
      .flatMap((v) => String(v || '').match(/https?:\/\/[^\s)"'<>]+/gi) || []).map((u) => u.replace(/[.,;:!?]+$/, '').replace(/\/$/, '').toLowerCase()));
    const newLink = (text.match(/https?:\/\/[^\s)"'<>]+/gi) || []).map((u) => u.replace(/[.,;:!?]+$/, '').replace(/\/$/, '')).find((u) => !ownLinks.has(u.toLowerCase()));
    if (newLink) warnings.push(`Contains a link that is not in your Shop or brand profile (${newLink.slice(0, 80)}): open it once to check it works.`);

    const medical = [...text.matchAll(MEDICAL)][0];
    if (medical) warnings.push(`Sounds like a medical claim: "${medical[0]}". Say what the product is for, not what it cures.`);
    const rival = competitorsOf(business).find((n) => n && n.length > 2 && new RegExp(`(^|[^\\p{L}\\p{N}])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}\\p{N}])`, 'iu').test(text));
    if (rival) warnings.push(`Names a competitor: "${rival}". Leave them out.`);
    if (REVIEW.test(text) && missing([text.match(REVIEW)[0]]).length) warnings.push('Has a customer\'s words in it. Check they really said this and said yes to it being used.');

    const offers = missing([...text.matchAll(DISCOUNT)].map((m) => m[0])).filter((o) => { const n = o.match(/\d+/); return !(n && new RegExp(`\\b${n[0]}\\s?%`).test(given)); });
    if (offers.length) warnings.push(`Offers "${offers[0]}", which is not in your brief, brand profile or Shop.`);
    const phones = [...given.matchAll(PHONE)].map((m) => digits(m[0]));
    const wrongPhone = phones.length ? [...text.matchAll(PHONE)].map((m) => m[0].trim()).find((p) => !phones.includes(digits(p))) : '';
    if (wrongPhone) warnings.push(`Phone number ${wrongPhone} is not one of yours. Check it is right.`);
    // "48 orders" is fine when the brief says "48 Shopee orders": the number is what counts.
    const nums = new Set([...given.matchAll(/\d[\d,]*/g)].map((m) => m[0].replace(/,/g, '')));
    const counts = missing([...text.matchAll(COUNT)].map((m) => m[0])).filter((c) => /out of|%| in | daripada /i.test(c) || !nums.has(c.match(/\d[\d,]*/)[0].replace(/,/g, '')));
    if (counts.length) warnings.push(`Says "${counts[0]}". Nobody gave this number: check you can prove it.`);
    const contents = missing([...text.matchAll(CONTENTS)].map((m) => m[0]));
    if (contents.length) warnings.push(`Says "${contents[0]}", which is not in your brief, brand profile or Shop.`);
    // Hours only where the line talks about being open.
    const hours = new Set([...given.matchAll(HOUR)].map(hourKey));
    // "9am–6pm" and "9-6pm" both give the first hour without its own am/pm: only whole ones are compared.
    const openLines = text.split(/\n|(?<=[.!?])\s/).filter((l) => /\b(open|opens|opening|close[sd]?|closing|hours|buka|tutup)\b|营业|开门/i.test(l));
    const wrongHour = hours.size ? openLines.flatMap((l) => [...l.matchAll(HOUR)]).find((m) => !hours.has(hourKey(m))) : null;
    if (wrongHour) warnings.push(`Opening time ${wrongHour[0]} is not in your brief or brand profile. Check it is right.`);

    // A weekday next to a date must match the calendar (e.g. "Saturday 1 Dec"
    // when 1 Dec is a Tuesday). A date of the last 60 days is this year's,
    // else the next time it comes round.
    const dayDate = /\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*,?\s+(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/gi;
    for (const m of text.matchAll(dayDate)) {
      const day = Number(m[2]);
      const month = MONTHS.indexOf(m[3].toLowerCase());
      const today = now();
      let year = today.getFullYear();
      if (new Date(year, month, day + 60) < today) year += 1;
      else if (new Date(year, month, day) - today > 305 * 86400000) year -= 1;
      const actual = new Date(year, month, day).getDay();
      if (DAYS[actual] !== m[1].toLowerCase()) warnings.push(`Says "${m[0]}", but ${day} ${m[3]} ${year} is a ${DAY_NAMES[actual]}.`);
    }
    // Words the business's own BRAND.md lists to avoid (quoted terms in a
    // section whose heading mentions avoid / no-go / never).
    const sections = brand.split(/\n(?=#{1,3} )/).filter((s) => /^#{1,3} .*(avoid|no-go|never)/i.test(s));
    const terms = sections.flatMap((s) => [...s.matchAll(/["“]([^"”]{2,30})["”]/g)].map((m) => m[1]));
    for (const t of terms) if (text.toLowerCase().includes(t.toLowerCase())) warnings.push(`Uses "${t}", which your brand profile says to avoid.`);
    // What the deeper check (final-publish-approval) used to look for, as
    // fixed rules, so the check at Post covers it (22 Dec 2026, the owner's
    // choice: the Deeper check link was taken off the post).
    // Sounds human: no "it's not X, it's Y", no emoji as bullets, no bait.
    if (/\b(?:it'?s|it is|this is|that'?s)\s+not\s+(?:just\s+)?[^.!?\n]{1,40}?[,;:—–-]+\s*(?:it'?s|it is|this is)\b/i.test(text)
      || /\bbukan\s+(?:sekadar\s+|hanya\s+)?[^.!?\n]{1,40}?,?\s+(?:tapi|tetapi|sebaliknya)\b/i.test(text)) {
      warnings.push('Uses the "it\'s not X, it\'s Y" pattern, which sounds written by AI. Say it plainly.');
    }
    if (text.split('\n').filter((l) => /^\s*\p{Extended_Pictographic}/u.test(l)).length >= 3) warnings.push('Uses emoji as bullet points. Plain lines read better.');
    const bait = text.match(/\b(?:tag (?:a|your|\d+) (?:friends?|bestie|bff)|tag kawan|(?:comment|komen) ["“']?(?:yes|ya|1|below if)|like (?:this )?if|share (?:this )?if|double tap if)\b/i);
    if (bait) warnings.push(`Asks for likes or tags to get reach ("${bait[0]}"). Ask a real question instead.`);
    // Platform fit: the limits that stop a post going out, from the app named
    // on the post or the action.
    const where = `${action.platform || ''} ${action.summary || ''}`.toLowerCase();
    const tags = (text.match(/(?:^|\s)#[\p{L}\p{N}_]+/gu) || []).length;
    if (/instagram/.test(where) && text.length > 2200) warnings.push(`Is ${text.length} characters long; Instagram cuts a caption at 2,200.`);
    if (/instagram/.test(where) && tags > 30) warnings.push(`Has ${tags} hashtags; Instagram allows at most 30.`);
    if (/xiaohongshu|rednote|小红书/.test(where) && text.length > 1000) warnings.push(`Is ${text.length} characters long; Xiaohongshu allows 1,000.`);
    if (/tiktok/.test(where) && text.length > 2200) warnings.push(`Is ${text.length} characters long; TikTok cuts a caption at 2,200.`);
    // Prices that are in neither the Shop (only when it lists prices) nor the brief.
    try {
      const inBrief = [...brief.matchAll(/\brm\s?([\d,]*\d(?:\.\d{1,2})?)/gi)].map((m) => amount(m[1]));
      const prices = library.unknownPrices(business, text).filter((p) => !inBrief.includes(amount(p)));
      if (prices.length) warnings.push(`Price ${prices.join(', ')} is not in your Shop or your brief. Check it is right.`);
    } catch (err) { /* unknown business: skip */ }
    return warnings;
  };
}

module.exports = { createBrandCheck };
