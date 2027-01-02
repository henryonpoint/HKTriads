import layers from '../environment/layers.json';
/**
 * LEVEL 2: nothing is made of one material. Every surface is a stack (what it is made of, what was put on it, what wore
 * through, what settled on top), and each layer has its own colour, roughness and height. Layers meet where their heights
 * cross, never by fading: grit fills the pores first and the high grains stick out.
 */
export const KIND: Record<string, number> = { asphalt: 2, pavement: 2, slate: 2, plaster: 1, panel: 1, streaked: 1, concrete: 2, paint: 1, brick: 2, mosaic: 2, metal: 3, brushed: 4, diamond: 4, wood: 5, oldwood: 5, parquet: 5, terracotta: 2, lino: 2, marble: 2, ceiling: 1, fabric: 6, rubber: 6, plastic: 6, shutter: 3, corrugated: 3, facadetile: 2, rust: 4, peeling: 3, glaze: 2, penny: 2, canvas: 6, cardboard: 6, goods: 0, sand: 2, gravel: 2, moss: 2, grass: 7, rock: 2, litter: 7, bamboo: 5, quay: 2, rivet: 3 };
/** how much light real ones give back, where the texture was made brighter or darker than life */
const ALBEDO: Record<string, number> = { asphalt: 0.085, concrete: 0.3, pavement: 0.25, slate: 0.2, panel: 0.34, streaked: 0.27, ceiling: 0.75 };
/** per texture: average brightness, contrast, correction to the real albedo, kind */
export function layerStats(data: Uint8Array, size: number) {
  return layers.map((l, i) => { let s = 0, q = 0, n = 0; for (let k = size * size * 4 * i; k < size * size * 4 * (i + 1); k += 4 * 97) { const r = data[k] / 255, g = data[k + 1] / 255, b = data[k + 2] / 255, v = r * r * 0.3 + g * g * 0.59 + b * b * 0.11; s += v; q += v * v; n++; } const m = s / n, sd = Math.sqrt(Math.max(q / n - m * m, 1e-6)); return [m, 1 / (sd * 4 + 0.01), (ALBEDO[l.name] ?? m) / m, KIND[l.name] ?? 2] as [number, number, number, number]; });
}
/** how far the second copy of a picture is moved, in parts of its size: whole tiles, courses or boards, so that joints still meet. Nothing for what is printed or one piece */
const SHIFT: Record<string, [number, number]> = { asphalt: [0.37, 0.61], pavement: [1 / 3, 0.5], slate: [1 / 3, 2 / 3], plaster: [0.41, 0.53], panel: [1 / 3, 2 / 3], streaked: [0.43, 0.29], concrete: [0.37, 0.61], paint: [0.31, 0.57], mosaic: [0.3, 0.7], metal: [0.37, 0.61], terracotta: [0.4, 0.6], marble: [0.37, 0.61], rust: [0.37, 0.61], canvas: [0.37, 0.61], oldwood: [0.43, 0.25], sand: [0.37, 0.61], gravel: [0.37, 0.61], moss: [0.37, 0.61], grass: [0.37, 0.61], rock: [0.37, 0.61], litter: [0.37, 0.61] };
export const shifts = () => layers.map((l) => SHIFT[l.name] ?? [0, 0]);
const L = (n: string) => layers.findIndex((l) => l.name == n), f = (x: number) => x.toFixed(4);
const tex = (n: string) => `textureGrad(uAlb,vec3(vU/${f(layers[L(n)].size)},${L(n)}.),gx/${f(layers[L(n)].size)},gy/${f(layers[L(n)].size)}).rgb`, nor = (n: string) => tex(n).replace('uAlb', 'uNrm');
/** a picture laid flat over the world, for what lies on top: silt, moss, gravel. a = height */
const over = (n: string, uv: string) => `texture(uAlb,vec3(${uv}/${f(layers[L(n)].size)},${L(n)}.))`;
/** a picture from three sides, for curved things. o in metres */
export const TRI = /* glsl */ `uniform highp sampler2DArray uAlb,uNrm;
vec4 hkTri(vec3 o,vec3 n,float size,float l){ vec3 w=pow(abs(n),vec3(6.)); w/=w.x+w.y+w.z; o/=size; return texture(uAlb,vec3(o.zy,l))*w.x+texture(uAlb,vec3(o.xz,l))*w.y+texture(uAlb,vec3(o.xy,l))*w.z; }\n`;
/** the close-up pictures for people, weapons and vehicles (uDet, files d0 to d14): number in the array and metres to one tile. The grey ones are .5 on average, silk, walnut and vinyl bring their own colour */
export const CLOSE: Record<string, [number, number]> = { skin: [0, 0.06], denim: [1, 0.12], jersey: [2, 0.08], knit: [3, 0.1], wool: [4, 0.1], leather: [5, 0.16], silk: [6, 0.4], trainer: [7, 0.08], bluing: [8, 0.09], phosphate: [9, 0.06], grip: [10, 0.04], walnut: [11, 0.14], chrome: [12, 0.15], vinyl: [13, 0.2], shoe: [14, 0.16] };
/** what everybody wears: top, trousers or skirt, shoes, and where the top ends in parts of the height */
const WEAR: Record<string, [string, string, string, number]> = { kit: ['knit', 'denim', 'trainer', 0.565], thug1: ['jersey', 'trainer', 'shoe', 0.54], thug2: ['silk', 'denim', 'shoe', 0.525], thug3: ['leather', 'denim', 'shoe', 0.55], shek: ['wool', 'wool', 'shoe', 0.5], suit1: ['wool', 'wool', 'shoe', 0.5], suit2: ['wool', 'wool', 'shoe', 0.5], kwan: ['wool', 'wool', 'shoe', 0.5], gau: ['leather', 'denim', 'shoe', 0.55], man: ['jersey', 'denim', 'trainer', 0.5], ping: ['trainer', 'wool', 'shoe', 0.5], m1: ['jersey', 'denim', 'trainer', 0.54], m2: ['knit', 'trainer', 'shoe', 0.53], m3: ['jersey', 'wool', 'shoe', 0.53], m5: ['jersey', 'denim', 'shoe', 0.72], m6: ['leather', 'denim', 'trainer', 0.56], f1: ['jersey', 'denim', 'trainer', 0.56], f2: ['jersey', 'jersey', 'trainer', 0.56], f3: ['knit', 'wool', 'shoe', 0.55], f4: ['knit', 'wool', 'shoe', 0.55], f5: ['jersey', 'jersey', 'trainer', 0.5], f6: ['jersey', 'wool', 'shoe', 0.55] };
export const wear = (id: string, tall: number): [number, number, number, number] => { const w = WEAR[id] ?? ['jersey', 'wool', 'shoe', 0.53]; return [CLOSE[w[0]][0], CLOSE[w[1]][0], CLOSE[w[2]][0], w[3] * tall]; };
const C = (n: string) => `${CLOSE[n][0]}.`, CS = `float[${Object.keys(CLOSE).length}](${Object.values(CLOSE).map((c) => c[1].toFixed(3)).join(',')})`;
/** a close-up picture from three sides. o in metres */
export const DET = /* glsl */ `uniform highp sampler2DArray uDet; const float hkCS[${Object.keys(CLOSE).length}]=${CS};
vec3 hkDet(vec3 o,vec3 n,float l){ vec3 w=pow(abs(n),vec3(6.)); w/=w.x+w.y+w.z; o/=hkCS[int(l+.5)]; return texture(uDet,vec3(o.zy,l)).rgb*w.x+texture(uDet,vec3(o.xz,l)).rgb*w.y+texture(uDet,vec3(o.xy,l)).rgb*w.z; }\n`;
const PIC = (n: string) => `${L(n)}.`;
/** shared by every LEVEL 2 shader */
export const LAYER_FN = /* glsl */ `
float hkMeet(float top,float base,float soft){ return clamp((top-base)/soft+.5,0.,1.); }
/* how sharply the surface turns here, per metre: bevels and rims are high, flats are 0, hollows are negative */
float hkTurn(vec3 n,vec3 p){ vec3 a=dFdx(n),b=dFdy(n),c=dFdx(p),d=dFdy(p); return (dot(a,c)+dot(b,d))/max(dot(c,c)+dot(d,d),1e-10); }
/* normal of a height in metres */
vec3 hkReliefC(vec3 n,vec3 p,float h){ /* for cloth. In a pinched fold the smooth normal leaves the real surface and the slope flips from pixel to pixel: no relief there, and none steeper than 40 degrees */ vec3 a=dFdx(p),b=dFdy(p); float s=dFdx(h),t=dFdy(h); vec3 r=cross(b,n),q=cross(n,a); float d=dot(a,r),e=abs(d)+1e-12,f=smoothstep(.25,.6,e/(length(cross(a,b))+1e-12)); vec3 g=sign(d)*f*(s*r+t*q); return normalize(n-g/max(e,length(g)*1.2)); }
vec3 hkRelief(vec3 n,vec3 p,float h){ vec3 a=dFdx(p),b=dFdy(p); float s=dFdx(h),t=dFdy(h); vec3 r=cross(b,n),q=cross(n,a); float d=dot(a,r); return normalize(abs(d)*n-sign(d)*(s*r+t*q)); }
`;
export const LAYER_DECL = `uniform float uPom[${layers.length}]; uniform vec4 uLum[${layers.length}]; uniform sampler2D uTrack; uniform vec4 uTrackW; uniform vec2 uShift[${layers.length}]; uniform float uCare,uPave; uniform vec4 uRd[4],uLn[4]; varying vec4 vEd; float hkMet; float hkBump;\n`;
/** runs instead of the single material. In: q, li, al (linear), nr, an, wq, up. Out: diffuseColor, hkRough, hkNs, hkPud, hkWetF, hkMet, hkBump */
export const layered = (ground: boolean, prop: boolean) => /* glsl */ `
{ vec4 st=uLum[li]; float kd=st.w, e=vTint.a, far=length(vViewPosition), near=1.-smoothstep(9.,26.,far); vec2 gx=dFdx(vU),gy=dFdy(vU),pU=vU;
 float h=clamp(.5+(dot(al,vec3(.3,.59,.11))-st.x)*st.y,0.,1.),pic=step(2.5,uLevel),hole_=0.,hkBase=0.;
 if(pic>.5){ /* LEVEL 3: the picture gives height (alpha of uAlb) and occlusion (alpha of uNrm). A second copy, moved by whole tiles, breaks up the repeat */
  float z=uSize[li]; vec2 qq=vU/z;${prop ? '' : ` if(uLevel>4.5&&uPom[li]>0.&&far<11.){ /* LEVEL 5: the eye looks into joints and holes: the picture is followed down to where the line of sight meets it */ vec3 pn_=normalize(vNormal)*(gl_FrontFacing?1.:-1.),pv=normalize(vViewPosition); mat3 pt=hkTBN(pn_,-vViewPosition,vU); vec3 vt=vec3(dot(pv,pt[0]),dot(pv,pt[1]),dot(pv,pn_)); float dp=uPom[li]*(1.-smoothstep(6.,11.,far))*smoothstep(.06,.3,vt.z); if(dp>.0004){ const int PN=10; vec2 st_=-vt.xy/max(vt.z,.18)*dp/z/float(PN),pq=qq; vec2 ga_=gx/z,gb_=gy/z; float lh=1.,ph=1.,pl=1.; pq-=st_*float(PN)*.35; for(int i=0;i<PN;i++){ float th=textureGrad(uAlb,vec3(pq,vLay),ga_,gb_).a; if(th>=lh){ float a0=ph-pl,a1=th-lh; pq-=st_*clamp(a1/max(a1-a0,1e-4),0.,1.); break; } ph=th; pl=lh; lh-=1./float(PN); pq+=st_; } qq=pq; } }
