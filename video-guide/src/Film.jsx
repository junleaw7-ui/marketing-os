import React from 'react';
import { AbsoluteFill, Html5Audio, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig, interpolate, Easing, spring } from 'remotion';
import { TransitionSeries, linearTiming } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { loadFont } from '@remotion/google-fonts/InstrumentSans';
import { Board, FlowScene, TitleScene, SectionScene } from './Board';

const { fontFamily } = loadFont('normal', { weights: ['500', '600', '700'], subsets: ['latin'] });

export const FPS = 30;
export const FADE_FRAMES = 15;
const ACC = '#ff5a36';
const INK = '#141414';
// The app window on the stage, and page pixels -> stage pixels.
const WX = 96, WY = 54, WW = 1728, WH = 972, PS = WW / 1440;
const ease = Easing.bezier(0.65, 0, 0.35, 1);

// LEAD: quiet before the voice in each scene; TAIL: quiet after it; FADE:
// frames of cross-fade; CLOSE: the last card's hold (seconds). The loop film
// (22 Dec 2026) uses shorter ones than the guide.
export function makeFilm({ SCENES, TIMING, VOICE, LEAD = 0.5, TAIL = 1.2, FADE = 15, CLOSE = 2.2 }) {
const hasChapters = SCENES.some((s) => s.chapter);
const TOP = hasChapters ? 66 : 26; // chip and notes; lower under a chapter bar
const timingOf = (id) => TIMING.find((t) => t.id === id);
const lead = (s) => (s.kind === 'open' || s.kind === 'title' ? 0.4 : LEAD);
const sceneFrames = (s) => Math.round((lead(s) + timingOf(s.id).secs + TAIL + (s.kind === 'close' ? CLOSE : 0) + (s.hold || 0)) * FPS);
const totalFrames = () => SCENES.reduce((a, s) => a + sceneFrames(s), 0) - FADE * (SCENES.length - 1);

const norm = (w) => String(w).toLowerCase().replace(/[^a-z0-9]/g, '');
// Seconds into the scene of a key: {t} or {w:'word#n', d}
function when(s, k) {
  if (k.t !== undefined) return k.t;
  if (k.w === 0) return 0;
  const [word, nth] = String(k.w).split('#');
  let n = Number(nth || 1);
  const hit = timingOf(s.id).words.find((x) => norm(x.w) === norm(word) && --n === 0);
  if (!hit) throw new Error(`${s.id}: no word "${k.w}"`);
  return lead(s) + hit.ms / 1000 + (k.d || 0);
}
const withTimes = (s, list = []) => list.map((k) => ({ ...k, at: when(s, k) })).sort((a, b) => a.at - b.at);

// ---- camera -------------------------------------------------------------
function camOf(box) {
  if (box === 'full') return { S: 1, cx: 960, cy: 540 };
  const [x, y, w, h] = box;
  const S = Math.max(1, Math.min(2.1, Math.min((1920 * 0.86) / (w * PS), (1080 * 0.7) / (h * PS))));
  let cx = WX + (x + w / 2) * PS, cy = WY + (y + h / 2) * PS;
  const hw = 960 / S, hh = 540 / S;
  cx = Math.min(Math.max(cx, hw), 1920 - hw);
  cy = Math.min(Math.max(cy, hh), 1080 - hh);
  return { S, cx, cy };
}
function along(keys, t, dur, mix) {
  let cur = keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    const start = keys[i].at - (keys[i].early || 0);
    if (t < start) break;
    const p = ease(Math.min(1, (t - start) / dur));
    cur = mix(cur, keys[i].v, p);
  }
  return cur;
}
const lerp = (a, b, p) => a + (b - a) * p;

