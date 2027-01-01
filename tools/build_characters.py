"""Builds game characters from the CC0 MakeHuman dataset onto the CC0 Quaternius UAL skeleton.
 python3 tools/build_characters.py <ara3d-data/package/assets> <rigcheck/package/demo/moves.glb> [id ...]
Each character -> public/assets/chars/<id>.glb : 1 skinned mesh, 1 atlas (colour + normal/roughness), optional
face morphs (blink, mouthOpen, smile, frown). Bind matrices are solved so that every clip fits every body."""
import sys,json,gzip,struct,io,os
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cast import CAST
A,UAL=sys.argv[1],sys.argv[2]; only=sys.argv[3:]; OUT='public/assets/chars'; os.makedirs(OUT,exist_ok=True)
T={'Uint8Array':np.uint8,'Uint16Array':np.uint16,'Uint32Array':np.uint32,'Float32Array':np.float32,'Int16Array':np.int16}
def pack(f):
    b=gzip.decompress(open(f'{A}/{f}','rb').read()); n=struct.unpack('<I',b[4:8])[0]; j=json.loads(b[8:8+n]); o=8+n
    for al in (o,(o+3)&~3):
        need=max(a['offset']+a['length']*np.dtype(T[a['type']]).itemsize for a in j['arrays'])
        if al+need==len(b) or al==((o+3)&~3): o=al;break
    return j['meta'],{a['name']:np.frombuffer(b,T[a['type']],a['length'],o+a['offset']) for a in j['arrays']}
bm,ba=pack('base.pack'); tm,ta=pack('targets.pack'); cat=json.load(open(f'{A}/catalog.json'))
BASE=ba['positions'].reshape(-1,3).astype(np.float64); TG=tm['targets']
def target(name):
    o,n,s=TG[name]; i=np.cumsum(ta['idx'][o:o+n].astype(np.int64)); d=np.zeros((n,3))  # both streams are delta coded
    for k,c in enumerate('xyz'):
        v=ta[c+'lo'][o:o+n].astype(np.uint16)|(ta[c+'hi'][o:o+n].astype(np.uint16)<<8); d[:,k]=np.cumsum(v.astype(np.int64)).astype(np.uint16).astype(np.int16)*s
    return i,d
# ---- UAL skeleton ------------------------------------------------------------------------------
def q2m(q):
    x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
