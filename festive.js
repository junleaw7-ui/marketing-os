// Malaysian festive and sales dates in the next few weeks, for the Plan my
// week brief (so a festive moment is seen coming without a monthly plan).
//
// Fixed-date days are exact. Dates that follow the lunar or Islamic
// calendar move every year: only ones listed here are named, marked
// "date to confirm", and the owner checks the official date (Hari Raya
// depends on the moon sighting).
const { iso, addDays, today0 } = require('./ranges');

// [MM-DD, name] every year.
const FIXED = [
  ['01-01', "New Year's Day"],
  ['02-14', "Valentine's Day"],
  ['08-31', 'Merdeka (National Day)'],
  ['09-09', '9.9 online sale'],
  ['09-16', 'Malaysia Day'],
  ['10-10', '10.10 online sale'],
  ['11-11', '11.11 online sale'],
  ['12-12', '12.12 online sale'],
  ['12-25', 'Christmas'],
];

// [YYYY-MM-DD, name]: moving dates, each to be confirmed by the owner.
const MOVING = [
  ['2027-02-06', 'Chinese New Year'],
  ['2027-03-10', 'Hari Raya Aidilfitri (expected)'],
];

function upcoming(now = new Date(), days = 28) {
  const start = iso(today0(now));
  const end = iso(addDays(today0(now), days));
  const out = [];
  for (const y of [now.getFullYear(), now.getFullYear() + 1]) {
    for (const [md, name] of FIXED) out.push({ date: `${y}-${md}`, name, confirm: false });
  }
  for (const [date, name] of MOVING) out.push({ date, name, confirm: true });
  return out.filter((d) => d.date >= start && d.date <= end).sort((a, b) => a.date.localeCompare(b.date));
}

// One line for the brief, or '' when nothing is coming up.
function festiveLine(now = new Date(), days = 28) {
  const list = upcoming(now, days);
  if (!list.length) return '';
  const fmt = (d) => new Date(`${d.date}T00:00:00`).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' });
  return `Festive and sales dates in the next 4 weeks: ${list.map((d) => `${d.name} ${fmt(d)}${d.confirm ? ' (date to confirm)' : ''}`).join('; ')}. Plan ahead for any that suit the business; skip ones that don't.`;
}

module.exports = { upcoming, festiveLine, FIXED, MOVING };
