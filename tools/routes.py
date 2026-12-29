# 给 geo.json 换上 14 日走 G0611 的路线，并加上方案B、方案C 的备选路线（X）
# python tools/routes.py <geo.json> <缓存文件夹> <输出 geo.json>
import json, sys, os, urllib.request, numpy as np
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
MAIN = {"d4b": "eb e1 e3 E38 qsz", "d4d": "gsk e7 s", "d4e": "s xn"}
ALT = {"ak": "air ckz",
       "ag": "air gh",
       "gk": "gh ckz",
       "rk": "ryp dth g6 ckz",
       "kx": "ckz xn",
       "ax": "air xn",
       "ahg": "air xh gc",
       "xg": "xn xh gc",
       "kc": "ckl chn gc",
       "kh": "ckz hmh",
       "gx": "gc xh xn",
       "gm": "gc xh n my",
       "xm": "xn n my",
       "mg": "my gsk",
       "gmy": "gsk my",
       "ma": "my s air",
       "ex": "eb e1 e3 e5 e7 s xn",
       "ea": "eb e1 e3 e5 e7 s air",
       "qx": "ql rs xh xn",
       "qa": "ql rs xh air",
       "mb": "my zg bs hzx",
       "hx": "hzx xn",
       "xt": "xn tes",
       "tx": "tes xn",
       "em": "eb e1 e3 e5 my",
       "dg": "dth gh",
       "mx": "my s xn"}
def get(k,v):
    f=f'{D}/{k}.json'
    if not os.path.exists(f):
        u='https://router.project-osrm.org/route/v1/driving/'+';'.join('%f,%f'%P[a] for a in v.split())+'?overview=full&geometries=geojson&steps=true&continue_straight=true'
        open(f,'wb').write(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'sandbox-map-script/1.0'}),timeout=30).read())
    return json.load(open(f,encoding='utf8'))['routes'][0]
L=np.array(G['LX']); xy=lambda lo,la:(float(np.interp(lo,L[:,0],L[:,1])),(G['LA0']-la)/(G['LA0']-G['LA1'])*G['H']-G['H']/2)
def simp(p,e):
    if len(p)<3: return p
    a,b=np.array(p[0]),np.array(p[-1]);q=np.array(p[1:-1]);d=b-a;l=np.hypot(*d);t=np.abs(d[0]*(q[:,1]-a[1])-d[1]*(q[:,0]-a[0]))/l if l>1e-9 else np.hypot(*(q-a).T);i=int(t.argmax())
    return simp(p[:i+2],e)[:-1]+simp(p[i+1:],e) if t[i]>e else [p[0],p[-1]]
line=lambda r:[[round(a,3),round(b,3)] for a,b in simp([xy(*z) for z in r['geometry']['coordinates']],.035)]
for k, v in MAIN.items(): G['R'][k] = line(get(k, v))
G['X'] = {k: line(get(k, v)) for k, v in ALT.items()}
json.dump(G, open(sys.argv[3], 'w'), separators=(',', ':'))
