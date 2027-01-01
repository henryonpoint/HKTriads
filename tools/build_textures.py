"""Packs the CC0 source texture sets into two images per layer for the game's texture arrays:
   <n>_c.webp  albedo (some layers neutralised so they can be tinted per-building)
   <n>_n.webp  R,G = tangent normal (GL), B = roughness
   usage: python3 tools/build_textures.py <path to com.mavrodiev.asset-library/package>"""
import sys, glob, os, json
import numpy as np
from PIL import Image, ImageFilter
SRC=sys.argv[1]; OUT='public/assets/tex'; N=1024
os.makedirs(OUT,exist_ok=True); rng=np.random.default_rng(7)
def im(p,mode='RGB'): return np.asarray(Image.open(p).convert(mode).resize((N,N),Image.LANCZOS)).astype(np.float32)/255
def find(d,*keys):
    for f in sorted(glob.glob(f'{SRC}/Textures/{d}/*')):
        b=os.path.basename(f).lower()
        if not b.endswith('.meta') and any(k in b for k in keys) and 'wet' not in b: return f
def noise(oct=6,base=4,seed=0):
    r=np.random.default_rng(seed); out=np.zeros((N,N),np.float32); a=1;t=0
    for o in range(oct):
        n=base*2**o
        g=r.random((n,n)).astype(np.float32); g=np.pad(g,2,mode='wrap')
        s=N//n
        big=np.asarray(Image.fromarray(g).resize(((n+4)*s,(n+4)*s),Image.BICUBIC))[2*s:2*s+N,2*s:2*s+N]
        out+=big*a; t+=a; a*=.5
    return np.clip(out/t,0,1)
def nrm(h,k):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k
    l=np.sqrt(dx*dx+dy*dy+1); return np.stack([-dx/l,dy/l,1/l],-1)*.5+.5
def neutral(c,mean=.62,keep=.0,contrast=1.):
    l=c@np.array([.3,.59,.11],np.float32); l=(l-l.mean())*contrast+mean
    g=np.repeat(l[...,None],3,2); return np.clip(g+(c-(c@np.array([.3,.59,.11],np.float32))[...,None])*keep,0,1)  # keep = how much of the source hue survives
layers=[]
def save(name,c,n,r,size):
    i=len(layers); layers.append(dict(name=name,size=size))
    Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)).save(f'{OUT}/{i}_c.webp',quality=86,method=6)
    nr=np.dstack([n[...,0],n[...,1],np.clip(r,0,1)]); Image.fromarray((nr*255).astype(np.uint8)).save(f'{OUT}/{i}_n.webp',quality=90,method=6)
def src(name,d,size,tint=None,rmul=1.,radd=0.,keep=0.,contrast=1.):
    c=im(find(d,'_color','_diff','basecolor','albedo')); n=im(find(d,'normalgl','nor_gl','normal'))
    ms=find(d,'metallicsmoothness'); 
    if ms: r=1-np.asarray(Image.open(ms).convert('RGBA').resize((N,N)))[...,3]/255.
    else: r=np.full((N,N),.7)
    if tint is not None: c=neutral(c,tint,keep,contrast)
    save(name,c,n,r*rmul+radd,size)
A='ambientCG/';P='PolyHaven/'
src('asphalt',P+'clean_asphalt',3); src('pavement',P+'concrete_pavement_02',2.4); src('slate',P+'large_floor_tiles_02',1.8)
src('plaster',P+'plaster_grey_04',3.5,.58,keep=.6,contrast=1.1); src('panel',A+'Concrete008',5); src('streaked',A+'Concrete028',3,.5,contrast=1.5)
src('concrete',A+'Concrete034',3,.58,contrast=1.3); src('paint',A+'PaintedPlaster004',2.5,.66,contrast=1.3); src('brick',A+'Bricks051',1.6)
src('mosaic',A+'Tiles132A',1.1,.72,contrast=.9); src('metal',A+'Metal041A',1.5,.62); src('brushed',A+'Metal009',1)
src('diamond',A+'DiamondPlate001',.8); src('wood',A+'Wood048',1.2,.5,keep=1); src('oldwood',A+'PaintedWood009C',1.6)
src('parquet',P+'rectangular_parquet',1.6); src('terracotta',P+'floor_tiles_08',1.5); src('lino',P+'old_linoleum_flooring_01',2)
src('marble',A+'Marble012',2); src('ceiling',A+'OfficeCeiling001',3.6); src('fabric',A+'Fabric031',.6,.62); src('rubber',A+'Rubber004',.8)
src('plastic',A+'Plastic010',.8,.66)
# --- authored layers -------------------------------------------------------------------------
y,x=np.mgrid[0:N,0:N].astype(np.float32)/N
n1,n2,n3=noise(7,4,1),noise(6,8,2),noise(5,32,3)
def rust(c,amt,thr=.56):
    m=np.clip((n1*.65+n2*.35-thr)*9,0,1)[...,None]*amt
    rc=np.stack([.36+.2*n3,.17+.1*n3,.08+.05*n3],-1); return c*(1-m)+rc*m, m[...,0]