`}
  pU=qq*z; vec2 ga=gx/z,gb=gy/z,sh=uShift[li].xy; vec4 pa=textureGrad(uAlb,vec3(qq,vLay),ga,gb),pn=textureGrad(uNrm,vec3(qq,vLay),ga,gb); if(sh.x>0.){ float k=texture2D(uMask,wq*.083/max(z*.4,1.)+.13).b; k=clamp((k-.5)*7.+.5,0.,1.); if(k>.001){ vec4 qa=textureGrad(uAlb,vec3(qq+sh,vLay),ga,gb),qn=textureGrad(uNrm,vec3(qq+sh,vLay),ga,gb); float m=clamp((k-.5)*2.2+.5+(qa.a-pa.a)*1.2*(1.-abs(k*2.-1.)),0.,1.); pa=mix(pa,qa,m); pn=mix(pn,qn,m); } }
  al=pa.rgb*pa.rgb; h=pa.a; hole_=1.-pn.a; if(uLevel>4.5) hkCav=1.-.8*hole_; nr=pn.rgb; al*=1.-.75*hole_;
  if(li==0){ /* the stones in the tar: about a centimetre each */ vec4 ag=${over('gravel','pU*4.6')}; al*=mix(1.,.55+.95*ag.a,.8); h=mix(h,ag.a,.6); hkBase=.0016*ag.a*near; } }
 al*=st.z*vTint.rgb; hkNs=vec3(nr.rg*2.-1.,1.); float ro=nr.b; if(pic>.5){ /* hollows are rough; what stands up is rubbed smooth */ float me=step(2.5,kd)*step(kd,4.5); ro=clamp(ro+(.5-h)*mix(.22,.34,me)+hole_*.3,.04,1.); hkNs.xy*=1.25; } hkMet=0.; hkBump=hkBase; hkPud=0.;
 /* two sizes at once: about 2 m and about 40 m, with one between */
 vec3 t2=texture2D(uMask,wq*.47+.21).rgb, t9=texture2D(uMask,wq*.11).rgb, t40=texture2D(uMask,wq*.0237+.61).rgb, ts=texture2D(uMask,wq*vec2(.5,.13)+.37).rgb;
 float n2=(t2.b-.5)*7., n9=(t9.b-.5)*7., n40=(t40.b-.5)*7., nn=.5*n2+.62*n9+.5*n40;
 al*=clamp(1.+.07*n40+.05*n9+.03*n2,.6,1.4); al*=mix(vec3(1.03,1.,.95),vec3(.97,1.,1.03),clamp(.5+.3*n40,0.,1.));
 float v5=step(4.5,uLevel); if(v5>.5){ /* LEVEL 5: nothing is one even colour. Hollows are darker than grains, no two slabs came out of the same kiln, and every wall has been painted more than once */
  al*=mix(1.,.60+.72*h,kd<.5?0.:.8); al=max(mix(vec3(dot(al,vec3(.3,.59,.11))),al,1.18),0.);
  float sl=li==1?.4:li==2?.6:li==16?.3:li==25?.1067:li==28?.1:0.; if(sl>0.){ vec2 id=floor(pU/sl+.002); float fd=1.-smoothstep(.2,.7,max(length(gx),length(gy))/sl); vec3 r=fract(sin(vec3(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3)),dot(id,vec2(419.2,371.9))))*43758.5453); float big=sl>.25?1.:.45; al*=mix(1.,.80+.38*r.x,fd*big); al*=mix(vec3(1.),mix(vec3(1.06,.98,.90),vec3(.94,1.,1.07),r.y),fd*big*.8); ro=clamp(ro+(r.z-.5)*.16*fd,.05,1.); hkNs.xy+=(r.xy-.5)*.05*fd;
   if(sl>.25&&r.z>.965) al*=r.x>.5?1.3:.62; /* slabs that were replaced */
   ${ground ? 'if(uPave>.5&&li==1){ vec2 m=mod(id,12.); float b=max(step(m.x,.5),step(m.y,.5)),c=step(5.5,m.x)*step(m.x,6.5)*step(5.5,m.y)*step(m.y,6.5); al=mix(al,al*vec3(.40,.42,.46),max(b,c)); al=mix(al,al*vec3(.80,.66,.60),(1.-b)*(1.-c)*step(.5,mod(floor(vU.x/4.8+.0004)+floor(vU.y/4.8+.0004),2.))*.75); }' : ''} }
  ${ground ? 'if(li==6&&uLevel>4.5){ /* poured in bays, one day at a time, and cut open again for pipes */ vec2 bq=vW.xz/vec2(3.2,2.8),bi=floor(bq),bf=bq-bi; vec3 r=fract(sin(vec3(dot(bi,vec2(127.1,311.7)),dot(bi,vec2(269.5,183.3)),dot(bi,vec2(419.2,371.9))))*43758.5453); vec2 jd=min(bf,1.-bf)*vec2(3.2,2.8); float jw=max(fwidth(vW.x)+fwidth(vW.z),.004),jn=1.-smoothstep(.006,.008+jw,min(jd.x,jd.y)+(t2.b-.5)*.008); al*=(.66+.26*r.x)*mix(vec3(1.02,1.,.95),vec3(.95,1.,1.04),r.y); al*=1.-.6*jn*clamp(.02/jw,.25,1.); float tr=step(.80,r.z)*(1.-smoothstep(.30,.32,abs(bf.x-.5)*3.2)); al*=1.-.42*tr; ro=clamp(ro+(r.y-.5)*.14,.05,1.); }' : ''}
  ${ground ? '' : 'if((li==25||li==9||li==4||li==7)&&uPave>.5&&e>.5){ /* big tiled and panelled walls: courses of slabs, each from another batch, with open joints */ vec2 bq=wq/vec2(1.2,.6),bi=floor(bq); bq.x+=.5*mod(bi.y,2.); bi=floor(bq); vec2 bf=bq-bi,jd=min(bf,1.-bf)*vec2(1.2,.6); vec2 r=fract(sin(vec2(dot(bi,vec2(127.1,311.7)),dot(bi,vec2(269.5,183.3))))*43758.5453); float jw=max(length(gx)+length(gy),.003),jn=1.-smoothstep(.005,.006+jw,min(jd.x,jd.y)); al*=.84+.26*r.x; al*=mix(vec3(1.05,.98,.93),vec3(.97,1.,1.03),r.y); al*=1.-.55*jn*clamp(.02/jw,.2,1.); ro=clamp(ro-.12*r.y,.05,1.); }'}
  if(kd>.5&&kd<1.5&&e>.3&&sl<=0.){ vec2 cs=vec2(3.7,2.6),c0=wq+vec2(n40*.02,0.),ci=floor(c0/cs),cf=c0-ci*cs; vec3 r=fract(sin(vec3(dot(ci,vec2(127.1,311.7)),dot(ci,vec2(269.5,183.3)),dot(ci,vec2(419.2,371.9))))*43758.5453); if(r.x>.62+uCare*.2){ vec2 hs=vec2(.35+1.1*r.y,.25+.75*r.z),d2=abs(cf-cs*.5)-hs; float in_=1.-smoothstep(-.03,.03,max(d2.x,d2.y)+(t2.b-.5)*.10); al*=mix(1.,r.y>.5?1.16:.84,in_*.7*(1.-uCare*.6)); } } }
 ${prop ? 'float turn=hkTurn(vWN,vW), px=length(dFdx(vW))+length(dFdy(vW)); float rim=smoothstep(25.,120.,turn)*(1.-smoothstep(.02,.07,px)), nook=smoothstep(-15.,-70.,turn);'
    : 'float rim=0.,nook=0.; if(vEd.z>.02){ float d=min(min(vEd.x,vEd.z-vEd.x),min(vEd.y,vEd.w-vEd.y)); rim=1.-smoothstep(.0,.045+.03*t2.r,d); }'}
 float low=${ground ? '0.' : 'e*(1.-smoothstep(.1,1.5,vW.y-.15+n9*.12))'};
 /* ---- worn through */
 if(kd>.5&&kd<1.5){ /* paint over render over concrete */
  float w=nn*.8+rim*1.5+low*.7+(.5-h)*.35-(e>.3?1.55:2.35)-uCare*1.5; float p1=smoothstep(0.,.05,w),p2=hkMeet(w,.42+.25*(t2.r-.5)*4.,.06);
  if(p1>.001){ vec3 ren=vec3(.33,.315,.285)*(.82+.5*(t2.r-.3)); vec3 con=${tex('concrete')}; con*=con*.62; vec3 cn=${nor('concrete')}; vec3 un=mix(ren,con*(.85+.3*t9.r),p2); un*=1.-.55*(1.-smoothstep(.04,.22,w))*near; un*=1.-.35*p2*(1.-smoothstep(.44,.62,w))*near;
   al=mix(al,un,p1); ro=mix(ro,mix(.9,.82,p2),p1); hkNs.xy=mix(hkNs.xy,(cn.rg*2.-1.)*mix(.6,1.2,p2),p1); hkBump-=.0016*p1+.004*p2; h=mix(h,t2.r*.7,p1); }
  float curl=smoothstep(-.14,-.01,w)*(1.-p1); al*=1.+.14*curl; hkBump+=.0008*curl; }
 else if(kd>2.5&&kd<3.5){ /* paint over primer over steel, and rust where the rain gets in */
  float s1=texture2D(uMask,vU*vec2(.31,4.7)+.13).g,s2=texture2D(uMask,vU.yx*vec2(.43,6.1)+.57).g; float hand=${prop ? 'rim*(.6+.8*smoothstep(.55,.95,vW.y-.1)*(1.-smoothstep(1.25,1.6,vW.y)))' : 'rim'};
  float w=nn*.62+hand*1.9+low*.45+(li==27?.35:0.)-(e>.3?1.5:2.05)-uCare*.9; float sc=(smoothstep(.335,.36,s1)+smoothstep(.345,.37,s2)*.8)*smoothstep(-.9,.3,nn*.7+hand)*near; w=max(w,sc*.62-.12-uCare*.12);
  float p1=smoothstep(0.,.04,w),p2=smoothstep(.27,.33,w),ru=e*smoothstep(-.2,.9,n9*.5+n2*.4-hand*.9+low*.8+.15);
  if(p1>.001){ vec3 rr=${tex('rust')}; rr*=rr; vec3 prim=mix(vec3(.25,.085,.05),vec3(.30,.31,.30),step(.5,t40.r)); vec3 steel=vec3(.50,.49,.47); vec3 un=mix(prim,mix(steel,rr*1.35,ru),p2); un*=1.-.5*(1.-smoothstep(.03,.14,w))*near;
   al=mix(al,un,p1); ro=mix(ro,mix(.72,mix(.34,.92,ru),p2),p1); hkMet=p1*p2*(1.-ru)*.9; hkNs.xy*=1.-.5*p1; hkBump-=(.0005*p1+.0005*p2)*near; hkBump+=.0012*ru*p2*t2.r; }
  float weep=e*(1.-up)*smoothstep(.9,2.6,(ts.b-.5)*7.+n9*.7+n40*.4)*(1.-p1); al=mix(al,al*vec3(.62,.36,.2)+vec3(.02,.006,.0),weep*.7); ro=mix(ro,.75,weep*.6); }
 else if(kd>3.5&&kd<4.5){ /* bare metal: tarnish, rust, bright scratches */
  float s1=texture2D(uMask,vU*vec2(.27,5.3)+.33).g; float ta=clamp(.45+.28*nn-rim*.8,0.,1.),sc=max(smoothstep(.335,.365,s1)*near*.8,rim*.85),ru=e*hkMeet(nn*.45-rim+low*.6,.95-h*.5,.2); vec3 rr=${tex('rust')}; rr*=rr;
  hkMet=vLay<12.5?.8:.15; al*=mix(1.15,.55,ta); ro=mix(ro,ro+.22,ta); al=mix(al,vec3(.56,.55,.53),sc*.75); hkMet=mix(hkMet,.95,sc); ro=mix(ro,.3,sc*.8); al=mix(al,rr*1.2,ru*(1.-sc)); hkMet*=1.-ru*(1.-sc); ro=mix(ro,.92,ru*(1.-sc)); hkBump+=.001*ru*t2.r; }
 else if(kd>4.5&&kd<5.5){ /* varnish or paint over wood, greyed outdoors */
  float w=nn*.6+rim*1.7+(h-.5)*.9-1.35; float p=smoothstep(0.,.12,w),gy=e*clamp(.45+.25*n9,0.,.8); vec3 raw=mix(vec3(.34,.22,.125),vec3(.235,.215,.19),gy)*(.65+.7*h); al=mix(al,raw,p*.9); ro=mix(ro,.85,p); al=mix(al,al*vec3(.78,.8,.84),gy*.5); al*=1.-.35*(1.-smoothstep(.02,.3,h)); hkBump-=.0008*p; }
 else if(kd>5.5){ /* cloth, plastic, rubber, card: bleached by the sun, scuffed at the edges */
  float bl=e*clamp(.3+.3*n9+.2*n40,0.,1.)*(.35+.65*up); al=mix(al,mix(vec3(dot(al,vec3(.33))),vec3(.5),.15),bl*.3*(1.-.8*v5)); al*=1.+.3*rim*t2.r; ro=clamp(ro+.12*rim,0.,1.); }
 else if(kd>1.5){ /* stone, brick, tile: chipped corners show fresh grain, pores hold dirt */
  float w=rim*1.5+n2*.35+n9*.3-1.25; float p=hkMeet(w,.35-h*.3,.12)*step(.01,rim); al=mix(al,al*1.35+.03,p); ro=mix(ro,.9,p); hkBump-=.006*p; al*=1.-.4*p*(1.-hkMeet(w,.55-h*.3,.2))*near; }
 /* ---- what lies on top. ht is its own height; it drowns the low parts of what is below first */
 vec2 hkGx=dFdx(${ground ? 'vW.xz' : 'wq'})/${f(layers[L('sand')].size)},hkGy=dFdy(${ground ? 'vW.xz' : 'wq'})/${f(layers[L('sand')].size)}; vec3 N=normalize(vWN); float flatness=smoothstep(.42,.77,N.y); float dry=1.-uWet*e;
 ${ground ? GROUND : /* glsl */ `
 { /* soot and rain streaks down the walls, thick in the pores */
  float gr=(1.-up)*e*(smoothstep(.1,2.2,(ts.g-.2)*12.+n40*.5)*.75+low*.8+.12+v5*(.10+.55*smoothstep(.9,2.4,(ts.b-.5)*7.+n9*.5)))+nook*.5+(1.-e)*.06; float c=hkMeet(gr,.28+h*.75,.42)*.82*(1.-uCare*.95); if(kd<.5) c*=.35; al=mix(al,mix(vec3(.052,.046,.038),al*.35,.35),c); ro=mix(ro,.9,c*.8); hkMet*=1.-c*.8; }
 { /* moss and algae: damp feet of walls, ledges high up, cracks first */
  float y=vW.y-.12, pl=step(5.,y)*up; float m=e*(1.-smoothstep(.0,.9,y))*.75+e*pl*.5+(n9*.16+n40*.26+n2*.08+(t2.r-.5)*.5)*(1.-.75*smoothstep(.6,2.2,y)*(1.-pl))-.66-step(5.5,kd)*.5-step(2.5,kd)*.25; float c=e*hkMeet(m,h*.55,.22); if(c>.001){ vec3 g=mix(vec3(.028,.033,.018),vec3(.072,.080,.042),clamp(t2.r*1.6-.3+n9*.1,0.,1.)); al*=1.-.4*smoothstep(.0,.4,c)*(1.-smoothstep(.4,.9,c)); if(pic>.5){ vec4 m3=${over('moss','wq*1.6')}; vec3 mm=m3.rgb*m3.rgb; g=mix(g*(.35+1.5*m3.a),mm*vec3(.62,.80,.42),.45); hkBump+=.005*c*m3.a; } al=mix(al,g,smoothstep(.25,.75,c)); ro=mix(ro,.95,c); hkMet*=1.-c; hkBump+=.004*c*(.6+.8*t2.r); hkNs.xy*=1.-.6*c; } }
 { /* dust and silt: full on the flat, thin above 40 degrees, none on walls */
  float am=flatness*(e>.3?.50:.20)+nook*.3*up+n2*.13+n9*.1+n40*.08-rim*.5-uCare*.34; float c=hkMeet(am,.30+h*.45,.16)*flatness; am-=.10*v5; c=mix(c,hkMeet(am,.30+h*.45,.16)*flatness,v5); vec3 du=mix(vec3(.245,.22,.18)*mix(1.,.6,v5),vec3(.085,.074,.058),uWet*e*.85); al*=1.-.35*smoothstep(.02,.35,c)*(1.-smoothstep(.35,.8,c))*near; if(pic>.5&&c>.0005){ vec4 s3=textureGrad(uAlb,vec3(wq/${f(layers[L('sand')].size)},${L('sand')}.),hkGx,hkGy); du*=.45+1.1*s3.a; du=mix(du,du*s3.rgb*s3.rgb/max(dot(s3.rgb*s3.rgb,vec3(.33)),.02),.5); hkBump+=.002*c*s3.a; } al=mix(al,du*(.8+.45*t2.r),c*(e>.3?.9:.6)); ro=mix(ro,.95,c); hkMet*=1.-c; hkBump+=.0022*c; hkNs.xy*=1.-.5*c; }
 /* ---- LEVEL 3: the tropics. Mildew in black specks where walls stay damp, paint bleached by the sun, and in the heat of a wet night, water beading and running on cold metal and tile */
 if(pic>.5&&kd>.5){ float y=vW.y; float mi=e*(1.-up)*step(kd,2.5)*smoothstep(.35,1.5,n9*.8+n40*.6+low*.8+smoothstep(.3,1.2,(ts.g-.2)*12.)*.5); float sp=smoothstep(.62,.80,texture2D(uMask,wq*1.3).r+.25*(1.-h))*mi; al=mix(al,vec3(.022,.024,.02),sp*.75*(1.-uCare*.8)); ro=mix(ro,.95,sp);
  float su=e*(1.-low)*smoothstep(-.4,.9,n40*.6+up)*step(kd,3.5)*step(.5,kd); al=mix(al,vec3(dot(al,vec3(.33)))*1.12+.01,su*.22*(1.-v5));
  float cold=e*(1.-up)*max(step(2.5,kd)*step(kd,4.5),step(24.5,vLay)*step(vLay,25.5)*.7)*max(uWet,.25*uNight)*near; if(cold>.02){ vec2 cq=wq*vec2(150.,110.); vec3 dz=texture2D(uMask,wq*vec2(9.,7.)).rgb; float be=smoothstep(.56,.66,dz.b); vec2 rn=vec2(floor(wq.x*46.),0.); float ru_=fract(sin(rn.x*127.1)*43758.5),tr=step(.86,ru_)*smoothstep(.45,.1,abs(fract(wq.x*46.)-.5))*smoothstep(.2,.9,fract(wq.y*.6+ru_*7.)); float wd=max(be*.7,tr)*cold; ro=mix(ro,.06,wd); hkBump+=.0012*wd; al*=1.-.18*wd; } }
