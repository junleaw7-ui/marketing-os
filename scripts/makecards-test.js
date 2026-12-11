// Make cards: only catalog cards with valid fields survive; the block is
// taken out of the draft text; numbers can't ride in a chart card.
// Run: npm run test:makecards
const assert = require('assert');
const M = require('../makecards');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`ok   ${name}`);
  } catch (err) {
    console.log(`FAIL ${name}\n     ${err.message}`);
    process.exitCode = 1;
  }
}

const draft = (block) => `Shot plan: kaya toast on a marble table.\n\nNote: Draft only — review before publishing.\n\n\`\`\`make\n${block}\n\`\`\`\n`;

test('a valid photo card is kept and the block leaves the text', () => {
  const r = M.extractMakeCards(draft('{"cards":[{"type":"photo","preset":"lifestyle","scene":"cafe table by a window","aspect":"4:5"}]}'), 'image-generation');
  assert.deepStrictEqual(r.cards, [{ type: 'photo', preset: 'lifestyle', scene: 'cafe table by a window', aspect: '4:5' }]);
  assert.deepStrictEqual(r.dropped, []);
  assert.ok(!r.text.includes('```'), 'block removed');
  assert.ok(r.text.endsWith('Draft only — review before publishing.'));
});

test('text without a block is returned unchanged', () => {
  const text = 'Caption here.\n\nDraft only — review before publishing.\n';
  const r = M.extractMakeCards(text, 'caption-writing');
  assert.strictEqual(r.text, text);
  assert.deepStrictEqual(r.cards, []);
});

test('a card type not allowed for the skill is dropped', () => {
  const r = M.extractMakeCards(draft('{"cards":[{"type":"video","motion":"push"}]}'), 'image-generation');
  assert.deepStrictEqual(r.cards, []);
  assert.match(r.dropped[0].reason, /not allowed/);
});

test('a type outside the catalog is dropped', () => {
  const r = M.extractMakeCards(draft('{"cards":[{"type":"publish_post","text":"hi"}]}'), 'image-generation');
  assert.deepStrictEqual(r.cards, []);
  assert.match(r.dropped[0].reason, /not in the catalog/);
});

test('unknown fields are refused (no data smuggled into a chart)', () => {
  const r = M.extractMakeCards(draft(JSON.stringify({ cards: [{
    type: 'chart', title: 'Enquiries', kind: 'line', x: 'week_starting', y: ['whatsapp_enquiries'],
    source: { app: 'google-sheets', table: 'Content calendar > Enquiries & sales', columns: ['week_starting', 'whatsapp_enquiries'] },
    data: [4, 6, 3, 7],
  }] })), 'performance-mining');
  assert.deepStrictEqual(r.cards, []);
  assert.match(r.dropped[0].reason, /unknown fields: data/);
});

test('a chart card that names its source is kept', () => {
  const r = M.extractMakeCards(draft(JSON.stringify({ cards: [{
    type: 'chart', title: 'WhatsApp enquiries per week', kind: 'line', x: 'week_starting', y: ['whatsapp_enquiries'],
    source: { app: 'google-sheets', table: 'Content calendar > Enquiries & sales', columns: ['week_starting', 'whatsapp_enquiries'] },
  }] })), 'performance-mining');
  assert.strictEqual(r.cards.length, 1);
  assert.strictEqual(r.cards[0].source.app, 'google-sheets');
});

test('a chart from an unknown app is dropped', () => {
  const r = M.extractMakeCards(draft(JSON.stringify({ cards: [{
    type: 'chart', title: 'x', kind: 'line', x: 'a', y: ['b'], source: { app: 'brief', table: 't', columns: ['a'] },
  }] })), 'performance-mining');
  assert.deepStrictEqual(r.cards, []);
  assert.match(r.dropped[0].reason, /source/);
});

test('bad enum and missing field are dropped with a reason', () => {
  const r = M.extractMakeCards(draft('[{"type":"photo","preset":"lifestyle","aspect":"3:2"},{"type":"photo","aspect":"1:1"}]'), 'image-generation');
  assert.deepStrictEqual(r.cards, []);
  assert.match(r.dropped[0].reason, /aspect must be one of/);
  assert.match(r.dropped[1].reason, /preset is missing/);
});

test('invalid JSON is dropped and the text still comes back clean', () => {
  const r = M.extractMakeCards(draft('{"cards": [ oops'), 'image-generation');
  assert.deepStrictEqual(r.cards, []);
  assert.match(r.dropped[0].reason, /not valid JSON/);
  assert.ok(!r.text.includes('```'));
});

test('calendar rows need real dates', () => {
  const ok = M.checkCard({ type: 'calendar_rows', rows: [{ date: '2026-12-05', platform: 'Instagram', post_idea: 'Christmas set' }] }, 'content-strategy-and-bets');
  assert.ok(ok.card);
  const bad = M.checkCard({ type: 'calendar_rows', rows: [{ date: 'next Friday', platform: 'Instagram', post_idea: 'x' }] }, 'content-strategy-and-bets');
  assert.match(bad.error, /date/);
});

test('canva card is retired: never offered to a skill', () => {
  for (const s of ['carousel-production', 'thumbnail-and-cover-design', 'deck-production', 'lead-magnet-builds']) {
    assert.ok(!M.typesFor(s).includes('canva_design'));
    assert.ok(!/canva/i.test(M.promptBlock(s)));
  }
  const ok = M.checkCard({ type: 'canva_design', title: 'Raya menu', format: 'instagram_carousel', pages: [{ heading: 'Slide 1', text: 'Nasi lemak set RM12' }], uses_product_photo: false }, 'carousel-production');
  assert.ok(ok.card);
  const bad = M.checkCard({ type: 'canva_design', title: 'x', format: 'billboard', pages: [{ text: 'a' }] }, 'carousel-production');
  assert.match(bad.error, /format/);
});

test('at most 6 cards are kept', () => {
  const card = { type: 'photo', preset: 'clean', aspect: '1:1' };
  const r = M.extractMakeCards(draft(JSON.stringify({ cards: Array(8).fill(card) })), 'image-generation');
  assert.strictEqual(r.cards.length, 6);
  assert.strictEqual(r.dropped.length, 2);
});

test('stored cards are checked again when read back', () => {
  const line = JSON.stringify([{ type: 'photo', preset: 'clean', aspect: '1:1' }, { type: 'photo', preset: 'clean', aspect: '1:1', run: 'rm -rf' }]);
  assert.deepStrictEqual(M.decodeCards(line, 'image-generation'), [{ type: 'photo', preset: 'clean', aspect: '1:1' }]);
  assert.deepStrictEqual(M.decodeCards('not json', 'image-generation'), []);
  assert.deepStrictEqual(M.decodeCards(line, 'caption-writing'), []);
});

test('prompt block only for skills with cards, and lists their fields', () => {
  assert.strictEqual(M.promptBlock('caption-writing'), '');
  const p = M.promptBlock('image-generation');
  assert.match(p, /"photo"/);
  assert.match(p, /preset: one of "clean"/);
  assert.ok(!/"video"/.test(p));
});

test('every catalog skill exists in skills/', () => {
  const fs = require('fs');
  const path = require('path');
  const root = path.join(__dirname, '..', 'skills');
  const names = new Set(fs.readdirSync(root).flatMap((stage) => fs.readdirSync(path.join(root, stage))));
  for (const [type, def] of Object.entries(M.CATALOG)) {
    for (const s of def.skills) assert.ok(names.has(s), `${type}: unknown skill ${s}`);
  }
});

console.log(`\n${passed} passed`);
