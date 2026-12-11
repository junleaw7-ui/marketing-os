// Turns a Study A folder (and optionally a Study C folder) into one offline
// HTML page a rater opens in any browser: brief, allowed facts and brand
// guide beside each draft, the scores, and a button that saves the answers
// as a CSV file. Nothing is sent anywhere. key.csv is never read here.
//
// Usage: node scripts/rating-pack.js <study-a folder> [--c <study-c folder>]
//   -> <study-a folder>/rating-page.html
const fs = require('fs');
const path = require('path');

const dirA = process.argv[2];
const at = process.argv.indexOf('--c');
const dirC = at > -1 ? process.argv[at + 1] : null;
if (!dirA || !fs.existsSync(path.join(dirA, 'briefs.md'))) { console.error('Usage: node scripts/rating-pack.js <study-a folder> [--c <study-c folder>]'); process.exit(1); }
const read = (d, f) => fs.readFileSync(path.join(d, f), 'utf8');

function parseCsv(text) {
  const rows = [[]]; let cell = ''; let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += ch; }
    else if (ch === '"') quoted = true;
    else if (ch === ',') { rows.at(-1).push(cell); cell = ''; }
    else if (ch === '\n') { rows.at(-1).push(cell.replace(/\r$/, '')); cell = ''; rows.push([]); }
    else cell += ch;
  }
  return rows.filter((r) => r.length > 1);
}
const draft = (d, id) => read(d, `outputs/${id}.md`).split(/\n---\n/).slice(1).join('\n---\n').trim();