/* ---- water: soaks what is porous, films what is not */
 float wet=uWet*e; hkWetF=wet; float run=.35+.65*up+.25*smoothstep(.3,1.6,(ts.g-.2)*12.); al*=mix(1.,mix(.9,.55,smoothstep(.3,.8,ro)),wet*min(run,1.)); ro=mix(ro,mix(.34,.14,t9.r),wet*min(run,1.)*mix(.8,.55,smoothstep(.75,.95,ro)));`}
 hkRough=clamp(ro,.04,1.); hkBump*=1.-smoothstep(7.,20.,far); diffuseColor.rgb=max(al,vec3(.004)); }
`;
const GROUND = /* glsl */ `
 float road=step(vW.y,.06)*step(abs(vW.x),4.87)*step(abs(vW.z),65.), lx=abs(abs(vW.x)-1.75), lane=road*exp(-pow((lx-.74)/.24,2.)), oil=road*exp(-pow(lx/.34,2.)), gut=road*smoothstep(4.05,4.7,abs(vW.x));
 /* elsewhere the roads are rectangles: uRd where, uLn which way they run, where the wheels go and where the kerb is */
 if(uRd[0].z>uRd[0].x){ road=lane=oil=gut=0.; if(vW.y<.06) for(int i=0;i<4;i++){ vec4 a=uRd[i],l=uLn[i]; if(vW.x<a.x||vW.z<a.y||vW.x>a.z||vW.z>a.w) continue; road=1.; float q=l.x>.5?vW.z:vW.x; lx=min(abs(q-l.y),abs(q-l.z)); lane=exp(-pow((lx-.74)/.24,2.)); oil=exp(-pow(lx/.34,2.)); gut=smoothstep(l.w-.9,l.w-.25,abs(q-(l.x>.5?a.y+a.w:a.x+a.z)*.5)); break; } }
 if(road>.5){ /* trenches that were dug and filled again, each with its own asphalt and a tar seam */
  vec2 cs=vec2(4.87,8.3),ci=floor(vW.xz/cs),cf=vW.xz-ci*cs; vec3 r=fract(sin(vec3(dot(ci,vec2(127.1,311.7)),dot(ci,vec2(269.5,183.3)),dot(ci,vec2(419.2,371.9))))*43758.5453); if(r.x>.52){ vec2 hs=vec2(.45+1.1*r.y,1.1+2.4*r.z),c=vec2(1.7+1.4*r.z,2.4+3.4*r.y); vec2 d2=abs(cf-c)-hs; float d=max(d2.x,d2.y)+(t2.r-.5)*.05; float in_=1.-smoothstep(-.006,.006,d),seam=1.-smoothstep(.018,.03,abs(d)); al=mix(al,al*(r.y>.5?.6:1.45),in_); ro=mix(ro,ro+.06,in_); if(pic>.5&&r.y<=.5){ vec4 g3=${over('gravel','vW.xz*1.9')}; float gv=dot(g3.rgb*g3.rgb,vec3(.33)); al=mix(al,vec3(.05)+gv*.34,in_*.75); hkBump+=.004*in_*g3.a*near; } al=mix(al,vec3(.018),seam); ro=mix(ro,.3,seam); hkBump+=.004*in_+.005*seam; h=mix(h,.75,seam); } }
 { /* cracks */ float k=abs(t9.b-.5+(t2.b-.5)*.10+(t2.r-.5)*.05); float cw=(1.-smoothstep(.0,.011,k))*smoothstep(.15,.8,n40*.7+n2*.15)*step(.1,e); al*=1.-.7*cw; h*=1.-cw; ro=mix(ro,.97,cw); hkNs.xy*=1.-cw; hkBump-=.0015*cw*near; }
 al*=1.+lane*.10; ro-=lane*.1; al*=1.-.5*oil*smoothstep(-.6,1.,n2*.5+n9*.5); ro-=.12*oil;
 /* feet and tyres press the top layer down */
 vec3 tf=texture2D(uMask,vW.xz*1.9+.4).rgb; vec4 tk=vec4(0.); { vec2 u=(vW.xz-uTrackW.xy)/uTrackW.z; if(uTrackW.w>.5&&max(abs(u.x),abs(u.y))<.97) tk=texture2D(uTrack,u*.5+.5)*(1.-smoothstep(.8,.97,max(abs(u.x),abs(u.y)))); }
 float press=tk.r;
 float pd=texture2D(uPuddle,vW.xz*.085).r*.62+texture2D(uMask,vW.xz*.031).r*.5; float hole=smoothstep(.1,.75,pd+.18);
 /* silt: in the gutters and where puddles stand and dry, pores first, off the wheel lanes */
 float am=e*(smoothstep(.46,.72,pd)*.30+gut*.52+.10)+(1.-e)*.05+n2*.035+(tf.b-.5)*.22+n9*.05+n40*.05-lane*.25-oil*.1-press*.8; am-=.075*v5; float c=hkMeet(am,.34+h*.45,.42)*flatness; vec3 du=mix(vec3(.25,.22,.175)*mix(vec3(1.),vec3(.58,.54,.50),v5),vec3(.088,.075,.056),uWet*e);
 al*=1.-.4*smoothstep(.02,.35,c)*(1.-smoothstep(.35,.85,c))*near; if(pic>.5&&c>.0005){ vec4 s3=textureGrad(uAlb,vec3(vW.xz/${f(layers[L('sand')].size)},${L('sand')}.),hkGx,hkGy); du*=.4+1.2*s3.a; du=mix(du,du*s3.rgb*s3.rgb/max(dot(s3.rgb*s3.rgb,vec3(.33)),.02),.5); hkBump+=.003*c*s3.a*near; } al=mix(al,du*(.72+.45*t2.r),c*.78); ro=mix(ro,.95,c); hkBump+=.0035*c+tk.g*.003; hkNs.xy*=1.-.55*c;
 { float m=e*(gut*.42+(1.-road)*.05)+n9*.10+n40*.22+n2*.05+(tf.b-.5)*.3-.50-lane-press*.5; float g=e*hkMeet(m,h*.6,.3); al=mix(al,mix(vec3(.030,.036,.016),vec3(.075,.088,.038),clamp(t2.r*1.6-.3,0.,1.)),smoothstep(.2,.9,g)*.85); ro=mix(ro,.95,g); hkBump+=.003*g; }
 /* a thin film of dust over everything dry; a sole lifts it */
 { float f=dry*(1.-press)*(1.-lane*.7)*hkMeet(.34+n9*.05,h*.8,.5)*.45*(1.-c)*(1.-.72*v5); al=mix(al,vec3(.25,.225,.185),f*.5); ro=mix(ro,.95,f*.6); al*=1.-press*dry*.22; }
 if(v5>.5&&e>.3){ /* what a city drops: chewing gum trodden flat, spilled drinks, drips of oil, tracks of dirty water */
  vec2 gc=vW.xz*2.1,gi=floor(gc),gf=gc-gi-.5; vec3 r=fract(sin(vec3(dot(gi,vec2(127.1,311.7)),dot(gi,vec2(269.5,183.3)),dot(gi,vec2(419.2,371.9))))*43758.5453); float gd=length(gf-(r.xy-.5)*.7)+(tf.b-.5)*.05,gr_=.03+.05*r.z; float gum=(1.-smoothstep(gr_*.75,gr_,gd))*step(.45,r.z)*(1.-road)*near; al=mix(al,r.x>.12?vec3(.045,.042,.040):vec3(.20,.19,.17),gum*.7); ro=mix(ro,.6,gum);
  vec2 sc=vW.xz*.42+3.7,si=floor(sc),sf=sc-si-.5; vec3 q=fract(sin(vec3(dot(si,vec2(157.1,211.7)),dot(si,vec2(69.5,283.3)),dot(si,vec2(319.2,171.9))))*43758.5453); float sd=length((sf-(q.xy-.5)*.5)*vec2(1.,.7+.8*q.z))+(t2.b-.5)*.9+(tf.b-.5)*.25; float st_=(1.-smoothstep(.10+.16*q.z,.16+.20*q.z,sd))*step(.42,q.x); float ring=smoothstep(.05,.15,sd)*st_; al*=1.-(.30+.22*ring)*st_; ro-=.10*st_*q.y;
  float wl=smoothstep(.5,1.6,n9*.7+n40*.5+n2*.25); al*=1.-.26*wl; }
 float wet=uWet*e; hkWetF=wet; /* it dries from the high grains down, and the hollows keep their water longest */
 float dr=(1.-uWet); hkPud=smoothstep(.56,.66,pd-(h-.5)*.05-dr*.55-c*.03-press*.05)*step(.001,wet)*step(.05,e); float damp=e*smoothstep(.0,.25,uWet-.02)*clamp(hole+(.5-h)*.35-dr*1.3,0.,1.)*(1.-.35*press); damp=max(damp,hkPud);
 al*=mix(1.,.5,damp); ro=mix(ro,mix(.34,.16,t9.r)+.22*c,damp); al*=mix(1.,.72,hkPud); ro=mix(ro,.035,hkPud); hkNs.xy*=1.-hkPud; hkBump*=1.-hkPud; hkWetF=max(damp,hkPud);
 float rFar=1.-smoothstep(.005,.018,max(length(dFdx(vW.xz)),length(dFdy(vW.xz)))); /* a ring finer than a pixel only glitters */ if(uRain>.01&&rFar>.01){ vec2 rp=vec2(0.); for(int k=0;k<2;k++){ vec2 c=vW.xz*(k==0?2.1:3.3)+float(k)*7.3,id=floor(c),f=fract(c)-.5; float h=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5),t=fract(uTime*(.9+h*.5)+h); vec2 o=vec2(fract(h*17.)-.5,fract(h*29.)-.5)*.5; vec2 d=f-o; float r=length(d),w=sin((r-t*.45)*46.)*smoothstep(.09,.0,abs(r-t*.45))*(1.-t)*smoothstep(0.,.1,t); rp+=d/max(r,.01)*w; } rp*=rFar; ro=min(1.,ro+.12*min(length(rp),1.)*uRain); hkNs.xy+=rp*uRain*.30*(.03+.97*hkPud)*e; }
`;
export const NOISE3 = /* glsl */ `float mH(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float mN(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(mH(i),mH(i+vec3(1,0,0)),f.x),mix(mH(i+vec3(0,1,0)),mH(i+vec3(1,1,0)),f.x),f.y),mix(mix(mH(i+vec3(0,0,1)),mH(i+vec3(1,0,1)),f.x),mix(mH(i+vec3(0,1,1)),mH(i+vec3(1,1,1)),f.x),f.y),f.z); }\n`;
/** road film, dust and rain on anything with wheels. o: place on the vehicle, ground at 0; n: which way it faces there */
const ROAD = /* glsl */ `
 { float a=mN(o*2.3),b=mN(o*9.)*.6+mN(o*vec3(23.,11.,23.)+3.)*.4,c=mN(o*57.)*.5+mN(o*131.)*.3+mN(o*307.)*.2*nr_; c=mix(.5,c,nr_); float lo=1.-smoothstep(.10,.72+.3*a,o.y); float d=lo*(.38+.6*b)+.16*smoothstep(.55,.95,on.y)*a; float k=hkMeet(d,.40+.40*c,.62)*.72; vec3 mud=mix(vec3(.235,.205,.165),vec3(.075,.064,.05),uWet)*(uLevel>4.5?.5:1.); if(uLevel>2.5&&nr_>.01){ vec4 s3=hkTri(o,on,.9,${PIC('sand')}); mud*=.4+1.2*s3.a; c=mix(c,s3.a,.6); k=hkMeet(d,.40+.40*c,.5)*.8; hkBp+=.0008*k*s3.a*nr_; } diffuseColor.rgb=mix(diffuseColor.rgb,mud*(.8+.4*c),k); roughnessFactor=mix(roughnessFactor,mix(.95,.6,uWet),k); hkMt*=1.-k; hkBp+=.0006*k*nr_;
   float film=(.10+.14*a)*(1.-uWet*.8); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.21,.175),film*.35); roughnessFactor=mix(roughnessFactor,.6,film*.7);
   float w=uWet*smoothstep(-.35,.2,on.y+.2)*nr_*(1.-k); if(uLevel>4.5) w*=1.-smoothstep(.0007,.0022,length(dFdx(o))+length(dFdy(o))); /* drops smaller than a few pixels only flicker */ vec3 q=o*vec3(150.,110.,150.); float dr=mN(q)*.65+mN(q*2.1+5.)*.35; float bead=smoothstep(.60,.70,dr)*w; hkBp+=.0011*smoothstep(.56,.8,dr)*w; roughnessFactor=mix(roughnessFactor,.05,bead); }`;
