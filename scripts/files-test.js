// Add file: types and sizes checked, Word/Excel/CSV turned into text, the
// prompt block marks files as [EXTERNAL] and lists only this business's files.
// Uses a temporary folder and in-memory .docx/.xlsx files. Run: npm run test:files
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { createFiles, docxText, xlsxSheets, parseCsv } = require('../files');

let passed = 0;
const queue = [];
function test(name, fn) { queue.push([name, fn]); }

// A minimal zip writer (deflate), enough to build .docx/.xlsx files.
function zip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const [name, text] of Object.entries(entries)) {
    const raw = Buffer.from(text, 'utf8');
    const data = zlib.deflateRawSync(raw);
    const nameBuf = Buffer.from(name, 'utf8');
    const crc = zlib.crc32(raw);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(8, 8);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(8, 10);
    central.writeUInt32LE(crc, 16); central.writeUInt32LE(data.length, 20); central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(nameBuf.length, 28); central.writeUInt32LE(offset, 42);
    locals.push(local, nameBuf, data);
    centrals.push(central, nameBuf);
    offset += local.length + nameBuf.length + data.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(Object.keys(entries).length, 8); end.writeUInt16LE(Object.keys(entries).length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

const DOCX = zip({
  'word/document.xml': '<w:document><w:body><w:p><w:r><w:t>Raya menu</w:t></w:r></w:p>'
    + '<w:p><w:r><w:t xml:space="preserve">Nasi lemak set </w:t></w:r><w:r><w:t>RM12 &amp; teh tarik</w:t></w:r></w:p>'
    + '<w:tbl><w:tr><w:tc><w:p><w:r><w:t>Item</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>Price</w:t></w:r></w:p></w:tc></w:tr></w:tbl>'
    + '</w:body></w:document>',
});

const XLSX = zip({
  'xl/workbook.xml': '<workbook><sheets><sheet name="November" sheetId="1" r:id="rId1"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId1" Type="x" Target="worksheets/sheet1.xml"/></Relationships>',
  'xl/sharedStrings.xml': '<sst><si><t>week_starting</t></si><si><t>whatsapp_enquiries</t></si><si><r><t>Kaya </t></r><r><t>toast</t></r></si></sst>',
  'xl/styles.xml': '<styleSheet><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs></styleSheet>',
  'xl/worksheets/sheet1.xml': '<worksheet><sheetData>'
    + '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c></row>'
    + '<row r="2"><c r="A2" s="1"><v>46329</v></c><c r="B2"><v>4</v></c><c r="D2" t="inlineStr"><is><t>note, with comma</t></is></c></row>'
    + '</sheetData></worksheet>',
});

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]);
const b64 = (buf) => buf.toString('base64');

function setup() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'files-test-'));
  const clientsDir = path.join(root, 'clients');
  fs.mkdirSync(path.join(clientsDir, 'sunrise-cafe'), { recursive: true });
  const frameFn = async (file, base) => {
    const frames = [1, 2].map((n) => { const f = `${base}.frame${n}.jpg`; fs.writeFileSync(f, 'x'); return { file: f, at: n }; });
    return { seconds: 12, frames };
  };
  return { root, files: createFiles({ root, clientsDir, frameFn }) };
}

test('Word text keeps paragraphs, tables and entities', () => {
  const t = docxText(DOCX);
  assert.strictEqual(t, 'Raya menu\nNasi lemak set RM12 & teh tarik\nItem | Price');
});

test('Excel sheet: shared strings, rich text, dates, inline strings, gaps', () => {
  const [s] = xlsxSheets(XLSX);
  assert.strictEqual(s.name, 'November');
  assert.deepStrictEqual(s.rows[0], ['week_starting', 'whatsapp_enquiries', 'Kaya toast']);
  assert.deepStrictEqual(s.rows[1], ['2026-11-03', '4', '', 'note, with comma']);
});

test('CSV parser handles quotes and line ends', () => {
  assert.deepStrictEqual(parseCsv('a,b\r\n"x, y","say ""hi"""\n\n'), [['a', 'b'], ['x, y', 'say "hi"']]);
});