// ---- pieces -------------------------------------------------------------
function Spot({ items, t, end, shots = [] }) {
  return items.map((k, i) => {
    const next = i + 1 < items.length ? items[i + 1].at : end;
    // a box also ends when the screenshot under it changes
    const swap = shots.find((x) => x.at > k.at + 0.01);
    const to = Math.max(k.at + 0.35, swap ? Math.min(next, swap.at - 0.15) : next);
    const o = interpolate(t, [k.at, k.at + 0.3, to, to + 0.3], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    if (o <= 0 || !k.box) return null;   // box: null ends the one before
    const [x, y, w, h] = k.box;
    return (
      <div key={i} style={{ position: 'absolute', left: x - 6, top: y - 6, width: w + 12, height: h + 12, borderRadius: 12, opacity: o,
        border: `3px solid ${ACC}`, boxShadow: '0 0 0 4000px rgba(20,18,16,0.38), 0 0 24px rgba(255,90,54,0.45)' }} />
    );
  });
}

function Cursor({ keys, t }) {
  if (!keys.length) return null;
  const pos = along(keys.map((k) => ({ at: k.at, early: 0.55, v: { x: k.x, y: k.y } })), t, 0.55, (a, b, p) => ({ x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p) }));
  const clicks = keys.filter((k) => k.click).map((k) => k.at + 0.05);
  const press = clicks.some((c) => t >= c && t < c + 0.18);
  const o = interpolate(t, [0, 0.4], [0, 1], { extrapolateRight: 'clamp' });
  return (
    <>
      {clicks.map((c, i) => {
        const p = (t - c) / 0.5;
        if (p < 0 || p > 1) return null;
        const k = keys.filter((x) => x.click)[i];
        return <div key={i} style={{ position: 'absolute', left: k.x - 28, top: k.y - 28, width: 56, height: 56, borderRadius: 99,
          border: `4px solid ${ACC}`, transform: `scale(${0.3 + p * 1.2})`, opacity: 1 - p }} />;
      })}
      <svg width="34" height="34" viewBox="0 0 24 24" style={{ position: 'absolute', left: pos.x - 5, top: pos.y - 3, opacity: o,
        transform: `scale(${press ? 0.85 : 1})`, transformOrigin: '5px 3px', filter: 'drop-shadow(0 3px 4px rgba(0,0,0,0.35))' }}>
        <path d="M4 2l16 10-7 1.6L9.5 21z" fill="#fff" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    </>
  );
}

function Chip({ s, t }) {
  const o = interpolate(t, [0.2, 0.6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', left: 40, top: TOP, display: 'flex', alignItems: 'center', gap: 12, opacity: o,
      transform: `translateY(${(1 - o) * -12}px)`, background: 'rgba(20,20,20,0.92)', color: '#fff', borderRadius: 999,
      padding: '12px 24px', fontSize: 28, fontWeight: 600, boxShadow: '0 8px 24px rgba(0,0,0,0.3)' }}>
      <span>{s.chip}</span><span style={{ color: ACC }}>·</span><span style={{ color: '#d9d3ca' }}>{s.step}</span>
    </div>
  );
}

function Notes({ items, t, end }) {
  return items.map((k, i) => {
    const to = i + 1 < items.length ? items[i + 1].at : end;
    const o = interpolate(t, [k.at, k.at + 0.35, to - 0.1, to + 0.2], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    if (o <= 0) return null;
    return (
      <div key={i} style={{ position: 'absolute', right: 40, top: TOP, opacity: o, transform: `translateX(${(1 - o) * 30}px)`,
        background: '#fff', color: INK, borderRadius: 16, padding: '16px 26px', fontSize: 32, fontWeight: 600,
        display: 'flex', alignItems: 'center', gap: 14, boxShadow: '0 14px 40px rgba(0,0,0,0.35)', border: `2px solid ${ACC}` }}>
        <span style={{ width: 14, height: 14, borderRadius: 99, background: ACC }} />{k.text}
      </div>
    );
  });
}

// Captions from the voice's own word times: one whole sentence at a time
// (22 Dec 2026, the owner's choice: not 3-4 words), split only when it is
// longer than about two lines, at the comma nearest the middle.
const CAP_MAX = 120;
function Captions({ s, t }) {
  const words = timingOf(s.id).words.map((x) => ({ w: x.w, at: lead(s) + x.ms / 1000 }));
  const sentences = [];
  let cur = [];
  words.forEach((x, i) => {
    cur.push(x);
    if (/[.?!]$/.test(x.w) || i === words.length - 1) { sentences.push(cur); cur = []; }
  });
  const len = (p) => p.map((c) => c.w).join(' ').length;
  const lines = [];
  const cut = (p) => {
    if (len(p) <= CAP_MAX || p.length < 6) { lines.push(p); return; }
    const half = len(p) / 2;
    let best = -1, bestD = 1e9, run = 0;
    p.forEach((x, i) => {
      run += x.w.length + 1;
      if (i < 2 || i > p.length - 3) return;
      const d = Math.abs(run - half) - (/[,:;]$/.test(x.w) ? 25 : 0);
      if (d < bestD) { bestD = d; best = i; }
    });
    cut(p.slice(0, best + 1)); cut(p.slice(best + 1));
  };
  sentences.forEach(cut);
  const endOf = (i) => (i + 1 < lines.length ? lines[i + 1][0].at : lines[i][lines[i].length - 1].at + 1.4);
  const li = lines.findIndex((l, i) => t >= l[0].at - 0.05 && t < endOf(i));
  if (li < 0) return null;
  const line = lines[li];
  const o = interpolate(t, [line[0].at - 0.05, line[0].at + 0.12], [0.3, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 40, display: 'flex', justifyContent: 'center' }}>
      <div style={{ background: 'rgba(20,20,20,0.9)', color: '#fff', borderRadius: 16, padding: '12px 28px', fontSize: 36, fontWeight: 600,
        lineHeight: 1.32, opacity: o, boxShadow: '0 10px 30px rgba(0,0,0,0.35)', maxWidth: 1480, textAlign: 'center' }}>
        {line.map((x, i) => {
          const said = t >= x.at;
          return <span key={i} style={{ color: said ? '#fff' : 'rgba(255,255,255,0.6)' }}>{x.w}{i < line.length - 1 ? ' ' : ''}</span>;
        })}
      </div>
    </div>
  );
}