/** painted car bodies, bumpers, chrome, glass */
export const PAINTED = (glass: boolean) => /* glsl */ `
 float hkMt=metalness,hkBp=0.; if(uLevel>1.5){ vec3 o=vOb,on=normalize(vOn),far=vec3(length(vViewPosition)); float nr_=1.-smoothstep(5.,14.,far.x);
 ${glass ? '' : /* glsl */ `float turn=hkTurn(vWN,vW),px=length(dFdx(vW))+length(dFdy(vW)); float e=smoothstep(18.,90.,turn)*(1.-smoothstep(.01,.04,px)); float n1=mN(o*3.7+2.),n2=mN(o*17.),n3=mN(o*71.); float low=1.-smoothstep(.2,.6,o.y);
  /* paint, primer, steel: stone chips low down and on edges, long light scratches that only reach the primer */
  float s=smoothstep(.90,.97,mN(vec3(o.x*30.,o.y*420.+o.z*6.,o.z*7.)))*smoothstep(.62,.8,n1); float w=max(e*.42+low*.16+n2*.34+n3*.30-.80,s*.07)*nr_; float p1=smoothstep(0.,.02,w),p2=smoothstep(.09,.11,w); vec3 bare=mix(vec3(.36,.355,.34),vec3(.54,.53,.51),p2); float ru=p2*smoothstep(.45,.7,n1)*(1.-step(.9,metalness)); bare=mix(bare,vec3(.20,.085,.04),ru); diffuseColor.rgb=mix(diffuseColor.rgb*(.94+.1*n1),bare,p1); roughnessFactor=mix(roughnessFactor+.05*n2,mix(.6,mix(.3,.9,ru),p2),p1); if(uLevel>2.5&&nr_>.01){ /* sprayed paint is never flat: orange peel, and the picture of real steel in the chips */ vec4 m3=hkTri(o,on,.3,${PIC('metal')}); diffuseColor.rgb*=mix(1.,.72+.56*m3.a,p1); hkBp+=.00003*m3.a*nr_; roughnessFactor+=.10*(.5-m3.a); } hkMt=mix(hkMt,.9*p2*(1.-ru),p1); hkBp-=(.0002*p1+.0003*p2)*nr_;`}
 ${ROAD} }`;
