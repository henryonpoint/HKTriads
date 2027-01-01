"""Adds the photographed ground, rock and plant cover (CC0, Poly Haven) behind the layers that build_textures.py wrote.
   usage: python3 -I tools/build_ground.py <path to com.mavrodiev.asset-library/package>      (run from the repository root)"""
import sys, json
import numpy as np
from PIL import Image
SRC,OUT,N=sys.argv[1],'public/assets/tex',1024
SETS=[('sand','coast_sand_01',1.6),('gravel','rocky_trail',2.0),('moss','mossy_rock',1.5),('grass','leafy_grass',2.0),('rock','rock_face_03',2.4),('litter','brown_mud_leaves_01',2.0)]
L=[l for l in json.load(open('src/environment/layers.json')) if l['name'] not in [s[0] for s in SETS]]
for name,d,size in SETS:
    i=len(L); L.append(dict(name=name,size=size)); p=f'{SRC}/Textures/PolyHaven/{d}/{d}'
    im=lambda s,m: np.asarray(Image.open(f'{p}_{s}').convert(m).resize((N,N),Image.LANCZOS))
    n,rough=im('nor_gl_1k.jpg','RGB'),255-im('mask_1k.png','RGBA')[...,3]
    Image.fromarray(im('diff_1k.jpg','RGB')).save(f'{OUT}/{i}_c.webp',quality=86,method=6)
    Image.fromarray(np.dstack([n[...,0],n[...,1],rough])).save(f'{OUT}/{i}_n.webp',quality=90,method=6)
    print(i,name,'roughness',rough.mean()/255)
json.dump(L,open('src/environment/layers.json','w'),indent=0)
