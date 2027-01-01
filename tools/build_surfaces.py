"""Turns the generated surface pictures in tools/source/surfaces into game layers: joins the edges, evens out broad light and dark,
   keeps the average colour of the layer it replaces, and derives the normal and roughness maps from the picture.
   It reads colour and strength from the layers that build_textures.py wrote, so run it once, straight after that script.
   usage: python3 -I tools/build_surfaces.py [names]      (run from the repository root)"""
import sys
import numpy as np
from PIL import Image
SRC,OUT,N='tools/source/surfaces','public/assets/tex',1024; LW=np.array([.3,.59,.11])
# joins opposite edges along the path where both sides agree best
def join(a,o):
    W=a.shape[1]; L=a[:,W-o:]; Q=a[:,:o]; e=((L-Q)**2).sum(2); c=e.copy()
    for y in range(1,len(c)):
        p=np.pad(c[y-1],1,constant_values=1e18); c[y]+=np.minimum(np.minimum(p[:-2],p[1:-1]),p[2:])
    x=int(c[-1].argmin()); m=np.zeros(c.shape)
    for y in range(len(c)-1,-1,-1):
        m[y]=np.clip((np.arange(o)-x)/6+.5,0,1)
        if y: lo=max(0,x-1); x=lo+int(c[y-1,lo:x+2].argmin())
    r=a[:,:W-o].copy(); r[:,:o]=L*(1-m[...,None])+Q*m[...,None]; return r
def blur(h,s):
    f=np.fft.fftfreq(len(h)); g=np.exp(-2*(np.pi*s)**2*(f[:,None]**2+f[None]**2)); return np.real(np.fft.ifft2(np.fft.fft2(h)*g))