/** guns and vehicle trim, where every part knows its roughness, metalness and bevels */
export const TRIM = (car: boolean) => /* glsl */ `
 float hkMt=max(vRM.y,0.),hkBp=0.; if(uLevel>1.5){ vec3 o=vOb,on=normalize(vOn);
 float far=length(vViewPosition),nr_=1.-smoothstep(${car ? '5.,14.' : '2.5,7.'},far); float turn=hkTurn(vWN,vW),px=length(dFdx(vW))+length(dFdy(vW));
 ${car ? /* glsl */ `if(uLevel>2.5&&nr_>.01){ if(vRM.y<-.15){ /* seats: dark vinyl, red in taxis and minibuses */ vec3 d3=hkDet(o,on,${C('vinyl')}); float dl=dot(d3,vec3(.3,.59,.11)); diffuseColor.rgb=vRM.y<-.3?d3*d3*1.1:diffuseColor.rgb*clamp(dl/.19,.5,1.8); roughnessFactor=.46; hkBp+=.0006*dl*nr_; }
  else if(vRM.y>.85){ /* pitted chrome */ float dl=hkDet(o,on,${C('chrome')}).g,pit=smoothstep(.40,.26,dl); diffuseColor.rgb=mix(diffuseColor.rgb*clamp(.5+dl,.6,1.3),vec3(.13,.075,.045),pit*.8*nr_); roughnessFactor+=(.04+.25*abs(dl-.5))*nr_+pit*.5; hkMt*=1.-pit*.7; } }` + ROAD : /* glsl */ `
  float e=max(vRM.z,smoothstep(150.,700.,turn)*(1.-smoothstep(.002,.007,px))),in_=smoothstep(-60.,-400.,turn)*(1.-smoothstep(.002,.007,px)); float n1=mN(o*vec3(26.,26.,14.)+4.),n2=mN(o*130.),n3=mN(o*520.);
  if(vRM.y>.3){ /* steel under grey phosphate under blueing. Hands and the holster take the edges down to bright steel */
   float s1=mN(vec3(o.x*420.,o.y*1900.+o.z*130.,o.z*60.)),s2=mN(vec3(o.x*300.+9.,o.y*700.-o.z*900.,o.z*200.)); float sc=max(smoothstep(.86,.95,s1)*smoothstep(.48,.72,n1),smoothstep(.90,.97,s2)*smoothstep(.55,.75,1.-n1)); float w=max(e*.34+n2*.46+n1*.44-.84,sc*(.10+.22*n2))*mix(.6,1.,nr_); float p1=smoothstep(0.,.05,w),p2=smoothstep(.10,.17,w);
   vec3 bare=mix(vec3(.12,.122,.12),vec3(.40,.39,.375),p2); diffuseColor.rgb=mix(diffuseColor.rgb*(.86+.26*n1),bare,p1); roughnessFactor=mix(roughnessFactor+.10*(n2-.5),mix(.62,.27,p2),p1); hkMt=mix(hkMt,mix(.5,1.,p2),p1); hkBp-=.00005*p1+.00005*p2; float sm=smoothstep(.55,.8,n1)*(1.-p1); roughnessFactor=mix(roughnessFactor,roughnessFactor*.6,sm*.6); }
  else if(vRM.y>-.5){ /* moulded polymer: pebbled, polished where it is held, white scuffs on corners */
   float w=e*.34+n2*.46+n1*.4-.84; float p=smoothstep(0.,.10,w); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.6+.035,p*.8); roughnessFactor=mix(roughnessFactor+.12*(n3-.5),.5,.45*smoothstep(.5,.8,n1)); hkBp+=.00008*n3*nr_; }
  else { float w=e*.38+n2*.44+n1*.4-.80; float p=smoothstep(0.,.12,w); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.20,.095)*(.7+.5*n2),p*.75); roughnessFactor=mix(roughnessFactor,.75,p); }
  if(uLevel>2.5&&nr_>.01){ /* pictures at their real size: blued and phosphated steel, cut polymer, oiled walnut */ float me=step(.3,vRM.y),wo=step(vRM.y,-.5),ly=wo>.5?${C('walnut')}:(me<.5?${C('grip')}:(abs(vRM.y-.88)<.006?${C('bluing')}:${C('phosphate')})); vec3 d3=hkDet(o,on,ly); float dl=dot(d3,vec3(.3,.59,.11));
   if(wo>.5) diffuseColor.rgb=mix(diffuseColor.rgb,d3*d3*.85*clamp(dot(diffuseColor.rgb,vec3(.33))/.045,.5,1.3),nr_*.85); else if(vRM.x<.8||me>.5) diffuseColor.rgb*=mix(1.,clamp(pow(dl*2.,1.3),.35,2.2),nr_);
   roughnessFactor+=(.5-dl)*(me>.5?.5:.2)*nr_; hkBp+=(me>.5?.00003:(wo>.5?.00008:(vRM.x<.8?.0005:0.)))*dl*nr_; }
  /* lint, carbon and old oil stay in the corners; rain stands on the rest in small drops */
  float g=hkMeet(in_*.8+(1.-e)*.12*smoothstep(.2,.9,on.y)+n1*.14,.36+.3*n3,.3); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.048,.04),g*.8); roughnessFactor=mix(roughnessFactor,.85,g*.8); hkMt*=1.-.8*g;
  float w=uRain*smoothstep(-.2,.5,on.y)*nr_; vec3 q=o*420.; float dr=mN(q); roughnessFactor=mix(roughnessFactor,.06,smoothstep(.72,.8,dr)*w); hkBp+=.0004*smoothstep(.68,.9,dr)*w;`} roughnessFactor=clamp(roughnessFactor,.04,1.); }`;