const Backdrop = () => (
  <AbsoluteFill style={{ background: `radial-gradient(1200px 700px at 85% -10%, rgba(255,90,54,0.35), transparent 60%), radial-gradient(900px 600px at 0% 110%, rgba(255,170,80,0.18), transparent 60%), #17130f` }} />
);

function Voice({ s }) {
  return <Sequence from={Math.round(lead(s) * FPS)}><Html5Audio src={staticFile(`voice/${VOICE}/${s.id}.wav`)} /></Sequence>;
}

// ---- a screen scene -------------------------------------------------------
function ScreenScene({ s }) {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const end = sceneFrames(s) / FPS;
  const cam = along(withTimes(s, s.cam).map((k) => ({ at: k.at, v: camOf(k.box) })), t, 0.85,
    (a, b, p) => ({ S: Math.exp(lerp(Math.log(a.S), Math.log(b.S), p)), cx: lerp(a.cx, b.cx, p), cy: lerp(a.cy, b.cy, p) }));
  // a slow drift so a held shot never looks frozen
  const drift = 1 + 0.012 * (t / end);
  const S = cam.S * drift;
  const tx = 960 - S * cam.cx, ty = 540 - S * cam.cy;
  const shots = withTimes(s, s.shots);
  return (
    <AbsoluteFill style={{ fontFamily }}>
      <Backdrop />
      <AbsoluteFill style={{ transform: `translate(${tx}px, ${ty}px) scale(${S})`, transformOrigin: '0 0' }}>
        <div style={{ position: 'absolute', left: WX, top: WY, width: WW, height: WH, borderRadius: 22, overflow: 'hidden',
          boxShadow: '0 40px 90px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.08)', background: '#f6f3ee' }}>
          {shots.map((k, i) => {
            const o = i === 0 ? 1 : interpolate(t, [k.at, k.at + 0.3], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return <Img key={i} src={staticFile(`shots/${k.img}.jpg`)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: o }} />;
          })}
          <div style={{ position: 'absolute', left: 0, top: 0, width: 1440, height: 810, transform: `scale(${PS})`, transformOrigin: '0 0' }}>
            <Spot items={withTimes(s, s.spot)} t={t} end={end} shots={shots} />
            <Cursor keys={withTimes(s, s.cursor)} t={t} />
          </div>
        </div>
      </AbsoluteFill>
      <Chip s={s} t={t} />
      <Notes items={withTimes(s, s.notes)} t={t} end={end} />
      <Captions s={s} t={t} />
      <Voice s={s} />
    </AbsoluteFill>
  );
}

// ---- opening and closing cards -------------------------------------------
function Blurred() {
  return (
    <div style={{ position: 'absolute', left: WX, top: WY, width: WW, height: WH, borderRadius: 22, overflow: 'hidden', opacity: 0.45 }}>
      <Img src={staticFile('shots/home.jpg')} style={{ width: '100%', height: '100%', filter: 'blur(18px)', transform: 'scale(1.05)' }} />
    </div>
  );
}
function Pop({ at, t, children, style }) {
  const { fps } = useVideoConfig();
  // nothing shows before its word (spring() does not stay at 0 for negative frames)
  const p = t < at ? 0 : spring({ frame: Math.round((t - at) * fps), fps, config: { damping: 16, stiffness: 140 } });
  return <div style={{ opacity: Math.min(1, p * 1.4), transform: `translateY(${(1 - p) * 36}px) scale(${0.94 + 0.06 * p})`, ...style }}>{children}</div>;
}
const Logo = ({ size }) => <Img src={staticFile('logo.svg')} style={{ width: size, height: size }} />;

