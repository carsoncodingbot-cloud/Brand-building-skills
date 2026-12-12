#!/usr/bin/env python3
"""Road miles from the yard to every town page. `python3 tools/drive.py` -> adds "drive" (miles, whole number) to src/towndata.json.

Start point: 707 Newport Avenue, Clanton, AL 35045, at the coordinates the U.S. Census Bureau geocoder returns for that address.
End point: each town's coordinates from src/localdata.json (the Census Gazetteer point for the town).
Route: the public OSRM routing service (OpenStreetMap road data), fastest driving route, distance in miles.
Only towns with no "drive" yet are fetched. Nothing is typed in by hand. The file is saved after every batch.
"""
import json, os, subprocess, time
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
LOC = json.load(open(os.path.join(ROOT, 'src', 'localdata.json'), encoding='utf8'))
TD = os.path.join(ROOT, 'src', 'towndata.json')
town = json.load(open(TD, encoding='utf8'))
YARD = (-86.618988, 32.823538)   # Census geocoder, 707 NEWPORT AVE, CLANTON, AL, 35045

def ask(key):
    c = LOC[key]
    u = 'https://router.project-osrm.org/route/v1/driving/%f,%f;%f,%f?overview=false' % (YARD[0], YARD[1], c['lon'], c['lat'])
    for attempt in range(5):
        r = subprocess.run(['curl', '-s', '--max-time', '40', u], capture_output=True, text=True)
        try:
            d = json.loads(r.stdout)
            if d['code'] == 'Ok': return key, d['routes'][0]['distance'] / 1609.344
        except Exception:
            pass
        time.sleep(4 * (attempt + 1))
    return key, None

def save():
    town['_drive'] = 'OSRM public routing service (OpenStreetMap roads), from 707 Newport Avenue, Clanton, AL 35045'
    json.dump(town, open(TD, 'w', encoding='utf8'), indent=1, ensure_ascii=False)

todo = [k for k in LOC if isinstance(town.get(k), dict) and 'drive' not in town[k]]
n = 0
with ThreadPoolExecutor(2) as ex:
    for i in range(0, len(todo), 10):
        for key, v in ex.map(ask, todo[i:i + 10]):
            if v is None: print('!! no route for', key); continue
            town[key]['drive'] = round(v); n += 1; print(key, town[key]['drive'], flush=True)
        save()
print('added', n, 'missing', sum(1 for k in LOC if isinstance(town.get(k), dict) and 'drive' not in town[k]))
