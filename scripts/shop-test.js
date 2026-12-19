// Checks the Shop's parsers: what the assistant read from a photo or
// screenshot, and the columns of Shopee, Lazada and website order reports.
// Run: npm run test:shop
const fs = require('fs');
const os = require('os');
const path = require('path');
const SHOP = require('../shop-catalogue');

let pass = 0;
let fail = 0;
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) pass += 1; else { fail += 1; console.log(`FAIL ${name}\n  got  ${JSON.stringify(got)}\n  want ${JSON.stringify(want)}`); }
};

// 1. Items read from a file: a price must appear in the quoted words.
const read = SHOP.parseItems([
  'ITEM | Nasi lemak ayam | RM12.90 | Rice | lunch | Nasi Lemak Ayam RM 12.90',
  'ITEM | Teh tarik | RM4 | Drinks | | Teh Tarik 3.50', // price not in the quote
  'ITEM | Kopi O |  | Drinks | | Kopi O',
  'ITEM | No quote | RM5 | | |',
  'Some other line',
].join('\n'));
eq('read keeps quoted prices', read.items.map((i) => i.name), ['Nasi lemak ayam', 'Kopi O']);
eq('read counts dropped', read.dropped, 2);

// 2. Column guesses.
eq('shopee columns', SHOP.guessSalesColumns(['Order ID', 'Order Status', 'Order Creation Date', 'Product Name', 'Variation Name', 'Quantity', 'Deal Price']),
  { date: 2, item: 3, variant: 4, qty: 5, amount: 6, status: 1, order: 0 });
eq('shopee channel', SHOP.guessChannel(['Order ID', 'Product Name'], 'Order.all.20261201_20261207.xlsx'), 'shopee');
eq('website channel', SHOP.guessChannel(['Name', 'Lineitem name', 'Lineitem quantity'], 'orders_export.csv'), 'website');
eq('lazada channel', SHOP.guessChannel(['orderItemId', 'itemName', 'paidPrice'], 'export.xlsx'), 'lazada');

// 3. Dates as sellers' files write them.
eq('iso date', SHOP.dayOf('2026-12-03 14:22'), '2026-12-03');
eq('dmy date', SHOP.dayOf('03/12/2026'), '2026-12-03');
eq('word date', SHOP.dayOf('3 Dec 2026'), '2026-12-03');
eq('excel serial', SHOP.dayOf('46359'), '2026-12-03');
eq('no 31 Feb', SHOP.dayOf('2026-02-31'), '');
eq('no 31 Apr', SHOP.dayOf('31/04/2026'), '');
eq('leap day', SHOP.dayOf('29/02/2028'), '2028-02-29');
eq('no 29 Feb in 2027', SHOP.dayOf('2027-02-29'), '');
eq('money', SHOP.money('RM 1,234.50'), 1234.5);

// 4. Lines: cancelled and unreadable rows are not counted.
const rows = [
  ['Order ID', 'Status', 'Date', 'Product', 'Qty', 'Total'],
  ['A1', 'Completed', '2026-12-01', 'Scalp set', '2', '258'],
  ['A2', 'Cancelled', '2026-12-01', 'Scalp set', '1', '129'],
  ['A3', 'Completed', '', 'Scalp set', '1', '129'],
  ['A4', 'Dibatalkan', '2026-12-02', 'Scalp set', '1', '129'],
];
const lines = SHOP.toSales(rows, 0, { order: 0, status: 1, date: 2, item: 3, qty: 4, amount: 5, variant: -1 }, 'shopee');
eq('counted lines', lines.filter((l) => !l.skip && !l.notSold).map((l) => l.order), ['A1']);
eq('not sold', lines.filter((l) => l.notSold).map((l) => l.order), ['A2', 'A4']);
eq('skipped', lines.filter((l) => l.skip).map((l) => l.order), ['A3']);

// 5. Import twice: the second time adds nothing; summary counts units.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shop-test-'));
fs.mkdirSync(path.join(dir, 'memory'));
const shop = SHOP.createShop({ root: dir, clientsDir: path.join(dir, 'clients'), library: { get: () => ({ products: [{ name: 'Scalp set' }] }) } });
const good = lines.filter((l) => !l.skip && !l.notSold);
const a = shop.importSales('', { channel: 'shopee', lines: good, fileName: 'a.csv' });
const b = shop.importSales('', { channel: 'shopee', lines: good, fileName: 'a.csv' });
eq('first import', [a.added, a.repeated], [1, 0]);
eq('second import', [b.added, b.repeated], [0, 1]);
const sum = shop.summary('', {});
eq('summary units', sum.totals.units, 2);
eq('summary sales', sum.totals.sales, 258);
fs.rmSync(dir, { recursive: true, force: true });

console.log(`${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