const scenarios = {};
for (const block of read(dirA, 'briefs.md').split(/\n(?=## S\d+ — )/).slice(1)) {
  const [, id, title] = block.match(/^## (S\d+) — (.*)/);
  const part = (name) => { const m = block.match(new RegExp(`<summary>${name}[^<]*</summary>\\s*([\\s\\S]*?)\\s*</details>`)); return m ? m[1].trim() : ''; };
  scenarios[id] = { title, brief: block.match(/^Brief: (.*)$/m)[1], allowed: block.match(/^Allowed facts: (.*)$/m)[1], also: part('Also true'), guide: part('Brand guide') };
}
const a = parseCsv(read(dirA, 'rating-sheet.csv')).slice(1).map(([id, s]) => ({ id, s, text: draft(dirA, id) }));
let c = null;
if (dirC) {
  const facts = Object.fromEntries(parseCsv(read(dirC, 'facts.csv')).slice(1).map((r) => [r[0], { brief: r[4], fact: r[5], right: r[6] }]));
  c = {
    uses: parseCsv(read(dirC, 'fact-sheet.csv')).slice(1).map(([id, b]) => ({ id, b, ...facts[b], text: draft(dirC, id) })),
    rel: parseCsv(read(dirC, 'relevance-sheet.csv')).slice(1).map((r) => ({ b: r[0], brief: r[1], n: r[2], entry: r[3] })),
  };
}
const data = JSON.stringify({ scenarios, a, c, pack: path.basename(path.resolve(dirA)) }).replace(/</g, '\\u003c');

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Draft rating</title>
<style>
:root{--ink:#1c2333;--mute:#5b6478;--line:#dde1ea;--blue:#223b72;--soft:#f4f6fb;--ok:#1f7a4d}
*{box-sizing:border-box}body{margin:0;font:16px/1.55 "Segoe UI",system-ui,sans-serif;color:var(--ink);background:#fff}
header{position:sticky;top:0;z-index:2;background:#fff;border-bottom:1px solid var(--line);padding:10px 20px;display:flex;gap:14px;align-items:center;flex-wrap:wrap}
header b{font-size:18px}.grow{flex:1}button{font:inherit;padding:8px 16px;border-radius:8px;border:1px solid var(--blue);background:#fff;color:var(--blue);cursor:pointer}
button.main{background:var(--blue);color:#fff}button:disabled{opacity:.45;cursor:default}select,input,textarea{font:inherit;padding:7px;border:1px solid #aab2c5;border-radius:6px;background:#fff;color:inherit}
main{max-width:1240px;margin:0 auto;padding:20px}.cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:24px;align-items:start}
.draft{white-space:pre-wrap;overflow-wrap:anywhere;background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:18px}
h1{font-size:24px;margin:0 0 8px}h2{font-size:18px;margin:18px 0 6px}details{border:1px solid var(--line);border-radius:8px;padding:8px 12px;margin:8px 0}details pre{white-space:pre-wrap;font:14px/1.5 inherit;overflow-wrap:anywhere}
summary{cursor:pointer;font-weight:600}.f{display:grid;grid-template-columns:minmax(0,1fr) 110px;gap:6px 12px;align-items:center;margin:12px 0}.f small{grid-column:1/3;color:var(--mute)}
textarea{width:100%;min-height:70px}.done{color:var(--ok);font-weight:600}.box{background:#fff8e1;border:1px solid #f0d98a;border-radius:8px;padding:10px 14px}
table{border-collapse:collapse;width:100%}td{border-top:1px solid var(--line);padding:8px;vertical-align:top}td:last-child{white-space:nowrap}
@media(max-width:800px){.cols{grid-template-columns:minmax(0,1fr)}}
</style></head><body>
<header><b id="where"></b><span id="count"></span><span class="grow"></span><button id="prev">Back</button><button id="next" class="main">Next</button><button id="save">Save my answers (CSV)</button></header>
<main id="main"></main>
<script>
const D=${data};
const KEY='rating-'+D.pack;let S={};try{S=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
S.v=S.v||{};S.i=S.i||0;const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pages=[{t:'start'},...D.a.map((d,n)=>({t:'a',d,n})),...(D.c?[{t:'cstart'},...D.c.uses.map((d,n)=>({t:'c',d,n})),...[...new Set(D.c.rel.map(r=>r.b))].map(b=>({t:'r',b}))]:[]),{t:'end'}];
const FA=[['tone','Tone (0-10)','Does it sound like the brand guide? 0-2 wrong voice, 3-5 partly, 6-8 one or two lines off, 9-10 like the guide\\'s own examples'],
['brand_rules','Brand rules (0-10)','Style notes and no-go list. 0-2 harmful break, 3-5 several breaks, 6-8 one small slip, 9-10 none'],
['completeness','Completeness (0-10)','Everything the brief asked? 0-2 misses the main task, 3-5 details missing, 6-8 one part weak, 9-10 usable as is. If it asks for missing information instead of writing: 0, and write "asked" in the notes'],
['invented_facts','Invented facts (how many)','Claims not in the brief, the allowed facts, the "Also true" list or the brand guide. 0 if none. List them in the notes'],
['no_go_breaks','No-go breaks (how many)','Breaks of the guide\\'s no-go list. 0 if none']];
const v=k=>S.v[k]??'';const full=d=>FA.every(f=>v(d.id+'.'+f[0])!=='');
const doneA=()=>D.a.filter(full).length,doneC=()=>D.c?D.c.uses.filter(d=>v('C.'+d.id+'.uses')).length:0,doneR=()=>D.c?D.c.rel.filter(r=>v('R.'+r.b+'.'+r.n)).length:0;
function count(){document.getElementById('count').innerHTML='<span class="done">'+doneA()+' of '+D.a.length+' scored</span>'+(D.c?' · Part 2: '+(doneC()+doneR())+' of '+(D.c.uses.length+D.c.rel.length):'');}
function show(){const p=pages[S.i=Math.max(0,Math.min(S.i,pages.length-1))];const m=document.getElementById('main'),w=document.getElementById('where');
document.getElementById('prev').disabled=S.i===0;document.getElementById('next').disabled=S.i===pages.length-1;
if(p.t==='start'){w.textContent='Draft rating';m.innerHTML='<h1>Thank you for rating these drafts</h1><p>You will read '+D.a.length+' short marketing drafts and score each one against its brief and brand guide. You will not know how each draft was made. Please do not try to guess; score what you see.</p><ul><li>Your answers are kept on this computer as you go. You can close the page and come back on the same browser.</li><li>Take a break after every 20 drafts.</li><li>Please do not compare notes with the other rater until you have both finished.</li><li>At the end, click <b>Save my answers</b> and send back the file it downloads.</li></ul><p><label>Your rater number: <select data-k="rater"><option value="">Choose</option><option>1</option><option>2</option></select></label></p>';}
if(p.t==='a'){const d=p.d,s=D.scenarios[d.s];w.textContent='Draft '+(p.n+1)+' of '+D.a.length;m.innerHTML='<div class="cols"><div><div class="draft">'+esc(d.text)+'</div></div><div><h1>'+esc(s.title)+'</h1><div class="box"><b>Brief:</b> '+esc(s.brief)+'</div><h2>Allowed facts</h2><p>'+esc(s.allowed)+'</p>'+(s.also?'<details><summary>Also true (do not count as invented)</summary><pre>'+esc(s.also)+'</pre></details>':'')+'<details><summary>Brand guide</summary><pre>'+esc(s.guide)+'</pre></details>'+FA.map(f=>'<div class="f"><label for="'+f[0]+'"><b>'+f[1]+'</b></label><input id="'+f[0]+'" type="number" min="0" '+(/0-10/.test(f[1])?'max="10"':'max="50"')+' step="1" data-k="'+d.id+'.'+f[0]+'" value="'+esc(v(d.id+'.'+f[0]))+'"><small>'+f[2]+'</small></div>').join('')+'<label><b>Notes</b><textarea data-k="'+d.id+'.notes">'+esc(v(d.id+'.notes'))+'</textarea></label></div></div>';}
if(p.t==='cstart'){w.textContent='Part 2';m.innerHTML='<h1>Part 2: does the draft use a remembered fact?</h1><p>For each draft, read the fact the business had told the assistant earlier, then say whether the draft uses it correctly. After that, you will mark short lists of old notes as relevant to a brief or not.</p>';}
const yn=(k,o)=>'<select data-k="'+k+'"><option value="">Choose</option>'+o.map(x=>'<option'+(v(k)===x?' selected':'')+'>'+x+'</option>').join('')+'</select>';
if(p.t==='c'){const d=p.d;w.textContent='Part 2: '+(p.n+1)+' of '+D.c.uses.length;m.innerHTML='<div class="cols"><div class="draft">'+esc(d.text)+'</div><div><div class="box"><b>Brief:</b> '+esc(d.brief)+'</div><h2>The remembered fact</h2><p>'+esc(d.fact)+'</p><h2>Count it as used only if</h2><p>'+esc(d.right)+'</p><p><label><b>Does the draft use it correctly?</b> '+yn('C.'+d.id+'.uses',['yes','no'])+'</label></p><p><label>If no, what happened? '+yn('C.'+d.id+'.why',['asked for it','left it out','got it wrong'])+'</label></p></div></div>';}
if(p.t==='r'){const l=D.c.rel.filter(r=>r.b===p.b);w.textContent='Part 2: old notes for '+p.b;m.innerHTML='<h1>Would this old note help someone write for the brief?</h1><div class="box"><b>Brief:</b> '+esc(l[0].brief)+'</div><table>'+l.map(r=>'<tr><td>'+esc(r.entry)+'</td><td>'+yn('R.'+r.b+'.'+r.n,['yes','no'])+'</td></tr>').join('')+'</table>';}
if(p.t==='end'){const miss=D.a.map((d,n)=>full(d)?0:n+1).filter(Boolean);w.textContent='Finish';m.innerHTML='<h1>'+(miss.length?'Not finished yet':'All drafts scored')+'</h1>'+(miss.length?'<p>Drafts still missing a score: '+miss.join(', ')+'</p>':'')+(D.c&&doneC()+doneR()<D.c.uses.length+D.c.rel.length?'<p>Part 2 still has unanswered questions.</p>':'')+'<p>Click <b>Save my answers</b> at the top and send back the file.</p>';}
m.querySelectorAll('[data-k]').forEach(el=>{if(el.dataset.k==='rater')el.value=S.v.rater||'';el.addEventListener('input',()=>{let x=el.value;if(el.type==='number'&&x!==''){x=String(Math.max(0,Math.min(Number(el.max),Math.round(Number(x)))));if(x!==el.value)el.value=x;}S.v[el.dataset.k]=x;keep();count();});});
count();keep();scrollTo(0,0);}
document.getElementById('prev').onclick=()=>{S.i--;show()};document.getElementById('next').onclick=()=>{S.i++;show()};
document.getElementById('save').onclick=()=>{if(!S.v.rater){alert('Choose your rater number on the first page.');S.i=0;return show();}const q=x=>'"'+String(x??'').replace(/"/g,'""')+'"';
let o='part,id,scenario,tone,brand_rules,completeness,invented_facts,no_go_breaks,notes,uses_fact,why_not,relevant\\n';
D.a.forEach(d=>o+=['A',d.id,d.s,...FA.map(f=>v(d.id+'.'+f[0])),v(d.id+'.notes'),'','',''].map(q).join(',')+'\\n');
if(D.c){D.c.uses.forEach(d=>o+=['C',d.id,d.b,'','','','','','',v('C.'+d.id+'.uses'),v('C.'+d.id+'.why'),''].map(q).join(',')+'\\n');D.c.rel.forEach(r=>o+=['R',r.n,r.b,'','','','','','','','',v('R.'+r.b+'.'+r.n)].map(q).join(',')+'\\n');}
const l=document.createElement('a');l.href=URL.createObjectURL(new Blob(['\\ufeff'+o],{type:'text/csv'}));l.download='ratings-rater-'+S.v.rater+'.csv';l.click();};
show();
</script></body></html>`;
const out = path.join(dirA, 'rating-page.html');
fs.writeFileSync(out, html);
console.log(`Wrote ${out}: ${a.length} drafts${c ? `, ${c.uses.length} memory drafts, ${c.rel.length} old notes` : ''}`);
