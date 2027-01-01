"""Puts a generated, auto-rigged body (tools/source/<id>.glb) on the game skeleton, with finger weights, skin/hair/cloth flags and face morphs.
 python3 tools/build_hero.py <ara3d-data/package/assets> <rigcheck/package/demo/moves.glb> kit
The source is rigged at 1.76 m, where the landmarks below were read off its front view; the result is scaled to the height in cast.py."""
import sys
HERO=sys.argv[3]; sys.argv[3]='__none__'
from build_characters import *
cid=HERO
b=open(f'tools/source/{cid}.glb','rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); o=28+n
def acc(i):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; t={5126:np.float32,5123:np.uint16,5121:np.uint8,5125:np.uint32}[a['componentType']]; c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
    return np.frombuffer(b,t,a['count']*c,o+v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
def image(i): v=j['bufferViews'][j['images'][i]['bufferView']]; q=o+v.get('byteOffset',0); return Image.open(io.BytesIO(b[q:q+v['byteLength']])).convert('RGB')
pr=j['meshes'][0]['primitives'][0]; at=pr['attributes']; V=acc(at['POSITION']).astype(float); U=acc(at['TEXCOORD_0']).astype(float); T3=acc(pr['indices']).reshape(-1,3).astype(np.int64)
sk=j['skins'][0]; SN=[j['nodes'][i]['name'] for i in sk['joints']]; SJ={k:np.linalg.inv(m.T)[:3,3].astype(float) for k,m in zip(SN,acc(sk['inverseBindMatrices']).reshape(-1,4,4))}
# ---- face: finer triangles where the lids and lips move
# x0/eye: middle and half distance of the eyes, lid: half height of the opening, lift: how much to open it, mouth: x, height, half width, curve of the lip line
FACE=dict(kit=dict(x0=.0002,eye=(.0316,1.6105),lid=.005,lift=0,mouth=(.0001,1.538,.025,0)),
  man=dict(x0=-.0113,eye=(.0338,1.6097),lid=.005,lift=0,mouth=(-.010,1.5345,.0295,0)),
  kwan=dict(x0=-.0016,eye=(.0316,1.6316),lid=.005,lift=0,mouth=(-.0008,1.5572,.025,3)),
  ping=dict(x0=-.004,eye=(.0342,1.6227),lid=.0036,lift=.12,mouth=(-.003,1.543,.034,0)),
  gau=dict(x0=-.0029,eye=(.0359,1.6115),lid=.0032,lift=.1,mouth=(-.0037,1.533,.0305,8)),
  thug1=dict(x0=.0066,eye=(.033,1.6237),lid=.004,lift=.1,mouth=(.0071,1.5508,.026,0)),
  thug2=dict(x0=.001,eye=(.0356,1.6195),lid=.0028,lift=.15,mouth=(.0016,1.5421,.029,-2.7)),
  thug3=dict(x0=.001,eye=(.0317,1.6134),lid=.005,lift=0,mouth=(-.0005,1.5421,.0264,0)),
  shek=dict(x0=.0029,eye=(.0335,1.6353),lid=.0042,lift=.1,mouth=(.0024,1.563,.0347,-7.5)))[cid]
# bare: bare forearms, tone: bring the hands to the colour of the face, gain/gamma/sat: clothes under warm street light, skin, hair: gain, low: where the hair ends, br: blue over red of the palest skin (higher leaves out bleached hair), part: paint the gap between the lips (width), nr: size of the detail map
LOOK=dict(kit=dict(bare=1,tone=1,gain=1.18,gamma=.86,sat=.75,skin=.95,low=1.53,part=1.4),man=dict(bare=1,gain=.86,sat=.6,skin=.94,low=1.53,part=1),kwan=dict(tone=1,gain=1.15,gamma=.86,skin=.86,low=1.47,part=1),
  ping=dict(bare=1,gain=1.05,gamma=.92,sat=.62,skin=.93,hair=1.45,low=1.49),gau=dict(tone=1,gain=1.05,gamma=.92,sat=.55,skin=.9,low=1.53),
  thug1=dict(nr=1024,bare=1,gain=1.3,gamma=.84,sat=.6,skin=.93,low=1.53,part=1.4),thug2=dict(nr=1024,tone=1,gain=1.05,gamma=.92,sat=.65,skin=.9,low=1.53,part=1.4,br=.62),
  thug3=dict(nr=1024,tone=1,gain=1.15,gamma=.88,sat=.5,skin=.88,low=1.47,part=1.4),shek=dict(tone=1,gain=.95,low=1.53,part=1.4))[cid]
EYE=np.array(FACE['eye']); X0=FACE['x0']; MX,MOUTH,MW,MC=FACE['mouth']; lipy=lambda x:MOUTH+MC*np.minimum(np.abs(x-MX),MW)**2
RIM=[]
def split(V,U,W,T3,sel):
    e=np.sort(T3[sel][:,[[0,1],[1,2],[2,0]]].reshape(-1,2),1); q,inv=np.unique(e,axis=0,return_inverse=True); m=inv.reshape(-1,3)+len(V); a=T3[sel]
    f=lambda X:np.concatenate([X,(X[q[:,0]]+X[q[:,1]])/2])
    # midpoints on the rim of the region stay on their edge in every morph, or the surface would tear there
    en=np.bincount(inv.ravel(),minlength=len(q)); rim=np.nonzero(en==1)[0]; RIM.extend((len(V)+k,q[k,0],q[k,1]) for k in rim)
    new=np.concatenate([np.stack([a[:,0],m[:,0],m[:,2]],1),np.stack([m[:,0],a[:,1],m[:,1]],1),np.stack([m[:,2],m[:,1],a[:,2]],1),m]); return f(V),f(U),f(W),np.concatenate([T3[~sel],new])
# ---- weights: the generated rig for the body, the MakeHuman hand for the fingers
GM=dict(Hips='DEF-hips',Spine02='DEF-spine.001',Spine01='DEF-spine.002',Spine='DEF-spine.003',neck='DEF-neck',Head='DEF-head',head_end='DEF-head',headfront='DEF-head')
for a_,s in(('Left','.L'),('Right','.R')):
    for x,y in(('Shoulder','shoulder'),('Arm','upper_arm'),('ForeArm','forearm'),('Hand','hand'),('Hand_End','hand'),('UpLeg','thigh'),('Leg','shin'),('Foot','foot'),('ToeBase','toe'),('Toe_end','toe')): GM[a_+x]='DEF-'+y+s
W=np.zeros((len(V),len(NAMES)))
for k in range(4): np.add.at(W,(np.arange(len(V)),np.array([IX[GM[x]] for x in SN])[acc(at['JOINTS_0'])[:,k]]),acc(at['WEIGHTS_0'])[:,k].astype(float))
W/=W.sum(1,keepdims=True)
J=np.zeros((len(NAMES),3)); up=lambda a,y:np.array([a[0],y,a[2]])
for a_,g in GM.items():
    if not a_.endswith(('end','End','front')): J[IX[g]]=SJ[a_]
for s in('.L','.R'):
    J[IX['DEF-thigh'+s]]=up(J[IX['DEF-thigh'+s]],.875); J[IX['DEF-foot'+s]]=up(J[IX['DEF-foot'+s]],.095)-np.array([0,0,.02])
J[IX['DEF-hips']]=(J[IX['DEF-thigh.L']]+J[IX['DEF-thigh.R']])/2+np.array([0,.028,-.035]); J[0]=0
P=body(CAST[cid]); MJ,_=solve(P); pn=lambda f,s,k:f'DEF-{f}.0{k}{s}'
for s in('.L','.R'):
    hand=IX['DEF-hand'+s]; own=[i for i,x in enumerate(NAMES) if x.endswith(s) and ('f_' in x or 'thumb' in x)]; mv=np.nonzero((WD[:,own+[hand]].sum(1)>.5)&(np.arange(len(WD))<13380))[0]
    hv=np.nonzero(W[:,hand]>.5)[0]; w0=J[hand]; H=V[hv]; far=H[np.argsort(-np.linalg.norm(H-w0,axis=1))[:40]].mean(0)
    mid=lambda f,k:MJ[IX[pn(f,s,k)]]; wm=MJ[hand]; tip=P[mv][np.argsort(-np.linalg.norm(P[mv]-wm,axis=1))[:40]].mean(0); fm=frame(tip-wm,mid('f_index',1)-mid('f_pinky',1)); k=np.linalg.norm(far-w0)/np.linalg.norm(tip-wm); sx=1 if s=='.L' else -1; best=None
    for ang in np.radians([-40,-10,20,50,80,110]):  # the side the thumb is on, from outward to forward; the best fit wins
        R=frame(far-w0,np.array([sx*np.cos(ang),.35,np.sin(ang)]))@fm.T; X=(P[mv]-wm)@R.T*k+w0
        for _ in range(25):  # rigid refinement onto the real hand
            d=((X[:,None,:]-H[None])**2).sum(2); a=H[d.argmin(1)]; d2=d.min(1); g=d2<np.quantile(d2,.85); ca,cx=a[g].mean(0),X[g].mean(0); u_,sv,vt=np.linalg.svd((X[g]-cx).T@(a[g]-ca)); D=np.diag([1,1,np.sign(np.linalg.det(vt.T@u_.T))]); r=vt.T@D@u_.T; X=(X-cx)@r.T+ca; R=r@R
        err=float(np.sqrt(d2).mean()+np.sqrt(d.min(0)).mean())
        if best is None or err<best[0]: best=(err,X,R,d2,ang)
    err,X,R,d2,ang=best; print('thumb side',round(float(np.degrees(ang))),end=' ')
    off=X.mean(0)-(P[mv].mean(0)-wm)@R.T*k
    print(s,'hand fit mm',round(float(np.sqrt(d2).mean()*1000),1),'scale',round(float(k),3))
    for i in own: J[i]=(MJ[i]-wm)@R.T*k+off
    # every finger turns about its base until it lies in the real one; the thumb has the most freedom
    for f in('thumb','f_index','f_middle','f_ring','f_pinky'):
        ids=[IX[pn(f,s,i)] for i in(1,2,3)]; o_=J[ids[0]].copy(); wf=WD[mv][:,ids].sum(1); sel=wf>.5; Q=X[sel]-o_; ax=(J[ids[2]]-o_)/np.linalg.norm(J[ids[2]]-o_); e1=np.cross(ax,[0,0,1.]); e1/=np.linalg.norm(e1); e2=np.cross(ax,e1); lim=30 if f=='thumb' else 12; best=None
        def rot(v):
            t=np.linalg.norm(v)
            if t<1e-9: return np.eye(3)
            u=v/t; K=np.array([[0,-u[2],u[1]],[u[2],0,-u[0]],[-u[1],u[0],0]]); return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
        for a1 in np.linspace(-lim,lim,11):
            for a2 in np.linspace(-lim,lim,11):
                M=rot(np.radians(a1)*e1+np.radians(a2)*e2); d=((((Q@M.T)+o_)[::3,None]-H[None])**2).sum(2).min(1); e=np.sqrt(d).mean()+4e-5*np.hypot(a1,a2)
                if best is None or e<best[0]: best=(e,M,a1,a2)
        M=best[1]; w_=wf[:,None]; X=X*(1-w_)+((X-o_)@M.T+o_)*w_
        for i in ids: J[i]=(J[i]-o_)@M.T+o_
        if f=='thumb': print('thumb turned',round(best[2]),round(best[3]),'fit mm',round(best[0]*1000,1))
    d=((H[:,None,:]-X[None])**2).sum(2); nn_=np.argsort(d,1)[:,:4]; ww=1/(np.take_along_axis(d,nn_,1)+1e-7); ww/=ww.sum(1,keepdims=True); fw=(WD[mv][nn_]*ww[...,None]).sum(1); keep=W[hv][:,hand]
    nw=np.zeros((len(hv),len(NAMES))); ids=own+[hand]; nw[:,ids]=fw[:,ids]; nw/=np.maximum(nw.sum(1,keepdims=True),1e-9); rest=W[hv].copy(); rest[:,hand]=0; W[hv]=rest+nw*keep[:,None]
# finger weights flow along the surface a little, so that no single vertex is left behind
_,wi=np.unique(np.round(V*1e5).astype(np.int64),axis=0,return_inverse=True); wi=wi.ravel(); nW=wi.max()+1; cnt=np.bincount(wi,minlength=nW)[:,None]; Ww=np.zeros((nW,len(NAMES))); np.add.at(Ww,wi,W); Ww/=cnt
ed=np.unique(np.sort(wi[T3][:,[[0,1],[1,2],[2,0]]].reshape(-1,2),1),axis=0); hnd=[i for i,x in enumerate(NAMES) if 'f_' in x or 'thumb' in x or 'DEF-hand' in x]; on=Ww[:,hnd].sum(1)>.5; ed=ed[on[ed].all(1)]
for _ in range(4):
    A=np.zeros_like(Ww); n_=np.zeros((nW,1)); np.add.at(A,ed[:,0],Ww[ed[:,1]]); np.add.at(A,ed[:,1],Ww[ed[:,0]]); np.add.at(n_,ed.ravel(),1); k_=(n_[:,0]>0); Ww[k_]=Ww[k_]*.5+.5*A[k_]/n_[k_]
W=Ww[wi]
for _ in range(2):
    c=V[T3].mean(1); near=(c[:,2]>.0)&((np.abs(np.abs(c[:,0]-X0)-EYE[0])<.024)&(np.abs(c[:,1]-EYE[1])<.02)|(np.abs(c[:,0]-MX)<MW+.009)&(np.abs(c[:,1]-lipy(c[:,0]))<.02)); V,U,W,T3=split(V,U,W,T3,near)
c=V[T3].mean(1); V,U,W,T3=split(V,U,W,T3,(c[:,2]>.03)&(np.abs(c[:,0]-MX)<MW+.001)&(np.abs(c[:,1]-lipy(c[:,0]))<.008))
# ---- what is skin, hair, jumper
Ci=image(j['textures'][pr_i]['source'] if (pr_i:=j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index'])is not None else 1); Ni=image(j['textures'][j['materials'][0]['normalTexture']['index']]['source']); Mi=image(j['textures'][j['materials'][0]['pbrMetallicRoughness']['metallicRoughnessTexture']['index']]['source'])
S=Ci.size[0]; col=np.asarray(Ci).astype(np.float32)/255; sm=np.asarray(Ci.filter(ImageFilter.GaussianBlur(2))).astype(np.float32)/255; q=sm[np.clip((U[:,1]*S).astype(int),0,S-1),np.clip((U[:,0]*S).astype(int),0,S-1)]; L=lum(q)
head=W[:,IX['DEF-head']]+W[:,IX['DEF-neck']]>.5; hands=sum(W[:,i] for i,x in enumerate(NAMES) if 'hand' in x or 'f_' in x or 'thumb' in x)>.5; warm=q[:,0]-q[:,2]
# skin is judged per pixel (bright, warm, neither mustard nor maroon) inside the parts of the body where skin can show, and goes to the alpha channel
arms=sum(W[:,i] for i,x in enumerate(NAMES) if 'forearm' in x or 'upper_arm' in x)>.5; x,y=V[:,0],V[:,1]; front=V[:,2]>.03; lips=front&(np.abs(y-lipy(x))<.014)&(np.abs(x-MX)<MW+.003)
def region(sel):
    im=Image.new('L',(S,S),0); d=ImageDraw.Draw(im)
    for t in T3[sel[T3].all(1)]: d.polygon([tuple(p) for p in U[t]*S],fill=255,outline=255)
    return np.asarray(im.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1))).astype(np.float32)[...,None]/255
rr=lambda v,a,b_:np.clip((v-a)/(b_-a),0,1); R_,G_,B_=sm[...,0],sm[...,1],sm[...,2]; ps=(rr(lum(sm),.17,.27)*rr(R_-B_,.02,.06)*rr(B_/(R_+1e-3),LOOK.get('br',.54)-.08,LOOK.get('br',.54))*rr(G_/(R_+1e-3),.54,.6))[...,None]
may=head|hands|((y>1.36)&(np.abs(x)<.11))|(arms&bool(LOOK.get('bare'))); mask=np.maximum(ps*region(may),region(lips)); sk=mask[np.clip((U[:,1]*S).astype(int),0,S-1),np.clip((U[:,0]*S).astype(int),0,S-1),0]; skin=sk>.5
F=np.zeros(len(V)); F[~head&~hands&(y>.86)&~skin]=.06; F[(W[:,IX['DEF-head']]>.5)&~skin&((y>1.56)|(V[:,2]<0))&(y>LOOK['low'])]=.25; F[skin|lips]=1; F[front&~skin&(np.abs(y-EYE[1])<.008)&(np.abs(np.abs(x-X0)-EYE[0])<.016)]=.5
# ---- colour: hands to the tone of the face, clothes light enough to read at night
if LOOK.get('tone'): fs=np.median(q[skin&head&(V[:,2]>.04)],0); hs=np.median(q[skin&hands],0); mh=region(np.abs(x)>.3)*ps; col=col*(1-mh)+np.clip(col*(fs*.96/hs),0,1)*mh
mc=region(((y<LOOK['low'])|(W[:,IX['DEF-head']]<.3))&(y>.07))*(1-mask); c_=np.clip(col,0,1)**LOOK.get('gamma',1)*LOOK['gain']; c_=lum(c_)[...,None]*(1-LOOK.get('sat',1))+c_*LOOK.get('sat',1); col=col*(1-mc)+np.clip(c_,0,1)*mc
col=col*(1-mask*(1-LOOK.get('skin',1))); col=np.clip(col*(1+region(F==.25)*(1-mask)*(LOOK.get('hair',1)-1)),0,1)
if LOOK.get('part'):  # a thin dark line where the lips meet; the morph stretches it into the open mouth
    near=front&(np.abs(y-lipy(x))<.006)&(np.abs(x-MX)<MW+.003)
    for t in T3[near[T3].all(1)]:
        a,b_,c=U[t]*S; lo=np.maximum(np.floor(np.minimum(np.minimum(a,b_),c)).astype(int),0); hi=np.minimum(np.ceil(np.maximum(np.maximum(a,b_),c)).astype(int)+1,S); gx,gy=np.meshgrid(np.arange(lo[0],hi[0])+.5,np.arange(lo[1],hi[1])+.5); d=(b_[1]-c[1])*(a[0]-c[0])+(c[0]-b_[0])*(a[1]-c[1])
        if abs(d)<1e-9: continue
        l1=((b_[1]-c[1])*(gx-c[0])+(c[0]-b_[0])*(gy-c[1]))/d; l2=((c[1]-a[1])*(gx-c[0])+(a[0]-c[0])*(gy-c[1]))/d; l3=1-l1-l2; k=(l1>-.02)&(l2>-.02)&(l3>-.02); px=l1*x[t[0]]+l2*x[t[1]]+l3*x[t[2]]; py=l1*y[t[0]]+l2*y[t[1]]+l3*y[t[2]]
        b2=np.exp(-((lipy(px)-py-.0001)/(.0007*LOOK['part']))**2)*rr(MW-np.abs(px-MX),0,.006)*.85*k; iy,ix=gy.astype(int),gx.astype(int); col[iy,ix]=col[iy,ix]*(1-b2[...,None])+np.array([.11,.035,.035])*b2[...,None]
# ---- morphs
ss=lambda a,b_,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b_-a),0,1)); fr=ss(.0,.04,V[:,2]); MO=[]; x,y=V[:,0],V[:,1]
dx=np.abs(np.abs(x-X0)-EYE[0]); e=y-EYE[1]; lid=FACE['lid']; lift=FACE['lift']; open_=np.where(np.abs(e)<lid,e*lift,np.sign(e)*lid*lift*(1-np.clip((np.abs(e)-lid)/.008,0,1)))*(1-np.clip((dx-.012)/.007,0,1))*fr; V[:,1]+=open_; lid*=1+lift; e=V[:,1]-EYE[1]; D=np.zeros_like(V); D[:,1]=-np.where(e<-lid,0,np.where(e<lid,e+lid,2*lid*(1-ss(lid,.017,e))))*(1-ss(.011,.019,dx))*fr; MO.append(D)
D=np.zeros_like(V); xm=(x-MX)*.027/MW; m=lipy(x)-y; w=ss(-.0004,.0006,m)*(1-ss(.045,.075,m))*(1-ss(.02,.05,np.abs(xm))*.75)*(1-ss(.045,.062,np.abs(xm)))*fr; D[:,1]=-.0055*w; D[:,2]=-.002*w; MO.append(D)
c=np.exp(-((np.abs(xm)-.027)/.011)**2-((y-lipy(x))/.012)**2)*fr; D=np.zeros_like(V); D[:,0]=np.sign(xm)*c*.0035; D[:,1]=c*.0045; MO.append(D)
c=np.exp(-((np.abs(x-X0)-.022)/.016)**2-((y-EYE[1]-.017)/.008)**2)*fr; D=np.zeros_like(V); D[:,0]=-np.sign(x-X0)*c*.0025; D[:,1]=-c*.0035; MO.append(D)
for D in MO:
    for k,a,c in RIM: D[k]=(D[a]+D[c])/2
