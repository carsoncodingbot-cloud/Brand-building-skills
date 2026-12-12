#!/usr/bin/env python3
"""Ground elevation for every town page. `python3 tools/elevation.py` -> adds "elev" (feet, whole number) to src/towndata.json.

Source: USGS Elevation Point Query Service (3DEP), a public US government service, asked at each town's coordinates
from src/localdata.json. Only towns with no "elev" yet are fetched. Nothing is typed in by hand.
The file is saved after every batch, so a stopped run keeps what it already fetched.
"""
import json, os, subprocess, time, urllib.parse
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
LOC = json.load(open(os.path.join(ROOT, 'src', 'localdata.json'), encoding='utf8'))
TD = os.path.join(ROOT, 'src', 'towndata.json')
town = json.load(open(TD, encoding='utf8'))

def ask(key):
    c = LOC[key]
    q = urllib.parse.urlencode({'x': c['lon'], 'y': c['lat'], 'units': 'Feet', 'wkid': 4326})
    for attempt in range(4):
        r = subprocess.run(['curl', '-s', '--max-time', '40', 'https://epqs.nationalmap.gov/v1/json?' + q], capture_output=True, text=True)
        try:
            return key, float(json.loads(r.stdout)['value'])
        except Exception:
            time.sleep(3 * (attempt + 1))
    return key, None

def save():
    town['_elev'] = 'USGS Elevation Point Query Service (3DEP)'
    json.dump(town, open(TD, 'w', encoding='utf8'), indent=1, ensure_ascii=False)

todo = [k for k in LOC if isinstance(town.get(k), dict) and 'elev' not in town[k]]
n = 0
with ThreadPoolExecutor(4) as ex:
    for i in range(0, len(todo), 12):
        for key, v in ex.map(ask, todo[i:i + 12]):
            if v is None: print('!! no value for', key); continue
            town[key]['elev'] = round(v); n += 1; print(key, town[key]['elev'], flush=True)
        save()
print('added', n, 'missing', sum(1 for k in LOC if isinstance(town.get(k), dict) and 'elev' not in town[k]))
