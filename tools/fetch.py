import urllib.request,json,math,os,time,concurrent.futures as cf
os.makedirs('tiles',exist_ok=True); os.makedirs('osrm',exist_ok=True)
Z=8;n=2**Z
tx=lambda lo:int((lo+180)/360*n)
ty=lambda la:int((1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n)
jobs=[(x,y) for x in range(tx(90.2),tx(104.4)+1) for y in range(ty(41.3),ty(35.3)+1)]
def get(j):
    x,y=j;f=f'tiles/{x}_{y}.png'
    if os.path.exists(f): return
    for k in range(4):
        try:
            d=urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png',timeout=25).read();open(f,'wb').write(d);return
        except Exception as e: time.sleep(1)
    print('FAIL',j)
with cf.ThreadPoolExecutor(8) as p: list(p.map(get,jobs))
print(len(jobs),'tiles')
W=dict(
 air=(102.0415,36.5275),hy=(101.256,36.683),ryp=(101.0955,36.443),dth=(100.965,36.385),jxg=(100.30,36.60),hmh=(99.7808,36.7232),ckz=(99.083,36.790),ckl=(99.0905,36.752),
 qj=(99.881,37.262),gc=(100.146,37.325),heg=(100.50,37.24),rs=(100.41,37.60),mole=(100.535,37.93),ddt=(100.21,37.98),ql=(100.249,38.177),zes=(100.262,38.200),
 eb=(100.93,37.965),qsz=(101.42,37.47),gsk=(101.44,37.62),dt=(101.68,36.93),xn=(101.778,36.617),tes=(101.571,36.489))
R=dict(
 d1a=['air','hy','ryp'],d1b=['ryp','dth','jxg'],d1c=['jxg','hmh'],d1d=['hmh','ckz'],
 d2a=['ckz','ckl'],d2b=['ckl','hmh'],d2c=['hmh','qj'],d2d=['qj','gc'],
 d3a=['gc','heg'],d3b=['heg','ddt'],d3b2=['gc','ql'],d3c=['ddt','ql'],d3d=['ql','zes'],
 d4a=['ql','eb'],d4b=['eb','qsz'],d4c=['qsz','gsk'],d4d=['gsk','dt'],d4e=['dt','xn'],d5a=['xn','air'])
big=[(101.778,36.617),(99.08,36.79),(97.37,37.37),(95.36,37.85),(93.9,37.55),(93.33,38.74),(94.34,39.63),(94.66,40.14),(95.78,40.52),(98.29,39.77),(100.45,38.93),(100.93,37.965),(101.62,37.38)]
def rt(k,pts):
    f=f'osrm/{k}.json'
    if os.path.exists(f): return
    u='https://router.project-osrm.org/route/v1/driving/'+';'.join(f'{a},{b}' for a,b in pts)+'?overview=full&geometries=geojson&steps=true'
    for t in range(4):
        try: d=urllib.request.urlopen(u,timeout=40).read();open(f,'wb').write(d);break
        except Exception as e: print(k,e);time.sleep(2)
    time.sleep(.4)
for k,v in R.items(): rt(k,[W[i] for i in v])
for i,(a,b) in enumerate(zip(big,big[1:])): rt(f'big{i}',[a,b])
for f in sorted(os.listdir('osrm')):
    j=json.load(open('osrm/'+f))
    if j.get('code')!='Ok': print(f,j.get('code'));continue
    r=j['routes'][0];refs=[]
    for l in r['legs']:
        for s in l['steps']:
            q=(s.get('ref') or s.get('name') or '?')
            if s['distance']>3000 and (not refs or refs[-1][0]!=q): refs.append([q,round(s['distance']/1000)])
            elif refs and refs[-1][0]==q: refs[-1][1]+=round(s['distance']/1000)
    print(f[:-5],round(r['distance']/1000),'km',round(r['duration']/60),'min',refs[:12],'snap',[round(w['distance']) for w in j['waypoints']])
