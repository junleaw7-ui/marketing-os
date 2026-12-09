// Checks "Tell us about your business" (business-read.js): what survives
// from the assistant's read, price lists copied as typed, and facts added
// to BRAND.md without repeats.
// Run: npm run test:business-read
const B = require('../business-read');

let pass = 0;
let fail = 0;
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) pass += 1; else { fail += 1; console.log(`FAIL ${name}\n  got  ${JSON.stringify(got)}\n  want ${JSON.stringify(want)}`); }
};

// 1. Website only: every quote must be on a page (punctuation and line
// breaks do not count; "..." splits a quote into parts).
const pages = [{ url: 'https://kopi.my/', text: 'Menara Kopi\nNo. 8 Jalan Satu, Shah Alam.\nOpen daily 10am to 9pm\nKopi O RM3.50 hot\nOrder: 012-345 6789 / hi@kopi.my' }];
const out = [
  'FIELD | location | Shah Alam | Menara Kopi, No. 8 Jalan Satu, Shah Alam',
  'FIELD | industry | F&B |',
  'FIELD | businessName | Kopi Raja | Kopi Raja Sdn Bhd', // not on the page
  'FIELD | orderContact | 012-345 6789 | 012-345 6789 / hi@kopi.my',
  'FACT | Open daily, 10am to 9pm | Open daily 10am to 9pm',
  'FACT | Opened in 1990 | Serving since 1990', // not on the page
  'FACT | Based in Shah Alam | Menara Kopi ... Shah Alam',
  'ITEM | Kopi O | RM3.50 | Drinks | hot | Kopi O RM3.50 hot',
  'ITEM | Teh | RM9 | Drinks | | Teh RM9', // not on the page
  'Some chatter the model added',
].join('\n');
const site = B.parseRead(out, { pages, mode: 'setup' });
eq('site fields', site.fields, { location: 'Shah Alam', industry: 'F&B', orderContact: '012-345 6789' });
eq('site facts', site.facts.map((f) => f.text), ['Open daily, 10am to 9pm', 'Based in Shah Alam']);
eq('site items', site.items.map((i) => `${i.name} ${i.price}`), ['Kopi O RM3.50']);
eq('site dropped', site.dropped, 3);

// 1b. A shop website: an item read from a product page takes that page's
// photo and address; the home page's featured list does not count.
const shop = [
  { url: 'https://kopi.my/', text: 'Featured\nKopi O\nRM3.50\nTeh Tarik\nRM4.00' },
  { url: 'https://kopi.my/products/kopi-o', text: 'Kopi O\nRM3.50\nStrong black coffee', image: 'https://cdn.kopi.my/kopi.jpg', product: true },
  { url: 'https://kopi.my/products/teh', text: 'Teh Tarik\nRM4.00\nPulled tea', product: true },
];
const shopRead = B.parseRead([
  'ITEM | Kopi O | RM3.50 | Drinks | | Kopi O RM3.50',
  'ITEM | Teh Tarik | RM4.00 | Drinks | | Teh Tarik RM4.00',
].join('\n'), { pages: shop, mode: 'profile' });
eq('shop item photo and link', shopRead.items.map((i) => [i.link, i.imageUrl || '']), [
  ['https://kopi.my/products/kopi-o', 'https://cdn.kopi.my/kopi.jpg'],
  ['https://kopi.my/products/teh', ''],
]);

// 2. Pictures too: they cannot be checked word for word, so lines stay for
// the owner to tick; the Brand profile read gives no form answers.
const pic = B.parseRead(out, { pages, picturesToo: true, mode: 'profile' });
eq('profile has no fields', pic.fields, {});
eq('pictures keep facts', pic.facts.length, 3);
eq('price still in quote', pic.items.map((i) => i.name), ['Kopi O', 'Teh']);

// 3. Price lists: cells copied as typed, bare numbers in Ringgit.
const sheet = B.itemsFromSheets([{ rows: [['Menu'], ['Item', 'Price', 'Category'], ['Latte', '12', 'Coffee'], ['', '', ''], ['Scone', 'RM 6.50', 'Bakes']] }], 'menu.xlsx');
eq('sheet items', sheet.map((i) => [i.name, i.price, i.category, i.quote]), [['Latte', 'RM12', 'Coffee', 'menu.xlsx, row 3'], ['Scone', 'RM 6.50', 'Bakes', 'menu.xlsx, row 5']]);
eq('merge keeps first', B.mergeItems(sheet, [{ name: 'latte', price: 'RM99' }, { name: 'Tea' }]).map((i) => `${i.name} ${i.price || ''}`.trim()), ['Latte RM12', 'Scone RM 6.50', 'Tea']);

// 4. Facts into BRAND.md: a new section, or under the existing one; never
// a fact the profile already has as a line.
eq('new section', B.addFactsToBrand('# Brand\n\n## Voice\n- warm\n', ['Open daily', 'warm']), '# Brand\n\n## Voice\n- warm\n\n## About the business\n\n- Open daily\n');
eq('existing section', B.addFactsToBrand('# Brand\n\n## About the business\n\n- A\n\n## Voice\n- warm', ['B', 'A']), '# Brand\n\n## About the business\n\n- A\n- B\n\n## Voice\n- warm');
eq('nothing new', B.addFactsToBrand('# Brand\n- Open daily', ['open  daily']), '# Brand\n- Open daily');

console.log(`${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