# roller shutter: 12 curved slats per metre tile
s=(y*12)%1; h=np.sin(np.pi*s)**.6; c=np.repeat((.55+.1*(n1-.5)+.12*(h-.7))[...,None],3,2); c*=1-.35*(s<.07)[...,None]
c,m=rust(c,.75,.6); save('shutter',c,nrm(h*.02*N/12+n2*.15,1.2),.42+.3*m+.15*n2,1.1)
# corrugated sheet
h=.5+.5*np.sin(x*2*np.pi*12); c=np.repeat((.5+.14*(n1-.5)+.06*h)[...,None],3,2); c,m=rust(c,.95,.52)
save('corrugated',c,nrm(h*9+n2*.4,.22),.5+.35*m,1.)
# small ceramic facade tile (45x95mm, running columns) as used on Kowloon slab blocks
tx,ty=(x*16)%1,(y*32)%1; ix,iy=np.floor(x*16).astype(int),np.floor(y*32).astype(int)
g=((tx<.06)|(ty<.1)).astype(np.float32); v=rng.random((32,16))[iy,ix].astype(np.float32)
c=.7+.10*(v-.5)+.06*(n2-.5); c=c*(1-g)+.36*g; streak=np.asarray(Image.fromarray(noise(5,16,9)).resize((N,8)).resize((N,N),Image.BICUBIC)); c*=1-.28*np.clip(streak*1.8-.75,0,1)
save('facadetile',np.repeat(c[...,None],3,2),nrm((1-g)*.9+v*.2*(1-g),1.2),.34*(1-g)+.85*g+.12*n2,1.6)
# rusted steel, peeling painted steel
c,m=rust(np.full((N,N,3),.5)*(.9+.2*n3[...,None]),1,.38); save('rust',c,nrm(n1*3*m+n3*.6,2.),.62+.3*m,1.2)
c=np.full((N,N,3),.66)*(.93+.14*n1[...,None]); c,m=rust(c,.95,.63); save('peeling',c,nrm((1-m)*1.5+n3*.3,1.3),.4+.45*m,1.4)
# glazed wall tile (kitchens, cha chaan teng): 100mm square
tx,ty=(x*10)%1,(y*10)%1; g=((tx<.035)|(ty<.035)).astype(np.float32); v=rng.random((10,10))[np.floor(y*10).astype(int),np.floor(x*10).astype(int)]
c=(.8+.05*(v-.5))*(1-g)+.45*g; save('glaze',np.repeat(c[...,None],3,2),nrm((1-g)*.9,1.),.12*(1-g)+.8*g+.08*n2,1.)
# hexagon/penny floor tile, green+white (old tong lau)
k=14; yy=y*k*1.1547; row=np.floor(yy); xx=x*k+.5*(row%2); cell=np.floor(xx); d=np.hypot((xx%1)-.5,(yy%1)-.5); g=np.clip((d-.43)*18,0,1)
dark=(((cell+row*2)%7)==0).astype(np.float32)[...,None]; tc=np.array([.72,.71,.66])*(1-dark)+np.array([.10,.24,.19])*dark
c=tc*(1-g[...,None])+.25*g[...,None]; c*=.85+.25*n1[...,None]; save('penny',c,nrm((1-g)*.9,1.),.25+.55*g+.1*n2,.7)
# tarpaulin / canvas (tintable) and cardboard
h=.5*np.sin(x*2*np.pi*160)+.5*np.sin(y*2*np.pi*160); c=.66+.12*(n1-.5)+.02*h; save('canvas',np.repeat(c[...,None],3,2),nrm(h*.25+n1*6,.6),.55+.2*n2,1.)
h=np.sin(x*2*np.pi*90); c=np.stack([.52+.08*n1,.38+.07*n1,.24+.05*n1],-1); save('cardboard',c,nrm(h*.15+n2*.8,1.),.9+0*n1,.8)
json.dump(layers,open('src/environment/layers.json','w'),indent=0) if os.path.isdir('src/environment') else None
# shared masks: R tileable noise, G grime, B fine noise, A puddle mask
pud=np.clip((noise(5,3,21)-.47)*6,0,1); gr=np.asarray(Image.open(f'{SRC}/Textures/Surface/T_Detail_Grime.png').convert('L').resize((N,N)))/255.
Image.fromarray((np.dstack([n1,gr,n3])*255).astype(np.uint8)).save(f'{OUT}/mask.webp',quality=92); Image.fromarray((pud*255).astype(np.uint8)).save(f'{OUT}/puddle.webp',quality=92)
for a in ['Leak','Dirt-Base','Crack','Manhole','Stain','Rust-Streak','Oil-Stain','Tyre-Marks']:
    Image.open(f'{SRC}/Decals/Textures/T_Decal_{a}.png').convert('RGBA').resize((512,512)).save(f'{OUT}/decal_{a.lower()}.webp',quality=88)
for a in ['Puff','Rain-Splash','Spark','Soft-Dot']: Image.open(f'{SRC}/Effects/Textures/T_FX_{a}.png').convert('RGBA').save(f'{OUT}/fx_{a.lower()}.webp',quality=90)
print(len(layers),[l['name'] for l in layers])
