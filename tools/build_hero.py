"""Puts a generated, auto-rigged body (tools/source/<id>.glb) on the game skeleton, with finger weights, skin/hair/cloth flags and face morphs.
 python3 tools/build_hero.py <ara3d-data/package/assets> <rigcheck/package/demo/moves.glb> kit"""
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
EYE=np.array([.0367,1.6126]); MOUTH=1.538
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
    hv=np.nonzero(W[:,hand]>.5)[0]; w0=J[hand]; H=V[hv]
    # the palm faces the camera and the thumb points away from the body
    sx=1 if s=='.L' else -1; far=H[np.argsort(-np.linalg.norm(H-w0,axis=1))[:40]].mean(0); ft=frame(far-w0,np.array([sx,.35,0.])); 
    mid=lambda f,k:MJ[IX[pn(f,s,k)]]; wm=MJ[hand]; tip=P[mv][np.argsort(-np.linalg.norm(P[mv]-wm,axis=1))[:40]].mean(0); fm=frame(tip-wm,mid('f_index',1)-mid('f_pinky',1)); k=np.linalg.norm(far-w0)/np.linalg.norm(tip-wm); R=ft@fm.T
    X=(P[mv]-wm)@R.T*k+w0
    for _ in range(25):  # rigid refinement onto the real hand
        d=((X[:,None,:]-H[None])**2).sum(2); a=H[d.argmin(1)]; d2=d.min(1); g=d2<np.quantile(d2,.85); ca,cx=a[g].mean(0),X[g].mean(0); u_,sv,vt=np.linalg.svd((X[g]-cx).T@(a[g]-ca)); D=np.diag([1,1,np.sign(np.linalg.det(vt.T@u_.T))]); r=vt.T@D@u_.T; X=(X-cx)@r.T+ca; R=r@R
    off=X.mean(0)-(P[mv].mean(0)-wm)@R.T*k
    print(s,'hand fit mm',round(float(np.sqrt(d2).mean()*1000),1),'scale',round(float(k),3))
    for i in own: J[i]=(MJ[i]-wm)@R.T*k+off
    d=((H[:,None,:]-X[None])**2).sum(2); nn_=np.argsort(d,1)[:,:4]; ww=1/(np.take_along_axis(d,nn_,1)+1e-7); ww/=ww.sum(1,keepdims=True); fw=(WD[mv][nn_]*ww[...,None]).sum(1); keep=W[hv][:,hand]
    nw=np.zeros((len(hv),len(NAMES))); ids=own+[hand]; nw[:,ids]=fw[:,ids]; nw/=np.maximum(nw.sum(1,keepdims=True),1e-9); rest=W[hv].copy(); rest[:,hand]=0; W[hv]=rest+nw*keep[:,None]
for _ in range(2):
    c=V[T3].mean(1); near=(c[:,2]>.0)&((np.abs(np.abs(c[:,0]+.002)-EYE[0])<.024)&(np.abs(c[:,1]-EYE[1])<.02)|(np.abs(c[:,0])<.036)&(np.abs(c[:,1]-MOUTH)<.02)); V,U,W,T3=split(V,U,W,T3,near)
c=V[T3].mean(1); V,U,W,T3=split(V,U,W,T3,(c[:,2]>.03)&(np.abs(c[:,0])<.028)&(np.abs(c[:,1]-MOUTH)<.008))
# ---- what is skin, hair, jumper
Ci=image(j['textures'][pr_i]['source'] if (pr_i:=j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index'])is not None else 1); Ni=image(j['textures'][j['materials'][0]['normalTexture']['index']]['source']); Mi=image(j['textures'][j['materials'][0]['pbrMetallicRoughness']['metallicRoughnessTexture']['index']]['source'])
S=Ci.size[0]; col=np.asarray(Ci).astype(np.float32)/255; sm=np.asarray(Ci.filter(ImageFilter.GaussianBlur(2))).astype(np.float32)/255; q=sm[np.clip((U[:,1]*S).astype(int),0,S-1),np.clip((U[:,0]*S).astype(int),0,S-1)]; L=lum(q)
head=W[:,IX['DEF-head']]+W[:,IX['DEF-neck']]>.5; hands=sum(W[:,i] for i,x in enumerate(NAMES) if 'hand' in x or 'f_' in x or 'thumb' in x)>.5; warm=q[:,0]-q[:,2]
skin=((head|hands|(V[:,1]>1.38))&(L>.24)&(warm>.04)); F=np.zeros(len(V)); body_=~head&~hands; F[body_&(V[:,1]>.86)&(q[:,1]>=q[:,2]*.98)]=.06; F[head&~skin&(V[:,1]>1.46)]=.25; F[skin]=1
F[(V[:,1]>1.36)&(np.abs(V[:,0])<.1)&(F<.1)&(W[:,IX['DEF-neck']]>.15)]=1  # around the collar the shader tells skin from wool per pixel
face=(V[:,2]>.03)&(np.abs(V[:,1]-EYE[1])<.008)&(np.abs(np.abs(V[:,0])-EYE[0])<.016); F[face&~skin]=.5; F[(V[:,2]>.03)&(np.abs(V[:,1]-MOUTH)<.014)&(np.abs(V[:,0])<.03)]=1
# ---- colour: hands to the tone of the face, clothes light enough to read at night
def region(sel):
    im=Image.new('L',(S,S),0); d=ImageDraw.Draw(im)
    for t in T3[sel[T3].all(1)]: d.polygon([tuple(x) for x in U[t]*S],fill=255,outline=255)
    return np.asarray(im.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1))).astype(np.float32)[...,None]/255
