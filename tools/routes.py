# 给 geo.json 换上主路线（R）、方案B 和方案C 的备选路线（X），并标出哪里在高速上（HW）
# python tools/routes.py <geo.json> <缓存文件夹> <输出 geo.json>
import json, sys, os, math, collections, urllib.parse, urllib.request, numpy as np
sys.setrecursionlimit(9000)
G = json.load(open(sys.argv[1], encoding='utf8')); D = sys.argv[2]; os.makedirs(D, exist_ok=True)
# 途经点 [经度, 纬度]；e 开头的点落在 G0611 上，避开封闭的 G227 老路
P = {"E38": [101.380172, 37.6388542],
     "air": [102.0415, 36.5275],
     "bs": [102.42, 36.98],
     "chn": [98.87, 37.0],
     "ckl": [99.0905, 36.752],
     "ckz": [99.083, 36.79],
     "dth": [100.965, 36.385],
     "e1": [101.1000867, 37.8472615],
     "e3": [101.2998826, 37.7093859],
     "e5": [101.500023, 37.5289282],
     "e7": [101.6998983, 37.3946789],
     "eb": [100.93, 37.965],
     "g6": [100.448202, 36.319358],
     "gc": [100.146, 37.325],
     "gh": [100.62, 36.28],
     "gsk": [101.44, 37.62],
     "hmh": [99.7808, 36.7232],
     "hzx": [101.956, 36.84],
     "my": [101.624, 37.381],
     "n": [101.7982221, 37.0991484],
     "ql": [100.249, 38.177],
     "qsz": [101.42, 37.47],
     "rs": [100.41, 37.6],
     "ryp": [101.0955, 36.443],
     "s": [101.7981044, 37.0991603],
     "tes": [101.571, 36.489],
     "xh": [100.9, 36.955],
     "xn": [101.778, 36.617],
     "zg": [102.27, 37.13]}
# 12 日走老路：S207 到察汗诺，再走 G315 过天峻到泉吉，不上高速
P.update(s1=[98.9747123, 36.8509282], s2=[98.9103389, 36.9205595], g1=[98.8644969, 37.0228137], g2=[98.869303, 37.1020147], g3=[98.9292029, 37.2162019], tj=[99.0204937, 37.288126],
         g5=[99.099222, 37.2477258], g6=[99.3491769, 37.1546836], g7=[99.6182537, 37.1444849], qj=[99.8777571, 37.2677584])
P['g6x'] = [100.448202, 36.319358]
MAIN = {"d2n": "ckl s1 s2 g1 g2 g3 tj g5 g6 g7 qj", "d2m": "qj gc", "d4b": "eb e1 e3 E38 qsz", "d4d": "gsk e7 s", "d4e": "s xn"}
ALT = {"ag": "air gh", "gk": "gh ckz", "rk": "ryp dth g6x ckz", "ax": "air xn", "kc": "ckl chn gc", "gx": "gc xh xn", "gm": "gc xh n my", "xm": "xn n my", "mg": "my gsk", "gmy": "gsk my",
       "ma": "my s air", "ex": "eb e1 e3 e5 e7 s xn", "ea": "eb e1 e3 e5 e7 s air", "qx": "ql rs xh xn", "qa": "ql rs xh air", "mb": "my zg bs hzx", "hx": "hzx xn", 
       "em": "eb e1 e3 e5 my", "rg": "ryp dth gh", "mx": "my s xn", "xr": "xn ryp", "hb": "hmh xn", "ct": "ckl s1 s2 g1 g2 g3 tj", "tg": "tj g5 g6 g7 qj gc"}
OLD = ("d2b", "d2c", "d2d")  # 原来的主路线，现在只给备选用
def get(k,v):
    f=f'{D}/{k}.json'
    if not os.path.exists(f):
        u='https://router.project-osrm.org/route/v1/driving/'+';'.join('%f,%f'%tuple(P[a]) for a in v.split())+'?overview=full&geometries=geojson&steps=true&continue_straight=true'
        open(f,'wb').write(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'sandbox-map-script/1.0'}),timeout=30).read())
    return json.load(open(f,encoding='utf8'))['routes'][0]
L=np.array(G['LX']); xy=lambda lo,la:(float(np.interp(lo,L[:,0],L[:,1])),(G['LA0']-la)/(G['LA0']-G['LA1'])*G['H']-G['H']/2)
def simp(p,e):
    if len(p)<3: return p
    a,b=np.array(p[0]),np.array(p[-1]);q=np.array(p[1:-1]);d=b-a;l=np.hypot(*d);t=np.abs(d[0]*(q[:,1]-a[1])-d[1]*(q[:,0]-a[0]))/l if l>1e-9 else np.hypot(*(q-a).T);i=int(t.argmax())
    return simp(p[:i+2],e)[:-1]+simp(p[i+1:],e) if t[i]>e else [p[0],p[-1]]
