"""Speaks each scene of src/films/<film>/script.json with Kokoro (am_puck)
and writes public/voice/<film>/<id>.wav plus src/films/<film>/timing.json:
each script word with the ms it starts at. Each phrase (split at , . ? ! :)
is spoken on its own, trimmed and joined with short pauses, and its words
share the phrase's time by their length.
Usage: python tools/speak.py <film> [id ...]"""
import json, re, sys, os
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
film = sys.argv[1]
only = set(sys.argv[2:])
SR = 24000
VOICE = 'am_puck'
# SPEED and GAPS (pause scale) from the environment; the loop film (22 Dec
# 2026) is spoken at 1.05 with shorter pauses.
SPEED = float(os.environ.get('SPEED', 0.95))
GAPS = float(os.environ.get('GAPS', 1))
k = Kokoro(os.path.join(ROOT, 'tts/models/kokoro-v1.0.onnx'), os.path.join(ROOT, 'tts/models/voices-v1.0.bin'))
script = json.load(open(os.path.join(ROOT, f'src/films/{film}/script.json'), encoding='utf-8'))
tpath = os.path.join(ROOT, f'src/films/{film}/timing.json')
timing = {t['id']: t for t in (json.load(open(tpath, encoding='utf-8')) if os.path.exists(tpath) else [])}
os.makedirs(os.path.join(ROOT, f'public/voice/{film}'), exist_ok=True)

SAY = [(r'O\.S\.', 'O S'), (r'\bAw Jun Le\b', 'Aw Jun Lay'), (r'\btwelve twelve\b', 'twelve twelve')]

def say(text):
    for a, b in SAY:
        text = re.sub(a, b, text)
    return text

def trim(a, thr=0.01):
    idx = np.where(np.abs(a) > thr)[0]
    if not len(idx):
        return a
    return a[max(0, idx[0] - int(0.02 * SR)): idx[-1] + int(0.06 * SR)]

for s in script:
    if only and s['id'] not in only:
        continue
    words = s['text'].split()
    # phrases: runs of words ending in punctuation
    phrases, cur = [], []
    for w in words:
        cur.append(w)
        if re.search(r'[,.?!:;]$', w):
            phrases.append(cur); cur = []
    if cur:
        phrases.append(cur)
    audio, out, t = [], [], 0.0
    for i, ph in enumerate(phrases):
        samples, _ = k.create(say(' '.join(ph)), voice=VOICE, speed=SPEED, lang='en-us')
        a = trim(np.asarray(samples, dtype=np.float32))
        dur = len(a) / SR
        weights = [len(re.sub(r'[^\w]', '', w)) + 1.5 for w in ph]
        tot = sum(weights); acc = 0.0
        for w, wt in zip(ph, weights):
            out.append({'w': w.replace('O.S.', 'OS'), 'ms': int((t + dur * acc / tot) * 1000)})
            acc += wt
        audio.append(a); t += dur
        last = ph[-1]
        gap = 0.0 if i == len(phrases) - 1 else (0.42 if re.search(r'[.?!]$', last) else 0.2) * GAPS
        if gap:
            audio.append(np.zeros(int(gap * SR), dtype=np.float32)); t += gap
    wav = np.concatenate(audio)
    sf.write(os.path.join(ROOT, f'public/voice/{film}/{s["id"]}.wav'), wav, SR, subtype='PCM_16')
    timing[s['id']] = {'id': s['id'], 'name': s['name'], 'secs': round(len(wav) / SR, 3), 'words': out}
    print(s['id'], round(len(wav) / SR, 2), 's')

order = [s['id'] for s in script]
json.dump([timing[i] for i in order if i in timing], open(tpath, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print('total', round(sum(timing[i]['secs'] for i in order if i in timing), 1), 's')
