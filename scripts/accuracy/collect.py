#!/usr/bin/env python3
"""蒐集「過去的預報」與「實際量到的天氣」，給 score.cjs 計分用。資料放在 --dir，不進版本庫（約 250 MB）。

  python3 collect.py archive      官方鄉鎮預報的存檔（公開專案 yycking/TaiwanWxArchive 每 2 小時存一份）
  python3 collect.py models       同一段時間 ECMWF、ICON 當時的預報（Open-Meteo Previous Runs / Historical Forecast）
  python3 collect.py stations     測站逐時與每日實測（中央氣象署 CODiS）
  python3 collect.py cases        合成 cases.json：每站每天一個案例

需要 git、curl。Open-Meteo 免費額度每天 10,000 次，抓完一次約用掉三分之一；被拒絕（429）時隔天再跑，已抓好的不會重抓。"""
import argparse, collections, datetime as dt, glob, json, os, re, subprocess, time, urllib.parse

SITES = [('67', '臺南市', '鹽水區', 'C0X230', 'auto_C0'), ('67', '臺南市', '新營區', 'C0X250', 'auto_C0'), ('67', '臺南市', '中西區', '467410', 'cwb'), ('10020', '嘉義市', '西區', '467480', 'cwb'),
         ('66', '臺中市', '北區', '467490', 'cwb'), ('63', '臺北市', '中正區', '466920', 'cwb'), ('10015', '花蓮縣', '花蓮市', '466990', 'cwb'), ('10014', '臺東縣', '臺東市', '467660', 'cwb')]
IDS = [s[3] for s in SITES]
MODELS = {'ec': 'ecmwf_ifs', 'ic': 'icon_global'}
SPANS = [('2025-12-01', '2026-01-14'), ('2026-01-15', '2026-02-28'), ('2026-03-01', '2026-04-14'), ('2026-04-15', '2026-05-31'), ('2026-06-01', '2026-07-14'), ('2026-07-15', '2026-08-19')]
TW = dt.timezone(dt.timedelta(hours=8))
DIRS = {'偏北風': 0, '東北風': 45, '偏東風': 90, '東南風': 135, '偏南風': 180, '西南風': 225, '偏西風': 270, '西北風': 315}

def run(args, **kw): return subprocess.run(args, capture_output=True, text=True, **kw)
def load(name): return json.load(open(name, encoding='utf-8'))
def save(name, value): json.dump(value, open(name, 'w', encoding='utf-8'), ensure_ascii=False)

# ── 官方預報存檔 ──
def archive():
    if not os.path.isdir('tw'): run(['git', 'clone', '--filter=blob:none', '--no-checkout', 'https://github.com/yycking/TaiwanWxArchive', 'tw'])
    git = lambda *a, **k: run(['git', '-C', 'tw', *a], **k)
    day = {}
    for line in git('log', '--reverse', '--format=%cI %H', 'HEAD').stdout.splitlines():
        stamp, commit = line.split(); t = dt.datetime.fromisoformat(stamp).astimezone(TW)
        if 390 <= t.hour * 60 + t.minute < 720: day.setdefault(t.date().isoformat(), commit)   # 每天取 06:30 之後的第一份：清晨 05:30 發布的那一版
    want, need = {}, []
    for d, commit in day.items():
        tree = {l.split('\t')[1].split('/')[1]: l.split()[2] for l in git('ls-tree', commit, 'extracted/').stdout.splitlines()}
        for c in dict.fromkeys(s[0] for s in SITES):
            for kind in ('72hr', 'Weekday'):
                f = f'{c}_{kind}_CH.xml'
                if f in tree: want[(d, c, kind)] = tree[f]; need.append(tree[f])
    need = list(dict.fromkeys(need))
    for i in range(0, len(need), 120):
        git('-c', 'fetch.negotiationAlgorithm=noop', 'fetch', 'origin', '--no-tags', '--no-write-fetch-head', '--recurse-submodules=no', '--filter=blob:none', '--stdin', input='\n'.join(need[i:i + 120]) + '\n')
        print('下載', min(i + 120, len(need)), '/', len(need), flush=True)
    for c in dict.fromkeys(s[0] for s in SITES):
        for kind in ('72hr', 'Weekday'):
            out = {d: parse(git('cat-file', '-p', o).stdout, [s[2] for s in SITES if s[0] == c]) for (d, cc, k), o in want.items() if (cc, k) == (c, kind)}
            save(f'cwa_{c}_{kind}.json', out); print(c, kind, len(out), '天', flush=True)

