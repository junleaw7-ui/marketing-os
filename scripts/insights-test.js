// Insights: only the reading skills' reports, only this business's; charts
// read their rows from the named source (never from the card); apps must be
// switched on. Uses temporary folders and fakes. Run: npm run test:insights
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createInsights, pickColumns, splitTable } = require('../insights');
const MAKECARDS = require('../makecards');

let passed = 0;
const queue = [];
function test(name, fn) { queue.push([name, fn]); }

const FILENAME_RE = /^(?:([a-z0-9-]+)__)?([a-z0-9-]+)-(\d+)\.md$/;
function parseOutputFile(content) {
  const m = content.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const f = {};
  for (const line of m[1].split('\n')) { const x = line.match(/^(\w+):\s*(.*)$/); if (x) f[x[1]] = x[2]; }
  return { skill: f.skill, timestamp: Number(f.timestamp), brief: f.brief, make: f.make || null, files: f.files || null, apps: f.apps || null, body: m[2] };
}

function setup({ linked = [] } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'insights-test-'));
  const outputDir = path.join(root, 'out');
  fs.mkdirSync(outputDir);
  fs.mkdirSync(path.join(root, 'connectors', 'sample-data', 'data'), { recursive: true });
  fs.writeFileSync(path.join(root, 'connectors', 'sample-data', 'data', 'instagram-october.csv'), 'post_date,reach\n2026-10-02,1240\n2026-10-06,890\n');
  const write = (name, skill, cards, body = 'Findings.') => fs.writeFileSync(path.join(outputDir, name),
    `---\nstatus: draft\nskill: ${skill}\nclient: none\ntimestamp: ${name.match(/-(\d+)\.md$/)[1]}\nbrief: look at November\nmake: ${JSON.stringify(cards)}\n---\n${body}`);
  const sheetRows = [['week_starting', 'whatsapp_enquiries', 'walk_ins'], ['2026-11-03', '4', '20'], ['2026-11-10', '6', '25'], ['Total', '10', '45']];
  const files = {
    list: (b) => (b === 'sunrise-cafe' ? [{ id: 'f1', name: 'sales.xlsx' }] : []),
    sheets: (b, id) => (id === 'f1' ? [{ name: 'Nov', rows: sheetRows }] : null),
  };
  const connectors = { recordsDir: () => path.join(root, 'connectors', 'sample-data', 'data'), list: (b) => linked.map((id) => ({ id, linked: true })).concat([{ id: 'meta', linked: false }]) };
  let sheetReads = 0;
  const sheets = { readTab: async (s, t) => { sheetReads += 1; return { spreadsheet: s, tab: t || 'Sheet1', rows: sheetRows }; } };
  const ins = createInsights({ root, outputDir, filenameRe: FILENAME_RE, parseOutputFile, decodeCards: MAKECARDS.decodeCards, files, connectors, sheets });
  return { ins, write, reads: () => sheetReads };
}

const chart = (app, table) => ({ type: 'chart', title: 'Enquiries', kind: 'line', x: 'week_starting', y: ['whatsapp_enquiries'], source: { app, table, columns: ['week_starting', 'whatsapp_enquiries'] } });

test('splitTable and pickColumns', () => {
  assert.deepStrictEqual(splitTable('Content calendar → Enquiries & sales'), ['Content calendar', 'Enquiries & sales']);
  assert.deepStrictEqual(pickColumns([['Week Starting', 'Reach'], ['a', '1']], ['week_starting']).rows, [['a']]);
  assert.match(pickColumns([['a']], ['b']).error, /"b" not found\. The columns are: a/);
});