function OpenScene({ s }) {
  const t = useCurrentFrame() / FPS;
  const at = (w) => when(s, { w });
  const pills = [['writes', 'Writes your posts'], ['answers', 'Answers customers'], ['shows', 'Shows what works']];
  return (
    <AbsoluteFill style={{ fontFamily, color: '#fff' }}>
      <Backdrop /><Blurred />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', gap: 46 }}>
        <Pop at={0.1} t={t} style={{ display: 'flex', alignItems: 'center', gap: 34 }}>
          <Logo size={150} /><span style={{ fontSize: 140, fontWeight: 700, letterSpacing: '-0.03em' }}>Marketing OS</span>
        </Pop>
        <Pop at={0.5} t={t} style={{ fontSize: 46, color: '#e8e2d9', fontWeight: 500 }}>Your marketing helper for a small shop</Pop>
        <div style={{ display: 'flex', gap: 24, height: 96 }}>
          {pills.map(([w, label]) => (
            <Pop key={w} at={at(w)} t={t} style={{ background: 'rgba(255,255,255,0.1)', border: '2px solid rgba(255,255,255,0.18)', borderRadius: 999, padding: '20px 36px', fontSize: 40, fontWeight: 600 }}>{label}</Pop>
          ))}
        </div>
        <Pop at={at('nothing')} t={t} style={{ display: 'flex', alignItems: 'center', gap: 20, background: ACC, borderRadius: 20, padding: '22px 40px', fontSize: 48, fontWeight: 700 }}>
          <svg width="46" height="46" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Nothing goes out until you say yes
        </Pop>
      </AbsoluteFill>
      <Captions s={s} t={t} />
      <Voice s={s} />
    </AbsoluteFill>
  );
}