line=lambda r:[[round(a,3),round(b,3)] for a,b in simp([xy(*z) for z in r['geometry']['coordinates']],.035)]
coord = lambda r: r['geometry']['coordinates']
raw = {k: coord(get(k, v)) for k, v in {**MAIN, **ALT}.items()}
for k in MAIN: G['R'][k] = line(get(k, MAIN[k]))
X = {k: line(get(k, v)) for k, v in ALT.items()}
for k in OLD: X[k] = G['R'].pop(k) if k in G['R'] else G['X'][k]
G['X'] = X
# 高速：拿 OpenStreetMap 的 motorway 对比每条路线，记成 [从百分之几, 到百分之几, 入口, 出口]
f = f'{D}/motorway.json'
if not os.path.exists(f):
    q = '[out:json][timeout:80];(way[highway=motorway](35.94,98.5,38.4,102.9););out tags geom;'
    open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request('https://overpass-api.de/api/interpreter', data=urllib.parse.urlencode({'data': q}).encode(), headers={'User-Agent': 'sandbox-map-script/1.0'}), timeout=90).read())
KM = lambda p: (p[0] * 89., p[1] * 111.2)
def walk(q):
    L = 0
    for a, b in zip(q, q[1:]):
        d = math.dist(a, b); n = max(1, int(d / .1))
        for i in range(n): yield L + d * i / n, (a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)
        L += d
    yield L, q[-1]
grid = collections.defaultdict(list)
for w in json.load(open(f, encoding='utf8'))['elements']:
    if w['tags']['highway'] == 'motorway':
        for _, p in walk([KM((g['lon'], g['lat'])) for g in w['geometry']]): grid[int(p[0] / .2), int(p[1] / .2)].append(p)
hit = lambda p: any(math.dist(p, q) < .03 for i in (-1, 0, 1) for j in (-1, 0, 1) for q in grid.get((int(p[0] / .2) + i, int(p[1] / .2) + j), ()))
def runs(co):  # 先去掉从高速下面穿过的零星几点，再把隔得近的两段接起来
    a = []
    for L, p in walk([KM(p) for p in co]):
        if hit(p):
            if a and L - a[-1][1] < 1: a[-1][1] = L; a[-1][2] += 1
            else: a.append([L, L, 1])
    o = []
    for x, y, n in a:
        if y - x < 1.5 or n < (y - x) * 5: continue
        if o and x - o[-1][1] < 8: o[-1][1] = y
        else: o.append([x, y])
    return [[round(x / L, 4), round(y / L, 4)] for x, y in o if y - x > 5]
NAME = {'d1a': '曹家堡 湟源', 'd4b': '峨堡 青石嘴', 'd4d': '门源 大通', 'd4e': '大通 西宁', 'd5a': '杨沟湾 曹家堡', 'ag': '曹家堡 共和', 'gk': '共和 大水桥', 'rk': '倒淌河 大水桥', 'ax': '曹家堡 西宁', 'kc': '茶卡 察汗诺 察汗诺 刚察', 'gm': '海晏 克图',
        'xm': '西宁 克图', 'ma': '克图 西宁 杨沟湾 曹家堡', 'ex': '峨堡 西宁', 'ea': '峨堡 西宁 杨沟湾 曹家堡', 'qa': '湟源 曹家堡', 'hx': '互助 西宁', 'em': '峨堡 门源', 'rg': '倒淌河 共和', 'mx': '克图 西宁', 'xr': '多巴 日月', 'hb': '日月 多巴'}
for k in G['R']:
    if k not in raw: raw[k] = json.load(open(f'{D}/{k}.json', encoding='utf8'))['routes'][0]['geometry']['coordinates'] if os.path.exists(f'{D}/{k}.json') else None
G['HW'] = {}
for k, co in raw.items():
    o = runs(co) if co else []
    if o:
        n = NAME.get(k, '').split(); print(k, o, n); assert len(n) == 2 * len(o), k
        G['HW'][k] = [[*a, n[2 * i], n[2 * i + 1]] for i, a in enumerate(o)]
print('没有取到原始坐标', [k for k in raw if not raw[k]], '越界', [k for k, v in G['X'].items() if any(abs(a) > G['W'] / 2 or abs(b) > G['H'] / 2 for a, b in v)])
json.dump(G, open(sys.argv[3], 'w'), separators=(',', ':'), ensure_ascii=False)