/** people: soles and hems pick the street up, cloth is rubbed pale where it folds, shoulders and hair take the rain. b: rest pose, metres */
export const WORN = /* glsl */ `
 if(uLevel>1.5){ float cl=1.-isSkin; vec3 b=vRest; float n1=mN(b*6.),n2=mN(b*31.)*.6+mN(b*83.)*.4; float y=b.y; float hem=(1.-smoothstep(.02,.34+.16*n1,y))*cl; float k=hem*hkMeet(hem*.8+n2*.3,.62,.5); vec3 mud=mix(vec3(.20,.178,.145),vec3(.055,.048,.04),uWet); diffuseColor.rgb=mix(diffuseColor.rgb,mud,k*(uLevel>4.5?.20:.55)); hkWear=k;
  float turn=hkTurn(vWN,vW); float rub=smoothstep(12.,60.,turn)*smoothstep(.45,.75,n2)*cl*(1.-smoothstep(4.,8.,length(vViewPosition))); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.35+.02,rub*.5);
  if(uLevel>2.5){ /* the cloth itself, at its real size, fading out before it can shimmer. Only the printed silk is seen from across the street */
   float dv=length(vViewPosition),nw=1.-smoothstep(2.6,6.5,dv); float top=step(uWear.w,y+max(0.,abs(b.x)-.2)*9.); float ly=isSkin>.5?0.:(y<.085?uWear.z:(top>.5?uWear.x:uWear.y)); float silk=step(abs(ly-${C('silk')}),.1)*cl*(1.-step(.2,abs(vFlag-.5)*step(.1,vFlag)));
   if(ly>.5&&vFlag>.12&&vFlag<.9&&uHero<.5) nw=0.; /* hair and eyes */ if(abs(ly-${C('wool')})<.1&&dot(diffuseColor.rgb,vec3(.33))>.22) ly=${C('jersey')}; /* the white shirt under a suit has no stripes */ if(nw>.01||silk>.5){ vec3 d3=hkDet(b,normalize(vRestN),ly); float dl=dot(d3,vec3(.3,.59,.11));
    if(silk>.5){ float l=dot(diffuseColor.rgb,vec3(.3,.59,.11)); diffuseColor.rgb=d3*d3*.8*clamp(l/.105,.3,1.7); hkWeave=dl*.3*nw; hkSheen=1.; }
    else { float q=isSkin>.5?.35:1.; diffuseColor.rgb*=mix(1.,clamp(pow(dl*2.,1.5),.3,2.),nw*q); hkWeave=dl*nw*(isSkin>.5?.35:1.6); hkSheen=step(abs(ly-${C('leather')}),.1)*cl*.8+step(abs(ly-${C('shoe')}),.1)*cl*.5; } } }
  float up=normalize(vWN).y; float soak=cl*uRain*smoothstep(.35,.62,smoothstep(.0,.9,up)*.75+smoothstep(1.15,1.5,y)*.28+n2*.25-.12); soak=max(soak,cl*uWet*(1.-smoothstep(.05,.3+.2*n1,y))*.8); diffuseColor.rgb*=1.-.42*soak; hkSoak=soak; }`;

