// The owner's how-to, updated 22 Dec 2026. Boxes are page pixels of the
// 1440x810 shots (tools/shots2.py writes boxes.json beside them); times are
// spoken words: w:'post#2' is the second "post", d adds seconds.
const FULL = 'full';

export const SCENES = [
  { id: 'h01', kind: 'open' },
  {
    id: 'h02', chip: 'Home', step: 'Start here',
    shots: [{ img: 'home', w: 0 }],
    cam: [{ t: 0, box: FULL }, { w: 'Do', box: [298, 205, 1100, 107] }, { w: 'Below', box: [298, 336, 1100, 202] }, { w: 'week', box: [298, 563, 1100, 247] }],
    spot: [{ w: 'Do', box: [298, 205, 1100, 107] }, { w: 'Below', box: [298, 336, 1100, 202] }, { w: 'week', box: [298, 563, 1100, 120] }],
    cursor: [{ t: 0, x: 860, y: 720 }, { w: 'thing', x: 1310, y: 259 }, { w: 'Below', x: 560, y: 450 }, { w: 'week', x: 700, y: 650 }],
  },
  {
    id: 'h03', chip: 'New post', step: 'Make',
    shots: [{ img: 'home', w: 0 }, { img: 'newpost', w: 'New#2', d: 0.35 }],
    cam: [{ t: 0, box: [1000, 20, 440, 230] }, { w: 'New#2', d: 0.4, box: FULL }, { w: 'Pick', box: [190, 290, 1060, 240] }, { w: 'Then', box: FULL }],
    spot: [
      { w: 'promote', box: [203, 360, 248, 157] }, { w: 'share', box: [465, 360, 248, 157] },
      { w: 'short', box: [727, 360, 248, 157] }, { w: 'answer', box: [989, 360, 248, 157] },
    ],
    cursor: [{ t: 0, x: 1180, y: 160 }, { w: 'New#2', x: 1335, y: 65, click: true }, { w: 'promote', x: 330, y: 440 }, { w: 'share', x: 590, y: 440 }, { w: 'short', x: 850, y: 440 }, { w: 'answer', x: 1110, y: 440 }],
  },
  {
    id: 'h04', chip: 'Posts', step: 'Your post',
    shots: [{ img: 'post', w: 0 }],
    cam: [{ t: 0, box: FULL }, { w: 'four', box: [320, 140, 1060, 560] }],
    spot: [
      { w: 'words', box: [738, 261, 620, 157] }, { w: 'picture', box: [334, 236, 390, 390] },
      { w: 'post#2', box: [738, 428, 620, 147] }, { w: 'results', box: [738, 585, 620, 102] }, { w: 'Read', box: [738, 261, 620, 157] },
    ],
    cursor: [{ t: 0, x: 1000, y: 700 }, { w: 'words', x: 900, y: 330 }, { w: 'picture', x: 520, y: 420 }, { w: 'post#2', x: 900, y: 490 }, { w: 'results', x: 900, y: 630 }, { w: 'Read', x: 1000, y: 340 }],
  },
  {
    id: 'h05', chip: 'Posts', step: 'Photo',
    shots: [{ img: 'post', w: 0 }, { img: 'change', w: 'icon', d: 0.4 }, { img: 'shelves', w: 'sorted' }],
    cam: [{ t: 0, box: [330, 400, 420, 260] }, { w: 'icon', d: 0.5, box: FULL }, { w: 'sorted', box: [200, 560, 1040, 250] }, { w: 'make', box: [190, 400, 1060, 160] }],
    spot: [
      { w: 'icon', box: [636, 574, 38, 38] }, { w: 'Pick', box: [198, 421, 252, 121] },
      { w: 'product', box: [219, 608, 161, 30] }, { w: 'AI#1', box: [382, 608, 119, 30] }, { w: 'films', box: [503, 608, 168, 30] },
      { w: 'Two', box: [210, 666, 1020, 150] }, { w: 'make', box: [726, 421, 252, 121] },
    ],
    cursor: [{ t: 0, x: 560, y: 520 }, { w: 'icon', x: 655, y: 593, click: true }, { w: 'Pick', x: 330, y: 480, click: true }, { w: 'films', x: 590, y: 623 }, { w: 'Two', x: 800, y: 740 }, { w: 'make', x: 850, y: 480 }],
  },
  {
    id: 'h06', chip: 'Posts', step: 'Ad film',
    shots: [{ img: 'adfilm', w: 0 }],
    cam: [{ t: 0, box: FULL }, { w: 'opening', box: [210, 60, 1020, 210] }, { w: 'storyboard', box: [210, 260, 1020, 330] }, { w: 'first', box: [700, 600, 540, 150] }, { w: 'Back', box: [210, 130, 600, 160] }, { w: 'Stop', box: FULL }],
    spot: [
      { w: 'opening', box: [217, 101, 427, 28] }, { w: 'storyboard', box: [217, 275, 1002, 300] },
      { w: 'first', box: [945, 685, 262, 42] }, { w: 'Back', box: [217, 225, 80, 36] },
    ],
    cursor: [{ t: 0, x: 900, y: 500 }, { w: 'opening', x: 330, y: 115 }, { w: 'storyboard', x: 600, y: 420 }, { w: 'first', x: 1075, y: 706 }, { w: 'Back', x: 257, y: 243, click: true }],
    notes: [{ w: 'Stop', text: '× Stop sits beside every step that is working' }],
  },
  {
    id: 'h07', chip: 'Posts', step: 'Post',
    shots: [{ img: 'postsend', w: 0 }],
    cam: [{ t: 0, box: FULL }, { w: 'Now', box: [730, 340, 660, 140] }, { w: 'brand', box: [320, 150, 1060, 320] }, { w: 'Facebook', box: FULL }],
    spot: [{ w: 'Now', box: [756, 400, 174, 36] }, { w: 'press', box: [1227, 397, 116, 42] }, { w: 'brand', box: [738, 163, 620, 182] }],
    cursor: [{ t: 0, x: 1000, y: 650 }, { w: 'Now', x: 800, y: 418, click: true }, { w: 'press', x: 1285, y: 418, click: true }],
    notes: [{ w: 'brand', text: 'The brand check runs before it goes out' }, { w: 'Facebook', text: 'Facebook, Instagram, email: by themselves' }, { w: 'WhatsApp', text: 'Other apps: words copied, app opened' }],
  },
  {
    id: 'h08', chip: 'Business', step: 'Calendar',
    shots: [{ img: 'calendar', w: 0 }],
    cam: [{ t: 0, box: FULL }, { w: 'coloured', box: [300, 200, 740, 70] }, { w: 'Festive', box: [920, 560, 480, 230] }],
    spot: [{ w: 'every', box: [381, 240, 1018, 560] }, { w: 'coloured', box: [312, 217, 704, 34] }, { w: 'Christmas', box: [1112, 692, 112, 24] }],
    cursor: [{ t: 0, x: 860, y: 520 }, { w: 'coloured', x: 560, y: 234 }, { w: 'Christmas', x: 1160, y: 704 }],
  },
  {
    id: 'h09', chip: 'Messages', step: 'Reply',
    shots: [{ img: 'inbox', w: 0 }],
    cam: [{ t: 0, box: FULL }, { w: 'reply', box: [640, 180, 760, 420] }, { w: 'gap', box: [640, 480, 760, 240] }],
    spot: [
      { w: 'Messages', box: [298, 120, 960, 44] }, { w: 'reply', box: [800, 270, 590, 80] },
      { w: 'gap', box: [653, 671, 109, 28] }, { w: 'Send', box: [1296, 533, 89, 44] },
    ],
    cursor: [{ t: 0, x: 860, y: 700 }, { w: 'reply', x: 1000, y: 330 }, { w: 'gap', x: 705, y: 685 }, { w: 'Send', x: 1340, y: 555, click: true }],
  },
  {
    id: 'h10', chip: 'Settings', step: 'Auto-reply',
    shots: [{ img: 'autoreply', w: 0 }],
    cam: [{ t: 0, box: FULL }, { w: 'switch', box: [300, 170, 1100, 330] }],
    spot: [{ w: 'switch', box: [1266, 229, 109, 210] }, { w: 'facts', box: [300, 175, 1096, 300] }],
    cursor: [{ t: 0, x: 860, y: 650 }, { w: 'switch', x: 1320, y: 252, click: true }],
  },
  {
    id: 'h11', chip: 'Customers', step: 'Who writes in',
    shots: [{ img: 'customers', w: 0 }],
    cam: [{ t: 0, box: FULL }, { w: 'status', box: [298, 230, 700, 420] }],
    spot: [{ w: 'Everyone', box: [298, 250, 1100, 560] }, { w: 'status', box: [660, 250, 140, 540] }],
    cursor: [{ t: 0, x: 860, y: 140 }, { w: 'status', x: 720, y: 300 }, { w: 'talking', x: 720, y: 420 }, { w: 'bought', x: 720, y: 470 }],
  },
  {
    id: 'h12', chip: 'Insights', step: 'Overview',
    shots: [{ img: 'insights', w: 0 }],
    cam: [{ t: 0, box: FULL }, { w: 'views', box: [298, 350, 1100, 150] }, { w: 'Again', box: [298, 210, 1100, 140] }],
    spot: [{ w: 'views', box: [298, 355, 1100, 115] }, { w: 'Again', box: [298, 224, 1100, 107] }],
    cursor: [{ t: 0, x: 860, y: 600 }, { w: 'views', x: 400, y: 410 }, { w: 'top', x: 1176, y: 277, click: true }],
  },
  {
    id: 'h13', chip: 'Business', step: 'Ideas',
    shots: [{ img: 'ideas', w: 0 }],
    cam: [{ t: 0, box: FULL }, { w: 'trends', box: [298, 95, 520, 60] }, { w: 'Press', box: [300, 190, 1100, 230] }],
    spot: [{ w: 'trends', box: [359, 110, 79, 30] }, { w: 'customers', box: [693, 110, 104, 30] }, { w: 'competitor', box: [557, 110, 133, 30] }, { w: 'Press', box: [315, 357, 272, 42] }],
    cursor: [{ t: 0, x: 860, y: 600 }, { w: 'trends', x: 398, y: 125 }, { w: 'customers', x: 745, y: 125 }, { w: 'Press', x: 450, y: 378, click: true }],
  },
  {
    id: 'h14', chip: 'Insights', step: 'Ads',
    shots: [{ img: 'ads', w: 0 }],
    cam: [{ t: 0, box: FULL }, { w: 'Pick', box: [900, 90, 540, 180] }, { w: 'limits', box: FULL }],
    spot: [{ w: 'Pick', box: [1231, 106, 167, 42] }, { w: 'limits', box: [298, 140, 1100, 300] }],
    cursor: [{ t: 0, x: 860, y: 600 }, { w: 'Pick', x: 1314, y: 127, click: true }],
    notes: [{ w: 'limits', text: 'Your limits: Settings → Ads and videos' }],
  },
  {
    id: 'h15', chip: 'Any page', step: 'Ask AI',
    shots: [{ img: 'home', w: 0 }, { img: 'askai', w: 'ask#2', d: -0.3 }],
    cam: [{ t: 0, box: [1100, 600, 340, 210] }, { w: 'ask#2', box: [1000, 0, 440, 810] }],
    spot: [{ w: 'Ask#1', box: [1320, 746, 100, 44] }, { w: 'next', box: [1043, 114, 370, 136] }],
    cursor: [{ t: 0, x: 1200, y: 650 }, { w: 'Ask#1', x: 1370, y: 768, click: true }, { w: 'next', x: 1220, y: 182 }],
  },
  { id: 'h16', kind: 'close' },
];
