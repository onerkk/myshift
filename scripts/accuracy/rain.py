#!/usr/bin/env python3
"""接下來一小時會不會下雨：雷達外推、回波、附近雨量站各準多少。

  python3 scripts/accuracy/rain.py record --dir /tmp/rain --hours 4   每 10 分鐘存一份氣象署的外推、回波、雨量（同一時刻只存一次）
  python3 scripts/accuracy/rain.py table  --dir /tmp/rain             用存下來的檔案算比例，輸出就是 wx-blend.js 裡 SOON／SEEN 兩張表

算法照使用者打開 App 的那一刻：外推與回波大約 20 分鐘前、雨量約 10 分鐘前（實測公開時間：外推 ≤18 分、回波 ≤16 分、雨量 ≤8 分）。
「附近的站」取另一個最近的雨量站（10 公里內），拿來推「這一站」一小時後有沒有雨，等於使用者不在測站旁邊的情況。
"""
import argparse, collections, datetime as dt, glob, json, math, os, re, time, urllib.request

BASE = 'https://cwaopendata.s3.ap-northeast-1.amazonaws.com/'
KEYS = {'qpf': 'Forecast/F-B0046-001.json', 'echo': 'Observation/O-A0059-001.json', 'gauge': 'Observation/O-A0002-001.json'}
MIN = 60


def stamp(text):
    return int(dt.datetime.fromisoformat(text).timestamp())


def body(path):
    root = json.load(open(path, encoding='utf-8'))['cwaopendata']
    return root.get('dataset') or root.get('Dataset')


def grid(path):
    ds = body(path); info = ds.get('datasetInfo') or ds.get('DatasetInfo'); q = info['parameterSet']; c = ds.get('contents') or ds.get('Contents')
    return dict(t=stamp(q['DateTime']), lon=float(q['StartPointLongitude']), lat=float(q['StartPointLatitude']), res=float(q['GridResolution']),
                nx=int(q['GridDimensionX']), ny=int(q['GridDimensionY']), v=[float(x) for x in c['content'].split(',')])


def cell(g, lat, lon, spread=0):
    """格點是 TWD67，測站座標是 WGS84。spread=1 時連上下左右一起看，取最大。"""
    x, y = round((lon - .00823 - g['lon']) / g['res']), round((lat + .00179 - g['lat']) / g['res'])
    out = []
    for dx, dy in ((0, 0), (-1, 0), (1, 0), (0, -1), (0, 1))[:5 if spread else 1]:
        if 0 <= x + dx < g['nx'] and 0 <= y + dy < g['ny']:
            out.append(g['v'][(y + dy) * g['nx'] + x + dx])
    return max(out) if out else None


def gauges(path):
    def mm(e, k):
        v = str((e.get(k) or {}).get('Precipitation'))
        try:
            n = .01 if v == 'T' else 0. if v == '-98' else float(v)
        except ValueError:
            return None
        return n if n >= 0 else None
    rows = []
    for s in body(path)['Station']:
        w = [c for c in s['GeoInfo']['Coordinates'] if c['CoordinateName'] == 'WGS84']
        if w:
            rows.append(dict(id=s['StationId'], lat=float(w[0]['StationLatitude']), lon=float(w[0]['StationLongitude']), t=stamp(s['ObsTime']['DateTime']),
                             r10=mm(s['RainfallElement'], 'Past10Min'), r1=mm(s['RainfallElement'], 'Past1hr')))
    # 檔案裡會混著幾個停擺的站，用最多站的時刻當這份檔案的時刻，其他時刻的不要
    t = collections.Counter(r['t'] for r in rows).most_common(1)[0][0]
    return t, {r['id']: r for r in rows if r['t'] == t}


def km(a, b):
    return math.hypot((a['lat'] - b['lat']) * 110.9, (a['lon'] - b['lon']) * 102)


def record(folder, hours):
    os.makedirs(folder, exist_ok=True)
    end = time.time() + hours * 3600
    while True:
        for name, key in KEYS.items():
            try:
                raw = urllib.request.urlopen(BASE + key, timeout=120).read()
                times = re.findall(rb'"DateTime": "([^"]+)"', raw)
                t = stamp(collections.Counter(times).most_common(1)[0][0].decode()) if name == 'gauge' else stamp(times[0].decode())
                path = os.path.join(folder, f'{name}.{t}.json')
                if not os.path.exists(path):
                    open(path, 'wb').write(raw)
            except Exception as e:  # 一次讀不到不影響下一次
                print(name, type(e).__name__, str(e)[:80])
        if time.time() + 300 > end:
            return
        time.sleep(300)