def parse(xml, towns):
    tag = lambda s, t: (lambda m: m.group(1) if m else None)(re.search(f'<{t}>(.*?)</{t}>', s, re.S)); places = {}
    for loc in re.findall(r'<Location>(.*?)</Location>', xml, re.S):
        if tag(loc, 'LocationName') not in towns: continue
        elements = {}
        for name, body in re.findall(r'<WeatherElement>\s*<ElementName>(.*?)</ElementName>(.*?)</WeatherElement>', loc, re.S):
            if '綜合描述' in name: continue
            rows = []
            for q in re.findall(r'<Time>(.*?)</Time>', body, re.S):
                end = tag(q, 'EndTime'); rows.append([(tag(q, 'DataTime') or tag(q, 'StartTime'))[:16], end[:16] if end else None] + [v for _, v in re.findall(r'<(\w+)>([^<]*)</\1>', tag(q, 'ElementValue') or '')])
            elements[name] = rows
        places[tag(loc, 'LocationName')] = elements
    return {'sent': tag(xml, 'Sent'), 'loc': places}

# ── 模式當時的預報 ──
def models():
    st = load('stations.json'); at = dict(latitude=','.join(f"{st[i]['lat']:.4f}" for i in IDS), longitude=','.join(f"{st[i]['lon']:.4f}" for i in IDS), timezone='Asia/Taipei', wind_speed_unit='kmh')
    leads = ','.join('temperature_2m' + s for s in ('', '_previous_day1', '_previous_day2', '_previous_day3', '_previous_day5')) + ',' + ','.join('relative_humidity_2m' + s for s in ('', '_previous_day1'))
    jobs = [(f'h_{m}_{a}.json', 'previous-runs-api', dict(hourly=leads, models=m, start_date=a, end_date=b)) for m in MODELS.values() for a, b in SPANS]
    jobs += [(f'hf_{a}.json', 'historical-forecast-api', dict(hourly='precipitation_probability,precipitation,wind_gusts_10m,wind_speed_10m,cloud_cover', models=','.join(MODELS.values()), start_date=a, end_date=b)) for a, b in SPANS]
    for name, host, q in jobs:
        for _ in range(5):
            if os.path.exists(name) and isinstance(load(name), list): break
            run(['curl', '-s', '--compressed', '-m', '120', '-o', name, f'https://{host}.open-meteo.com/v1/forecast?' + urllib.parse.urlencode({**at, **q}, safe=',')]); time.sleep(3)
            if not isinstance(load(name), list): print(name, str(load(name).get('reason'))[:80]); time.sleep(20)
        print(name, isinstance(load(name), list), flush=True)

# ── 測站實測 ──
def codis(i, kind, a, b):
    body = f"date={a}T00:00:00.000%2B08:00&type={kind}&stn_ID={i}&stn_type={dict((s[3], s[4]) for s in SITES)[i]}&more=&start={a}T00:00:00&end={b}T23:59:59&item="
    out = run(['curl', '-s', '-m', '90', 'https://codis.cwa.gov.tw/api/station', '-H', 'Content-Type: application/x-www-form-urlencoded; charset=UTF-8', '-H', 'X-Requested-With: XMLHttpRequest', '--data', body]).stdout
    d = json.loads(out); time.sleep(.5); return d['data'][0]['dts'] if d.get('data') else []
def stations():
    every = json.loads(run(['curl', '-s', '-m', '60', 'https://codis.cwa.gov.tw/api/station_list']).stdout)
    save('stations.json', {s['stationID']: dict(lat=float(s['latitude']), lon=float(s['longitude']), name=s['stationName'], alt=s.get('altitude')) for g in every['data'] for s in g['item'] if s['stationID'] in IDS})
    hourly, daily = {}, {}
    for i in IDS:
        hourly[i], daily[i], a = [], {}, dt.date(2025, 12, 1)
        while a <= dt.date(2026, 8, 19):
            b = min(a + dt.timedelta(14), dt.date(2026, 8, 19))
            hourly[i] += [dict(t=r['DataTime'], T=r['AirTemperature']['Instantaneous'], H=r['RelativeHumidity']['Instantaneous'], W=r['WindSpeed']['Mean'], G=r['PeakGust']['Maximum'], R=r['Precipitation']['Accumulation']) for r in codis(i, 'report_date', a, b)]; a = b + dt.timedelta(1)
        for k in range(9):
            y, m = divmod(2025 * 12 + 11 + k, 12); first = dt.date(y, m + 1, 1); last = (first + dt.timedelta(32)).replace(day=1) - dt.timedelta(1)
            for r in codis(i, 'report_month', first, last): daily[i][r['DataDate'][:10]] = dict(hi=r['AirTemperature'].get('Maximum'), lo=r['AirTemperature'].get('Minimum'))
        print(i, len(hourly[i]), '小時', len(daily[i]), '天', flush=True)
    save('obs2.json', hourly); save('daily.json', daily)

