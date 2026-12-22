"""Start frame of each scene of the Guide film and one frame late in it
(the same sums as Film.jsx: lead + voice + tail + close extra + hold, less a
15-frame fade). Usage: python tools/guide-starts.py"""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = json.load(open(os.path.join(ROOT, 'src/films/guide/timing.json'), encoding='utf-8'))
KIND = {'g01': 'open', 'g33': 'title', 'g32': 'close'}
HOLD = {'g04': .8, 'g14': .8, 'g18': .8, 'g21': .8, 'g26': .8,
        'g08': 2, 'g10': 2, 'g12': 2, 'g13': 4, 'g17': 2, 'g19': 2, 'g23': 2, 'g29': 3}
TAIL = 1.2
at = 0
for t in T:
    k = KIND.get(t['id'])
    fr = round(((0.4 if k in ('open', 'title') else 0.5) + t['secs'] + TAIL + (2.2 if k == 'close' else 0) + HOLD.get(t['id'], 0)) * 30)
    print(t['id'], at, at + round(fr * 0.8), t['name'])
    at += fr - 15
print('total', round((at + 15) / 30, 1), 's')