fs=np.median(q[skin&head&(V[:,2]>.04)],0); hs=np.median(q[skin&hands],0); pl=lum(sm); ps=(np.clip((pl-.2)/.1,0,1)*np.clip((sm[...,0]-sm[...,2]-.02)/.04,0,1))[...,None]
mh=region(np.abs(V[:,0])>.3)*ps; col=col*(1-mh)+np.clip(col*(fs*.96/hs),0,1)*mh
mc=region((W[:,IX['DEF-head']]<.3)&(V[:,1]>.07))*(1-ps*region((V[:,1]>1.3)|(np.abs(V[:,0])>.3))); col=col*(1-mc)+np.clip(col**.86*1.18,0,1)*mc
# ---- morphs
c=(V[:,2]>.05)&(np.abs(V[:,0])<.012)&(np.abs(V[:,1]-MOUTH)<.009); by=np.round((V[c,1]-MOUTH)/.0012).astype(int); MOUTH+=min(set(by),key=lambda k:L[c][by==k].mean())*.0012; print('lip line',round(MOUTH,4))
ss=lambda a,b_,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b_-a),0,1)); fr=ss(.0,.04,V[:,2]); MO=[]; x,y=V[:,0],V[:,1]
dx=np.minimum(np.abs(x-EYE[0]),np.abs(x+EYE[0]+.003)); e=y-EYE[1]; lid=.0045; open_=np.where(np.abs(e)<lid,e*.3,np.sign(e)*lid*.3*(1-np.clip((np.abs(e)-lid)/.008,0,1)))*(1-np.clip((dx-.012)/.007,0,1))*fr; V[:,1]+=open_; lid*=1.3; e=V[:,1]-EYE[1]; D=np.zeros_like(V); D[:,1]=-np.where(e<-lid,0,np.where(e<lid,e+lid,2*lid*(1-ss(lid,.017,e))))*(1-ss(.011,.019,dx))*fr; MO.append(D)
D=np.zeros_like(V); m=MOUTH-y; w=ss(-.0004,.0006,m)*(1-ss(.045,.075,m))*(1-ss(.02,.05,np.abs(x))*.75)*(1-ss(.045,.062,np.abs(x)))*fr; D[:,1]=-.0055*w; D[:,2]=-.002*w; MO.append(D)
c=np.exp(-((np.abs(x)-.027)/.011)**2-((y-MOUTH)/.012)**2)*fr; D=np.zeros_like(V); D[:,0]=np.sign(x)*c*.0035; D[:,1]=c*.0045; MO.append(D)
c=np.exp(-((np.abs(x)-.022)/.016)**2-((y-EYE[1]-.017)/.008)**2)*fr; D=np.zeros_like(V); D[:,0]=-np.sign(x)*c*.0025; D[:,1]=-c*.0035; MO.append(D)
for D in MO:
    for k,a,c in RIM: D[k]=(D[a]+D[c])/2
# ---- bind: same solve as the rest of the cast
C=[np.eye(3)]*len(NAMES); P3=lambda n:J[IX[n]]; UU=lambda n:PG[IX[n]]
for s in('.L','.R'):
    for n_,ch in(('DEF-upper_arm','DEF-forearm'),('DEF-forearm','DEF-hand'),('DEF-thigh','DEF-shin'),('DEF-shin','DEF-foot')): C[IX[n_+s]]=align(P3(ch+s)-P3(n_+s),UU(ch+s)-UU(n_+s))
    fa=lambda Q:frame(Q('DEF-f_middle.01'+s)-Q('DEF-hand'+s),Q('DEF-f_index.01'+s)-Q('DEF-f_pinky.01'+s)); Hh=fa(UU)@fa(P3).T; C[IX['DEF-hand'+s]]=Hh
    for f in('thumb','f_index','f_middle','f_ring','f_pinky'):
        for k in(1,2): C[IX[pn(f,s,k)]]=last=align(Hh@(P3(pn(f,s,k+1))-P3(pn(f,s,k))),UU(pn(f,s,k+1))-UU(pn(f,s,k)))@Hh
        C[IX[pn(f,s,3)]]=last
pk=np.round(V*1e5).astype(np.int64); _,inv=np.unique(pk,axis=0,return_inverse=True); inv=inv.ravel(); vw=np.zeros((inv.max()+1,3)); vw[inv]=V; N_=vnormals(vw,inv[T3])[inv]
nr=np.dstack([np.asarray(Ni.resize((S,S))).astype(np.float32)[...,:2]/255,np.asarray(Mi.resize((S,S))).astype(np.float32)[...,1]/255])
write(cid,V,N_,U,F,W,T3,MO,[m_[0] for m_ in MORPHS],J,C,np.dstack([col,np.ones((S,S),np.float32)]),nr,S,S)
print(cid,'verts',len(V),'tris',len(T3),os.path.getsize(f'{OUT}/{cid}.glb')//1024,'KB','skin',int((F==1).sum()),'hair',int((F==.25).sum()),'top',int((F==.06).sum()),'eyes',int((F==.5).sum()))