test('lists only reading skills, only this business, newest first', () => {
  const { ins, write } = setup();
  write('sunrise-cafe__performance-mining-200.md', 'performance-mining', []);
  write('sunrise-cafe__performance-mining-300.md', 'performance-mining', []);
  write('sunrise-cafe__caption-writing-400.md', 'caption-writing', []);
  write('performance-mining-500.md', 'performance-mining', []);
  write('bloom-retail__audience-analysis-600.md', 'audience-analysis', []);
  assert.deepStrictEqual(ins.list('sunrise-cafe').map((r) => r.filename), ['sunrise-cafe__performance-mining-300.md', 'sunrise-cafe__performance-mining-200.md']);
  assert.deepStrictEqual(ins.list('').map((r) => r.filename), ['performance-mining-500.md']);
});

test('chart from an attached file: real rows, Total row left out', async () => {
  const { ins, write } = setup();
  write('sunrise-cafe__performance-mining-200.md', 'performance-mining', [chart('file', 'sales.xlsx')]);
  const d = await ins.cardData('sunrise-cafe', 'sunrise-cafe__performance-mining-200.md', 0);
  assert.deepStrictEqual(d.columns, ['week_starting', 'whatsapp_enquiries']);
  assert.deepStrictEqual(d.rows, [['2026-11-03', '4'], ['2026-11-10', '6']]);
  assert.match(d.source, /Attached file › sales\.xlsx/);
});

test('another business cannot read the report', async () => {
  const { ins, write } = setup();
  write('sunrise-cafe__performance-mining-200.md', 'performance-mining', [chart('file', 'sales.xlsx')]);
  assert.ok((await ins.cardData('bloom-retail', 'sunrise-cafe__performance-mining-200.md', 0)).error);
  assert.ok((await ins.cardData('sunrise-cafe', '../secrets-1.md', 0)).error);
});

test('Google Sheets needs the app switched on', async () => {
  const off = setup();
  off.write('performance-mining-200.md', 'performance-mining', [chart('google-sheets', 'Content calendar → Enquiries & sales')]);
  assert.match((await off.ins.cardData('', 'performance-mining-200.md', 0)).error, /not switched on/);
  assert.strictEqual(off.reads(), 0);
  const on = setup({ linked: ['google-sheets'] });
  on.write('performance-mining-200.md', 'performance-mining', [chart('google-sheets', 'Content calendar → Enquiries & sales')]);
  const d = await on.ins.cardData('', 'performance-mining-200.md', 0);
  assert.strictEqual(d.rows.length, 2);
  assert.match(d.source, /Google Sheets › Content calendar › Enquiries & sales/);
  await on.ins.cardData('', 'performance-mining-200.md', 0);
  assert.strictEqual(on.reads(), 1, 'second read comes from the cache');
});

test('business records rows are read; bad table names refused', async () => {
  const { ins, write } = setup({ linked: ['sample-data'] });
  const t = { type: 'table', title: 'Posts', source: { app: 'sample-data', table: 'instagram-october', columns: ['post_date', 'reach'] } };
  const bad = { type: 'table', title: 'x', source: { app: 'sample-data', table: '../../.env', columns: ['a'] } };
  write('performance-mining-200.md', 'performance-mining', [t, bad]);
  const d = await ins.cardData('', 'performance-mining-200.md', 0);
  assert.strictEqual(d.demo, true);
  assert.deepStrictEqual(d.rows, [['2026-10-02', '1240'], ['2026-10-06', '890']]);
  assert.match((await ins.cardData('', 'performance-mining-200.md', 1)).error, /no table called/);
});

test('example rows are flagged; Meta explains itself', async () => {
  const { ins, write } = setup({ linked: ['google-sheets'] });
  write('performance-mining-200.md', 'performance-mining', [chart('meta', 'page_insights')]);
  assert.match((await ins.cardData('', 'performance-mining-200.md', 0)).error, /Ad results/);
});

(async () => {
  for (const [name, fn] of queue) {
    try {
      // eslint-disable-next-line no-await-in-loop
      await fn();
      passed += 1;
      console.log(`ok   ${name}`);
    } catch (err) {
      console.log(`FAIL ${name}\n     ${err.message}`);
      process.exitCode = 1;
    }
  }
  console.log(`\n${passed} passed`);
})();