/** LEVEL 5: everybody in the street gets clothes of their own. The folds come from the picture on the body (the texture against its own blurred self), the colour and the pattern from the wardrobe in Crowd.ts, drawn in the rest pose so that they stay on the cloth */
export const DRESSED = /* glsl */ `
 if(uLevel>4.5&&uHero>.5&&vFlag>.1&&vFlag<.4) diffuseColor.rgb*=min(1.,.045/max(dot(diffuseColor.rgb,vec3(.3,.59,.11)),.001)); /* bright specks along the strands, where the picture ran into its background */
 if(uLevel>4.5&&uStyle.w>.5){ vec3 t0=texture2D(map,vMapUv).rgb,av=textureLod(map,vMapUv,6.).rgb; const vec3 LW=vec3(.3,.59,.11); vec3 b=vRest; if(uStyle.w>1.01&&isSkin>.5&&b.y>fract(uStyle.w)&&b.y<.88&&abs(b.x)<.28) discard; /* the thigh under a skirt: it came through at every step */ float cloth=step(vFlag,.06),only=step(.9,uStyle.w),top=step(.5,vMapUv.x)*step(vMapUv.y,.5)*cloth*only*max(step(uWear.w+.02,b.y),step(.26,abs(b.x))),leg=(1.-top)*cloth*step(.088,b.y)*only;
  /* worn cloth is never as loud as its dye */ 
  float fold=clamp(dot(t0,LW)/max(dot(av,LW),.004),.42,1.75); fold=pow(fold,.85);
  if(top>.5){ float arm=smoothstep(.185,.20,abs(b.x))*step(uWear.w+.16,b.y); float ang=atan(b.x,b.z+.01)*.155; vec2 p=arm>.5?vec2(atan(b.y-1.38,b.z)*.05,abs(b.x)):vec2(ang,b.y); float fy=max(fwidth(p.y),.0004),sz=uStyle.y,pt=uStyle.x; vec3 c=uTopA; float m=0.;
   if(pt>.5&&pt<1.5){ float q=p.y/(.034*sz),a=fy/(.034*sz); m=mix(smoothstep(-a,a,abs(fract(q)-.5)-.25-.1*sin(uStyle.z*9.)),.45,smoothstep(.25,.7,a)); }
   else if(pt<2.5&&pt>1.5){ vec2 q=p/(.046*sz); float a=max(fwidth(q.x),fwidth(q.y)); vec2 k=smoothstep(.22,.26,abs(fract(q)-.5)); vec2 t=1.-smoothstep(vec2(.02),vec2(.03+a),abs(fract(q)-.5)); t*=.05/(.05+a); m=mix((k.x+k.y)*.42,.42,smoothstep(.3,.8,a)); c=mix(c,vec3(.75,.73,.68),max(t.x,t.y)*.5*(1.-smoothstep(.1,.3,a))); }
   else if(pt<3.5&&pt>2.5){ vec2 q=p/(.062*sz)+uStyle.z*7.,i=floor(q); float d=9.; vec2 w; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 g=vec2(x,y),h=fract(sin(vec2(dot(i+g,vec2(127.1,311.7)),dot(i+g,vec2(269.5,183.3))))*43758.5); vec2 r=q-(i+g+.25+.5*h); float an=atan(r.y,r.x)+h.x*6.; float rr=length(r)/(.36+.13*h.y+.10*cos(an*5.)); if(rr<d){ d=rr; w=h; } } m=(1.-smoothstep(.85,1.05,d)); c=mix(c,uTopB*.45+vec3(.02,.06,.02),(1.-smoothstep(1.2,1.5,d))*.5); c=mix(c,vec3(.72,.55,.18),(1.-smoothstep(.22,.32,d))*.8); m*=1.-(1.-smoothstep(.22,.32,d)); }
   else if(pt<4.5&&pt>3.5){ float q=p.x/(.016*sz),a=fwidth(q); m=mix(1.-smoothstep(.08,.10+a,abs(fract(q)-.5)),.2,smoothstep(.15,.45,a)); }
   else if(pt<5.5&&pt>4.5){ m=arm>.5?1.:smoothstep(-fy,fy,b.y-(uWear.w+.30)); float pip=1.-smoothstep(.006,.006+fy,abs(b.y-(uWear.w+.30))); c=mix(c,vec3(.72),pip*(1.-arm)); m*=1.-pip*(1.-arm); }
   else if(pt>5.5){ vec2 q=(b.xy-vec2(0.,uWear.w+.315))/vec2(.085*sz,.055*sz); float in_=step(0.,b.z)*(1.-step(1.,abs(q.x)))*(1.-step(1.,abs(q.y)))*(1.-arm); vec2 g=floor(q*vec2(4.,3.)*.999+20.); vec2 gf=fract(q*vec2(4.,3.)+20.)-.5; float hh=fract(sin(dot(g,vec2(12.98,78.23))+uStyle.z*31.)*43758.5); float gly=max(step(abs(gf.x),.34)*step(abs(abs(gf.y)-.25*hh),.09),step(abs(gf.y),.36)*step(abs(gf.x-.2*(hh-.5)),.09)); float ql=length(q*vec2(1.5,1.)),em=(1.-smoothstep(.86,.92,ql))*(1.-(1.-smoothstep(.05,.09,abs(ql-.66))))*(1.-.8*smoothstep(-.03,.03,sin(atan(q.y,q.x*1.5)*5.)*.3+.3-ql)); m=in_*mix(gly,em,step(.66,uStyle.z))*.8; }
   c=mix(c,uTopB,m); c=mix(vec3(dot(c,LW)),c,.80); float sew=(1.-smoothstep(.0015,.0035,abs(b.y-uWear.w-.022)))*(1.-arm)+arm*(1.-smoothstep(.0015,.0035,abs(abs(b.x)-.215))); c*=1.-.35*sew*(1.-smoothstep(3.,6.,length(vViewPosition))); diffuseColor.rgb=c*fold*(.90+.16*mN(b*11.)); }
  else if(leg>.5){ float blue=step(uLegC.r*1.35,uLegC.b); float fade=blue*smoothstep(.0,.09,b.z-.02)*smoothstep(.30,.62,b.y)*(1.-smoothstep(.72,.90,b.y)); vec3 c=uLegC*(1.+.55*fade)*(.86+.26*mN(b*vec3(40.,9.,40.))); float seam=1.-smoothstep(.002,.005,abs(b.z-.01)); c*=1.-.28*seam*step(.05,abs(b.x))*(1.-smoothstep(3.,6.,length(vViewPosition))); diffuseColor.rgb=c*fold; }
  else if(isSkin>.5){ /* the whole face against its own middle tone: lips, cheeks and lids keep their colour */ vec3 rf=textureLod(map,vec2(.25,.22),7.).rgb; vec3 q=clamp(t0/max(rf,.02),.04,1.6); q=mix(vec3(dot(q,LW)),q,1.25); diffuseColor.rgb=uSkinC*max(q,0.)*(.80+.12*mN(b*34.)); }
  else if(vFlag>.12&&vFlag<.4){ /* hair in strands */ float s=dot(t0,LW)/max(dot(av,LW),.003); diffuseColor.rgb*=clamp(.45+.6*s,.5,1.5); } }`;