def old(i,k): return np.asarray(Image.open(f'{OUT}/{i}_{k}.webp').convert('RGB')).astype(float)
def read(n): return np.asarray(Image.open(f'{SRC}/{n}.webp').convert('RGB')).astype(float)
def fit(a,n): return np.asarray(Image.fromarray(a.clip(0,255).astype(np.uint8)).resize((n,n),Image.LANCZOS)).astype(float)
# broad light and dark of a picture whose edges do not meet yet: blurred with its mirror image on every side
def even(a,s,k):
    H,W=a.shape[:2]; t=max(1,H//256); b=a[::t,::t]; b=np.concatenate([b,b[::-1]]); b=np.concatenate([b,b[:,::-1]],1); f=np.dstack([blur(b[...,c],s/t) for c in range(3)])[:len(a[::t]),:len(a[0,::t])]
    f=np.dstack([np.asarray(Image.fromarray(f[...,c].astype(np.float32)).resize((W,H),Image.BICUBIC)) for c in range(3)]); return a-k*(f-f.mean((0,1)))
def save(a,f,q): Image.fromarray(a.clip(0,255).astype(np.uint8)).save(f'{OUT}/{f}.webp',quality=q,method=6)
def both(a,ox,oy):
    if ox: a=join(a,ox)
    if oy: a=join(a.transpose(1,0,2),oy).transpose(1,0,2)
    return a
# name, layer, overlap across, overlap down, contrast (None: that of the old layer, 0: its own), how much of its own colour stays, how much broad light is taken out
WORLD=(('asphalt',0,160,160,10,1,.7),('pavement',1,0,0,None,1,.7),('plaster',3,160,160,None,.6,.7),
 ('facadetile',25,0,0,0,.5,.8),('mosaic',9,0,0,0,.5,.6),('penny',29,0,0,0,1,.3),('shutter',23,120,0,0,.5,.95),('corrugated',24,0,0,0,1,.3),
 ('rock',37,0,0,0,1,.5),('rubber',21,160,160,None,.3,1),('diamond',12,0,0,0,.4,.9),('oldwood',14,0,0,0,1,.5))
# new layers: name, number, whose average colour and strength of relief they take (None: their own colour)
NEW=(('bamboo',39,14,None),('quay',40,6,None),('rivet',41,7,7))
def cane(a):
    # the skin of single canes, between two nodes, laid side by side and mirrored so that it goes round a pole and along it
    W=a.shape[1]; col=a.mean((0,2)); col=np.convolve(np.pad(col,8,mode='wrap'),np.ones(17)/17,'valid'); R=[]
    gaps=[x for x in range(W) if col[x]==col[np.arange(x-40,x+41)%W].min()]
    for l,r in zip(gaps,gaps[1:]):
        w=r-l
        if w<70: continue
        s=a[:,int(l+w*.24):int(r-w*.24)]; e=np.abs(np.diff(np.convolve(s.mean((1,2)),np.ones(9)/9,'same'))); e[:12]=e[-12:]=0
        nodes=[0]+[int(y) for y in np.flatnonzero(e>e.std()*3.2)]+[len(a)-1]; y0,y1=max(zip(nodes,nodes[1:]),key=lambda q:q[1]-q[0]); c=s.mean((0,1)); R.append(((y1-y0)*(c[0]-c[2]>40),s[y0+24:y1-24]))
    R=sorted(R,key=lambda q:-q[0])[:6]; out=[]
    for _,s in R:
        t=np.asarray(Image.fromarray(s.astype(np.uint8)).resize((86,512),Image.LANCZOS)).astype(float); t=t-t.mean(0,keepdims=True)*.8+.8*t.mean((0,1)); t=np.concatenate([t,t[:,::-1]],1); out.append(np.concatenate([t,t[::-1]],0))
    return np.concatenate(out,1)
def layer(a,i,sd,keep,flat,like,c0=None):
    a=fit(a,N)[::-1]; l0=a@LW;   # the game counts rows from the bottom, so the picture is stored upside down to hang the right way up
    c0=old(like,'c') if c0 is None else c0; n0=old(like,'n'); m0=c0.mean((0,1)) if c0.size>3 else c0
    l=l0.copy(); f=blur(l,N/5); l=l-flat*(f-f.mean())   # even out broad light and dark, which shows the repeat
    k=(m0@LW)/l.mean() if sd==0 else (sd or (c0@LW).std()*1.15)/l.std(); hue=(a-l0[...,None])*keep*min(1,m0.mean()/a.mean())
    c=(l[...,None]-l.mean())*k+hue-hue.mean((0,1))+m0
    h=blur(l,1.)-.6*blur(l,24); dx=np.roll(h,-1,1)-np.roll(h,1,1); dy=np.roll(h,-1,0)-np.roll(h,1,0); g=(max(n0[...,0].std(),9 if i>3 else 0)/127*1.15)/max(dx.std(),dy.std() if i>3 else 0,1e-6)
    dx*=g; dy*=g; w=np.sqrt(dx*dx+dy*dy+1); hz=(h-h.mean())/h.std()
    save(c,f'{i}_c',86); save(np.dstack([-dx/w*127.5+127.5,-dy/w*127.5+127.5,(n0[...,2].mean()-hz*n0[...,2].std()).clip(40,250)]),f'{i}_n',90)
# close-up pictures for people, weapons and vehicles, 512 wide. Grey 128 leaves the colour below as it is; `own` ones keep their colour
#   name, overlap, size of the largest shape that stays (parts of the picture), contrast, own colour
CLOSE=(('skin',120,.03,15,0),('denim',120,.12,30,0),('jersey',0,.1,24,0),('knit',0,.12,32,0),('wool',0,.1,22,0),('leather',140,.03,26,0),('silk',0,0,0,1),('trainer',0,.1,30,0),
 ('bluing',140,.12,24,0),('phosphate',0,.2,24,0),('grip',0,.2,44,0),('walnut',140,.2,0,1),('chrome',140,.1,22,0),('vinyl',0,.3,0,1),('shoe',140,.04,26,0))
for i,(n,o,big,sd,own) in enumerate(CLOSE):
    a=read(n); a=even(a,a.shape[0]*.08,.95) if o or big else a; a=fit(both(a,o,o),512)
    if not own:
        l=a@LW; l=l-blur(l,512*big); l=(l/l.std()).clip(-3.2,3.2); a=np.dstack([128+l*sd]*3)
    save(a[::-1],f'd{i}',88)
only=sys.argv[1:]
for n,i,ox,oy,sd,keep,flat in WORLD:
    if not only or n in only: layer(both(even(read(n),70,flat) if flat>.8 else read(n),ox,oy),i,sd,keep,flat,i)
for n,i,like,mean in NEW:
    if only and n not in only: continue
    a=read(n); a=cane(a) if n=='bamboo' else a; layer(a,i,0,0 if n=='rivet' else 1,.6 if n!='bamboo' else .5,like,old(mean,'c').mean((0,1)) if mean is not None else a.mean((0,1)))