b=open(UAL,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; UJ=json.loads(b[20:20+n]); N=UJ['nodes']; par={c:i for i,x in enumerate(N) for c in x.get('children',[])}
order=[]; 
def walk(i): order.append(i); [walk(c) for c in N[i].get('children',[])]
walk(next(i for i,x in enumerate(N) if x['name']=='root'))
NAMES=[N[i]['name'] for i in order]; PAR=[order.index(par[i]) if par.get(i) in order else -1 for i in order]
RL=[np.array(N[i].get('rotation',[0,0,0,1]),float) for i in order]; RG=[];PG=[]
for k,i in enumerate(order):
    R=q2m(RL[k]); t=np.array(N[i].get('translation',[0,0,0]),float)
    if PAR[k]<0: RG.append(R);PG.append(t)
    else: RG.append(RG[PAR[k]]@R);PG.append(PG[PAR[k]]+RG[PAR[k]]@t)
IX={n:i for i,n in enumerate(NAMES)}
# ---- MakeHuman bone -> game bone -----------------------------------------------------------------
MHB={x['name']:x for x in bm['bones']}; MHN=[x['name'] for x in bm['bones']]
def mapb(n):
    s=n[-2:] if n[-2:] in('.L','.R') else ''; r=n[:-2] if s else n
    if r in('root','spine05','pelvis'): return 'DEF-hips'
    if r=='spine04': return 'DEF-spine.001'
    if r in('spine03',): return 'DEF-spine.002'
    if r in('spine02','spine01','breast'): return 'DEF-spine.003'
    if r in('clavicle','shoulder01'): return 'DEF-shoulder'+s
    if r.startswith('upperarm'): return 'DEF-upper_arm'+s
    if r.startswith('lowerarm'): return 'DEF-forearm'+s
    if r=='wrist' or r.startswith('metacarpal'): return 'DEF-hand'+s
    if r.startswith('finger'):
        f,k=r[6:].split('-'); return {'1':'DEF-thumb','2':'DEF-f_index','3':'DEF-f_middle','4':'DEF-f_ring','5':'DEF-f_pinky'}[f]+'.0'+k+s
    if r.startswith('upperleg'): return 'DEF-thigh'+s
    if r.startswith('lowerleg'): return 'DEF-shin'+s
    if r=='foot': return 'DEF-foot'+s
    if r.startswith('toe'): return 'DEF-toe'+s
    if r.startswith('neck'): return 'DEF-neck'
    return 'DEF-head'
B2G=np.array([IX[mapb(n)] for n in MHN])
HEADOF={'DEF-hips':None,'DEF-spine.001':'spine04','DEF-spine.002':'spine03','DEF-spine.003':'spine02','DEF-neck':'neck01','DEF-head':'head'}
for s in('.L','.R'):
    HEADOF.update({'DEF-shoulder'+s:'clavicle'+s,'DEF-upper_arm'+s:'upperarm01'+s,'DEF-forearm'+s:'lowerarm01'+s,'DEF-hand'+s:'wrist'+s,'DEF-thigh'+s:'upperleg01'+s,'DEF-shin'+s:'lowerleg01'+s,'DEF-foot'+s:'foot'+s,'DEF-toe'+s:'toe2-1'+s})
    for f,g in zip('12345',('thumb','f_index','f_middle','f_ring','f_pinky')):
        for k in '123': HEADOF[f'DEF-{g}.0{k}{s}']=f'finger{f}-{k}{s}'
WD=np.zeros((len(BASE),len(NAMES)),np.float32); wo=ba['wOff']
for v in range(len(BASE)):
    for k in range(wo[v],wo[v+1]): WD[v,B2G[ba['wBone'][k]]]+=ba['wVal'][k]
WD[WD.sum(1)==0,IX['DEF-hips']]=1; WD/=WD.sum(1,keepdims=True)
def align(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b
    K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
def frame(d,s): d=d/np.linalg.norm(d); n=np.cross(d,s); n/=np.linalg.norm(n); return np.stack([d,np.cross(n,d),n],1)
# ---- body shape ------------------------------------------------------------------------------------
def body(c):
    P=BASE.copy(); g=c['sex']; race=c.get('race','asian')
    def add(n,w):
        if n in TG and abs(w)>1e-4: i,d=target(n); P[i]+=d*w; return True
        return n in TG
    age=c['age'] # 0 young(25) .. 1 old
    def tri(v): return {'min':max(0,-v),'average':1-abs(v),'max':max(0,v)}
    M,W=tri(c.get('muscle',0)),tri(c.get('weight',0)); h=c.get('height',0); pr=c.get('prop',.5)
    for a,aw in(('young',1-age),('old',age)):
        add(f'macrodetails/{race}-{g}-{a}',aw)
        for mk,mw in M.items():
            for wk,ww in W.items():
                w=aw*mw*ww
                if w<=0: continue
                s=f'{g}-{a}-{mk}muscle-{wk}weight'; add(f'macrodetails/universal-{s}',w)
                add(f'macrodetails/height/{s}-{"max" if h>0 else "min"}height',w*abs(h)); add(f'macrodetails/proportions/{s}-idealproportions',w*pr)
                if g=='female': add(f'breast/{s}-averagecup-averagefirmness',w)
    for n,w in c.get('face',{}).items():
        for m in((n,'/'.join((n.split('/')[0],'r'+n.split('/')[1][1:]))) if '/l-' in n else (n,)):
            if not add(m,w): print('   missing target',m)
    return P
def joint(P,n,e='head'): return P[bm['joints'][f'{n}____{e}']].mean(0)
def solve(P):
    """joint positions + per-bone correction C (mesh rest pose -> UAL rest pose)."""
    J=np.array([joint(P,HEADOF[n]) if HEADOF.get(n) else np.zeros(3) for n in NAMES]); hp=(J[IX['DEF-thigh.L']]+J[IX['DEF-thigh.R']])/2
    i0=IX['DEF-hips']; up=(PG[i0]-(PG[IX['DEF-thigh.L']]+PG[IX['DEF-thigh.R']])/2); J[i0]=hp+np.array([0,.28,-.35]); J[0]=0
    C=[np.eye(3)]*len(NAMES); P3=lambda n:J[IX[n]]; U=lambda n:PG[IX[n]]
    for s in('.L','.R'):
        for n,ch in(('DEF-upper_arm','DEF-forearm'),('DEF-forearm','DEF-hand'),('DEF-thigh','DEF-shin'),('DEF-shin','DEF-foot')):
            C[IX[n+s]]=align(P3(ch+s)-P3(n+s),U(ch+s)-U(n+s))
        a=frame(P3('DEF-f_middle.01'+s)-P3('DEF-hand'+s),P3('DEF-f_index.01'+s)-P3('DEF-f_pinky.01'+s)); b=frame(U('DEF-f_middle.01'+s)-U('DEF-hand'+s),U('DEF-f_index.01'+s)-U('DEF-f_pinky.01'+s))
        H=b@a.T; C[IX['DEF-hand'+s]]=H
        for f in('thumb','f_index','f_middle','f_ring','f_pinky'):
            last=None
            for k in(1,2):
                n=f'DEF-{f}.0{k}{s}';m=f'DEF-{f}.0{k+1}{s}'; last=C[IX[n]]=align(H@(P3(m)-P3(n)),U(m)-U(n))@H
            C[IX[f'DEF-{f}.03{s}']]=last
    return J,C
# ---- textures ---------------------------------------------------------------------------------------
RECT={'skin':(0,0,.5,.5),'outfit':(.5,0,.5,.5),'hair':(0,.5,.5,.5),'shoes':(.5,.5,.25,.25),'eyes':(.75,.5,.125,.125),'brows':(.75,.75,.25,.25),'lashes':(.5,.75,.25,.25),'extra':(.875,.5,.125,.125)}
def tex(f,mode='RGBA'): 
    im=Image.open(f'{A}/textures/{f}'); return im.convert('RGBA').convert(mode) if mode=='RGB' and im.mode=='P' else im.convert(mode)
def lum(a): return a[...,:3]@np.array([.3,.59,.11],np.float32)
def hexc(h): return np.array([int(h[i:i+2],16) for i in(1,3,5)],np.float32)/255
def normal_from(l,k):
    dx=(np.roll(l,-1,1)-np.roll(l,1,1))*k;dy=(np.roll(l,-1,0)-np.roll(l,1,0))*k; n=np.sqrt(dx*dx+dy*dy+1); return -dx/n*.5+.5,dy/n*.5+.5
def paint(col,nr,part,c,n=None,r=.6):
    S=col.shape[0]; x,y,w,h=RECT[part]; x,y,w,h=int(x*S),int(y*S),int(w*S),int(h*S)
    a=np.asarray(Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)).resize((w,h),Image.LANCZOS)).astype(np.float32)/255
    col[y:y+h,x:x+w]=a if a.shape[2]==4 else np.dstack([a,np.ones((h,w))])
    if n is not None: nr[y:y+h,x:x+w,:2]=np.asarray(Image.fromarray((np.clip(n,0,1)*255).astype(np.uint8)).resize((w,h),Image.LANCZOS)).astype(np.float32)[...,:2]/255
    if np.ndim(r)==2: r=np.asarray(Image.fromarray((np.clip(r,0,1)*255).astype(np.uint8)).resize((w,h),Image.LANCZOS)).astype(np.float32)/255
    nr[y:y+h,x:x+w,2]=r
