// The supervisor film's own scenes: real outputs of Marketing OS laid out on
// the 1920x1080 stage. Each panel pops in when its word is said ({at}).
import React from 'react';
import { Img, Loop, OffthreadVideo, Sequence, staticFile, spring, useVideoConfig, interpolate } from 'remotion';

const ACC = '#ff5a36';
const INK = '#141414';
const OK = '#1f9d55';
const MUTED = '#6b655d';
const CJK = "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', sans-serif";

export function Pop({ at, t, children, style, from = 36 }) {
  const { fps } = useVideoConfig();
  // nothing shows before its word (spring() does not stay at 0 for negative frames)
  const p = t < at ? 0 : spring({ frame: Math.round((t - at) * fps), fps, config: { damping: 16, stiffness: 140 } });
  return <div style={{ opacity: Math.min(1, p * 1.4), transform: `translateY(${(1 - p) * from}px) scale(${0.95 + 0.05 * p})`, ...style }}>{children}</div>;
}

const card = { background: '#fff', color: INK, borderRadius: 22, boxShadow: '0 26px 60px rgba(0,0,0,0.42)', overflow: 'hidden' };
const Label = ({ children, style }) => <div style={{ marginTop: 14, fontSize: 26, fontWeight: 600, color: '#efe9e0', textAlign: 'center', ...style }}>{children}</div>;

// Text with some phrases marked: hl = [[text, colour]]
function Marked({ text, hl = [] }) {
  if (!hl.length) return text;
  const parts = [];
  let rest = text;
  while (rest) {
    let best = null;
    for (const [h, c] of hl) { const i = rest.indexOf(h); if (i >= 0 && (!best || i < best.i)) best = { i, h, c }; }
    if (!best) { parts.push(rest); break; }
    if (best.i) parts.push(rest.slice(0, best.i));
    parts.push(<span key={parts.length} style={{ background: best.c === 'need' ? '#ffe1d8' : '#e3f4e9', color: best.c === 'need' ? '#b3301a' : '#17663a', borderRadius: 6, padding: '0 5px' }}>{best.h}</span>);
    rest = rest.slice(best.i + best.h.length);
  }
  return parts;
}

function Video({ p, t, at }) {
  const { fps } = useVideoConfig();
  return (
    // Starts when its panel pops in; loaded a second early (premount),
    // as a video started part-way showed black frames in the render.
    <Sequence from={Math.max(0, Math.round(at * fps))} premountFor={45} layout="none">
      <Loop durationInFrames={p.loop || 450} layout="none">
        <OffthreadVideo src={staticFile(p.src)} muted style={{ width: '100%', height: '100%', objectFit: p.fit || 'cover', display: 'block' }} />
      </Loop>
    </Sequence>
  );
}

