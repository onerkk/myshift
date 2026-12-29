#!/usr/bin/env python3
"""山區：官方鄉鎮預報講的是山腳的代表點，換算高度之後準不準。先跑過 collect.py archive（用同一份存檔），再跑這支。

  python3 scripts/accuracy/mountain.py [--dir /tmp/myshift-accuracy]     產生 mountain.json（5 個測站、每 9 天取一天）
  node scripts/accuracy/score.cjs --mountain                             用正式的 wx-blend.js 計分
"""
import argparse, datetime as dt, json, os, time, urllib.parse
import collect as C

# 縣市代號、縣市、鄉鎮、測站、測站類型。高度跟代表點差 340 公尺到 3.3 公里
SITES = [('10010', '嘉義縣', '阿里山鄉', '467530', 'cwb'), ('63', '臺北市', '北投區', '466910', 'cwb'), ('63', '臺北市', '北投區', '466930', 'cwb'), ('10008', '南投縣', '魚池鄉', '467650', 'cwb'), ('10008', '南投縣', '信義鄉', '467550', 'cwb')]
MODELS = {'ec': 'ecmwf_ifs', 'ic': 'icon_global'}
SPANS = [('2025-12-01', '2026-01-31'), ('2026-02-01', '2026-03-31'), ('2026-04-01', '2026-05-31'), ('2026-06-01', '2026-08-19')]


def main():
    git = lambda *a, **k: C.run(['git', '-C', 'tw', *a], **k)
    day = {}
    for line in git('log', '--reverse', '--format=%cI %H', 'HEAD').stdout.splitlines():
        stamp, commit = line.split(); t = dt.datetime.fromisoformat(stamp).astimezone(C.TW)
        if 390 <= t.hour * 60 + t.minute < 720: day.setdefault(t.date().isoformat(), commit)
    days = sorted(day)[4::9]; want = {}
    for d in days:
        for c in dict.fromkeys(s[0] for s in SITES):
            row = git('ls-tree', day[d], f'extracted/{c}_72hr_CH.xml').stdout.split()
            if len(row) > 2: want[(d, c)] = row[2]
    need = list(dict.fromkeys(want.values()))
    for i in range(0, len(need), 40):
        git('-c', 'fetch.negotiationAlgorithm=noop', 'fetch', 'origin', '--no-tags', '--no-write-fetch-head', '--recurse-submodules=no', '--filter=blob:none', '--stdin', input='\n'.join(need[i:i + 40]) + '\n')
    town = {k: C.parse(git('cat-file', '-p', o).stdout, [s[2] for s in SITES if s[0] == k[1]])['loc'] for k, o in want.items()}
    every = json.loads(C.run(['curl', '-s', '-m', '60', 'https://codis.cwa.gov.tw/api/station_list']).stdout)
    place = {s['stationID']: (float(s['latitude']), float(s['longitude']), s['stationName']) for g in every['data'] for s in g['item']}
    C.SITES = [(s[0], s[1], s[2], s[3], s[4]) for s in SITES]
    index = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../wx-index.json'), encoding='utf-8'))['towns']
    whole = lambda t: (dt.date.fromisoformat(t[:10]) + dt.timedelta(1)).isoformat() + 'T00:00' if t[11:13] == '24' else t[:16]
    real = {}
    for s in SITES:
        a = dt.date(2025, 12, 1); real[s[3]] = {}
        while a <= dt.date(2026, 8, 19):
            b = min(a + dt.timedelta(14), dt.date(2026, 8, 19))
            real[s[3]].update((whole(r['DataTime']), r['AirTemperature']['Instantaneous']) for r in C.codis(s[3], 'report_date', a, b)); a = b + dt.timedelta(1)
        print(s[3], place[s[3]][2], len(real[s[3]]), '小時', flush=True)
    grid, ground = {}, {}
    names = ','.join('temperature_2m_previous_day%d' % k for k in (1, 2, 3))
    for short, m in MODELS.items():
        for a, b in SPANS:
            q = dict(latitude=','.join(str(place[s[3]][0]) for s in SITES), longitude=','.join(str(place[s[3]][1]) for s in SITES), timezone='Asia/Taipei', hourly=names, models=m, start_date=a, end_date=b)
            d = json.loads(C.run(['curl', '-s', '--compressed', '-m', '120', 'https://previous-runs-api.open-meteo.com/v1/forecast?' + urllib.parse.urlencode(q, safe=',')]).stdout); time.sleep(2)
            for s, x in zip(SITES, d):
                ground[s[3]] = x['elevation']
                for k, v in x['hourly'].items():
                    if k != 'time': grid.setdefault((s[3], short, k[-1]), {}).update(zip(x['hourly']['time'], v))
    ms = lambda t: int(dt.datetime.fromisoformat(t + ':00+08:00').timestamp() * 1000); out = []
    for c, county, name, i, _ in SITES:
        alt = next(x[6] for x in index[county]['list'] if x[1] == name)
        for d in days:
            x = town.get((d, c), {}).get(name)
            if not x: continue
            hours = [f'{(dt.date.fromisoformat(d) + dt.timedelta(k)).isoformat()}T{h:02d}:00' for k in range(3) for h in range(24)]
            row = lambda s: [grid[(i, s, str(j // 24 + 1))].get(t) for j, t in enumerate(hours)]
            out.append(dict(site=place[i][2], ground=ground[i], alt=alt, hTime=hours, ec=row('ec'), ic=row('ic'), cwa=[[ms(r[0]), float(r[2])] for r in x['溫度']], obs=[real[i].get(t) for t in hours]))
    C.save('mountain.json', out); print(len(out), '個案例')


if __name__ == '__main__':
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); a.add_argument('--dir', default='/tmp/myshift-accuracy'); o = a.parse_args(); os.chdir(o.dir); main()