def bleed(a,al):  # push edge colours into transparent texels so mip-maps do not fringe
    rgb=Image.fromarray((a[...,:3]*al[...,None]*255).astype(np.uint8)); m=Image.fromarray((al*255).astype(np.uint8)); out=a[...,:3].copy(); 
    br=np.asarray(rgb.filter(ImageFilter.GaussianBlur(12))).astype(np.float32); bm_=np.asarray(m.filter(ImageFilter.GaussianBlur(12))).astype(np.float32)[...,None]
    f=br/np.maximum(bm_,1); mm=al[...,None]; has=(bm_>36); avg=(a[...,:3]*mm).sum((0,1))/mm.sum()
    return out*mm+(1-mm)*np.where(has,np.clip(f,0,1),avg)
# ---- mesh -------------------------------------------------------------------------------------------
def proxy(P,f):
    m,a=pack(f); s=np.array([abs(P[x[0]][k]-P[x[1]][k])/x[2] if x else 1. for k,x in enumerate(m['scale'])]); r=a['refs'].reshape(-1,3); w=a['weights'].reshape(-1,3).astype(np.float64)
    v=(P[r]*w[...,None]).sum(1)+a['offsets'].reshape(-1,3)*s; ww=np.maximum((WD[r]*w[...,None]).sum(1),0); ww/=np.maximum(ww.sum(1,keepdims=True),1e-9)
    return m,a,v,ww,r,w