k=CAST[cid]['cm']/176; V*=k; J*=k; MO=[D*k for D in MO]
# ---- bind: same solve as the rest of the cast
C=[np.eye(3)]*len(NAMES); P3=lambda n:J[IX[n]]; UU=lambda n:PG[IX[n]]
for s in('.L','.R'):
    for n_,ch in(('DEF-upper_arm','DEF-forearm'),('DEF-forearm','DEF-hand'),('DEF-thigh','DEF-shin'),('DEF-shin','DEF-foot')): C[IX[n_+s]]=align(P3(ch+s)-P3(n_+s),UU(ch+s)-UU(n_+s))
    fa=lambda Q:frame(Q('DEF-f_middle.01'+s)-Q('DEF-hand'+s),Q('DEF-f_index.01'+s)-Q('DEF-f_pinky.01'+s)); Hh=fa(UU)@fa(P3).T; C[IX['DEF-hand'+s]]=Hh
    for f in('thumb','f_index','f_middle','f_ring','f_pinky'):
        for k in(1,2): C[IX[pn(f,s,k)]]=last=align(Hh@(P3(pn(f,s,k+1))-P3(pn(f,s,k))),UU(pn(f,s,k+1))-UU(pn(f,s,k)))@Hh
        C[IX[pn(f,s,3)]]=last
pk=np.round(V*1e5).astype(np.int64); _,inv=np.unique(pk,axis=0,return_inverse=True); inv=inv.ravel(); vw=np.zeros((inv.max()+1,3)); vw[inv]=V; N_=vnormals(vw,inv[T3])[inv]
NS=LOOK.get('nr',S); nr=np.dstack([np.asarray(Ni.resize((NS,NS))).astype(np.float32)[...,:2]/255,np.asarray(Mi.resize((NS,NS))).astype(np.float32)[...,1]/255])
write(cid,V,N_,U,F,W,T3,MO,[m_[0] for m_ in MORPHS],J,C,np.dstack([col,(.8+.2*mask[...,0]).astype(np.float32)]),nr,S,NS)
print(cid,'verts',len(V),'tris',len(T3),os.path.getsize(f'{OUT}/{cid}.glb')//1024,'KB','skin',int((F==1).sum()),'hair',int((F==.25).sum()),'top',int((F==.06).sum()),'eyes',int((F==.5).sum()))