function Phone({ p, t, at }) {
  return (
    <div style={{ ...card, width: p.w, borderRadius: 30 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px', fontSize: 22, fontWeight: 700 }}>
        <span style={{ width: 38, height: 38, borderRadius: 99, background: 'linear-gradient(45deg,#f9ce34,#ee2a7b,#6228d7)', padding: 3, display: 'inline-flex' }}>
          <span style={{ flex: 1, borderRadius: 99, background: '#ff5a36', color: '#fff', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>AH</span>
        </span>
        aphair <span style={{ marginLeft: 'auto', color: MUTED, fontWeight: 500 }}>Instagram</span>
      </div>
      <div style={{ width: p.w, height: p.mediaH, background: '#000', overflow: 'hidden' }}>
        {p.video ? <Video p={{ src: p.video }} t={t} at={at} /> : <Img src={staticFile(p.img)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
      </div>
      <div style={{ padding: '14px 18px 18px', fontSize: 20, lineHeight: 1.35, fontFamily: `inherit, ${CJK}` }}>
        <b>aphair</b> {p.caption}
      </div>
    </div>
  );
}

function TextCard({ p }) {
  return (
    <div style={{ ...card, width: p.w, padding: '26px 32px' }}>
      {p.kicker && <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: p.kickerColor || ACC, marginBottom: 10 }}>{p.kicker}</div>}
      {p.title && <div style={{ fontSize: p.titleSize || 34, fontWeight: 700, letterSpacing: '-0.01em', marginBottom: 12, lineHeight: 1.2 }}>{p.title}</div>}
      {(p.lines || []).map((l, i) => {
        const line = typeof l === 'string' ? { text: l } : l;
        return (
          <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', fontSize: line.size || p.size || 26, lineHeight: 1.38, color: line.muted ? MUTED : INK,
            fontWeight: line.bold ? 700 : 500, marginTop: line.gap ?? 8, fontFamily: `inherit, ${CJK}`, whiteSpace: 'pre-wrap' }}>
            {line.dot && <span style={{ flex: 'none', marginTop: 10, width: 14, height: 14, borderRadius: 99, background: line.dot === 'ok' ? OK : line.dot === 'warn' ? ACC : '#c9c2b8' }} />}
            <span><Marked text={line.text} hl={p.hl} /></span>
          </div>
        );
      })}
    </div>
  );
}

function Bubble({ p }) {
  return (
    <div style={{ width: p.w }}>
      <div style={{ fontSize: 24, color: '#efe9e0', fontWeight: 600, marginBottom: 10 }}>{p.from}</div>
      <div style={{ display: 'inline-block', background: '#fff', color: INK, borderRadius: '26px 26px 26px 8px', padding: '20px 28px', fontSize: 36, fontWeight: 600, boxShadow: '0 20px 40px rgba(0,0,0,0.35)' }}>{p.text}</div>
    </div>
  );
}

function Chips({ p }) {
  return (
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', width: p.w }}>
      {p.items.map((c, i) => <span key={i} style={{ background: '#fff', color: INK, borderRadius: 999, padding: '10px 20px', fontSize: 24, fontWeight: 600 }}>{c}</span>)}
    </div>
  );
}

function Arrow({ p, t, at }) {
  const g = interpolate(t, [at, at + 0.5], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <svg width={p.w} height="60" style={{ overflow: 'visible' }}>
      <line x1="0" y1="30" x2={(p.w - 26) * g} y2="30" stroke={ACC} strokeWidth="6" strokeLinecap="round" />
      {g > 0.95 && <path d={`M ${p.w - 30} 14 L ${p.w} 30 L ${p.w - 30} 46`} fill="none" stroke={ACC} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}

export function Board({ s, t, at }) {
  return s.panels.map((p, i) => {
    const a = p.at === undefined ? 0.15 : at(p.at);
    const until = p.until === undefined ? 1e9 : at(p.until);
    if (t > until + 0.4) return null;
    const out = interpolate(t, [until, until + 0.4], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    let inner;
    if (p.type === 'img') inner = (<><div style={{ ...card, width: p.w, height: p.h }}><Img src={staticFile(p.src)} style={{ width: '100%', height: '100%', objectFit: p.fit || 'cover' }} /></div>{p.label && <Label style={{ width: p.w }}>{p.label}</Label>}</>);
    else if (p.type === 'video') inner = (<><div style={{ ...card, width: p.w, height: p.h, background: '#000' }}><Video p={p} t={t} at={a} /></div>{p.label && <Label style={{ width: p.w }}>{p.label}</Label>}</>);
    else if (p.type === 'phone') inner = <Phone p={p} t={t} at={a} />;
    else if (p.type === 'text') inner = <TextCard p={p} />;
    else if (p.type === 'bubble') inner = <Bubble p={p} />;
    else if (p.type === 'chips') inner = <Chips p={p} />;
    else if (p.type === 'arrow') inner = <Arrow p={p} t={t} at={a} />;
    else if (p.type === 'note') inner = <div style={{ width: p.w, fontSize: p.size || 26, color: '#d9d3ca', fontWeight: 500, textAlign: p.align || 'left' }}>{p.text}</div>;
    // the fade-out goes on a wrapper, so it does not override Pop's own fade-in
    return <div key={i} style={{ position: 'absolute', left: p.x, top: p.y, opacity: out }}><Pop at={a} t={t}>{inner}</Pop></div>;
  });
}

// ---- how a job runs: the owner's words -> server -> Claude -> check -> Approve
export function FlowScene({ s, t, at }) {
  const nodes = [
    { w: 'job', x: 90, title: 'A few words', sub: 'typed by the owner' },
    { w: 'server', x: 455, title: 'The server', sub: 'builds the prompt', list: ['Brand profile', 'Checked facts', 'Memory', 'The skill'] },
    { w: 'Claude', x: 820, title: 'Claude', sub: 'writes a draft' },
    { w: 'Every', x: 1185, title: 'Brand check', sub: 'fixed rules, no model' },
    { w: 'Approve', x: 1550, title: 'Approve', sub: "the owner's yes", acc: true },
  ];
  const y = 330;
  return (
    <>
      <Pop at={0.2} t={t} style={{ position: 'absolute', left: 0, right: 0, top: 60, textAlign: 'center', fontSize: 60, fontWeight: 700, color: '#fff', letterSpacing: '-0.02em' }}>How a job runs</Pop>
      <Pop at={at('skills')} t={t} style={{ position: 'absolute', left: 0, right: 0, top: 160, display: 'flex', justifyContent: 'center', gap: 14 }}>
        <span style={{ color: '#fff', fontSize: 30, fontWeight: 700, marginRight: 10, alignSelf: 'center' }}>24 skills in 4 stages:</span>
        {['Foundation', 'Capture', 'Generate', 'Orchestrate'].map((x) => <span key={x} style={{ background: 'rgba(255,255,255,0.12)', border: '2px solid rgba(255,255,255,0.2)', color: '#fff', borderRadius: 999, padding: '10px 24px', fontSize: 28, fontWeight: 600 }}>{x}</span>)}
      </Pop>
      {nodes.map((n, i) => (
        <React.Fragment key={n.w}>
          {i > 0 && <Pop at={at(n.w)} t={t} style={{ position: 'absolute', left: n.x - 75, top: y + 70, color: ACC, fontSize: 60, fontWeight: 700 }}>→</Pop>}
          <Pop at={at(n.w)} t={t} style={{ position: 'absolute', left: n.x, top: y, width: 290, background: n.acc ? ACC : '#fff', color: n.acc ? '#fff' : INK, borderRadius: 24, padding: '26px 24px', boxShadow: '0 24px 50px rgba(0,0,0,0.45)' }}>
            <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: '-0.02em' }}>{n.title}</div>
            <div style={{ fontSize: 25, color: n.acc ? '#fff' : MUTED }}>{n.sub}</div>
            {n.list && <div style={{ marginTop: 12 }}>{n.list.map((l) => <div key={l} style={{ fontSize: 24, fontWeight: 600, marginTop: 6 }}>· {l}</div>)}</div>}
          </Pop>
        </React.Fragment>
      ))}
      <Pop at={at('No')} t={t} style={{ position: 'absolute', left: 760, top: 690, width: 410, background: '#2a1712', border: `3px solid ${ACC}`, color: '#fff', borderRadius: 20, padding: '18px 24px', fontSize: 28, fontWeight: 700, textAlign: 'center' }}>
        No tool to post, send or spend
      </Pop>
    </>
  );
}

export function TitleScene({ s, t, at }) {
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 40 }}>
      <Pop at={0.1} t={t} style={{ display: 'flex', alignItems: 'center', gap: 34 }}>
        <Img src={staticFile('logo.svg')} style={{ width: 150, height: 150 }} />
        <span style={{ fontSize: 140, fontWeight: 700, letterSpacing: '-0.03em' }}>Marketing OS</span>
      </Pop>
      {(s.lines || []).map(([w, text, big], i) => (
        <Pop key={i} at={at(w)} t={t} style={big
          ? { display: 'flex', alignItems: 'center', gap: 20, background: ACC, borderRadius: 20, padding: '22px 40px', fontSize: 46, fontWeight: 700 }
          : { fontSize: 44, color: '#e8e2d9', fontWeight: 500 }}>{text}</Pop>
      ))}
    </div>
  );
}

export function SectionScene({ s, t, at }) {
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 30 }}>
      <Pop at={0.2} t={t} style={{ fontSize: 34, fontWeight: 700, letterSpacing: '0.12em', color: ACC, textTransform: 'uppercase' }}>{s.kicker}</Pop>
      <Pop at={at(s.titleAt)} t={t} style={{ fontSize: 104, fontWeight: 700, letterSpacing: '-0.03em', textAlign: 'center', lineHeight: 1.05 }}>{s.title}</Pop>
      {s.sub && <Pop at={at(s.subAt)} t={t} style={{ fontSize: 42, color: '#e8e2d9', fontWeight: 500 }}>{s.sub}</Pop>}
    </div>
  );
}