def tris(sizes,fv,fu):
    V=[];U=[];o=0
    for s in sizes.astype(int).tolist():
        for k in range(1,s-1): V.append((fv[o],fv[o+k],fv[o+k+1]));U.append((fu[o],fu[o+k],fu[o+k+1]))
        o+=s
    return np.array(V,np.int64),np.array(U,np.int64)
def vnormals(v,t):
    n=np.zeros_like(v); f=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
    for k in range(3): np.add.at(n,t[:,k],f)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
find=lambda k,i:next(x for x in cat[k] if x['id']==i)
MORPHS=[('blink',['eye-left-closure','eye-right-closure'],1),('mouthOpen',['mouth-open'],.55),('smile',['mouth-corner-puller'],.7),('frown',['eyebrows-left-down','eyebrows-right-down'],1)]
def build(cid,c):
    P=body(c); hero=c.get('hero',False); S=4096 if hero else 2048; S=c.get('atlas',S)
    col=np.zeros((S,S,4),np.float32); nr=np.full((S,S,3),.5,np.float32); nr[...,2]=.7
    parts=[]  # v,w,t,uv-index,uv,rect,flag,refs
    dead=np.zeros(len(BASE),bool)
    def addproxy(kind,file,rect,flag,inflate=0):
        m,a,v,w,r,rw=proxy(P,file); t,u=tris(a['faceSizes'],a['faceVerts'],a['faceUVs'])
        L_=np.max([np.linalg.norm(v[t[:,i]]-v[t[:,(i+1)%3]],axis=1) for i in range(3)],0); ok=L_<(1.1 if kind=='hair' else 4.)
        if kind=='shoes' and c.get('trousers',True): ok&=v[t][:,:,1].max(1)<v[np.unique(t)][:,1].min()+1.15
        t,u=t[ok],u[ok]
        if inflate: v=v+vnormals(v,t)*inflate
        if 'deleteVerts' in a and kind in('outfit','shoes'): dead[a['deleteVerts']]=True
        parts.append((v,w,t,u,a['uvs'].reshape(-1,2),rect,flag,(r,rw))); return m,a
    # clothes first: they tell which skin is hidden
    of=find('outfits',c['outfit']); m,oa=addproxy('outfit',of['file'],'outfit',0); v,w,t,u,uv=parts[-1][:5]
    O=np.asarray(tex(of['material'][c.get('otex','solid')] if c.get('otex','solid') in of['material'] else of['material']['diffuse'],'RGB')).astype(np.float32)/255
    if 'top' in c or 'bottom' in c:
        q=O.shape[0]//2; mk=Image.new('L',(q,q),0); d=ImageDraw.Draw(mk); waist=joint(P,'spine05')[1]+c.get('waist',.45)
        # one colour decision per UV island, so seams follow the tailoring
        pa=np.arange(len(uv))
        def root(x):
            while pa[x]!=x: pa[x]=pa[pa[x]]; x=pa[x]
            return x
        for tu in u: a_=root(tu[0]); pa[root(tu[1])]=a_; pa[root(tu[2])]=a_
        isl=np.array([root(x) for x in u[:,0]]); cy=v[t].mean(1); ys={i:np.percentile(cy[isl==i][:,1],50) for i in np.unique(isl)}; crotch=joint(P,'upperleg01.L')[1]
        for tv,tu,ii in zip(t,u,isl):
            pts=[(uv[k][0]*q,(1-uv[k][1])*q) for k in tu]; up=255 if ys[ii]>crotch+c.get('cut',.6) or abs(cy[isl==ii][:,0].mean())>2.9 else 0
            d.polygon(pts,fill=up,outline=up)
        mk=mk.filter(ImageFilter.MaxFilter(5)) if c.get('grow') else mk
        mk=np.asarray(mk.resize(O.shape[1::-1]))[...,None]/255.; L=lum(O)
        def tint(h,cov):
            sel=L[(mk[...,0]>.5)==cov]; mean=np.median(sel[sel>.04]) if (sel>.04).any() else .5; k=hexc(h); return np.clip((L/mean)[...,None]**c.get('gamma',.8)*k,0,1)
        if 'top' in c: O=O*(1-mk)+tint(c['top'],True)*mk
        if 'bottom' in c: O=O*mk+tint(c['bottom'],False)*(1-mk)
    q=O.shape[0]//2; ms=Image.new('L',(q,q),0); d2=ImageDraw.Draw(ms)
    for tu in u: d2.polygon([(uv[k][0]*q,(1-uv[k][1])*q) for k in tu],fill=255)
    ms=np.asarray(ms.filter(ImageFilter.MinFilter(3)).resize(O.shape[1::-1],Image.NEAREST)).astype(np.float32)/255; O=bleed(O,ms)
    on=np.asarray(tex(of['material']['normal'],'RGB').resize(O.shape[1::-1])).astype(np.float32)/255 if 'normal' in of['material'] else np.dstack([*normal_from(lum(O),2.),np.ones(O.shape[:2])])
    weave=np.random.default_rng(1).random(O.shape[:2]).astype(np.float32); paint(col,nr,'outfit',O*(.94+.12*weave[...,None]),on,np.clip(.82-.1*lum(O),.3,1)*c.get('clothrough',1))
    sh=find('shoes',c['shoes']); addproxy('shoes',sh['file'],'shoes',0)
    so=np.asarray(tex(sh['material']['diffuse'],'RGB')).astype(np.float32)/255
    if 'shoecol' in c: so=np.clip((lum(so)/max(lum(so).mean(),.05))[...,None]*hexc(c['shoecol']),0,1)
    paint(col,nr,'shoes',so,np.dstack([*normal_from(lum(so),2),np.ones(so.shape[:2])]),.45)
    # skin
    sk=find('skins',c['skin']); K=np.asarray(tex(sk['material']['diffuse'],'RGB')).astype(np.float32)/255; K=K*np.array(c.get('skintint',(1,.97,.95)),np.float32)
    l=lum(K); hi=l-np.asarray(Image.fromarray((l*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))).astype(np.float32)/255
    pores=np.random.default_rng(3).random(l.shape).astype(np.float32); pores=np.asarray(Image.fromarray((pores*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.1))).astype(np.float32)/255
    nx,ny=normal_from(hi*1.0+pores*.25,3.2); paint(col,nr,'skin',K,np.dstack([nx,ny,np.ones(l.shape)]),np.clip(.5-hi*1.2+.12*(pores-.5),.3,.8))
    ey=find('eyes',c.get('eyes','darkbrown')); ea=np.asarray(tex(ey['material']['diffuse'])).astype(np.float32)/255; ea=np.dstack([ea[...,:3]*.9,(ea[...,3]>.5).astype(np.float32)]); paint(col,nr,'eyes',ea,None,.08)
    addproxy('eyes','proxies/eyes_high-poly.pack','eyes',.5)
    def alpha(kind,cid_,rect,tintc,flag,inflate=0,r=.5):
        x=find(kind,cid_); m=x['material']; a=np.asarray(tex(m['diffuse'])).astype(np.float32)/255; al=a[...,3] if Image.open(f"{A}/textures/{m['diffuse']}").mode!='RGB' else np.ones(a.shape[:2],np.float32)
        if tintc: L=lum(a); md=max(float(np.median(L[al>.5])),.02); a=np.dstack([np.clip((L/md)[...,None]**.9*hexc(tintc),0,1),al])
        al=np.clip(al*(2.2 if kind=='eyebrows' else 1.25),0,1); rgb=bleed(a,al); lu=lum(rgb); nx,ny=normal_from(lu,2.5); paint(col,nr,rect,np.dstack([rgb,al]),np.dstack([nx,ny,np.ones_like(lu)]),r); addproxy(kind,x['file'],rect,flag,inflate)
    hc=c.get('haircol','#17130f')
    if c.get('hair'): alpha('hair',c['hair'],'hair',hc,.25,0,.42)
    alpha('eyebrows',c.get('brows','eyebrow006'),'brows',hc,.25); alpha('eyelashes','eyelashes01','lashes','#0c0a09',.25)
    if c.get('hat'): x=find('hats',c['hat']); addproxy('hat',x['file'],'extra',0); paint(col,nr,'extra',np.asarray(tex(x['material']['diffuse'],'RGB')).astype(np.float32)/255,None,.8)
    # body: only real skin faces (the base mesh also carries invisible fitting helpers)
    fv=ba['faceVerts'].reshape(-1,4).astype(np.int64); fu=ba['faceUVs'].reshape(-1,4).astype(np.int64); keep=(fv<13380).all(1)&~dead[fv].all(1); fv,fu=fv[keep],fu[keep]
    nb=vnormals(P,np.concatenate([fv[:,[0,1,2]],fv[:,[0,2,3]]])); hide=np.clip(1-WD[:,[IX['DEF-head'],IX['DEF-neck'],IX['DEF-hand.L'],IX['DEF-hand.R']]].sum(1)*1.5-sum(WD[:,i] for i,n in enumerate(NAMES) if 'f_' in n or 'thumb' in n),0,1); hide[13380:]=0
    Pb=P-nb*(hide*c.get('sink',.09))[:,None]; parts.insert(0,(Pb,WD,np.concatenate([fv[:,[0,1,2]],fv[:,[0,2,3]]]),np.concatenate([fu[:,[0,1,2]],fu[:,[0,2,3]]]),ba['uvs'].reshape(-1,2),'skin',1,None))
    J,C=solve(P); sole=min(p[0][np.unique(p[2])][:,1].min() for p in parts); off=np.array([0,-sole,0]); scale=c['cm']/100/(P[:13380,1].max()-sole)
    # face morph deltas in base space, carried to proxies through their fitting weights
    md=[]
    if c.get('morphs',hero):
        for nme,us,k in MORPHS:
            D=np.zeros_like(P)
            for un in us: i,d=target('expression/units/asian/'+un); D[i]+=d*k
            md.append((nme,D))
    VP,VN,VU,VF,VW,TR,MO=[],[],[],[],[],[],[[] for _ in md]; base=0
    for (v,w,t,u,uv,rect,flag,rr) in parts:
        nv=vnormals(v,t); key=(t.ravel().astype(np.int64)<<32)|u.ravel(); uq,inv=np.unique(key,return_inverse=True); vi=(uq>>32); ui=uq&0xffffffff
        x,y,rw,rh=RECT[rect]; q=uv[ui]; e=.0015; uu=np.stack([x+np.clip(q[:,0],e,1-e)*rw,y+np.clip(1-q[:,1],e,1-e)*rh],1)
        VP.append((v[vi]+off)*scale);VN.append(nv[vi]);VU.append(uu);VF.append(np.full(len(vi),flag));VW.append(w[vi]);TR.append(inv.reshape(-1,3)+base);base+=len(vi)
        for k,(nme,D) in enumerate(md): MO[k].append((D[vi] if rr is None else (D[rr[0]]*rr[1][...,None]).sum(1)[vi])*scale)
    VP,VN,VU,VF,VW,TR=map(np.concatenate,(VP,VN,VU,VF,VW,TR)); MO=[np.concatenate(m) for m in MO]; J=(J+off)*scale; J[0]=0
    if c.get('tris') and len(TR)>c['tris']: VP,VN,VU,VF,VW,TR=decimate(VP,VU,VF,VW,TR,c['tris'])
    write(cid,VP,VN,VU,VF,VW,TR,MO,[m[0] for m in md],J,C,col,nr,S); print(f"{cid:10s} h={VP[:,1].max():.2f}m verts={len(VP)} tris={len(TR)} {os.path.getsize(f'{OUT}/{cid}.glb')//1024}KB")