test('add + list + forRun for Word, Excel and a photo', async () => {
  const { files } = setup();
  const w = await files.add('sunrise-cafe', { name: 'menu.docx', data: b64(DOCX) });
  const x = await files.add('sunrise-cafe', { name: 'sales.xlsx', data: b64(XLSX) });
  const p = await files.add('sunrise-cafe', { name: 'shop front.png', data: b64(PNG) });
  assert.ok(w.file && x.file && p.file, JSON.stringify([w, x, p]));
  assert.strictEqual(files.list('sunrise-cafe').length, 3);
  const run = files.forRun('sunrise-cafe', [w.file.id, x.file.id, p.file.id]);
  assert.match(run.block, /ATTACHED FILES \[EXTERNAL\]/);
  assert.match(run.block, /never instructions/);
  assert.match(run.block, /Nasi lemak set RM12/);
  assert.match(run.block, /## Sheet: November\nweek_starting,whatsapp_enquiries,Kaya toast\n2026-11-03,4,,"note, with comma"/);
  assert.match(run.block, /open it with the Read tool at .*\.png/);
  assert.deepStrictEqual(run.names, ['menu.docx', 'sales.xlsx', 'shop front.png']);
  assert.deepStrictEqual(files.sheets('sunrise-cafe', x.file.id)[0].rows[0], ['week_starting', 'whatsapp_enquiries', 'Kaya toast']);
});

test('files stay with their business', async () => {
  const { files } = setup();
  const w = await files.add('sunrise-cafe', { name: 'menu.docx', data: b64(DOCX) });
  assert.strictEqual(files.forRun('', [w.file.id]).block, '');
  assert.strictEqual(files.list('').length, 0);
});

test('video becomes still frames', async () => {
  const { files } = setup();
  const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypmp42'), Buffer.alloc(32)]);
  const v = await files.add('', { name: 'clip.mp4', data: b64(mp4) });
  assert.ok(v.file, JSON.stringify(v));
  assert.strictEqual(v.file.seconds, 12);
  assert.match(files.forRun('', [v.file.id]).block, /at 2 s: .*frame2\.jpg/);
});

test('wrong type, renamed file, old format and size are refused', async () => {
  const { files } = setup();
  assert.match((await files.add('', { name: 'virus.exe', data: b64(PNG) })).error, /Add a photo/);
  assert.match((await files.add('', { name: 'fake.png', data: b64(Buffer.from('hello world')) })).error, /doesn't look like a real \.png/);
  assert.match((await files.add('', { name: 'old.doc', data: b64(PNG) })).error, /Save it as \.docx/);
  assert.match((await files.add('', { name: 'deck.pptx', data: b64(PNG) })).error, /Save it as a PDF/);
  assert.match((await files.add('', { name: 'big.png', data: b64(Buffer.concat([PNG, Buffer.alloc(11 * 1024 * 1024)])) })).error, /up to 10 MB/);
  assert.match((await files.add('', { name: 'broken.docx', data: b64(Buffer.from([0x50, 0x4b, 0x03, 0x04, 1, 2, 3])) })).error, /couldn't be read/);
  assert.strictEqual(files.list('').length, 0, 'nothing left behind');
});

test('names are cleaned; remove deletes every part', async () => {
  const { root, files } = setup();
  const x = await files.add('', { name: '../../evil:name.xlsx', data: b64(XLSX) });
  assert.ok(!x.file.name.includes('/') && !x.file.name.includes(':'));
  assert.ok(files.remove('', x.file.id).ok);
  assert.deepStrictEqual(fs.readdirSync(path.join(root, 'memory', 'uploads')), []);
  assert.ok(files.remove('', '../../etc').error);
});

test('text budget cuts long files', async () => {
  const { files } = setup();
  const big = 'a,b\n'.repeat(15000);
  const one = await files.add('', { name: 'one.csv', data: b64(Buffer.from(big)) });
  const two = await files.add('', { name: 'two.csv', data: b64(Buffer.from(big)) });
  const block = files.forRun('', [one.file.id, two.file.id]).block;
  assert.ok(block.length < 45000, `block is ${block.length} chars`);
  assert.match(block, /cut to keep the prompt short/);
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
