// What happens in each scene. Boxes and points are in page pixels of the
// 1440x810 screen the shots were taken at. Times are spoken words: w:'black'
// is when "black" is said, w:'make#2' the second "make"; d adds seconds.
const FULL = 'full';

export const SCENES = [
  { id: 's01', kind: 'open' },
  {
    id: 's02', chip: 'Home', step: 'Start here',
    shots: [{ img: 'home', w: 0 }],
    cam: [{ t: 0, box: FULL }, { w: 'black', box: [298, 205, 1100, 106] }, { w: 'Under', box: [298, 330, 1100, 180] }],
    spot: [
      { w: 'black', box: [298, 205, 1100, 106] },
      { w: 'posts', box: [298, 366, 360, 132] },
      { w: 'AI', box: [668, 366, 360, 132] },
      { w: 'customers', box: [1038, 366, 360, 132] },
    ],
    cursor: [{ t: 0, x: 860, y: 720 }, { w: 'first', x: 1310, y: 259, click: true }, { w: 'posts', x: 520, y: 470 }, { w: 'customers', x: 1200, y: 430 }],
  },
  {
    id: 's03', chip: 'New post', step: 'Step 1 of 3 · Make',
    shots: [{ img: 'home', w: 0 }, { img: 'newpost', w: 'New#2', d: 0.35 }, { img: 'brief', w: 'Then' }],
    cam: [
      { t: 0, box: [980, 20, 460, 250] },
      { w: 'New#2', d: 0.4, box: FULL },
      { w: 'Pick', box: [190, 280, 1080, 250] },
      { w: 'Then', box: FULL },
      { w: 'press#2', d: -0.4, box: [900, 600, 540, 210] },
    ],
    spot: [
      { w: 'promote', box: [203, 360, 248, 158] },
      { w: 'share', box: [465, 360, 248, 158] },
      { w: 'short', box: [727, 360, 248, 158] },
      { w: 'answer', box: [989, 360, 248, 158] },
      { w: 'where', box: [196, 108, 560, 144] },
      { w: 'product', box: [196, 278, 1047, 470] },
      { w: 'Write', box: [1076, 752, 168, 52] },
    ],
    cursor: [
      { t: 0, x: 1100, y: 220 }, { w: 'press', x: 1335, y: 65, click: true },
      { w: 'promote', x: 330, y: 470, click: true },
      { w: 'where', x: 260, y: 200 }, { w: 'product', x: 640, y: 420 },
      { w: 'Write', x: 1160, y: 778, click: true },
    ],
  },
  {
    id: 's04', chip: 'Posts', step: 'Step 2 of 3 · Check',
    shots: [{ img: 'post', w: 0 }],
    cam: [{ t: 0, box: FULL }, { w: 'four', box: [720, 395, 660, 95] }, { w: 'Read', box: [738, 506, 620, 180] }],
    spot: [
      { w: 'words', box: [712, 418, 88, 64] },
      { w: 'picture', box: [926, 418, 90, 64] },
      { w: 'post#2', box: [1082, 418, 88, 64] },
      { w: 'results', box: [1300, 418, 70, 64] },
      { w: 'Read', box: [738, 506, 620, 180] },
    ],
    cursor: [{ t: 0, x: 600, y: 300 }, { w: 'Read', x: 1000, y: 580 }, { w: 'Change', x: 808, y: 665 }],
    notes: [{ w: 'press', text: 'Happy with it? Press Use this' }],
  },
  {
    id: 's05', chip: 'Posts', step: 'Step 2 of 3 · Check',
    shots: [{ img: 'post', w: 0 }],
    cam: [{ t: 0, box: [300, 300, 1100, 510] }, { w: 'AI', box: [330, 420, 400, 390] }],
    spot: [{ w: 'AI', box: [339, 484, 378, 326] }],
    notes: [{ w: 'product#2', text: 'The product stays your real one' }, { w: 'check', text: 'You check every AI picture' }],
  },
  {
    id: 's06', chip: 'Posts', step: 'Step 3 of 3 · Post',
    shots: [{ img: 'post2', w: 0 }],
    cam: [{ t: 0, box: FULL }, { w: 'choose', d: -0.6, box: [738, 198, 620, 130] }],
    spot: [{ w: 'Now', box: [754, 268, 180, 42] }, { w: 'press', box: [1226, 266, 120, 46] }],
    cursor: [
      { t: 0, x: 1000, y: 500 }, { w: 'Now', x: 799, y: 289, click: true },
      { w: 'At', x: 887, y: 289, click: true }, { w: 'Post', x: 1285, y: 288, click: true },
    ],
    notes: [
      { w: 'brand', text: 'A brand check runs first' },
      { w: 'Facebook', text: 'Facebook, Instagram, email: go out by themselves' },
      { w: 'WhatsApp', text: 'WhatsApp: you send it, step by step' },
    ],
  },
  {
    id: 's07', chip: 'Calendar', step: 'Plan',
    shots: [{ img: 'calendar', w: 0 }],
    cam: [{ t: 0, box: FULL }, { w: 'coloured', box: [300, 210, 760, 60] }, { w: 'Festive', box: [920, 550, 480, 260] }],
    spot: [{ w: 'coloured', box: [314, 220, 696, 30] }, { w: 'Christmas', box: [1112, 696, 90, 22] }],
  },
  {
    id: 's08', chip: 'Messages', step: 'Answer',
    shots: [{ img: 'whatsapp', w: 0 }],
    cam: [{ t: 0, box: [0, 380, 700, 380] }, { w: 'come', box: FULL }, { w: 'Press', box: [640, 570, 760, 200] }],
    spot: [{ w: 'Messages', d: 0.3, box: [40, 498, 205, 196] }, { w: 'Inbox', box: [300, 128, 1098, 636] }, { w: 'Draft', box: [652, 726, 122, 30] }, { w: 'send', box: [1296, 627, 89, 44] }],
    cursor: [{ t: 0, x: 400, y: 600 }, { w: 'Instagram', x: 90, y: 545 }, { w: 'Draft', x: 713, y: 741, click: true }, { w: 'send', x: 1340, y: 649, click: true }],
  },
  {
    id: 's09', chip: 'Customers', step: 'Your list',
    shots: [{ img: 'customers', w: 0 }],
    cam: [{ t: 0, box: FULL }, { w: 'status', box: [298, 500, 1100, 310] }],
    spot: [{ w: 'status', box: [580, 555, 230, 255] }, { w: 'stop', box: [1284, 555, 114, 255] }],
    cursor: [{ t: 0, x: 700, y: 300 }, { w: 'itself', x: 742, y: 693 }],
    notes: [{ w: 'stop', text: 'Said STOP? Never sent updates again' }],
  },
  {
    id: 's10', chip: 'Insights', step: 'Results',
    shots: [{ img: 'insights', w: 0 }],
    cam: [{ t: 0, box: FULL }, { w: 'numbers', box: [298, 350, 1100, 150] }, { w: 'top', box: [298, 225, 1100, 130] }],
    spot: [
      { w: 'views', box: [298, 360, 268, 128] },
      { w: 'messages', box: [853, 360, 268, 128] },
      { w: 'sales', box: [1131, 360, 268, 128] },
      { w: 'top', box: [298, 238, 1100, 106] },
    ],
    cursor: [{ t: 0, x: 800, y: 650 }, { w: 'next', x: 1306, y: 291, click: true }],
  },
  {
    id: 's11', chip: 'Competitors', step: 'Ideas',
    shots: [{ img: 'competitors', w: 0 }],
    cam: [{ t: 0, box: [298, 110, 1010, 110] }, { w: 'posting', box: [570, 285, 840, 525] }, { w: 'turn', box: [850, 285, 280, 445] }],
    spot: [{ t: 0.4, box: [352, 124, 946, 42] }, { w: 'turn', box: [856, 293, 263, 432] }],
  },
  {
    id: 's12', chip: 'Ads', step: 'Grow',
    shots: [{ img: 'ads', w: 0 }],
    cam: [{ t: 0, box: FULL }, { w: 'Pick', box: [1000, 100, 440, 120] }, { w: 'how', box: [1030, 170, 380, 290] }, { w: 'limits', box: [300, 490, 1100, 190] }],
    spot: [{ w: 'Pick', box: [1231, 122, 166, 40] }, { w: 'how', box: [1048, 266, 340, 40] }, { w: 'approval', box: [430, 560, 120, 60] }],
    cursor: [{ t: 0, x: 900, y: 400 }, { w: 'Pick', x: 1314, y: 141, click: true }, { w: 'how', x: 1200, y: 290 }],
    notes: [{ w: 'limits', text: 'You set the limits' }, { w: 'approval', text: 'Every ad waits for your Approve' }],
  },
  { id: 'loop', kind: 'loop' },
  { id: 's13', kind: 'close' },
];
