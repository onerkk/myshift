"""雨會不會繼續下，冬天和夏天一樣嗎？（只看測站，不需要雷達）

    python3 scripts/accuracy/season.py [資料夾]        第一次約 10 分鐘，之後只補缺的

全臺 40 站（22 個人工站＋18 個西部與東部的自動站，700 公尺以下）最近 12 個月的逐時雨量，來源是氣象署 CODiS。
算兩件事：剛下過雨的一小時之後，下一小時還會下的比例；以及原本乾的，下一小時開始下的比例（當地 10～20 點）。
radar/field.js 的比例是用冬天 15 天訂的，這支程式用來判斷夏天能不能照用；結果在 README「夏天」那一段。
"""
import collections, concurrent.futures as cf, datetime as dt, json, os, random, subprocess, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import collect as C

DIR = sys.argv[1] if len(sys.argv) > 1 else '/tmp/myshift-accuracy'
FILE = os.path.join(DIR, 'season.json')


def stations():
    every = json.loads(subprocess.run(['curl', '-s', '-m', '60', 'https://codis.cwa.gov.tw/api/station_list'], capture_output=True, text=True).stdout)
    rows = []
    for g in every['data']:
        for s in g['item']:
            try: alt = float(s.get('altitude'))
            except (TypeError, ValueError): continue
            if s.get('stationEndDate') or alt > 700: continue
            rows.append(('auto_C0' if s['stationID'].startswith('C0') else g['stationAttribute'], s['stationID'], float(s['latitude']), float(s['longitude']), s.get('countryName')))
    man = [r for r in rows if r[0] == 'cwb' and r[2] < 25.4 and r[3] > 120]
    auto = [r for r in rows if r[0] == 'auto_C0' and r[4] in ('臺南市', '嘉義縣', '高雄市', '雲林縣', '屏東縣', '臺中市', '桃園市', '新竹縣', '南投縣', '花蓮縣')]
    random.seed(3)
    return man + random.sample(auto, min(len(auto), max(0, 40 - len(man))))


def months(n=12):
    first, out = dt.date.today().replace(day=1), []
    for _ in range(n):
        last = first - dt.timedelta(1); first = last.replace(day=1); out.append((first, last))
    return out[::-1]


def fetch():
    os.makedirs(DIR, exist_ok=True)
    have = json.load(open(FILE)) if os.path.exists(FILE) else {}
    pick = stations(); C.SITES = [('', '', '', p[1], p[0]) for p in pick]
    jobs = [(p[1], a, b) for a, b in months() for p in pick if f'{p[1]}/{a}' not in have]

    def one(job):
        for _ in range(2):
            try: return job, {r['DataTime'][:16]: r['Precipitation']['Accumulation'] for r in C.codis(job[0], 'report_date', job[1], job[2]) if r.get('Precipitation')}
            except Exception: time.sleep(2)
        return job, None
    with cf.ThreadPoolExecutor(4) as pool:
        for n, (job, rows) in enumerate(pool.map(one, jobs), 1):
            if rows is not None: have[f'{job[0]}/{job[1]}'] = rows
            if n % 40 == 0: json.dump(have, open(FILE, 'w')); print(n, '/', len(jobs), flush=True)
    json.dump(have, open(FILE, 'w')); return have


def rain(v):  # -9.8 是微量；其他負值是缺測
    return None if v is None else v if v >= 0 else 0 if v == -9.8 else None


def main():
    site, zero = collections.defaultdict(dict), dt.datetime(2020, 1, 1)
    for key, rows in fetch().items():
        for t, v in rows.items():  # CODiS 的 24 點是隔天 0 點
            h = dt.datetime.fromisoformat(t[:11] + '00:00') + dt.timedelta(hours=int(t[11:13]))
            site[key.split('/')[0]][int((h - zero).total_seconds() // 3600)] = rain(v)
    month, size = collections.defaultdict(lambda: [0, 0, 0, 0]), collections.defaultdict(lambda: [0, 0])
    for hours in site.values():
        for h, x in hours.items():
            y, when = hours.get(h + 1), zero + dt.timedelta(hours=h)
            if x is None or y is None or not 10 <= when.hour <= 20: continue
            m = month[when.strftime('%Y-%m')]
            if x >= .5:
                m[0] += y >= .5; m[1] += 1
                s = size[('6～9 月' if 6 <= when.month <= 9 else '其他月份', '0.5' if x < 1 else '1～5' if x < 5 else '5 以上')]; s[0] += y >= .5; s[1] += 1
            else: m[2] += y >= .5; m[3] += 1
    print(len(site), '站\n月份      有雨的小時  剛下過，下一小時還會下  原本乾，下一小時開始下')
    for k, (a, b, c, d) in sorted(month.items()): print(f'{k}   {100*b/(b+d):4.1f}%       {100*a/max(1,b):3.0f}%（{b} 次）          {100*c/max(1,d):.1f}%')
    print('\n那一小時下了多少 mm → 下一小時還會下')
    for (a, b), (x, n) in sorted(size.items()): print(f'  {a} {b}：{100*x/n:.0f}%（{n} 次）')


if __name__ == '__main__':
    main()
