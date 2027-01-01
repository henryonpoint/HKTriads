"""Turns the generated surface pictures in tools/source/surfaces into game layers: joins the edges, evens out broad light and dark,
   keeps the average colour of the layer it replaces, and derives the normal and roughness maps from the picture.
   It reads colour and strength from the layers that build_textures.py wrote, so run it once, straight after that script.
   usage: python3 -I tools/build_surfaces.py      (run from the repository root)"""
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
for n,i,o,sd,keep in (('asphalt',0,160,10,1),('pavement',1,0,None,1),('plaster',3,160,None,.6)):
    a=np.asarray(Image.open(f'{SRC}/{n}.webp').convert('RGB')).astype(float)
    if o: a=join(a,o); a=join(a.transpose(1,0,2),o).transpose(1,0,2)
    a=np.asarray(Image.fromarray(a.clip(0,255).astype(np.uint8)).resize((N,N),Image.LANCZOS)).astype(float)
    l=a@LW; l0=l.copy(); flat=blur(l,N/5); l=l-.7*(flat-flat.mean())   # even out broad light and dark, which shows the repeat
    c0=old(i,'c'); n0=old(i,'n'); k=(sd or (c0@LW).std()*1.15)/l.std(); hue=(a-l0[...,None])*keep*min(1,c0.mean()/a.mean())
    c=(l[...,None]-l.mean())*k+hue-hue.mean((0,1))+c0.mean((0,1))
    h=blur(l,1.)-.6*blur(l,24); dx=np.roll(h,-1,1)-np.roll(h,1,1); dy=np.roll(h,-1,0)-np.roll(h,1,0); g=(n0[...,0].std()/127*1.15)/max(dx.std(),1e-6)
    dx*=g; dy*=g; w=np.sqrt(dx*dx+dy*dy+1); hz=(h-h.mean())/h.std()
    nn=np.dstack([-dx/w*127.5+127.5,dy/w*127.5+127.5,(n0[...,2].mean()-hz*n0[...,2].std()).clip(40,250)])
    Image.fromarray(c.clip(0,255).astype(np.uint8)).save(f'{OUT}/{i}_c.webp',quality=86,method=6)
    Image.fromarray(nn.clip(0,255).astype(np.uint8)).save(f'{OUT}/{i}_n.webp',quality=90,method=6)