def pairs(folder):
    def load(name, read):
        out = {}
        for p in sorted(glob.glob(os.path.join(folder, name + '.*.json'))):
            try:
                t, v = read(p); out[t] = v
            except Exception as e:
                print('讀不了', os.path.basename(p), str(e)[:60])
        return out
    one = lambda p: (lambda g: (g['t'], g))(grid(p))
    Q, Z, G = load('qpf', one), load('echo', one), load('gauge', gauges)
    rows = []
    for now in sorted(G):
        past, after = G.get(now - 10 * MIN), G.get(now + 60 * MIN)
        if not past or not after:
            continue
        old = lambda S: S.get(now - 20 * MIN) or S.get(now - 30 * MIN)
        q, z = old(Q), old(Z)
        if q and not any(v >= 0 for v in q['v']):
            q = None
        have = [y for y in past.values() if y['r10'] is not None and y['r1'] is not None]
        for x in after.values():
            if x['r1'] is None:
                continue
            near = [(km(x, y), y) for y in have if y['id'] != x['id'] and abs(y['lat'] - x['lat']) < .1 and abs(y['lon'] - x['lon']) < .1]
            if not near:
                continue
            d, y = min(near, key=lambda n: n[0])
            if d > 10:
                continue
            rows.append(dict(id=x['id'], now=now, ground='now' if y['r10'] > 0 else 'past' if y['r1'] > 0 else 'dry', d=d,
                             mm=max(0, cell(q, x['lat'], x['lon']) or 0) if q else None, dbz=cell(z, x['lat'], x['lon'], 1) if z else None, real=x['r1']))
    return rows


def table(folder):
    rows = pairs(folder)
    if not rows:
        return print('配不成對：至少要連續存 1 小時 20 分')
    hm = lambda t: dt.datetime.fromtimestamp(t, dt.timezone(dt.timedelta(hours=8))).strftime('%m/%d %H:%M')
    print(f"{len(rows)} 對，{hm(min(r['now'] for r in rows))}～{hm(max(r['now'] for r in rows))}，附近的站平均 {sum(r['d'] for r in rows) / len(rows):.1f} km，全部 {100 * sum(r['real'] > 0 for r in rows) / len(rows):.0f}% 有雨")
    for title, key, edges in (('外推 mm', 'mm', [.05, .2, .5, 1]), ('回波 dBZ', 'dbz', [10, 20])):
        print(f'\n{title}  分界 {edges}')
        for g in ('now', 'past', 'dry', 'none'):
            part = [r for r in rows if r[key] is not None and (g == 'none' or r['ground'] == g)]
            out = []
            for k in range(len(edges) + 1):
                b = [r for r in part if sum(r[key] >= e for e in edges) == k]
                out.append(f"{100 * sum(r['real'] > 0 for r in b) / len(b):3.0f}% ({len(b)})" if b else '  — ')
            print(f'  {g:5s}', '  '.join(out))
    # 一半的站訂比例、另一半驗證，看加進雨量站有沒有真的變準（Brier 越低越好）
    half = {i for k, i in enumerate(sorted({r['id'] for r in rows})) if k % 2}
    def brier(sign):
        total = n = 0
        for side in (True, False):
            fit = collections.defaultdict(lambda: [1, 4])
            for r in rows:
                if (r['id'] in half) == side: fit[sign(r)][0] += r['real'] > 0; fit[sign(r)][1] += 1
            for r in rows:
                if (r['id'] in half) != side: a, b = fit[sign(r)]; total += (a / b - (r['real'] > 0)) ** 2; n += 1
        return total / n
    rows = [r for r in rows if r['mm'] is not None]
    if rows:
        s = lambda r: sum(r['mm'] >= e for e in (.05, .2, .5, 1))
        print(f"\nBrier：只看外推 {brier(s):.4f}，只看附近雨量站 {brier(lambda r: r['ground']):.4f}，一起看 {brier(lambda r: (r['ground'], s(r))):.4f}")


if __name__ == '__main__':
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('do', choices=['record', 'table']); a.add_argument('--dir', required=True); a.add_argument('--hours', type=float, default=4)
    o = a.parse_args()
    record(o.dir, o.hours) if o.do == 'record' else table(o.dir)
