// The one guide film (22 Dec 2026): the owner's how-to with the real outputs
// shown right after the step that makes them, in chapters. Screen scenes come
// from films/how, output boards from films/sup (same words, same voice), and
// the chapter cards and Ready windows are new. Boxes are page pixels of the
// 1440x810 shots in public/shots.
import { SCENES as HOW } from '../how/scenes';
import { SCENES as SUP } from '../sup/scenes';

const h = (id) => HOW.find((s) => s.id === id);
const p = (id) => SUP.find((s) => s.id === id);
const as = (s, id, more = {}) => ({ ...s, id, ...more });
const FULL = 'full';

const section = (id, n, title, titleAt, sub, subAt, chapter) =>
  ({ id, kind: 'section', kicker: `Chapter ${n}`, title, titleAt, sub, subAt, hold: 0.8, chapter });

export const SCENES = [
  as(h('h01'), 'g01', { chapter: 'Start' }),
  as(p('p02'), 'g02'),
  as(p('p03'), 'g03'),

  section('g04', 1, 'Make a post', 'follow', 'From a few typed words to posted', 'goes', 'Make a post'),
  as(h('h02'), 'g05'),
  as(h('h03'), 'g06'),
  as(h('h04'), 'g07'),
  as(p('p05'), 'g08', { chip: 'Real output', step: 'Caption' }),
  as(h('h05'), 'g09'),
  as(p('p07'), 'g10', { chip: 'Real output', step: 'AI photos' }),
  as(h('h06'), 'g11'),
  as(p('p08'), 'g12', { chip: 'Real output', step: 'Ad film plan' }),
  as(p('p09'), 'g13', { chip: 'Real output', step: 'Ad film' }),

  section('g14', 2, 'Check and post', 'check', 'Nothing goes out until you say yes', 'out', 'Check and post'),
  {
    id: 'g15', chip: 'Posts', step: 'Ready to post',
    shots: [{ img: 'postsend', w: 0 }, { img: 'ready', w: 'Ready', d: -0.2 }],
    cam: [
      { t: 0, box: FULL }, { w: 'Now', box: [730, 340, 660, 140] }, { w: 'Ready', box: FULL },
      { w: 'same', box: [313, 120, 380, 620] }, { w: 'press#2', box: [690, 80, 460, 150] }, { w: 'Facebook', box: FULL },
    ],
    spot: [
      { w: 'Now', box: [756, 400, 87, 36] }, { w: 'press', box: [1227, 397, 116, 42] }, { w: 'Ready', d: -0.2, box: null },
      { w: 'same', box: [313, 133, 380, 602] }, { w: 'press#2', box: [715, 169, 123, 42] },
    ],
    cursor: [
      { t: 0, x: 1000, y: 650 }, { w: 'Now', x: 800, y: 418, click: true }, { w: 'press', x: 1285, y: 418, click: true },
      { w: 'same', x: 520, y: 450 }, { w: 'press#2', x: 775, y: 190, click: true },
    ],
    notes: [{ w: 'Facebook', text: 'Facebook, Instagram, email: by themselves' }],
  },
  {
    id: 'g16', chip: 'Posts', step: 'Ready to send',
    shots: [{ img: 'readywa', w: 0 }],
    cam: [
      { t: 0, box: [300, 180, 840, 460] }, { w: 'message', box: [300, 240, 400, 390] },
      { w: 'Save', box: [700, 240, 440, 130] }, { w: 'copies', box: [700, 400, 440, 100] }, { w: 'send#2', box: [300, 180, 840, 460] },
    ],
    spot: [{ w: 'message', box: [311, 287, 380, 326] }, { w: 'Save', box: [753, 317, 138, 37] }, { w: 'copies', box: [753, 440, 278, 42] }],
    cursor: [{ t: 0, x: 1000, y: 650 }, { w: 'Save', x: 820, y: 336, click: true }, { w: 'copies', x: 890, y: 461, click: true }],
  },
  as(p('p13'), 'g17'),

  section('g18', 3, 'Plan your week', 'plan', null, null, 'Plan'),
  as(p('p06'), 'g19', { chip: 'Real output', step: 'Plan my week' }),
  as(h('h08'), 'g20'),

  section('g21', 4, 'Answer customers', 'answer', null, null, 'Customers'),
  as(h('h09'), 'g22'),
  as(p('p10'), 'g23', { chip: 'Real output', step: 'A reply' }),
  as(h('h10'), 'g24'),
  as(h('h11'), 'g25'),

  section('g26', 5, 'Learn what works', 'learn', null, null, 'Learn'),
  as(h('h12'), 'g27', { notes: [{ w: 'views', text: "AP Hair's demo records" }] }),
  as(h('h13'), 'g28'),
  as(p('p11'), 'g29', { chip: 'Real output', step: 'Competitor ad' }),
  as(h('h14'), 'g30'),
  as(h('h15'), 'g31'),
  as(h('h16'), 'g32'),
  { id: 'g33', kind: 'title', lines: [['capstone', 'Capstone project · Aw Jun Le', true], ['Thank', 'Thank you']] },
];
