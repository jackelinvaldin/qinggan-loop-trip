# python build.py <geo.json> <vendor.js> <font包目录>  → index.html
import sys,re,os,glob,json,base64
geo,vendor,fdir=sys.argv[1:4]; rd=lambda p:open(p,encoding='utf-8').read()
src={k:rd(f'src/{k}.js') for k in ['data','detail','plans','land','models','scene','ui']}; page=rd('src/page.html')
def cut(a):
    from fontTools.ttLib import TTFont; from fontTools import subset; from fontTools.varLib import instancer
    f,h=a; import hashlib; k=f+'.'+hashlib.md5(str(sorted(h)).encode()).hexdigest()[:10]+'.css'
    if os.path.exists(k): return rd(k)
    o=subset.Options(); o.flavor='woff2'; o.layout_features=['kern','tnum']; T=TTFont(f); s=subset.Subsetter(o); s.populate(unicodes=h); s.subset(T); T=instancer.instantiateVariableFont(T,{'wght':(500,900)}); T.flavor='woff2'
    t=f+f'.{os.getpid()}.tmp'; T.save(t); b=base64.b64encode(open(t,'rb').read()).decode(); os.remove(t)
    css='@font-face{font-family:"QG Round";font-weight:500 900;font-display:swap;src:url(data:font/woff2;base64,%s) format("woff2");unicode-range:%s}'%(b,','.join('U+%X'%c for c in sorted(h)))
    open(k,'w').write(css); return css
def cmap(f):
    from fontTools.ttLib import TTFont
    return f,sorted(TTFont(f,lazy=True).getBestCmap())
def font():  # DEV=1 时直接用上次的字体，改完文字后的正式构建不要带 DEV
    txt=re.sub(r'(^|\s)// .*','',''.join(src.values()))+page; need={ord(c) for c in txt if ord(c)>0x7f and c not in '，。、：；？！（）“”《》…·'}|set(range(32,127)); tag=str(sorted(need)); cache=fdir+'/qg.css'; cm=fdir+'/cm.json'
    if os.path.exists(cache) and (os.environ.get('DEV') or need<=set(json.loads(rd(cache+'.tag')))): return rd(cache)
    if os.path.exists(cache+'.tag'): need|=set(json.loads(rd(cache+'.tag'))); tag=str(sorted(need))  # 字表只增不减
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(6) as ex:
        if os.path.exists(cm): m=json.load(open(cm))
        else: m=dict(ex.map(cmap,sorted(glob.glob(fdir+'/files/*wght-normal*.woff2')),chunksize=8)); json.dump(m,open(cm,'w'))
        left=set(need); jobs=[]
        for f,c in m.items():
            h=left&set(c)
            if h: left-=h; jobs.append((f,h))
        css='\n'.join(ex.map(cut,jobs,chunksize=3))
    print('font slices',len(jobs),'missing',''.join(map(chr,sorted(left)))); open(cache,'w').write(css); open(cache+'.tag','w',encoding='utf-8').write(tag); return css
def main():
    global page
    esc=lambda s:s.replace('</script','<\\/script')
    for k,v in {'FONT':font(),'VENDOR':esc(rd(vendor)),'DATA':src['data']+'\n'+src['detail']+'\n'+src['plans'],'MODELS':src['land']+'\n'+src['models'],'SCENE':src['scene'],'GEO':'const GEO='+rd(geo)+';','UI':src['ui']}.items(): page=page.replace(f'/*{k}*/',v)
    open('index.html','w',encoding='utf-8').write(page); print('index.html',round(os.path.getsize('index.html')/1e6,2),'MB')
if __name__=='__main__': main()
