// The supervisor film (22 Dec 2026): what Marketing OS really made for AP
// Hair. Every caption, plan, reply, photo, film and breakdown below is a real
// output, copied from the drafts folder and the media folder as it was made.
// Stage pixels (1920x1080); panels pop in on their word.

const CAPTION = 'Oily scalp again by the afternoon? 😩 Start with the shampoo. IDEX Scalp Care Shampoo is made for an oily scalp and dandruff…';

export const SCENES = [
  { id: 'p01', kind: 'title', lines: [['AI', 'An AI marketing assistant for small businesses in Malaysia'], ['capstone', 'Capstone project · Aw Jun Le', true]] },
  {
    id: 'p02', kind: 'board', chip: 'Why', step: 'The problem',
    panels: [
      { type: 'text', at: 'time', x: 150, y: 220, w: 380, kicker: '1', title: 'No time to post', lines: [{ text: 'They run the shop all day', muted: true }] },
      { type: 'text', at: 'know', x: 560, y: 220, w: 380, kicker: '2', title: 'Not sure what to post', lines: [{ text: 'No plan, no ideas', muted: true }] },
      { type: 'text', at: 'afraid', x: 970, y: 220, w: 380, kicker: '3', title: 'Afraid of one wrong word', lines: [{ text: 'A wrong price or claim', muted: true }] },
      { type: 'text', at: 'team', x: 1380, y: 220, w: 380, kicker: '4', title: 'No marketing team', lines: [{ text: 'The owner does it all', muted: true }] },
      { type: 'note', at: 'built', x: 160, y: 600, w: 1600, size: 52, align: 'center', text: 'Marketing OS was built from these four.' },
    ],
  },
  { id: 'p03', kind: 'flow' },
  { id: 'p04', kind: 'section', kicker: 'Real output', title: 'What it made for AP Hair', titleAt: 'AP', sub: 'A hair care shop in Ipoh', subAt: 'Ipoh' },
  {
    id: 'p05', kind: 'board', chip: 'Caption', step: 'Instagram', hold: 2,
    panels: [
      { type: 'phone', at: 0, x: 240, y: 100, w: 470, mediaH: 588, video: 'sup/film-a.mp4', caption: CAPTION },
      {
        type: 'text', at: 'Instagram', x: 790, y: 110, w: 900, kicker: 'Caption it wrote', size: 25,
        hl: [['IDEX Scalp Care Shampoo', 'ok'], ['400ml or 1000ml', 'ok'], ['012-560 5388', 'ok'], ['55A-C, Jalan Sultan Abdul Jalil, Ipoh', 'ok'], ['适合油性头皮 (for oily scalp)', 'ok']],
        lines: [
          { text: 'Oily scalp again by the afternoon? 😩', bold: true },
          'Start with the shampoo. IDEX Scalp Care Shampoo is made for an oily scalp and dandruff, and it comes in 400ml or 1000ml. 适合油性头皮 (for oily scalp).',
          'We have been in the hairdressing products business since 1994, so we\'re happy to talk hair with you.',
          'WhatsApp us on 012-560 5388, or visit us at 55A-C, Jalan Sultan Abdul Jalil, Ipoh.',
          { text: '#IDEX #OilyScalp #ScalpCare #Ipoh #APHair', muted: true },
        ],
      },
      {
        type: 'text', at: 'check', x: 790, y: 640, w: 900, kicker: 'Check before posting', kickerColor: '#b3301a', size: 23,
        lines: ['The brief names no product, so I used IDEX Scalp Care Shampoo, the library\'s answer for an oily scalp. Confirm it is the product in the film. Ask the owner to review the Chinese line.'],
      },
    ],
  },
  {
    id: 'p06', kind: 'board', chip: 'Plan my week', step: '7 – 13 Dec 2026', hold: 2,
    panels: [
      {
        type: 'text', at: 0, x: 200, y: 110, w: 1520, kicker: 'Content plan · AP Hair · Mon 7 Dec – Sun 13 Dec 2026', size: 25,
        hl: [['Confidence: grounded', 'ok'], ['Confidence: speculative', 'need']],
        lines: [
          { text: 'Moments: 12.12 online sale, 12 Dec. AP Hair sells on Shopee and Lazada.', bold: true },
          { text: 'Bets', bold: true, gap: 18 },
          { text: 'Put the DR Essence discount post out this week, timed around 12.12. It was planned last week but didn\'t go out. Confidence: grounded', dot: 'ok' },
          { text: 'Try Facebook alongside Instagram this week, to have something to compare. Confidence: speculative', dot: 'warn' },
          { text: 'The week', bold: true, gap: 18 },
          { text: 'Thu 10 Dec · Instagram · DR Essence discount, a day or two before 12.12', dot: 'grey' },
          { text: 'Why: it was planned last week but didn\'t go out, and 12.12 is this Saturday.', muted: true, gap: 2 },
          { text: 'Sat 12 Dec · Facebook · 12.12 sale day post for the DR Essence discount', dot: 'grey' },
          { text: 'Why: a big shopping day, and Facebook is a new channel to try.', muted: true, gap: 2 },
        ],
      },
    ],
  },
  {
    id: 'p07', kind: 'board', chip: 'Photos', step: 'Gemini', hold: 2,
    panels: [
      { type: 'img', at: 0, x: 110, y: 330, w: 260, h: 260, src: 'sup/prod-essence.png', fit: 'contain', label: 'Product photo' },
      { type: 'arrow', at: 'bathroom', x: 390, y: 430, w: 110 },
      { type: 'img', at: 'bathroom', x: 520, y: 140, w: 420, h: 525, src: 'sup/ai-bathroom.jpg', label: 'Bathroom shelf, morning' },
      { type: 'img', at: 'Christmas', x: 990, y: 330, w: 260, h: 260, src: 'sup/prod-brush.jpg', fit: 'contain', label: 'Product photo' },
      { type: 'arrow', at: 'Christmas', x: 1270, y: 430, w: 110 },
      { type: 'img', at: 'Christmas', x: 1400, y: 140, w: 420, h: 525, src: 'sup/ai-xmas.jpg', label: 'Christmas gift' },
    ],
  },
  {
    id: 'p08', kind: 'board', chip: 'Ad film', step: 'Openings and plan', hold: 2,
    panels: [
      { type: 'img', at: 'three', x: 120, y: 120, w: 340, h: 604, src: 'sup/sketch-h0.jpg', label: 'A · Oily scalp by lunchtime?' },
      { type: 'img', at: 'three', x: 490, y: 120, w: 340, h: 604, src: 'sup/sketch-h1.jpg', label: 'B · 12.30pm. Hair already feels heavy.' },
      { type: 'img', at: 'three', x: 860, y: 120, w: 340, h: 604, src: 'sup/sketch-h2.jpg', label: 'C · 头皮护理 step by step' },
      { type: 'img', at: 'plans', x: 1290, y: 90, w: 470, h: 835, src: 'sup/sheet.jpg' },
    ],
  },
  {
    id: 'p09', kind: 'board', chip: 'Ad film', step: 'The film', hold: 4,
    panels: [
      { type: 'video', at: 0, x: 220, y: 90, w: 450, h: 800, src: 'sup/film-a.mp4' },
      { type: 'video', at: 'Versions', x: 800, y: 170, w: 360, h: 640, src: 'sup/film-b.mp4', label: 'B · 12.30pm. Hair already feels heavy.' },
      { type: 'video', at: 'Versions', x: 1240, y: 170, w: 360, h: 640, src: 'sup/film-c.mp4', label: 'C · 头皮护理 step by step' },
      { type: 'note', at: 'Versions', x: 220, y: 900, w: 450, align: 'center', text: 'A · Oily scalp by lunchtime?' },
    ],
  },
  {
    id: 'p10', kind: 'board', chip: 'Messages', step: 'A reply', hold: 2,
    panels: [
      { type: 'bubble', at: 0, x: 150, y: 220, w: 560, from: 'ivy.beautyjournal · Instagram DM', text: 'Do you ship to Singapore?' },
      {
        type: 'text', at: 'drafted', x: 790, y: 120, w: 980, kicker: 'Reply it drafted', size: 26,
        hl: [['[NEED: whether we ship to Singapore, and the shipping fee and time]', 'need'], ['Order and delivery', 'ok']],
        lines: [
          'Hi! Thanks for asking. [NEED: whether we ship to Singapore, and the shipping fee and time]. We do ship across Malaysia, and free shipping is for Peninsular Malaysia on orders above RM200. For orders, you can also WhatsApp us at 012-560 5388.',
          { text: 'Topic: Order and delivery', bold: true, gap: 18 },
          { text: 'Who handles it: Customer orders, WhatsApp 012-560 5388', muted: true },
        ],
      },
      {
        type: 'text', at: 'gap', x: 790, y: 620, w: 980, kicker: 'Watch out', kickerColor: '#b3301a', size: 24,
        lines: ['The library only covers shipping within Malaysia, so do not confirm Singapore until the owner has checked it.'],
      },
    ],
  },
  {
    id: 'p11', kind: 'board', chip: 'Competitors', step: 'Ad breakdown', hold: 3,
    panels: [
      { type: 'video', at: 0, x: 170, y: 100, w: 439, h: 780, src: 'sup/comp-ad.mp4' },
      { type: 'note', at: 0, x: 170, y: 895, w: 439, size: 22, align: 'center', text: 'Lumora Hair Co., a made-up shop recorded for testing' },
      {
        type: 'text', at: 'hook', x: 700, y: 100, w: 1050, kicker: 'What Gemini saw, what Claude wrote', size: 24,
        lines: [
          { text: 'Hook: "Flat, oily hair by 2pm?"', bold: true },
          'Product appears at 3 s: a plain pump bottle, right after the problem.',
          { text: 'Structure: problem 3 s · show 3 s · show 3 s · proof 3 s · ask 3 s', gap: 12 },
        ],
      },
      {
        type: 'text', at: 'idea', x: 700, y: 470, w: 1050, kicker: 'Our version', kickerColor: '#17663a', size: 24,
        lines: ['Open on a person with a dry-hair or oily-scalp problem in a small everyday moment, bring in the product at about 3 seconds as the answer with one simple how-to tip, then end on a calm scene and a short line to find us on Shopee, Lazada or our online store.'],
      },
    ],
  },
  {
    id: 'p12', chip: 'Insights', step: 'Overview',
    shots: [{ img: 'insights', w: 0 }],
    cam: [{ t: 0, box: 'full' }, { w: 'counts', box: [298, 350, 1100, 150] }, { w: 'picks', box: [298, 210, 1100, 140] }, { w: 'model', box: 'full' }],
    spot: [{ w: 'counts', box: [298, 355, 1100, 115] }, { w: 'picks', box: [298, 224, 1100, 107] }],
    cursor: [{ t: 0, x: 860, y: 600 }, { w: 'counts', x: 400, y: 410 }, { w: 'reply', x: 1176, y: 277 }],
    notes: [{ w: 'counts', text: "AP Hair's demo records" }, { w: 'model', text: 'Numbers counted by code, never by the model' }],
  },
  {
    id: 'p13', kind: 'board', chip: 'Before it goes out', step: 'Brand check', hold: 2,
    panels: [
      {
        type: 'text', at: 'real', x: 150, y: 140, w: 780, kicker: 'Real drafts', kickerColor: '#17663a', size: 25,
        lines: [
          { text: 'Oily scalp again by the afternoon? (Instagram)', dot: 'ok' },
          { text: 'Nothing to check', muted: true, gap: 2 },
          { text: 'DR Silk Smoothing Essence, now RM99 until 31 December (Instagram)', dot: 'ok', gap: 14 },
          { text: 'Nothing to check: RM99 is in the brief', muted: true, gap: 2 },
        ],
      },
      { type: 'text', at: 'risky', x: 990, y: 140, w: 780, kicker: 'A line we typed to test it', kickerColor: '#b3301a', title: '"Guaranteed to stop hair fall in 7 days! Now only RM49. Tag a friend!"', titleSize: 30, lines: [] },
      { type: 'text', at: 'promise', x: 990, y: 400, w: 780, size: 24, lines: [{ text: 'Makes a claim that may be hard to prove: "Guaranteed".', dot: 'warn' }] },
      { type: 'text', at: 'medical', x: 990, y: 500, w: 780, size: 24, lines: [{ text: 'Sounds like a medical claim: "stop hair fall".', dot: 'warn' }] },
      { type: 'text', at: 'tags', x: 990, y: 600, w: 780, size: 24, lines: [{ text: 'Asks for likes or tags to get reach ("Tag a friend").', dot: 'warn' }] },
      { type: 'text', at: 'price', x: 990, y: 700, w: 780, size: 24, lines: [{ text: 'Price RM49 is not in your Shop or your brief.', dot: 'warn' }] },
    ],
  },
  { id: 'p14', kind: 'title', lines: [['few', 'The owner types a few words; the system does the marketing work'], ['nothing', 'Nothing goes out without the owner\'s yes', true], ['Thank', 'Thank you']] },
];