def decimate(V,U,F,W,Tt,goal):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # weld by position so seams stay closed; UVs live on loops
    k=np.round(V*20000).astype(np.int64)*10+(F*4).astype(np.int64)[:,None]; _,first,inv=np.unique(k,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); t=inv[Tt]; ok=(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2]); t=t[ok]; lu=U[Tt[ok]]
    me=bpy.data.meshes.new('m'); me.from_pydata(V[first].tolist(),[],t.tolist()); uvl=me.uv_layers.new(name='u'); uvl.data.foreach_set('uv',lu.reshape(-1).astype(np.float32)); o=bpy.data.objects.new('m',me); bpy.context.collection.objects.link(o)
    Wf=np.concatenate([W,F[:,None]],1)[first]
    for g in range(Wf.shape[1]): o.vertex_groups.new(name=str(g))
    for v,g in zip(*np.nonzero(Wf>1e-3)): o.vertex_groups[int(g)].add([int(v)],float(Wf[v,g]),'REPLACE')
    # protect the head: faces are what people look at
    pg=o.vertex_groups.new(name='head'); H=Wf[:,IX['DEF-head']]>.5; pg.add([int(i) for i in np.nonzero(~H)[0]],1.,'REPLACE'); pg.add([int(i) for i in np.nonzero(H)[0]],.35,'REPLACE')
    m=o.modifiers.new('d','DECIMATE'); m.ratio=goal/len(t); m.use_collapse_triangulate=True; m.vertex_group='head'; m.vertex_group_factor=.6
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); nv=len(e.vertices); v=np.zeros(nv*3,np.float32); e.vertices.foreach_get('co',v); v=v.reshape(-1,3); ti=np.array([p.vertices[:] for p in e.polygons]); uu=np.zeros(len(e.loops)*2,np.float32); e.uv_layers[0].data.foreach_get('uv',uu); uu=uu.reshape(-1,2)
    ww=np.zeros((nv,Wf.shape[1]),np.float32)
    for x in e.vertices:
        for g in x.groups:
            if g.group<ww.shape[1]: ww[x.index,g.group]=g.weight
    nn=vnormals(v,ti); ky=np.concatenate([ti.reshape(-1,1),np.round(uu*8192).astype(np.int64)],1); q,f,i=np.unique(ky,axis=0,return_index=True,return_inverse=True); vi=q[:,0]
    fl=np.round(ww[vi,-1]*4)/4; wb=ww[vi,:-1]; wb/=np.maximum(wb.sum(1,keepdims=True),1e-6); return v[vi],nn[vi],uu[f],fl,wb,i.reshape(-1,3)
