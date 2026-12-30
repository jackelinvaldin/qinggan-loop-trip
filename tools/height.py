# 重算 geo.json 里的地形高度（HB）。全图同一条曲线：3,400 米以下约为水平方向的 5.5 倍，再往上越来越陡，雪山更突出；高低顺序和真实一致
# python tools/height.py <geo.json> <瓦片文件夹> <输出 geo.json>
import json, sys, os, math, base64, zlib, numpy as np
from PIL import Image
from scipy import ndimage as nd
G = json.load(open(sys.argv[1], encoding='utf8')); T = sys.argv[2]; n = 256
fs = [tuple(map(int, f[:-4].split('_'))) for f in os.listdir(T) if '_' in f]; x0, x1 = min(a for a, b in fs), max(a for a, b in fs); y0, y1 = min(b for a, b in fs), max(b for a, b in fs)
D = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256))
for a, b in fs: t = np.asarray(Image.open(f'{T}/{a}_{b}.png').convert('RGB')).astype(float); D[(b - y0) * 256:(b - y0 + 1) * 256, (a - x0) * 256:(a - x0 + 1) * 256] = t[..., 0] * 256 + t[..., 1] + t[..., 2] / 256 - 32768
px = lambda lo, la: (((lo + 180) / 360 * n - x0) * 256 - .5, ((1 - np.arcsinh(np.tan(np.radians(la))) / math.pi) / 2 * n - y0) * 256 - .5)
L = np.array(G['LX']); W, H, NX, NY = G['W'], G['H'], G['NX'], G['NY']
gx, gz = np.meshgrid(np.linspace(-W / 2, W / 2, NX), np.linspace(-H / 2, H / 2, NY)); k = (L[-1, 0] - L[0, 0]) / (L[-1, 1] - L[0, 1])
LO = L[0, 0] + (gx - L[0, 1]) * k; LA = G['LA0'] - (G['LA0'] - G['LA1']) * (gz + H / 2) / H
samp = lambda A, lo, la: nd.map_coordinates(A, px(lo, la)[::-1], order=1, mode='nearest')
def lake(lo, la, tol):
    X, Y = px(lo, np.array(la)); i, j = int(Y), int(X); h = np.median(D[i - 3:i + 4, j - 3:j + 4]); m = nd.binary_opening(np.abs(D - h) < tol, iterations=2); l, _ = nd.label(m); return nd.binary_fill_holes(l == l[i, j]).astype(float), h
low = lambda m: .0012 * np.maximum(m - 1400, 0); high = lambda m: 2.9 * (np.maximum(m - 3400, 0) / 1000) ** 1.25; hgt = lambda m: low(m) + high(m)  # 雪山另外拔高
h = samp(nd.gaussian_filter(D, .6), LO, LA); m, hh = lake(100.2, 36.9, 2.5); h = np.where(samp(m, LO, LA) > .5, hh - 35, h); y = low(h) + .35 * high(h) + .65 * high(samp(nd.gaussian_filter(D, 3.2), LO, LA) + 60) * (h > hh)  # 拔高的部分抹圆，山体厚实，不是一根根尖刺
xy = lambda lo, la: ((lo - L[0, 0]) / k + L[0, 1], (G['LA0'] - la) / (G['LA0'] - G['LA1']) * H - H / 2)
cx, cz = xy(99.09, 36.70); r = np.hypot((gx - cx) / 2.3, (gz - cz) / 1.25); lv = hgt(samp(D, np.array([[99.09]]), np.array([[36.70]])))[0, 0]; w = np.clip((1.5 - r) / .5, 0, 1); y = y * (1 - w) + (lv - .02) * w  # 茶卡盐湖
e = np.minimum(np.minimum(gx + W / 2, W / 2 - gx), np.minimum(gz + H / 2, H / 2 - gz)); w = np.clip(e / 2.2, 0, 1) ** .7; y = y * w + .9 * (1 - w) + .25
G['HB'] = base64.b64encode(zlib.compress(np.clip(y * 2000, 0, 32767).astype('<i2').tobytes(), 9)).decode(); print('高度', y.min(), y.max())
json.dump(G, open(sys.argv[3], 'w'), separators=(',', ':'), ensure_ascii=False)