/** LEVEL 5: cloth gathers where a joint bends, and hangs in soft folds elsewhere. hkFold: height in metres */
export const CREASED = /* glsl */ `
 if(uLevel>4.5){ vec3 b=vRest; float hair_=step(.1,vFlag)*step(vFlag,.4); hkStr=hair_>.5?clamp(.5*dot(texture2D(map,vMapUv).rgb,vec3(.33))/max(dot(textureLod(map,vMapUv,6.).rgb,vec3(.33)),.003),0.,1.):.5; float dv=length(vViewPosition),nr=1.-smoothstep(7.,14.,dv); float cl=(1.-isSkin)*step(vFlag,.07)*step(.09,b.y);
  if(cl>.01&&nr>.01){ float sx=sign(b.x); bool arm=abs(b.x)>.19&&b.y>.75; vec3 ax=arm?normalize(vec3(.78*sx,-.62,0.)):vec3(0.,1.,0.); float u=dot(b,ax); vec3 q=b-ax*u; float wob=mN(b*9.)*.9+mN(b*22.)*.35; float k=clamp(vBend*.95,0.,1.)*(.55+.9*mN(b*7.+3.));
   float a=u*(arm?46.:40.)+wob*3.2+dot(q,vec3(7.,3.,9.)); float rid=1.-abs(fract(a)*2.-1.); rid=rid*rid*(3.-2.*rid); float r2=mN(vec3(a*1.7,q.x*16.,q.z*16.)); float soft=mN(b*vec3(13.,5.5,13.)+wob);
   float g=rid*.65+r2*.35; hkFold=(g*k*.0085+soft*.0078)*nr; diffuseColor.rgb*=mix(1.,.52+.62*g,k*nr*.85)*mix(1.,.78+.42*soft,nr*.75); } }`;
