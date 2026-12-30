import json,math,os,base64,zlib,io
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator
Z=8;n=2**Z;W,H=84.8,81.6
LA0,LA1=39.30,35.94
# 真实比例，每格约 4.6 公里
LOA,LOB=98.5,102.9; inv=np.linspace(LOA-1,LOB+1,3000); xv=(inv-LOA)/(LOB-LOA)*W
lon_of=lambda x:np.interp(x,xv,inv)
P=lambda lo,la:(float(np.interp(lo,inv,xv))-W/2, (LA0-la)/(LA0-LA1)*H-H/2)
fs=[tuple(map(int,f[:-4].split('_'))) for f in os.listdir('tiles') if '_' in f]
x0,x1=min(a for a,b in fs),max(a for a,b in fs);y0,y1=min(b for a,b in fs),max(b for a,b in fs)
D=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256))
for a,b in fs:
    t=np.asarray(Image.open(f'tiles/{a}_{b}.png').convert('RGB')).astype(float); D[(b-y0)*256:(b-y0+1)*256,(a-x0)*256:(a-x0+1)*256]=t[...,0]*256+t[...,1]+t[...,2]/256-32768
def px(lo,la): return ((lo+180)/360*n-x0)*256-.5, ((1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2*n-y0)*256-.5
def lakeflood(lo,la,tol):
    X,Y=px(lo,np.array(la)); i,j=int(Y),int(X); h=np.median(D[i-3:i+4,j-3:j+4]); m=nd.binary_opening(np.abs(D-h)<tol,iterations=2); l,_=nd.label(m); k=l[i,j]; r=nd.binary_fill_holes(l==k) if k else m*0
    print('lake',lo,la,round(h),'km2~',int(r.sum()*.48*.48)); return r.astype(float),h
LK=[lakeflood(100.2,36.9,2.5)]
def grid(NX,NY):
    X=np.linspace(0,W,NX);Y=np.linspace(0,H,NY); lo=lon_of(X);la=LA0-(LA0-LA1)*Y/H; LO,LA=np.meshgrid(lo,la); return LO,LA
def samp(A,LO,LA,o=1): a,b=px(LO,LA); return nd.map_coordinates(A,[b,a],order=o,mode='nearest')
rng=np.random.default_rng(5)
def noise(sh,cell):
    g=rng.random((int(sh[0]/cell)+3,int(sh[1]/cell)+3)); yy,xx=np.mgrid[0:sh[0],0:sh[1]]; return nd.map_coordinates(g,[yy/cell,xx/cell],order=3)
# 小湖：夸张椭圆 (lon,lat,rx,rz,深,浅)
C=lambda s:np.array([int(s[i:i+2],16) for i in(1,3,5)],float)/255
EL=[(99.09,36.70,2.3,1.25,'#cfeef2','#ffffff')]
# ---- 高度网格
step=.16; NX,NY=round(W/step)+1,round(H/step)+1
LO,LA=grid(NX,NY); h=samp(nd.gaussian_filter(D,.8),LO,LA)
gx,gz=np.meshgrid(np.linspace(-W/2,W/2,NX),np.linspace(-H/2,H/2,NY))
def hgt(m): return .0012*np.maximum(m-1400,0)+2.9*(np.maximum(m-3400,0)/1000)**1.25  # 细节见 height.py
for m,hh in LK:
    k=samp(m,LO,LA)>.5; h=np.where(k,hh-60,h)
yb=hgt(h)
for lo,la,rx,rz,a,b in EL:
    cx,cz=P(lo,la); r=np.hypot((gx-cx)/rx,(gz-cz)/rz); lv=hgt(samp(D,np.array([[lo]]),np.array([[la]])))[0,0]; w=np.clip((1.5-r)/.5,0,1); yb=yb*(1-w)+(lv-.03)*w
ed=np.minimum(np.minimum(gx+W/2,W/2-gx),np.minimum(gz+H/2,H/2-gz)); w=np.clip(ed/2.2,0,1)**.7; yb=yb*w+.8*(1-w); yb=yb+.25; print('y range',yb.min(),yb.max(),NX,NY)
Hb=np.clip(yb*2000,0,32767).astype('<i2')
# ---- 地面贴图
TX,TY=3072,2956; LO,LA=grid(TX,TY); m=samp(nd.gaussian_filter(D,.6),LO,LA,1)
X=np.linspace(-W/2,W/2,TX)[None,:];Y=np.linspace(-H/2,H/2,TY)[:,None]
n1=noise((TY,TX),150);n2=noise((TY,TX),42);n3=noise((TY,TX),10)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
mix=lambda a,b,t:a*(1-t[...,None])+b*t[...,None]
one=np.ones((TY,TX,1))
sand=C('#f0c27a')*one; sand=mix(sand,C('#e6a860')*one,ss(.35,.75,n1)*.6); sand=mix(sand,C('#f7d79c')*one,ss(.55,.85,n2)*.4)
qd=C('#ead3a4')*one; qd=mix(qd,C('#f6ecd2')*one,ss(.5,.8,n1)); qd=mix(qd,C('#dcb77e')*one,ss(.55,.85,n2)*.6)
gold=C('#e6c768')*one; gold=mix(gold,C('#cdbb58')*one,ss(.35,.7,n1)); gold=mix(gold,C('#b3b95c')*one,ss(.5,.85,n2)*.75)
loess=C('#dcbb78')*one; loess=mix(loess,C('#b9bb66')*one,ss(.4,.75,n2)*.8)
# 分区：河西与敦煌(北、低)=沙；柴达木=盐碱；东=金色草原；兰州西宁谷地=黄土
t_east=ss(97.6,99.0,LO+(n1-.5)*.9); t_low=ss(2500,1900,m+(n1-.5)*300)
c=mix(qd,gold,t_east); c=mix(c,sand,t_low*ss(37.9,38.4,LA)); c=mix(c,loess,ss(2900,2300,m)*ss(101.0,101.6,LO)*ss(37.6,37.1,LA))
# 河西绿洲
for lo,la,r in [(100.45,38.95,3.6),(100.1,39.15,2.6),(100.8,38.75,2.2),(101.08,38.8,1.9),(102.62,37.95,3),(102.0,38.25,1.8),(102.18,38.5,1.4),(101.95,36.83,1.5),(101.43,36.05,1.3),(102.45,36.47,1.6),(101.75,36.65,2.4),(101.66,36.95,1.6),(101.25,36.68,1.2),(100.25,38.18,1.5),(101.6,37.4,1.8)]:
    a,b=P(lo,la); q=np.hypot((X-a)/1.35,Y-b)/r+(n2-.5)*.7; c=mix(c,C('#8fbf5a')*one,ss(1.,.45,q)*.8)
mt=ss(3300,3900,m+(n2-.5)*260); rock=mix(C('#b08d63')*one,C('#7f8f86')*one,t_east*.75); c=mix(c,rock,mt*.8)
c=mix(c,C('#5f9465')*one,ss(98.8,99.8,LO)*ss(37.3,37.7,LA)*ss(2600,2900,m)*ss(3750,3350,m)*ss(.42,.62,n2)*.7)
snowl=4350-320*ss(96.5,99.5,LO)+ss(36.5,36.1,LA)*200
sn=ss(-140,200,m-snowl-60+(n2-.5)*520+(n3-.5)*160); c=mix(c,C('#ffffff')*one,sn)
light=ss(.62,.86,n1*.6+n2*.4)*t_east*ss(3000,3400,m)*(1-sn); c=mix(c,C('#fbfaf2')*one,light*.6) # 零星积雪
# 明暗：左上打光
ms=nd.gaussian_filter(m,2.2); gy,gxx=np.gradient(ms); sh=np.clip((gxx*1.+gy*1.1)/170,-1,1); c=mix(c,C('#4c4a78')*one,np.clip(sh,0,1)*.42); c=mix(c,C('#fff6d8')*one,np.clip(-sh,0,1)*.38)
# 沙丘纹
rp=np.sin((X*7+Y*13)+np.sin(X*2.1)*2+n1*9); c=mix(c,C('#d59a50')*one,(ss(.55,.95,rp)*.22)*t_low*ss(38.4,39.2,LA)*(1-mt))
# 湖
def water(d,deep,shal,foam=.045):
    global c
    w=ss(-.012,.012,d); col=mix(C(shal)*one,C(deep)*one,ss(.05,1.0,d+(n2-.5)*.25)); 
    c=mix(c,C('#fff8e2')*one,ss(-.16,-.03,d)*(1-w)*.9); c=mix(c,col,w); c=mix(c,np.ones(3)*one,ss(foam+.02,foam-.015,np.abs(d-.03))*w*.85)
    rr=np.sin(d*26+n2*3); c=mix(c,np.ones(3)*one,ss(.88,.99,rr)*ss(.02,.12,d)*ss(.75,.3,d)*.35)
U=W/TX/2.2
for (mk,_),cs in zip(LK,[('#2f93c8','#8fdbe2'),('#2f86c4','#a7dfe8'),('#2f9fc0','#a5e0e0')]):
    k=nd.gaussian_filter(samp(mk,LO,LA),4)>.5; d=(nd.distance_transform_edt(k)-nd.distance_transform_edt(~k))*U; d=nd.gaussian_filter(d,1.2); water(d,*cs)
    if cs[0]=='#2f93c8': QL=d
# 冬季湖冰与裂纹
ice=ss(.0,.5,QL)*ss(.45,.7,n1*.5+n2*.5); c=mix(c,C('#d9f3f8')*one,ice*.55); cr=np.abs(noise((TY,TX),190)-.5); c=mix(c,np.ones(3)*one,ss(.012,.002,cr)*ss(.1,.3,QL)*.8)
for lo,la,rx,rz,a,b in EL:
    cx,cz=P(lo,la); an=np.arctan2((Y-cz)/rz,(X-cx)/rx); r=np.hypot((X-cx)/rx,(Y-cz)/rz)/(1+.09*np.sin(an*3+lo)+.05*np.sin(an*7+la)); water((1-r)*min(rx,rz)/2.2,a,b)
im=Image.fromarray((np.clip(c,0,1)*255).astype('uint8')); b=io.BytesIO(); im.save(b,'WEBP',quality=80,method=6); print('tex',b.tell()); im.resize((1400,1347)).save('ground3.png')
# ---- 路线
def simp(p,e):
    if len(p)<3: return p
    a,b_=np.array(p[0]),np.array(p[-1]);q=np.array(p[1:-1]);d=b_-a;L=np.hypot(*d);t=np.abs(d[0]*(q[:,1]-a[1])-d[1]*(q[:,0]-a[0]))/L if L>1e-9 else np.hypot(*(q-a).T);i=int(t.argmax())
    return simp(p[:i+2],e)[:-1]+simp(p[i+1:],e) if t[i]>e else [p[0],p[-1]]
import sys; sys.setrecursionlimit(5000)
R={}
for f in sorted(os.listdir('osrm')):
    j=json.load(open('osrm/'+f,encoding='utf8'))['routes'][0]; q=[P(*z) for z in j['geometry']['coordinates']]; R[f[:-5]]=[[round(a,3),round(b_,3)] for a,b_ in simp(q,.035)]
R={k:v for k,v in R.items() if k[:3]!='big'}
print({k:len(v) for k,v in R.items()})
json.dump(dict(KM=4.577,W=W,H=H,step=step,NX=NX,NY=NY,LA0=LA0,LA1=LA1,LX=[[round(a,2),round(float(np.interp(a,inv,xv))-W/2,3)] for a in np.arange(98.4,103.01,.1)],HB=base64.b64encode(zlib.compress(Hb.tobytes(),9)).decode(),R=R,TEX='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()),open('geo3.json','w'),separators=(',',':')); print(os.path.getsize('geo3.json'))
