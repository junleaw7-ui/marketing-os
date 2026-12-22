// The loop film (22 Dec 2026, round 2: set up, owner approves, competitors
// and trends added; Plan my week, the video plan and the reply board out): under 4 minutes, played again and again
// beside the poster. No chapter cards, no "how a job runs" (the poster shows
// it), no Chinese on screen, and it ends on Make, Check, Post, Learn and the
// Marketing OS name. Boxes are page pixels of the 1440x810 shots in
// public/shots (boxes.json); times are spoken words: w:'post#2' is the second
// "post", d adds seconds. Board panels are stage pixels (1920x1080).
import { SCENES as HOW } from '../how/scenes';
import { SCENES as SUP } from '../sup/scenes';

const FULL = 'full';
const h = (id) => HOW.find((s) => s.id === id);
const p = (id) => SUP.find((s) => s.id === id);
const as = (s, id, more = {}) => ({ ...s, id, ...more });

const XMAS = 'Gift idea for the one who loves a good hair wash 🎄 IDEX Premium Scalp Massaging Brush (RM29.90) and Mini Wooden Massage Comb (RM29.90)…';

export const SCENES = [
  as(h('h01'), 'l01'),
  {
    ...p('p02'), id: 'l02',
    panels: p('p02').panels.map((x) => (x.at === 'afraid' ? { ...x, at: 'fear' } : x)),
  },
  {
    id: 'l27', chip: 'Business', step: 'Set up', hold: 1.2,
    shots: [{ img: 'onboard', w: 0 }, { img: 'profile', w: 'fills', d: -0.2 }, { img: 'shop', w: 'profile', d: 0.2 }],
    cam: [{ t: 0, box: [298, 100, 720, 330] }, { w: 'fills', d: -0.2, box: [298, 180, 1100, 520] }, { w: 'profile', d: 0.2, box: FULL }],
    spot: [
      { w: 'photos', box: [319, 155, 678, 70] }, { w: 'website', box: [345, 242, 652, 42] },
      { w: 'fills', box: [338, 425, 580, 250] }, { w: 'profile', d: 0.3, box: [298, 385, 1100, 360] },
    ],
    cursor: [{ t: 0, x: 900, y: 600 }, { w: 'photos', x: 600, y: 190 }, { w: 'website', x: 930, y: 260, click: true }, { w: 'fills', x: 700, y: 520 }, { w: 'profile', d: 0.3, x: 1080, y: 560 }],
  },
  as(h('h02'), 'l03'),
  as(h('h03'), 'l04', {
    cam: [{ t: 0, box: [1000, 20, 440, 230] }, { w: 'New#2', d: 0.4, box: FULL }, { w: 'Pick', box: [190, 290, 1060, 240] }, { w: 'Then', box: FULL }],
  }),
  {
    id: 'l05', chip: 'Posts', step: 'Your posts',
    shots: [{ img: 'postsend', w: 0 }, { img: 'post', w: 'Open' }],
    cam: [{ t: 0, box: [300, 0, 1100, 420] }, { w: 'Open', box: FULL }, { w: 'three', box: [320, 90, 1060, 560] }],
    spot: [
      { w: 'grouped', box: [321, 84, 1054, 270] },
      { w: 'words', box: [738, 261, 620, 157] }, { w: 'picture', box: [337, 236, 380, 380] }, { w: 'post#1', box: [738, 428, 620, 147] },
    ],
    cursor: [{ t: 0, x: 900, y: 700 }, { w: 'grouped', x: 420, y: 94 }, { w: 'Open', x: 700, y: 103, click: true }, { w: 'words', x: 900, y: 330 }, { w: 'picture', x: 520, y: 420 }, { w: 'post#1', x: 900, y: 490 }],
  },
  {
    id: 'l06', kind: 'board', chip: 'Real output', step: 'Caption', hold: 0.6,
    panels: [
      { type: 'phone', at: 0, x: 240, y: 90, w: 500, mediaH: 625, img: 'sup/xmas-post.jpg', caption: XMAS },
      {
        type: 'text', at: 'caption', x: 820, y: 130, w: 880, kicker: 'Caption it wrote', size: 27,
        hl: [['IDEX Premium Scalp Massaging Brush (RM29.90)', 'ok'], ['Mini Wooden Massage Comb (RM29.90)', 'ok']],
        lines: [
          'Gift idea for the one who loves a good hair wash 🎄 IDEX Premium Scalp Massaging Brush (RM29.90) and Mini Wooden Massage Comb (RM29.90). Small, useful, and they get used every day.',
          { text: '#christmasgift #giftideas #aphair', muted: true, gap: 14 },
        ],
      },
      {
        type: 'text', at: 'products', x: 820, y: 560, w: 880, kicker: 'From the Shop', kickerColor: '#17663a', size: 25,
        lines: [
          { text: 'IDEX Premium Scalp Massaging Brush · RM 29.90', dot: 'ok' },
          { text: 'IDEX Mini Wooden Massage Comb · RM 29.90', dot: 'ok' },
        ],
      },
    ],
  },
  {
    id: 'l07', chip: 'Posts', step: 'Photo',
    shots: [{ img: 'post', w: 0 }, { img: 'change', w: 'icon', d: 0.4 }, { img: 'shelves', w: 'sorted' }],
    cam: [{ t: 0, box: [330, 400, 420, 260] }, { w: 'icon', d: 0.5, box: FULL }, { w: 'Pick', box: [190, 560, 1060, 220] }, { w: 'sorted', box: [200, 560, 1040, 250] }, { w: 'make', box: [190, 400, 1060, 160] }],
    spot: [
      { w: 'icon', box: [636, 574, 38, 38] }, { w: 'Pick', box: [198, 626, 252, 120] },
      { w: 'product', box: [219, 608, 161, 30] }, { w: 'AI#1', box: [382, 608, 119, 30] }, { w: 'videos', box: [503, 608, 178, 30] },
      { w: 'make', box: [726, 421, 252, 121] },
    ],
    cursor: [{ t: 0, x: 560, y: 520 }, { w: 'icon', x: 655, y: 593, click: true }, { w: 'Pick', x: 330, y: 686, click: true }, { w: 'videos', x: 590, y: 623 }, { w: 'make', x: 850, y: 480 }],
  },
  as(p('p07'), 'l08', { chip: 'Real output', step: 'AI photos', hold: 0.5 }),
  {
    id: 'l09', chip: 'Posts', step: 'Video',
    shots: [{ img: 'adfilm', w: 0 }],
    cam: [{ t: 0, box: FULL }, { w: 'five', box: [200, 100, 1050, 330] }, { w: 'opening', box: [200, 280, 1050, 300] }, { w: 'rest', box: FULL }],
    spot: [
      { w: 'five', box: [217, 155, 426, 28] }, { w: 'kind', box: [217, 224, 381, 32] },
      { w: 'opening', box: [217, 503, 1002, 42] }, { w: 'storyboard', box: [217, 155, 426, 28] },
    ],
    cursor: [{ t: 0, x: 900, y: 650 }, { w: 'five', x: 430, y: 169 }, { w: 'kind', x: 281, y: 240, click: true }, { w: 'opening', x: 720, y: 524 }],
    notes: [{ w: 'rest', text: 'Back and × Stop on every step' }],
  },
  {
    id: 'l11', kind: 'board', chip: 'Real output', step: 'The video', hold: 1.0,
    panels: [
      { type: 'video', at: 0, x: 380, y: 90, w: 450, h: 800, src: 'sup/film-a.mp4' },
      { type: 'note', at: 'Versions', x: 380, y: 900, w: 450, align: 'center', text: 'A · Oily scalp by lunchtime?' },
      { type: 'video', at: 'Versions', x: 1000, y: 170, w: 400, h: 711, src: 'sup/film-b.mp4', label: 'B · 12.30pm. Hair already feels heavy.' },
    ],
  },
  {
    id: 'l12', chip: 'Posts', step: 'Ready to post',
    shots: [{ img: 'postsend', w: 0 }, { img: 'ready', w: 'Ready', d: -0.2 }],
    cam: [
      { t: 0, box: [300, 400, 1100, 410] }, { w: 'Now', box: [700, 690, 700, 120] }, { w: 'Ready', box: FULL },
      { w: 'exactly', box: [313, 120, 380, 620] }, { w: 'press#2', box: [690, 80, 460, 150] }, { w: 'Facebook', box: FULL },
    ],
    spot: [
      { w: 'Now', box: [756, 756, 87, 36] }, { w: 'press', box: [1227, 753, 116, 42] }, { w: 'Ready', d: -0.2, box: null },
      { w: 'exactly', box: [313, 133, 380, 602] }, { w: 'press#2', box: [715, 169, 123, 42] },
    ],
    cursor: [
      { t: 0, x: 1000, y: 600 }, { w: 'Now', x: 800, y: 774, click: true }, { w: 'press', x: 1285, y: 774, click: true },
      { w: 'exactly', x: 520, y: 450 }, { w: 'press#2', x: 775, y: 190, click: true },
    ],
    notes: [{ w: 'Facebook', text: 'Facebook, Instagram, email: by themselves' }],
  },
  {
    id: 'l28', chip: 'Team', step: 'Owner approves',
    shots: [{ img: 'askowner', w: 0 }, { img: 'ready', w: 'approves', d: -0.3 }],
    cam: [{ t: 0, box: FULL }, { w: 'worker', box: [300, 40, 840, 400] }, { w: 'reason', box: FULL }],
    spot: [{ w: 'asks', box: [715, 169, 158, 42] }, { w: 'approves', box: [715, 169, 123, 42] }],
    cursor: [{ t: 0, x: 1000, y: 600 }, { w: 'asks', x: 790, y: 190, click: true }, { w: 'approves', x: 775, y: 190, click: true }],
    notes: [{ w: 'worker', text: 'Seen by a worker' }, { w: 'approves', text: 'Seen by the owner' }, { w: 'reason', text: 'Sent back: change it and ask again' }],
  },
  {
    id: 'l13', chip: 'Posts', step: 'Ready to send',
    shots: [{ img: 'readywa', w: 0 }],
    cam: [{ t: 0, box: [300, 180, 840, 460] }, { w: 'message', box: [300, 240, 400, 390] }, { w: 'copies', box: [700, 400, 440, 100] }, { w: 'send', box: [300, 180, 840, 460] }],
    spot: [{ w: 'message', box: [311, 287, 380, 326] }, { w: 'copies', box: [753, 440, 278, 42] }],
    cursor: [{ t: 0, x: 1000, y: 650 }, { w: 'copies', x: 890, y: 461, click: true }],
  },
  as(p('p13'), 'l14', { hold: 0.6 }),
  as(h('h08'), 'l16', {
    spot: [{ w: 'every', box: [299, 262, 1099, 546] }, { w: 'coloured', box: [312, 217, 704, 34] }, { w: 'Christmas', box: [1112, 692, 112, 24] }],
  }),
  as(h('h09'), 'l17', {
    hold: 0.8,
    spot: [{ w: 'Messages', box: [298, 120, 960, 44] }, { w: 'reply', box: [814, 305, 570, 86] }, { w: 'gap', box: [653, 671, 109, 28] }],
    cursor: [{ t: 0, x: 860, y: 700 }, { w: 'reply', x: 1100, y: 420 }, { w: 'gap', x: 705, y: 685 }],
  }),
  as(h('h10'), 'l19'),
  as(h('h11'), 'l20', {
    spot: [{ w: 'Everyone', box: [298, 232, 1100, 570] }, { w: 'status', box: [596, 232, 186, 570] }],
  }),
  as(h('h12'), 'l21', {
    cam: [{ t: 0, box: FULL }, { w: 'views', box: [298, 350, 1100, 150] }, { w: 'top', box: [298, 210, 1100, 140] }],
    spot: [{ w: 'views', box: [298, 355, 1100, 115] }, { w: 'top', box: [298, 224, 1100, 107] }],
    cursor: [{ t: 0, x: 860, y: 600 }, { w: 'views', x: 400, y: 410 }, { w: 'first', x: 1176, y: 277, click: true }],
    notes: [{ w: 'views', text: "AP Hair's demo records" }],
  }),
  {
    id: 'l29', chip: 'Insights', step: 'Competitors and trends',
    shots: [{ img: 'competitors', w: 0 }, { img: 'trends', w: 'Find', d: -0.3 }],
    cam: [{ t: 0, box: FULL }, { w: 'new', box: [298, 270, 1100, 330] }, { w: 'Find', d: -0.3, box: FULL }, { w: 'fits', box: [298, 540, 1100, 260] }],
    spot: [
      { w: 'Competitors', box: [298, 105, 1003, 50] }, { w: 'new', box: [300, 328, 1100, 258] }, { w: 'link', box: [416, 364, 44, 24] },
      { w: 'Find', box: [321, 175, 182, 40] }, { w: 'fits', box: [313, 686, 330, 38] },
    ],
    cursor: [{ t: 0, x: 900, y: 650 }, { w: 'new', x: 1110, y: 357 }, { w: 'link', x: 436, y: 376 }, { w: 'Find', x: 410, y: 195, click: true }, { w: 'fits', x: 470, y: 705 }],
  },
  as(p('p11'), 'l23', { chip: 'Real output', step: 'Competitor ad', hold: 0.75 }),
  as(h('h13'), 'l22', {
    cam: [{ t: 0, box: FULL }, { w: 'trends', box: [298, 95, 520, 60] }, { w: 'Press', box: [300, 100, 1100, 300] }],
    spot: [{ w: 'trends', box: [359, 110, 79, 30] }, { w: 'customers', box: [693, 110, 104, 30] }, { w: 'competitor', box: [557, 110, 133, 30] }, { w: 'Press', box: [315, 337, 272, 42] }],
    cursor: [{ t: 0, x: 860, y: 600 }, { w: 'trends', x: 398, y: 125 }, { w: 'customers', x: 745, y: 125 }, { w: 'Press', x: 450, y: 358, click: true }],
  }),
  as(h('h14'), 'l24', {
    notes: [{ w: 'limits', text: 'Your limits: Settings → Ads and videos' }, { w: 'approve', text: 'Tried in Test mode: no real ad or money yet' }],
  }),
  as(h('h15'), 'l25', {
    spot: [{ w: 'Ask#1', box: [1372, 742, 48, 48] }, { w: 'next', box: [1043, 114, 370, 136] }],
    cursor: [{ t: 0, x: 1200, y: 650 }, { w: 'Ask#1', x: 1396, y: 766, click: true }, { w: 'next', x: 1220, y: 182 }],
  }),
  as(h('h16'), 'l26'),
];