# ── 合成案例 ──
def cases():
    whole = lambda t: (dt.date.fromisoformat(t[:10]) + dt.timedelta(1)).isoformat() + 'T00:00' if t[11:13] == '24' else t[:16]
    seen = {i: {whole(r['t']): r for r in v} for i, v in load('obs2.json').items()}; daily = load('daily.json')
    grid = {i: collections.defaultdict(dict) for i in IDS}
    def fill(name, rename):
        for k, i in enumerate(IDS):
            h = load(name)[k]['hourly'] if k == 0 else fill.data[k]['hourly']
            if k == 0: fill.data = load(name)
            for v, a in h.items():
                if v != 'time': grid[i][rename(v)].update((t, x) for t, x in zip(h['time'], a) if x is not None)
    for short, m in MODELS.items():
        for f in sorted(glob.glob(f'h_{m}_*.json')): fill(f, lambda v: f'{short}:{v}')
    for f in sorted(glob.glob('hf_*.json')): fill(f, lambda v: next(f'{s}:{v[:-len(m) - 1]}' for s, m in MODELS.items() if v.endswith(m)))
    ms = lambda t: int(dt.datetime.fromisoformat(t + ':00+08:00').timestamp() * 1000)
    def num(v): m = re.match(r'^\s*(?:&gt;=|>=)?\s*(-?\d+(?:\.\d+)?)\s*$', str(v)); return float(m.group(1)) if m else None
    near = {c: load(f'cwa_{c}_72hr.json') for c in dict.fromkeys(s[0] for s in SITES)}; week = {c: load(f'cwa_{c}_Weekday.json') for c in near}; out = []
    for c, _, town, i, _ in SITES:
        for d in sorted(near[c]):
            x, w = near[c][d]['loc'].get(town), week[c].get(d, {}).get('loc', {}).get(town)
            if not x or not w or not '2025-12-02' <= d <= '2026-08-11': continue
            first = dt.date.fromisoformat(d); hours = [f'{(first + dt.timedelta(k)).isoformat()}T{h:02d}:00' for k in range(7) for h in range(24)]
            lead = lambda j: {0: 1, 1: 1, 2: 2, 3: 3}.get(j // 24, 5); shift = lambda a: a[1:] + [None]   # 區間量改成以起點為準
            row = lambda s, v: [grid[i][f'{s}:{v}'].get(t) for t in hours]
            base = {s: dict(temp=[grid[i][f'{s}:temperature_2m_previous_day{lead(j)}'].get(t) for j, t in enumerate(hours)], hum=row(s, 'relative_humidity_2m_previous_day1'), wind=row(s, 'wind_speed_10m'), dir=None, gust=shift(row(s, 'wind_gusts_10m')),
                            pop=shift(row(s, 'precipitation_probability')), rain=shift(row(s, 'precipitation')), code=None, cloud=row(s, 'cloud_cover')) for s in MODELS}
            at = {r[0]: r[2] for r in x['體感溫度']}; rh = {r[0]: r[2] for r in x['相對濕度']}; wd = {r[0]: r[2] for r in x['風向']}; half = {}
            for name, key in (('最高溫度', 'hi'), ('最低溫度', 'lo'), ('12小時降雨機率', 'pop'), ('天氣現象', 'text')):
                for r in w[name]:
                    v = r[2] if key == 'text' else num(r[2])
                    if v is not None: half.setdefault(ms(r[0]), {'s': ms(r[0]), 'e': ms(r[1])})[key] = v
            real = [seen[i].get(t) for t in hours]
            out.append(dict(site=town, d=d, hTime=hours, base=base, half=[p for _, p in sorted(half.items()) if 'hi' in p and 'lo' in p],
                near=dict(modified=1, point=[[ms(r[0]), num(r[2]), num(at.get(r[0])), num(rh.get(r[0]))] for r in x['溫度']], wind=[[ms(r[0]), num(r[2]) * 3.6, DIRS.get(wd.get(r[0]))] for r in x['風速'] if num(r[2]) is not None],
                          pop=[[ms(r[0]), ms(r[1]), num(r[2])] for r in x['3小時降雨機率'] if num(r[2]) is not None], sky=[[ms(r[0]), ms(r[1]), None, r[2]] for r in x['天氣現象']]),
                obs=[r and [r['T'], r['H'], None if r['W'] is None else r['W'] * 3.6, None if r['G'] is None else r['G'] * 3.6, r['R']] for r in real], day=[daily[i].get((first + dt.timedelta(k)).isoformat()) for k in range(7)]))
    save('cases.json', out); print(len(out), '個案例')

if __name__ == '__main__':
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); a.add_argument('step', choices=['archive', 'stations', 'models', 'cases']); a.add_argument('--dir', default='/tmp/myshift-accuracy'); o = a.parse_args()
    os.makedirs(o.dir, exist_ok=True); os.chdir(o.dir); {'archive': archive, 'stations': stations, 'models': models, 'cases': cases}[o.step]()