function CloseScene({ s }) {
  const t = useCurrentFrame() / FPS;
  const at = (w) => when(s, { w });
  const steps = [['Make', 'Make', 'New post writes it'], ['check', 'Check', 'You say yes'], ['post', 'Post', 'Now, or at a time'], ['learn', 'Learn', 'From your results']];
  const btnAt = at('press');
  const click = (t - btnAt - 0.3) / 0.5;
  return (
    <AbsoluteFill style={{ fontFamily, color: '#fff' }}>
      <Backdrop /><Blurred />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', gap: 70 }}>
        <div style={{ display: 'flex', gap: 34 }}>
          {steps.map(([w, h, sub], i) => (
            <Pop key={w} at={at(w)} t={t} style={{ width: 380, background: '#fff', color: INK, borderRadius: 26, padding: '34px 36px', boxShadow: '0 30px 60px rgba(0,0,0,0.4)' }}>
              <div style={{ width: 62, height: 62, borderRadius: 99, background: '#ffe1d8', color: '#c2361a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34, fontWeight: 700 }}>{i + 1}</div>
              <div style={{ fontSize: 64, fontWeight: 700, marginTop: 18, letterSpacing: '-0.02em' }}>{h}</div>
              <div style={{ fontSize: 32, color: '#5f5a53', marginTop: 6 }}>{sub}</div>
            </Pop>
          ))}
        </div>
        <Pop at={at('Open')} t={t} style={{ position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, background: INK, color: '#fff', borderRadius: 22, padding: '26px 54px',
            fontSize: 54, fontWeight: 700, boxShadow: `8px 8px 0 ${ACC}`, transform: `scale(${click > 0 && click < 0.35 ? 0.95 : 1})` }}>
            <span style={{ fontSize: 64, fontWeight: 500, marginTop: -6 }}>+</span> New post
          </div>
          {click > 0 && click < 1 && <div style={{ position: 'absolute', left: '50%', top: '50%', width: 120, height: 120, marginLeft: -60, marginTop: -60, borderRadius: 99, border: `5px solid ${ACC}`, transform: `scale(${0.4 + click * 1.8})`, opacity: 1 - click }} />}
        </Pop>
        <Pop at={btnAt + 1.6} t={t} style={{ display: 'flex', alignItems: 'center', gap: 18, fontSize: 40, fontWeight: 600, color: '#e8e2d9' }}>
          <Logo size={56} /> Marketing OS
        </Pop>
      </AbsoluteFill>
      <Captions s={s} t={t} />
      <Voice s={s} />
    </AbsoluteFill>
  );
}

// ---- the loop: make -> check -> post -> results -> back to make ------------
function LoopScene({ s }) {
  const t = useCurrentFrame() / FPS;
  const at = (w) => when(s, { w });
  const C = { x: 960, y: 545 }, RX = 470, RY = 290;
  // nodes clockwise from the top
  const nodes = [
    { w: 'make', label: 'Make', sub: 'New post writes it', a: -90 },
    { w: 'check', label: 'Check', sub: 'You say yes', a: 0 },
    { w: 'post#2', label: 'Post', sub: 'Now, or at a time', a: 90 },
    { w: 'results', label: 'Results', sub: 'Views, likes, comments', a: 180 },
  ].map((n) => ({ ...n, at: at(n.w), x: C.x + RX * Math.cos((n.a * Math.PI) / 180), y: C.y + RY * Math.sin((n.a * Math.PI) / 180) }));
  const backAt = at('plan');        // the arrow from Results back to Make
  const roundAt = at('round');      // the dot runs round the loop
  const centreAt = at('counts');
  // each quarter arc grows once its end node is named
  const arcTimes = [nodes[1].at, nodes[2].at, nodes[3].at, backAt];
  const dot = t > roundAt ? ((t - roundAt) / 2.2) % 1 : -1;
  const dotA = (-90 + dot * 360) * (Math.PI / 180);
  return (
    <AbsoluteFill style={{ fontFamily, color: '#fff' }}>
      <Backdrop />
      <Pop at={0.2} t={t} style={{ position: 'absolute', left: 0, right: 0, top: 40, textAlign: 'center', fontSize: 64, fontWeight: 700, letterSpacing: '-0.02em' }}>The loop</Pop>
      <svg width="1920" height="1080" style={{ position: 'absolute', inset: 0 }}>
        {arcTimes.map((ta, i) => {
          const p = ease(Math.min(1, Math.max(0, (t - ta + 0.2) / 0.7)));
          const a0 = -90 + i * 90, a1 = a0 + 90;
          const r = (d) => (d * Math.PI) / 180;
          const d = `M ${C.x + RX * Math.cos(r(a0))} ${C.y + RY * Math.sin(r(a0))} A ${RX} ${RY} 0 0 1 ${C.x + RX * Math.cos(r(a1))} ${C.y + RY * Math.sin(r(a1))}`;
          return <path key={i} d={d} fill="none" stroke={i === 3 ? ACC : 'rgba(255,255,255,0.55)'} strokeWidth={i === 3 ? 8 : 6} strokeLinecap="round"
            pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />;
        })}
        {dot >= 0 && <circle cx={C.x + RX * Math.cos(dotA)} cy={C.y + RY * Math.sin(dotA)} r="16" fill={ACC} />}
      </svg>
      {nodes.map((n, i) => (
        <Pop key={n.w} at={n.at} t={t} style={{ position: 'absolute', left: n.x - 170, top: n.y - 70, width: 340, background: '#fff', color: INK,
          borderRadius: 24, padding: '22px 26px', boxShadow: '0 24px 50px rgba(0,0,0,0.45)', textAlign: 'center',
          outline: t > backAt && i === 0 ? `5px solid ${ACC}` : 'none' }}>
          <div style={{ fontSize: 46, fontWeight: 700, letterSpacing: '-0.02em' }}>{n.label}</div>
          <div style={{ fontSize: 26, color: '#5f5a53' }}>{n.sub}</div>
        </Pop>
      ))}
      <Pop at={at('Facebook')} t={t} style={{ position: 'absolute', left: 70, top: 690, width: 360, fontSize: 30, lineHeight: 1.3, color: '#e8e2d9' }}>
        <b style={{ color: '#fff' }}>Facebook, Instagram</b><br />come in by themselves<br /><br /><b style={{ color: '#fff' }}>Other apps</b><br />you type them in
      </Pop>
      <Pop at={centreAt} t={t} style={{ position: 'absolute', left: C.x - 200, top: C.y - 75, width: 400, textAlign: 'center' }}>
        <div style={{ fontSize: 40, fontWeight: 700, color: ACC }}>What worked</div>
        <div style={{ fontSize: 28, color: '#e8e2d9' }}>counted from your own results, used by your next plan and drafts</div>
      </Pop>
      <Captions s={s} t={t} />
      <Voice s={s} />
    </AbsoluteFill>
  );
}


// ---- the supervisor film's scenes: real outputs laid out on the stage ----
function BoardScene({ s }) {
  const t = useCurrentFrame() / FPS;
  return (
    <AbsoluteFill style={{ fontFamily }}>
      <Backdrop />
      <Board s={s} t={t} at={(w) => when(s, typeof w === 'object' ? w : { w })} fontFamily={fontFamily} />
      {s.chip && <Chip s={s} t={t} />}
      <Captions s={s} t={t} />
      <Voice s={s} />
    </AbsoluteFill>
  );
}
function FlowSceneW({ s }) {
  const t = useCurrentFrame() / FPS;
  return (<AbsoluteFill style={{ fontFamily }}><Backdrop /><FlowScene s={s} t={t} at={(w) => when(s, { w })} />{s.chip && <Chip s={s} t={t} />}<Captions s={s} t={t} /><Voice s={s} /></AbsoluteFill>);
}
function TitleSceneW({ s }) {
  const t = useCurrentFrame() / FPS;
  return (<AbsoluteFill style={{ fontFamily, color: '#fff' }}><Backdrop /><Blurred /><TitleScene s={s} t={t} at={(w) => when(s, { w })} /><Captions s={s} t={t} /><Voice s={s} /></AbsoluteFill>);
}
function SectionSceneW({ s }) {
  const t = useCurrentFrame() / FPS;
  return (<AbsoluteFill style={{ fontFamily, color: '#fff' }}><Backdrop /><SectionScene s={s} t={t} at={(w) => when(s, { w })} /><Captions s={s} t={t} /><Voice s={s} /></AbsoluteFill>);
}

// ---- chapters: a thin bar along the top, one segment a chapter -------------
function ChapterBar({ frame }) {
  const starts = [];
  let at = 0;
  SCENES.forEach((s, i) => { starts.push(at); at += sceneFrames(s) - FADE; });
  const total = totalFrames();
  const chapters = [];
  SCENES.forEach((s, i) => {
    if (s.chapter || !chapters.length) chapters.push({ name: s.chapter || '', from: starts[i] });
  });
  chapters.forEach((c, i) => { c.to = i + 1 < chapters.length ? chapters[i + 1].from : total; });
  const o = interpolate(frame, [20, 40], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const L = 40, W = 1840, GAP = 10;
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: o, fontFamily, pointerEvents: 'none' }}>
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 120, background: 'linear-gradient(rgba(16,13,10,0.78), rgba(16,13,10,0.45) 45%, rgba(16,13,10,0))' }} />
    <div style={{ position: 'absolute', left: L, top: 14, width: W, height: 40 }}>
      {chapters.map((c, i) => {
        const x = (c.from / total) * W, w = ((c.to - c.from) / total) * W - GAP;
        const fill = Math.min(1, Math.max(0, (frame - c.from) / (c.to - c.from)));
        const now = frame >= c.from && frame < c.to;
        return (
          <div key={i} style={{ position: 'absolute', left: x, top: 0, width: w }}>
            <div style={{ height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.22)', overflow: 'hidden' }}>
              <div style={{ width: `${fill * 100}%`, height: '100%', background: ACC }} />
            </div>
            <div style={{ marginTop: 6, fontSize: 21, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              color: now ? '#fff' : 'rgba(255,255,255,0.5)', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>{c.name}</div>
          </div>
        );
      })}
    </div>
    </div>
  );
}

// ---- the whole film ---------------------------------------------------------
function Film() {
  const total = totalFrames();
  const frame = useCurrentFrame();
  const musicVol = interpolate(frame, [0, 45, total - 90, total], [0, 0.55, 0.55, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ background: '#17130f' }}>
      <TransitionSeries>
        {SCENES.flatMap((s, i) => {
          const Comp = { open: OpenScene, close: CloseScene, loop: LoopScene, board: BoardScene, flow: FlowSceneW, title: TitleSceneW, section: SectionSceneW }[s.kind] || ScreenScene;
          const seq = <TransitionSeries.Sequence key={s.id} durationInFrames={sceneFrames(s)}><Comp s={s} /></TransitionSeries.Sequence>;
          return i === 0 ? [seq] : [<TransitionSeries.Transition key={s.id + 't'} presentation={fade()} timing={linearTiming({ durationInFrames: FADE })} />, seq];
        })}
      </TransitionSeries>
      {hasChapters && <ChapterBar frame={frame} />}
      <Html5Audio src={staticFile('music.mp3')} volume={musicVol} />
    </AbsoluteFill>
  );
}

  return { Film, totalFrames };
}