def write(cid,V,Nn,U,F,W,Tt,MO,mn,J,C,col,nr,S,NS=None):
    top=np.argsort(-W,1)[:,:4]; tw=np.take_along_axis(W,top,1); tw/=tw.sum(1,keepdims=True); top[tw<=0]=0
    buf=bytearray(); views=[];acc=[]
    def put(a,ct,ty,tgt=None,mm=False,norm=False):
        while len(buf)%4: buf.append(0)
        o=len(buf); buf.extend(a.tobytes()); vw=dict(buffer=0,byteOffset=o,byteLength=a.nbytes); 
        if tgt: vw['target']=tgt
        if tgt==34962 and a.ndim==2 and (a.itemsize*a.shape[1])%4: raise Exception('align')
        views.append(vw); x=dict(bufferView=len(views)-1,componentType=ct,count=len(a),type=ty)
        if mm: x['min']=a.min(0).tolist();x['max']=a.max(0).tolist()
        if norm: x['normalized']=True
        acc.append(x); return len(acc)-1
    def pad3(a): return np.concatenate([a,np.zeros((len(a),1),a.dtype)],1)
    at=dict(POSITION=put(V.astype(np.float32),5126,'VEC3',34962,True),NORMAL=put(Nn.astype(np.float32),5126,'VEC3',34962),TEXCOORD_0=put(np.round(np.clip(U,0,1)*65535).astype(np.uint16),5123,'VEC2',34962,norm=True),
      JOINTS_0=put(top.astype(np.uint8),5121,'VEC4',34962),WEIGHTS_0=put(np.round(tw*65535).astype(np.uint16),5123,'VEC4',34962,norm=True),COLOR_0=put(np.repeat(np.round(F*255).astype(np.uint8)[:,None],4,1),5121,'VEC4',34962,norm=True))
    ix=put(Tt.ravel().astype(np.uint32 if len(V)>65535 else np.uint16),5125 if len(V)>65535 else 5123,'SCALAR',34963); tg=[dict(POSITION=put(m.astype(np.float32),5126,'VEC3',34962,True)) for m in MO]
    nodes=[];ib=[];Bg=[C[i].T@RG[i] for i in range(len(NAMES))]
    for i,n in enumerate(NAMES):
        t=(Bg[PAR[i]].T@(J[i]-J[PAR[i]])) if PAR[i]>=0 else J[i]
        x=dict(name=n,translation=t.tolist(),rotation=RL[i].tolist()); ch=[k for k,p in enumerate(PAR) if p==i]
        if ch: x['children']=ch
        nodes.append(x); M=np.eye(4);M[:3,:3]=Bg[i];M[:3,3]=J[i]; ib.append(np.linalg.inv(M).T.ravel())
    ibm=put(np.array(ib,np.float32),5126,'MAT4'); k=len(nodes); nodes.append(dict(name='mesh',mesh=0,skin=0)); nodes.append(dict(name=cid,children=[0,k],extras=dict(hip=float(J[IX['DEF-hips']][1]),legs=float(J[IX['DEF-thigh.L']][1]),height=float(V[:,1].max()),**({'hero':1} if NS else {}))))
    def img(a,q):
        o=io.BytesIO(); Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save(o,'WEBP',quality=q,method=4); 
        while len(buf)%4: buf.append(0)
        s=len(buf); buf.extend(o.getvalue()); views.append(dict(buffer=0,byteOffset=s,byteLength=len(o.getvalue()))); return dict(bufferView=len(views)-1,mimeType='image/webp')
    nh=np.asarray(Image.fromarray((np.clip(nr,0,1)*255).astype(np.uint8)).resize((NS or S//2,)*2,Image.LANCZOS)).astype(np.float32)/255
    im=[img(col,84),img(nh,84)]; ext='EXT_texture_webp'
    mesh=dict(primitives=[dict(attributes=at,indices=ix,material=0,**(dict(targets=tg) if tg else {}))]); 
    if tg: mesh.update(weights=[0]*len(tg),extras=dict(targetNames=mn))
    j=dict(asset=dict(version='2.0',generator='hk-triad character builder'),extensionsUsed=[ext],scene=0,scenes=[dict(nodes=[k+1])],nodes=nodes,meshes=[mesh],skins=[dict(joints=list(range(len(NAMES))),inverseBindMatrices=ibm,skeleton=0)],
      materials=[dict(pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0),normalTexture=dict(index=1),alphaMode='MASK',alphaCutoff=.4,doubleSided=True)],textures=[dict(extensions={ext:dict(source=i)}) for i in(0,1)],images=im,accessors=acc,bufferViews=views)
    while len(buf)%4: buf.append(0)
    j['buffers']=[dict(byteLength=len(buf))]; s=json.dumps(j,separators=(',',':')).encode(); s+=b' '*((4-len(s)%4)%4)
    open(f'{OUT}/{cid}.glb','wb').write(struct.pack('<III',0x46546c67,2,28+len(s)+len(buf))+struct.pack('<II',len(s),0x4e4f534a)+s+struct.pack('<II',len(buf),0x4e4942)+bytes(buf))
for cid,c in CAST.items():
    if not only or cid in only: build(cid,c)
