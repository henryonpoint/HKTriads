import * as THREE from 'three';
import layers from '../environment/layers.json';
import { asset } from '../core/util';
import { uLevel } from './Level';
import { CLOSE, DET, LAYER_DECL, LAYER_FN, NOISE3, TRI, shifts, PAINTED, TRIM, WORN, DRESSED, CREASED, layered, layerStats } from './Layers';
export const LAYER: Record<string, number> = Object.fromEntries(layers.map((l, i) => [l.name, i]));
export const MAXACT = 14, MAXCAR = 8;
const blank3 = new THREE.Data3DTexture(new Uint16Array(4), 1, 1, 1); blank3.type = THREE.HalfFloatType; blank3.needsUpdate = true;
/** LEVEL 5: how deep the joints and holes of a surface are, in metres */
const DEEP: Record<string, number> = { asphalt: 0.006, pavement: 0.008, slate: 0.01, brick: 0.016, mosaic: 0.004, terracotta: 0.008, facadetile: 0.006, glaze: 0.004, penny: 0.003, corrugated: 0.014, shutter: 0.012, oldwood: 0.008, parquet: 0.002, gravel: 0.022, rock: 0.045, sand: 0.012, moss: 0.02, grass: 0.035, quay: 0.014, bamboo: 0.02, peeling: 0.003, streaked: 0.004, concrete: 0.004, rust: 0.004, diamond: 0.003 };
/** uniforms shared by every material in the game */
export const U = {
  uVolR: { value: blank3 as THREE.Data3DTexture }, uVolG: { value: blank3 as THREE.Data3DTexture }, uVolB: { value: blank3 as THREE.Data3DTexture }, uVolMin: { value: new THREE.Vector3() }, uVolInv: { value: new THREE.Vector3(1, 1, 1) },
  uTime: { value: 0 }, uWet: { value: 1 }, uRain: { value: 0 }, uNight: { value: 1 }, uMask: { value: null as THREE.Texture }, uPuddle: { value: null as THREE.Texture },
  uRefl: { value: null as THREE.Texture }, uReflM: { value: new THREE.Matrix4() }, uReflOn: { value: 0 }, uAct: { value: Array.from({ length: MAXACT }, () => new THREE.Vector4(0, -99, 0, 1)) }, uCar: { value: Array.from({ length: MAXCAR }, () => new THREE.Vector4(0, 0, 1, 0)) }, uCarS: { value: Array.from({ length: MAXCAR }, () => new THREE.Vector4(0, 0, -99, 0)) },
  uAlb: { value: null as THREE.Texture }, uNrm: { value: null as THREE.Texture }, uDet: { value: null as THREE.Texture }, uSize: { value: layers.map((l) => l.size) }, uShift: { value: shifts().map((v) => new THREE.Vector2(...v)) }, uFlash: { value: new THREE.Vector4(0, 0, 0, 0) }, uSun: { value: new THREE.Vector3(0, 0, 0) }, uLevel,
  /** sunshine, only where an area has it (Sun.ts): direction, colour, how clear the sky is, what is left of the light from the clouds */ uSunD: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Vector3() }, uSunny: { value: 0 }, uSky: { value: new THREE.Vector3(1, 1, 1) }, /** LEVEL 5: sunlight thrown back by the ground */ uBounce: { value: new THREE.Vector3() }, /** LEVEL 5: how the paving is laid, 1 = in bays with dark bands */ uPave: { value: 0 }, uSunM: { value: new THREE.Matrix4() }, uSunMap: { value: null as THREE.Texture }, /** the same for what moves (LEVEL 4). uDynOn: one texel, 0 = off */ uDynM: { value: new THREE.Matrix4() }, uDynMap: { value: null as THREE.Texture }, uDynOn: { value: 0 },
  /** how well this part of the city is looked after: 0 is Cheung Lok Street */ uCare: { value: 0 }, uRd: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uLn: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) },
  uPom: { value: layers.map((l) => DEEP[l.name] ?? 0) }, uLum: { value: layers.map(() => new THREE.Vector4(0.3, 2, 1, 2)) }, /** footprints and tyre marks round the camera: r pressed, g pushed up. uTrackW: centre, half size, on */ uTrack: { value: null as THREE.Texture }, uTrackW: { value: new THREE.Vector4(0, 0, 16, 0) },
  /** LEVEL 5: the picture of the place that is being faded in, how far, and the boxes (middle, low, high) both pictures were taken in (Probes.ts) */ uEnvB: { value: null as THREE.Texture }, uEnvK: { value: 0 }, uPbOn: { value: 0 }, uPbA: { value: [0, 1, 2].map(() => new THREE.Vector3(-1, -1, -1)) }, uPbB: { value: [0, 1, 2].map(() => new THREE.Vector3(-1, -1, -1)) }, uPbL: { value: new THREE.Vector2(-1, -1) },
};
const COMMON = /* glsl */ `
uniform highp sampler3D uVolR,uVolG,uVolB; uniform vec3 uVolMin,uVolInv,uSun,uSunD,uSunC,uSky,uBounce; uniform mat4 uSunM,uDynM; uniform highp sampler2DShadow uSunMap,uDynMap; uniform float uDynOn; uniform float uTime,uWet,uRain,uNight,uLevel; uniform vec4 uFlash; varying vec3 vW; varying vec3 vWN;
void hkVol(vec3 p,vec3 n,out vec3 E,out vec3 dir,out vec3 Ld,out vec3 avg){ vec3 t=(p-uVolMin)*uVolInv; vec4 r=texture(uVolR,t),g=texture(uVolG,t),b=texture(uVolB,t); avg=vec3(r.x,g.x,b.x);
 E=max(vec3(r.x+dot(r.yzw,n),g.x+dot(g.yzw,n),b.x+dot(b.yzw,n)),avg*.12); vec3 d=r.yzw*.3+g.yzw*.59+b.yzw*.11; float l=length(d); dir=d/max(l,1e-5); Ld=max(vec3(dot(r.yzw,dir),dot(g.yzw,dir),dot(b.yzw,dir)),0.)*2.; }
float hkSunlit(vec3 p,vec3 n){ vec4 q=uSunM*vec4(p+n*.07,1.); vec3 c=q.xyz; if(c.x<0.||c.y<0.||c.x>1.||c.y>1.||c.z>1.) return 1.; c.z-=.00022; const float t=.9/4096.; return (texture(uSunMap,c+vec3(-t,-t*.4,0.))+texture(uSunMap,c+vec3(t*.4,-t,0.))+texture(uSunMap,c+vec3(t,t*.4,0.))+texture(uSunMap,c+vec3(-t*.4,t,0.)))*.25; }
/* shadow of what moves. far: 1 where the picture ends */
float hkMoving(vec3 p,vec3 n,out float far){ vec3 c=(uDynM*vec4(p+n*.035,1.)).xyz; vec2 b=abs(c.xy*2.-1.); far=max(smoothstep(.86,.98,max(b.x,b.y)),step(1.,c.z)); if(far>.999) return 1.; c.z-=.00035; float s=texture(uDynMap,c)*2.,t=uDynOn*1.5; for(int i=0;i<8;i++){ float a=float(i)*.7854+.3; s+=texture(uDynMap,c+vec3(cos(a),sin(a),0.)*t*(i%2==0?1.:1.8)); } return mix(s*.1,1.,far); }
/* LEVEL 5 by day: light falls from above, and comes back warm from sunlit ground */
void hkDay(inout vec3 E,vec3 n,vec3 p,vec3 avg){ if(uLevel>4.5&&uNight<.999){ E*=mix(mix(.50,1.16,n.y*.5+.5),1.,uNight); E+=uBounce*(.58-.42*n.y)*exp(-max(p.y,0.)*.09)*clamp(avg.g*.8-.1,0.,1.); } }
float hkGGX(float a,float nh){ float a2=a*a,d=nh*nh*(a2-1.)+1.; return a2/(3.14159*d*d); }
vec3 hkSpec(vec3 N,vec3 V,vec3 L,vec3 f0,float rough){ vec3 H=normalize(V+L); float a=max(rough*rough,.03),nl=max(dot(N,L),0.),nv=max(dot(N,V),.02),nh=max(dot(N,H),0.),k=(rough+1.)*(rough+1.)/8.; vec3 F=f0+(1.-f0)*pow(1.-max(dot(V,H),0.),5.); return F*min(hkGGX(a,nh)*nl/(4.*(nv*(1.-k)+k)*(nl*(1.-k)+k)),14.); }
`;
const VDECL = 'varying vec3 vW; varying vec3 vWN;\n';
const WORLD = `\nvec4 hkW=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nhkW=instanceMatrix*hkW;\n#endif\nvW=(modelMatrix*hkW).xyz;\n`;
const WNORM = `\nvec3 hkN=objectNormal;\n#ifdef USE_INSTANCING\nhkN=mat3(instanceMatrix)*hkN;\n#endif\nvWN=normalize(mat3(modelMatrix)*hkN);\n`;
// Adds volume light to three's own lighting, after its analytic lights.
const LIGHT = (extra = '', ground = false) => /* glsl */ `
#include <lights_fragment_end>
{ vec3 wn=inverseTransformDirection(geometryNormal,viewMatrix),wv=inverseTransformDirection(geometryViewDir,viewMatrix),E,dir,Ld,avg; hkVol(vW+normalize(vWN)*.5,wn,E,dir,Ld,avg); float hkOcc=1.,hkCv=1.; E*=uSky; hkDay(E,wn,vW,avg);
 ${extra}
 reflectedLight.indirectDiffuse+=E*hkOcc*material.diffuseColor*1.05; float lumE=dot(avg,vec3(.3,.59,.11)); float hkEs=clamp(lumE*3.5+.03,0.,1.15);
#ifdef USE_ENVMAP
 if(uPbOn>.5){ /* the picture was taken here: only the difference in light between there and here counts */ vec2 q=vec2(uPbL.x<0.?hkEs:clamp((lumE+.02)/(uPbL.x+.02),.12,1.5),clamp((lumE+.02)/(uPbL.y+.02),.12,1.5)); hkEs=mix(q.x,q.y,uEnvK); }
#endif
 reflectedLight.indirectSpecular*=hkEs*hkCv;
 reflectedLight.directSpecular+=hkSpec(wn,wv,dir,material.specularColor,max(material.roughness,.22))*Ld*hkOcc*.55;
 if(uSunC.g>.001){ float nl=max(dot(wn,uSunD),0.); if(nl>0.){ float sh=hkSunlit(vW,normalize(vWN)); if(uDynOn>0.){ if(sh>.001){ float fa,mv=hkMoving(vW,normalize(vWN),fa); sh*=mv;${ground ? ' if(fa>.001) sh*=mix(1.,hkActor(vW,uSunD),fa);' : ''} } }${ground ? ' else sh*=hkActor(vW,uSunD);' : ''} 
#ifdef HK_BODY
 if(uLevel>4.5&&isSkin>.01){ /* light that went into the skin comes out next to where it fell, and red */ reflectedLight.directDiffuse+=material.diffuseColor*uSunC*mix(vec3(nl),max((vec3(dot(wn,uSunD))+vec3(.085,.055,.045))/vec3(1.085,1.055,1.045),0.)*.94,isSkin)*pow(vec3(sh),mix(vec3(1.),vec3(.95,1.,1.02),isSkin)); } else
#endif
 reflectedLight.directDiffuse+=material.diffuseColor*uSunC*nl*sh;
#ifdef HK_BODY
 if(uLevel>4.5&&isHair>.5){ float s=hkStrand(wn,wv,uSunD,.10,90.)*.9+hkStrand(wn,wv,uSunD,-.12,22.)*.35; reflectedLight.directSpecular+=uSunC*sh*s*(.012+material.diffuseColor*.55)*smoothstep(0.,.3,nl); } else
#endif
 reflectedLight.directSpecular+=hkSpec(wn,wv,uSunD,material.specularColor,max(material.roughness,.25))*uSunC*sh*.5; } 
#ifdef HK_BODY
 else if(uLevel>4.5&&isSkin>.01){ float w=max(dot(wn,uSunD)+.085,0.)/1.085; if(w>0.) reflectedLight.directDiffuse+=material.diffuseColor*uSunC*vec3(1.,.6,.48)*w*isSkin*hkSunlit(vW,normalize(vWN)); }
#endif
 }
 vec3 fl=uFlash.xyz-vW; float fd=dot(fl,fl); reflectedLight.directDiffuse+=material.diffuseColor*vec3(1.,.72,.42)*uFlash.w*max(dot(wn,normalize(fl)),.1)/(1.+fd*.7); }
`;
/** mirrors the two pictures in turn, each from its own box */
const ENV = /* glsl */ `uniform samplerCube uEnvB; uniform float uEnvK,uPbOn; uniform vec3 uPbA[3],uPbB[3]; uniform vec2 uPbL;
vec3 hkBox(vec3 r,vec3 b[3]){ if(b[2].x<b[1].x) return r; vec3 m=step(b[1]-.05,vW)*step(vW,b[2]+.05); if(m.x*m.y*m.z<.5) return r; vec3 s=mix(vec3(-1.),vec3(1.),step(0.,r)),q=(mix(b[1],b[2],step(0.,r))-vW)/(s*max(abs(r),vec3(1e-4))); return vW+r*max(min(q.x,min(q.y,q.z)),0.)-b[0]; }
vec4 hkEnv(vec3 r,float lod){ vec4 a=textureLod(envMap,envMapRotation*hkBox(r,uPbA),lod); if(uEnvK>0.) a=mix(a,textureLod(uEnvB,envMapRotation*hkBox(r,uPbB),lod),uEnvK); return a; }
`;
/** three's own look at the surroundings, but through hkEnv */
const ENVPARS = '#if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_PMREM)\n' + ENV + '#endif\n' + THREE.ShaderChunk.envmap_physical_pars_fragment.replace(/textureLod\( envMap, envMapRotation \* (\w+), /g, 'hkEnv($1,').replace('return PI * envMapColor.rgb * envMapIntensity;', 'return PI * envMapColor.rgb * envMapIntensity * (uPbOn>.5?mix(uPbL.x<0.?1.:.3,.3,uEnvK):1.); /* the light grid already has most of it */');
function patch(m: THREE.MeshStandardMaterial, key: string, fn: (s: any) => void) {
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', ENVPARS); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VDECL + '//HK\n').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>').replace('#include <defaultnormal_vertex>', WNORM + '#include <defaultnormal_vertex>').replace('#include <project_vertex>', WORLD + '#include <project_vertex>'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COMMON + '//HK\n'); fn(s); };
  m.customProgramCacheKey = () => 'hk-' + key; return m;
}
const TBN = `mat3 hkTBN(vec3 n,vec3 p,vec2 uv){ vec3 a=dFdx(p),b=dFdy(p); vec2 c=dFdx(uv),d=dFdy(uv); vec3 q=cross(b,n),r=cross(n,a); vec3 T=q*c.x+r*d.x,B=q*c.y+r*d.y; float k=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20)); return mat3(T*k,B*k,n); }\n`;
// attributes: aLay (layer), aTint (rgb tint, a = exposure to weather)
const SURF_V = `attribute vec4 aEd; varying vec4 vEd; attribute float aLay; attribute vec4 aTint; flat varying float vLay; varying vec4 vTint; varying vec2 vU;\n`;
const SURF_F = `uniform highp sampler2DArray uAlb,uNrm; uniform float uSize[${layers.length}]; uniform sampler2D uMask,uPuddle; flat varying float vLay; varying vec4 vTint; varying vec2 vU; float hkCav=1.; float hkRough; vec3 hkNs; float hkPud; float hkWetF;\n` + TBN;
const SURF_MAP = (ground: boolean, prop: boolean) => /* glsl */ `
{ int li=int(vLay+.5); vec2 q=vU/uSize[li]; vec3 al=vec3(.25),nr=vec3(.5); if(uLevel<2.5){ /* LEVEL 3 reads them itself, twice */ al=texture(uAlb,vec3(q,vLay)).rgb; nr=texture(uNrm,vec3(q,vLay)).rgb; al*=al; /* stored sRGB-ish */ }
 vec3 an=abs(vWN); vec2 wq=an.y>.6?vW.xz:(an.x>.6?vW.zy:vW.xy);
 float up=clamp(vWN.y,0.,1.); if(uLevel>1.5) ${layered(ground, prop)} else { vec3 mk=texture2D(uMask,wq*.11).rgb; vec3 mk2=texture2D(uMask,wq*vec2(.5,.13)+.37).rgb; al*=mix(1.,.62+.62*mk.r,.75); float gr=smoothstep(.35,.9,mk2.g)*(1.-up)*vTint.a; al*=mix(vec3(1.),vec3(.55,.5,.44),gr*.75);
 hkRough=clamp(nr.b+.12*(mk.b-.5),.05,1.); hkNs=vec3(nr.rg*2.-1.,1.); hkPud=0.; float wet=uWet*vTint.a; hkWetF=wet;
 ${ground ? `float pd=texture2D(uPuddle,vW.xz*.085).r*.62+texture2D(uMask,vW.xz*.031).r*.5; hkPud=smoothstep(.56,.70,pd+vTint.r*0.)*wet; float damp=wet*smoothstep(.1,.75,pd+.18);
 al*=mix(1.,.5,damp); hkRough=mix(hkRough,mix(.34,.16,mk.r),damp); al*=mix(1.,.72,hkPud); hkRough=mix(hkRough,.035,hkPud); hkNs.xy*=mix(1.,.0,hkPud);
 float rFar=1.-smoothstep(.005,.018,max(length(dFdx(vW.xz)),length(dFdy(vW.xz)))); /* a ring finer than a pixel only glitters */ if(uRain>.01&&rFar>.01){ vec2 rp=vec2(0.); for(int k=0;k<2;k++){ vec2 c=vW.xz*(k==0?2.1:3.3)+float(k)*7.3,id=floor(c),f=fract(c)-.5; float h=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5),t=fract(uTime*(.9+h*.5)+h); vec2 o=vec2(fract(h*17.)-.5,fract(h*29.)-.5)*.5; vec2 d=f-o; float r=length(d),w=sin((r-t*.45)*46.)*smoothstep(.09,.0,abs(r-t*.45))*(1.-t)*smoothstep(0.,.1,t); rp+=d/max(r,.01)*w; } rp*=rFar; hkRough=min(1.,hkRough+.12*min(length(rp),1.)*uRain); hkNs.xy+=rp*uRain*.55*(.25+.75*hkPud); }`
    : `hkRough=mix(hkRough,mix(.3,.18,mk.r),wet*(.35+.65*up)); al*=mix(1.,.7,wet*(.35+.5*up));`}
 diffuseColor.rgb=al*vTint.rgb; } }
`;
const ACT = /* glsl */ `
uniform vec4 uAct[${MAXACT}]; uniform vec4 uCar[${MAXCAR}]; uniform vec4 uCarS[${MAXCAR}];
float hkActor(vec3 p,vec3 L){ float o=1.; L=normalize(vec3(L.x,max(L.y,.35),L.z));
 for(int i=0;i<${MAXACT};i++){ vec3 c=uAct[i].xyz-p; if(dot(c.xz,c.xz)>7.||abs(c.y)>2.) continue; vec3 s=vec3(1.,.31,1.); vec3 oc=-(c+vec3(0.,.9,0.))*s, rd=normalize(L*s); float R=.25*uAct[i].w; float b=dot(oc,rd),d=sqrt(max(dot(oc,oc)-b*b,0.)); float t=max(-b,0.); o*=1.-.62*step(0.,-b)*(1.-smoothstep(R*.35,R+.12+t*.3,d)); float r=length(c.xz); o*=1.-.5*exp(-r*r*9.); }
 for(int i=0;i<${MAXCAR};i++){ vec4 a=uCar[i],b=uCarS[i]; vec2 d=p.xz-a.xy; if(dot(d,d)>49.||abs(p.y-b.z)>1.5) continue; vec2 l=abs(vec2(d.x*a.z-d.y*a.w,d.x*a.w+d.y*a.z))-b.xy; float k=length(max(l,0.))+min(max(l.x,l.y),0.); o*=mix(1.,.16,1.-smoothstep(-.35,.55,k)); } return o; }
`;
const REFL = /* glsl */ `
uniform sampler2D uRefl; uniform mat4 uReflM; uniform float uReflOn;
vec3 hkReflect(vec3 wn,float rough){ vec4 q=uReflM*vec4(vW.x,0.,vW.z,1.); vec2 uv=q.xy/q.w; float dist=q.w; vec2 off=wn.xz*vec2(.11,.16); uv+=off; float lod=clamp(rough*9.,0.,5.5); float sp=rough*.16; vec3 s=vec3(0.); float w=0.; if(uLevel>.5){ /* round filter: square mip texels pulse as the view turns */ vec2 tx=exp2(lod)*.75/vec2(textureSize(uRefl,0)); for(int i=-2;i<=2;i++){ float k=float(i),g=exp(-k*k*.35); vec2 c=uv+vec2(0.,k*max(sp*.42,tx.y*.8)); for(int j=-1;j<=1;j++){ float b=j==0?1.:.6; s+=min(textureLod(uRefl,clamp(c+vec2(float(j)*tx.x,0.),.002,.998),lod).rgb,vec3(6.))*g*b; w+=g*b; } } return s/w; } for(int i=-2;i<=2;i++){ float k=float(i); float g=exp(-k*k*.35); s+=textureLod(uRefl,clamp(uv+vec2(0.,k*sp*.42),.002,.998),lod).rgb*g; w+=g; } return min(s/w,vec3(9.)); }
`;
/** `prop`: instanced models that can be tinted, and that fade between their detail stages with a dither */
export function surfaceMaterial(ground = false, prop = false, two = false) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: ground ? 0 : 0.8, side: two ? THREE.DoubleSide : THREE.FrontSide });
  return patch(m, ground ? 'ground' : prop ? 'prop' : 'surf', (s) => {
    s.vertexShader = s.vertexShader.replace('//HK', '//HK\n' + (ground ? 'uniform float uLevel;' : '') + SURF_V).replace('#include <begin_vertex>', '#include <begin_vertex>\nvEd=aEd*vec4(.002);vLay=aLay;vTint=aTint;vU=uv;' + (ground ? 'if(uLevel>4.5) vU=vec2(position.x,-position.z); /* one sheet of paving from end to end */' : ''));
    if (prop) { s.vertexShader = s.vertexShader.replace('//HK', '//HK\nattribute vec4 aInst; attribute mat4 aM; flat varying float vFade;').replace('#include <beginnormal_vertex>', 'vec3 hkS=vec3(length(aM[0].xyz),length(aM[1].xyz),length(aM[2].xyz)); vec3 objectNormal=normalize(mat3(aM)*(normal/(hkS*hkS)));').replace('#include <begin_vertex>', 'vec3 transformed=(aM*vec4(position,1.)).xyz;').replace('vU=uv;', 'float hkA=floor((uv.x+32.)/64.); vU=(uv-vec2(hkA*64.,0.))*(hkA>1.5?hkS.xz:hkA>.5?hkS.zy:hkS.xy)+aM[3].xz*.37;').replace('vTint=aTint;', 'vTint=vec4(aTint.rgb*(aTint.a<0.?vec3(1.):aInst.rgb),abs(aTint.a)); vFade=aInst.a;'); s.fragmentShader = s.fragmentShader.replace('//HK', '//HK\nflat varying float vFade;').replace('#include <map_fragment>', 'if(vFade<1.){ float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); if(vFade>0.?ig>=vFade:ig<-vFade) discard; }\n#include <map_fragment>'); }
    s.fragmentShader = s.fragmentShader.replace('//HK', '//HK\n' + SURF_F + LAYER_DECL + LAYER_FN + (ground ? ACT + REFL : '')).replace('#include <map_fragment>', SURF_MAP(ground, prop)).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=hkRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=uLevel>1.5?hkMet:(vLay>10.5&&vLay<12.5)?.55:0.;')
      .replace('#include <normal_fragment_maps>', `normal=normalize(hkTBN(normal,-vViewPosition,vU)*vec3(hkNs.xy*${ground ? '.9' : '1.1'},1.)); if(uLevel>1.5) normal=hkRelief(normal,-vViewPosition,hkBump); if(!(dot(normal,normal)>.5)) normal=normalize(vNormal); /* a surface seen edge-on has no slope to work with */ if(uLevel>4.5){ /* relief finer than a pixel does not vanish, it makes the shine wider: no glitter far away */ vec3 a=dFdx(normal),b=dFdy(normal); roughnessFactor=sqrt(min(1.,roughnessFactor*roughnessFactor+min((dot(a,a)+dot(b,b))*.5,.16))); }`)
      .replace('#include <lights_fragment_end>', LIGHT(ground ? `hkOcc=hkActor(vW,dir); if(uReflOn>.001){ float nv=max(dot(wn,wv),0.); float F=.03+.97*pow(1.-nv,5.); float k=F*mix(.35,1.,hkPud)*(1.-smoothstep(.12,.62,material.roughness))*hkWetF; if(k+hkPud>.0005) reflectedLight.indirectSpecular+=hkReflect(wn-normalize(vWN),material.roughness)*min(k*1.5+hkPud*.03,1.)*mix(hkOcc,1.,.45)*uReflOn; }` : 'hkOcc*=mix(1.,hkCav,.45); hkCv=hkCav;', ground));
  });
}
/** foliage cut out of a picture (LEVEL 4). aTint: colour, and how open to the sky this twig is. Light also comes through from behind */
export function leafMaterial(map: THREE.Texture) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, envMapIntensity: 0.3, side: THREE.DoubleSide, alphaTest: 0.5 }); m.alphaToCoverage = true;
  return patch(m, 'leaf', (s) => {
    s.uniforms.uLeaf = { value: map }; s.vertexShader = s.vertexShader.replace('//HK', '//HK\nattribute vec4 aInst,aTint; attribute mat4 aM; flat varying float vFade; varying vec4 vTint; varying vec2 vU; uniform float uTime,uRain;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(mat3(aM)*normal);').replace('#include <begin_vertex>', 'vec3 transformed=(aM*vec4(position,1.)).xyz; { /* a light sea breeze */ float ph=uTime*1.3+aM[3].x*.7+aM[3].z*.5,q=length(transformed.xz-aM[3].xz); transformed+=vec3(sin(ph+transformed.y*.8),.5*sin(ph*1.9+q*3.),cos(ph*.8+transformed.x))*(.010+.012*q)*(1.+uRain*1.5); } vTint=vec4(aTint.rgb*aInst.rgb,aTint.a); vFade=aInst.a; vU=uv;');
    s.fragmentShader = s.fragmentShader.replace('//HK', '//HK\nflat varying float vFade; varying vec4 vTint; varying vec2 vU; uniform sampler2D uLeaf;').replace('#include <map_fragment>', `if(vFade<1.){ float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); if(vFade>0.?ig>=vFade:ig<-vFade) discard; }
      { vec4 t=texture2D(uLeaf,vU); vec2 a=dFdx(vU)*1024.,b=dFdy(vU)*1024.; float mip=max(0.,.5*log2(max(dot(a,a),dot(b,b)))); /* small copies of the picture would thin out the crown */ float c=t.a*(1.+mip*(vU.x+vU.y>1.5?.07:.2)); diffuseColor.rgb=mix(vec3(dot(t.rgb,vec3(.3,.59,.11))),t.rgb,.80)*vTint.rgb*.46; diffuseColor.a=clamp((c-.5)/max(fwidth(c),.02)+.5,0.,1.); }`)
      .replace('#include <alphatest_fragment>', 'if(diffuseColor.a<.25) discard;').replace('#include <normal_fragment_maps>', 'normal=normalize(vNormal); /* the same on both sides */')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{ vec3 wn=inverseTransformDirection(geometryNormal,viewMatrix),wv=inverseTransformDirection(geometryViewDir,viewMatrix),E,dir,Ld,avg; float ao=vTint.a; hkVol(vW+wn*.5,wn,E,dir,Ld,avg); E*=uSky; hkDay(E,wn,vW,avg); reflectedLight.indirectDiffuse+=mix(E,avg*uSky,.35)*ao*material.diffuseColor*1.05; reflectedLight.indirectSpecular*=clamp(dot(avg,vec3(.3,.59,.11))*3.5+.03,0.,1.)*ao*ao;
 if(uSunC.g>.001){ float w=dot(wn,uSunD),sh=hkSunlit(vW+uSunD*.45,vec3(0.))*.75+.25*ao; float front=max(w*.8+.2,0.),through=pow(max(dot(-wv,uSunD)*.5+.5,0.),2.)*.55+.12; reflectedLight.directDiffuse+=uSunC*sh*ao*(material.diffuseColor*front+material.diffuseColor*vec3(1.15,1.25,.5)*through*(1.-.6*front)); reflectedLight.directSpecular+=hkSpec(wn,wv,uSunD,vec3(.035),.48)*uSunC*sh*ao*.5; }
 vec3 fl=uFlash.xyz-vW; reflectedLight.directDiffuse+=material.diffuseColor*vec3(1.,.72,.42)*uFlash.w*.5/(1.+dot(fl,fl)*.7); }`);
  });
}
/** printed / lit signage. aEm = emission strength */
export function signMaterial(map: THREE.Texture) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.35, envMapIntensity: 0.5 });
  return patch(m, 'sign', (s) => {
    s.vertexShader = s.vertexShader.replace('//HK', '//HK\nattribute float aEm; varying float vEm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEm=aEm;');
    s.fragmentShader = s.fragmentShader.replace('//HK', '//HK\nvarying float vEm;').replace('#include <emissivemap_fragment>', `float fk=1.; if(vEm<0.){ float n=sin(uTime*37.)*sin(uTime*23.7+1.)*sin(uTime*3.1); fk=n>.18?.25:1.; } totalEmissiveRadiance+=diffuseColor.rgb*abs(vEm)*max(uNight,.3)*fk; diffuseColor.rgb*=.6;`).replace('#include <lights_fragment_end>', LIGHT());
  });
}
/** apartment windows: the room behind the glass is ray-traced per pixel, so it has parallax. aWin = seed, lit, width, height */
export function windowMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0x0c1013, roughness: 0.07, envMapIntensity: 1.3 });
  return patch(m, 'win', (s) => {
    s.vertexShader = s.vertexShader.replace('//HK', '//HK\nattribute vec4 aWin; varying vec4 vWin; flat varying float vSeed; varying vec2 vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWin=aWin;vSeed=aWin.x;vU=uv;');
    s.fragmentShader = s.fragmentShader.replace('//HK', `//HK\nvarying vec4 vWin; flat varying float vSeed; varying vec2 vU; float h1(float n){return fract(sin(n*91.7)*4375.85);}
    vec3 room(vec2 uv,vec2 sz,vec3 rd,float sd){ vec3 p=vec3((uv-.5)*sz,0.); float D=2.4+h1(sd+3.)*1.2; vec3 hs=vec3(max(sz.x*.5,1.3),1.35,0.); vec3 iv=1./rd; float tx=((rd.x>0.?hs.x:-hs.x)-p.x)*iv.x,ty=((rd.y>0.?hs.y:-hs.y)-p.y)*iv.y,tz=-D*iv.z*-1.; tz=D/max(-rd.z,1e-3); float t=min(tx,min(ty,tz)); vec3 h=p+rd*t; 
     vec3 wall=mix(vec3(.62,.58,.5),mix(vec3(.45,.56,.52),vec3(.6,.42,.38),h1(sd+5.)),h1(sd+1.)); vec3 c=wall; if(t==ty) c=rd.y<0.?vec3(.2,.14,.1):vec3(.8); float fx=h.x*2.1+sd; if(t==tz){ float f=step(h.y,-.15+.5*h1(floor(fx)+sd))*step(.12,fract(fx)); c=mix(c,vec3(.16,.12,.09)*(.6+h1(floor(fx))),f*.9); float pic=step(abs(h.x-.3),.35)*step(abs(h.y-.55),.25); c=mix(c,vec3(.3,.12,.08)+h1(sd+9.)*.3,pic*step(.5,h1(sd+8.))); }
     vec3 lp=vec3(0.,1.1,-D*.5); float a=1.3/(.45+dot(h-lp,h-lp)); return c*a; }`)
      .replace('#include <emissivemap_fragment>', /* glsl */ `{ vec3 n=normalize(vWN),T=normalize(cross(vec3(0.,1.,0.),n)); vec3 v=normalize(vW-cameraPosition); vec3 rd=vec3(dot(v,T),v.y,dot(v,n)); float sd=(uLevel>.5?vSeed:vWin.x)*97.3; /* a seed must not be interpolated: its rounding error picked another room for every pixel */ vec3 col=mix(vec3(1.,.62,.28),vec3(.72,.95,1.),step(.62,h1(sd+2.))); col=mix(col,vec3(.5,1.,.72),step(.93,h1(sd+2.)));
       vec3 r=room(vU,vWin.zw,rd,sd); float fw=max(fwidth(vU.x),fwidth(vU.y)),nearW=uLevel>.5?1.-smoothstep(.035,.11,fw):1.; if(nearW<1.) r=mix(mix(vec3(.62,.58,.5),vec3(.5,.49,.45),h1(sd+1.))*.55,r,nearW); float cu=h1(sd+4.); float cw=.16+.34*h1(sd+6.); float ed=min(vU.x,1.-vU.x); vec3 cloth=mix(vec3(.75,.62,.45),mix(vec3(.4,.5,.55),vec3(.7,.35,.3),h1(sd+12.)),h1(sd+11.)); float fold=.7+.3*sin(vU.x*60.+sd)*(uLevel>.5?1.-smoothstep(.015,.04,fw):1.); if(cu>.35&&ed<cw) r=cloth*fold*.5; if(cu>.8) r=cloth*(.55+.45*fold)*.55; 
       float tv=step(.9,h1(sd+7.)); col=mix(col,vec3(.35,.55,1.)*(.6+.4*sin(uTime*5.+sd)*sin(uTime*7.3)),tv); totalEmissiveRadiance+=r*col*vWin.y*max(uNight,.16)*1.25; }`).replace('#include <lights_fragment_end>', LIGHT());
  });
}
/** people. aFlag: 1 skin, .5 eyes, .25 hair, .06 the jacket of a one-piece hero body, 0 cloth. Hero bodies keep the skin mask in the alpha of the colour map (.8 cloth, 1 skin) */
export function characterMaterial(src: THREE.MeshStandardMaterial) {
  const m = new THREE.MeshStandardMaterial({ map: src.map, normalMap: src.normalMap, normalScale: new THREE.Vector2(0.8, 0.8), alphaTest: 0.05, side: THREE.DoubleSide, envMapIntensity: 0.55, roughness: 1 }); m.alphaToCoverage = true;
  m.userData.tintTop = { value: new THREE.Color(1, 1, 1) }; m.userData.hurt = { value: 0 }; m.userData.hero = { value: 0 }; /** close-up pictures of the top, the legs and the shoes, and where the top ends */ m.userData.wear = { value: new THREE.Vector4(2, 4, 14, 0.9) }; /** how see-through: someone who stands between the camera and the player */ m.userData.thin = { value: 0 }; /** LEVEL 5, people in the street only: pattern of the top, its size, dice, and 1 when dressed by the wardrobe; then the cloth of the top, its second colour, the trousers and the skin */ m.userData.style = { value: new THREE.Vector4(0, 1, 0, 0) }; for (const k of ['topA', 'topB', 'legC', 'skinC']) m.userData[k] = { value: new THREE.Color(0.5, 0.5, 0.5) };
  return patch(m, 'char', (s) => {
    s.uniforms.uTintT = m.userData.tintTop; s.uniforms.uHurt = m.userData.hurt; s.uniforms.uHero = m.userData.hero; s.uniforms.uThin = m.userData.thin; s.uniforms.uWear = m.userData.wear; s.uniforms.uStyle = m.userData.style; for (const [u, k] of [['uTopA', 'topA'], ['uTopB', 'topB'], ['uLegC', 'legC'], ['uSkinC', 'skinC']]) s.uniforms[u] = m.userData[k];
    s.vertexShader = s.vertexShader.replace('//HK', '//HK\nattribute float aFlag; varying float vFlag; varying vec3 vRest; varying vec3 vRestN; varying float vBend;').replace('#include <skinning_vertex>', `#include <skinning_vertex>
#ifdef USE_SKINNING
{ /* how far the two bones that hold this point are turned against each other: that is where cloth folds */ mat3 a=mat3(boneMatX),b=mat3(boneMatY); float l=max(dot(a[0],a[0]),1e-6),c=(dot(a[0],b[0])+dot(a[1],b[1])+dot(a[2],b[2]))/l; vBend=acos(clamp((c-1.)*.5,-1.,1.))*smoothstep(.06,.42,skinWeight.y); }
#endif`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlag=aFlag; vRest=position; vRestN=normal;').replace(WORLD, WORLD);
    s.fragmentShader = s.fragmentShader.replace('//HK', `#define HK_BODY
varying float vBend; float hkStrand(vec3 n,vec3 v,vec3 l,float shift,float k){ vec3 T=vec3(0.,-1.,0.)+n*n.y; T=normalize(T+vec3(1e-4)); T=normalize(T+n*(shift+(hkStr-.5)*.35)); float th=dot(T,normalize(v+l)); return pow(max(1.-th*th,0.),k*.5); }
varying float vFlag; varying vec3 vRest; varying vec3 vRestN; uniform vec3 uTintT; uniform float uHurt,uHero,uThin; uniform vec4 uWear,uStyle; uniform vec3 uTopA,uTopB,uLegC,uSkinC; uniform sampler2D uMask; ${NOISE3}${LAYER_FN}${DET}`).replace('#define HK_BODY', '#define HK_BODY\nfloat hkWear=0.,hkSoak=0.,hkWeave=0.,hkSheen=0.,hkStr=.5,hkFold=0.;').replace('#include <map_fragment>', `#include <map_fragment>\nfloat isSkin=smoothstep(.6,.9,vFlag); if(uHero>.5) isSkin=smoothstep(.84,.96,diffuseColor.a); if(uHero>.5?abs(vFlag-.06)<.03:(vMapUv.x>.5&&vMapUv.y<.5)) diffuseColor.rgb*=uTintT; if(isSkin>.01){ vec3 raw=diffuseColor.rgb; float sl=dot(diffuseColor.rgb,vec3(.3,.59,.11)); diffuseColor.rgb=mix(vec3(sl),diffuseColor.rgb,.66)*vec3(.94,.9,.88); float bl=texture2D(uMask,vMapUv*7.).r; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.02,.015),uHurt*smoothstep(.55,.75,bl)*.7); diffuseColor.rgb=mix(raw,diffuseColor.rgb,isSkin); }${DRESSED}${WORN}${CREASED}`)
      .replace('#include <alphatest_fragment>', `float hkIg=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); diffuseColor.a=smoothstep(.08,.62,diffuseColor.a);\n#ifdef ALPHA_TO_COVERAGE\n diffuseColor.a=clamp(diffuseColor.a+(hkIg-.5)*.24*step(diffuseColor.a,.98),0.,1.); if(diffuseColor.a<.1) discard;\n#else\n if(diffuseColor.a<hkIg*.9+.05) discard;\n#endif\n if(hkIg<uThin) discard;`)
      .replace('#include <roughnessmap_fragment>', 'vec3 hkNR=texture2D(normalMap,vNormalMapUv).rgb; float isHair=step(.1,vFlag)*step(vFlag,.4); float roughnessFactor=mix(hkNR.b,max(hkNR.b,.62),isHair); roughnessFactor=mix(roughnessFactor,roughnessFactor*.62,uRain*(1.-isSkin)*.6); if(uLevel>1.5){ roughnessFactor=mix(roughnessFactor,.95,hkWear*.7*(1.-uWet)); roughnessFactor=mix(roughnessFactor,.38,hkSoak*.55); roughnessFactor=mix(roughnessFactor,.42,isSkin*.35); roughnessFactor=mix(roughnessFactor,.4,hkSheen*.75); } float hkMat=uLevel>3.5?(1.-isSkin)*(1.-isHair)*(1.-clamp(hkSheen*2.+uRain+hkSoak,0.,1.)):0.; /* dry cloth does not shine in its folds */ roughnessFactor=mix(roughnessFactor,max(roughnessFactor,.8),hkMat); if(uLevel>4.5){ float oil=smoothstep(.35,.75,mN(vRest*38.)); roughnessFactor=mix(roughnessFactor,clamp(hkNR.b*.9+.10-.10*oil,.34,.72),isSkin); }')
      .replace('#include <normal_fragment_maps>', `{ vec2 nn=(hkNR.rg*2.-1.)*normalScale*vec2(1.,-1.); normal=normalize(tbn*vec3(nn,1.)); if(uLevel>2.5) normal=hkReliefC(normal,-vViewPosition,hkWeave*.0005); if(uLevel>4.5&&hkFold!=0.) normal=hkReliefC(normal,-vViewPosition,hkFold); }`)
      .replace('#include <lights_fragment_end>', LIGHT(`float el=dot(mix(E,avg*1.25,.38),vec3(.3,.59,.11)); E=mix(E,mix(vec3(el),mix(E,avg*1.25,.38),.5)*(uLevel>4.5?vec3(1.06,.98,.94):vec3(1.06,.98,.95)),isSkin); if(uLevel>4.5){ reflectedLight.directSpecular*=1.-.85*isHair; if(isHair>.5){ float s=hkStrand(wn,wv,dir,.10,60.)*.8+hkStrand(wn,wv,dir,-.12,16.)*.4; reflectedLight.directSpecular+=Ld*s*(.010+material.diffuseColor*.5); } if(abs(vFlag-.5)<.1) reflectedLight.indirectSpecular*=.22; /* an eye mirrors the lights, not the whole sky */ } float rim=pow(1.-max(dot(wn,wv),0.),4.); reflectedLight.directSpecular+=avg*rim*(.10+.16*uRain)*(1.-.6*hkMat)*(1.-isSkin*.4)*(1.-isHair*.6); hkOcc=mix(.55,1.,clamp(wn.y*.5+.75,0.,1.));`));
  });
}
/** LEVEL 5: clear lacquer over the paint. It mirrors the street, more the flatter you look along it; sheet metal is never quite flat; and light gets lost low down, near the road */
const COAT = (glass = false) => /* glsl */ `if(uLevel>4.5){ vec3 wb=(vec3(mN(vOb*vec3(1.1,1.7,1.5)+1.),mN(vOb*vec3(1.4,1.9,1.2)+7.),mN(vOb*vec3(1.6,1.3,1.8)+13.))-.5)*${glass ? '.02' : 'mix(.035,.085,smoothstep(1.5,2.4,vOb.y))'}; vec3 cn=normalize(wn+wb); float nv=max(dot(cn,wv),0.),F=${glass ? '.07+.93' : '.05+.95'}*pow(1.-nv,5.),ct=1.-smoothstep(.34,.62,material.roughness);
  float gy=smoothstep(.1,1.25,vOb.y); hkOcc=mix(.42,1.,gy)*mix(.55,1.,smoothstep(-.9,.1,wn.y)); reflectedLight.indirectDiffuse*=hkOcc; ${glass ? '' : 'material.diffuseColor*=mix(1.,.70,ct);'}
#ifdef USE_ENVMAP
  vec3 re=getIBLRadiance(geometryViewDir,normalize((viewMatrix*vec4(cn,0.)).xyz),.05); re*=mix(.55,1.25,smoothstep(.1,.9,dot(re,vec3(.33)))); reflectedLight.indirectSpecular+=re*F*ct*${glass ? '1.5' : '1.7'};
#endif
  if(uSunC.g>.001&&ct>.01){ float h=dot(cn,normalize(wv+uSunD)); if(h>.975) reflectedLight.directSpecular+=hkSpec(cn,wv,uSunD,vec3(.05),.13)*uSunC*ct*hkSunlit(vW,normalize(vWN)); } }`;
/** simple materials (props held in hands, vehicles, particles excluded) that still receive the volume light */
export function litMaterial(p: THREE.MeshStandardMaterialParameters, key = 'lit') { return patch(new THREE.MeshStandardMaterial({ envMapIntensity: 0.9, ...p }), key, (s) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', LIGHT(/^c(paint|glass)$|^trim$/.test(key) ? COAT(key == 'cglass') : ''));
  const car = key == 'trim'; if (key == 'model' || car) { s.vertexShader = s.vertexShader.replace('//HK', '//HK\nattribute vec3 aRM; varying vec3 vRM; varying vec3 vOb; varying vec3 vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM=aRM; vOb=position; vOn=normal;'); s.fragmentShader = s.fragmentShader.replace('//HK', `//HK
varying vec3 vRM; varying vec3 vOb; ${NOISE3}${LAYER_FN}${TRI}${DET}varying vec3 vOn;`).replace('#include <roughnessmap_fragment>', `float roughnessFactor=vRM.x;
{ float smudge=mN(vOb*vec3(70.,70.,45.)); if(vRM.y<-.5){ float w=mN(vOb*vec3(60.,60.,7.)), g=mN(vec3(vOb.xy*900.,vOb.z*26.)), r=.5+.5*sin((vOb.y*380.+w*9.)); diffuseColor.rgb*=mix(vec3(.5,.43,.38),vec3(1.35,1.3,1.2),r*.55+g*.45); roughnessFactor+=.14*(1.-r)+.1*smudge; }
  else if(vRM.y>.3){ float s=smoothstep(.72,.95,mN(vec3(vOb.x*260.,vOb.y*1500.,vOb.z*70.)))*smoothstep(.45,.75,smudge); diffuseColor.rgb*=.86+.28*smudge; diffuseColor.rgb+=s*.05; roughnessFactor+=.16*(smudge-.45); float wr=vRM.z*(.16+.84*smoothstep(.42,.8,mN(vOb*vec3(150.,150.,60.)+3.))); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.9+.045,wr*.75); roughnessFactor-=.06*wr; } else roughnessFactor+=.12*(smudge-.5); roughnessFactor=clamp(roughnessFactor,.08,1.); } ${TRIM(car)}`).replace('#include <metalnessmap_fragment>', 'float metalnessFactor=hkMt;').replace('#include <normal_fragment_maps>', 'if(uLevel>1.5) normal=hkRelief(normal,-vViewPosition,hkBp);'); }
  else if (/^c(paint|dark|chrome|glass)$/.test(key)) { s.vertexShader = s.vertexShader.replace('//HK', '//HK\nvarying vec3 vOb; varying vec3 vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOb=position; vOn=normal;'); s.fragmentShader = s.fragmentShader.replace('//HK', `//HK\nvarying vec3 vOb; varying vec3 vOn; ${NOISE3}${LAYER_FN}${TRI}`).replace('#include <roughnessmap_fragment>', `float roughnessFactor=roughness;${PAINTED(key == 'cglass')}`).replace('#include <metalnessmap_fragment>', 'float metalnessFactor=hkMt;').replace('#include <normal_fragment_maps>', 'if(uLevel>1.5) normal=hkRelief(normal,-vViewPosition,hkBp);'); } }); }
export async function loadSurfaceArrays(size: number, onStep: () => void) {
  const n = layers.length, cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d', { willReadFrequently: true });
  const mk = (size: number, n: number) => { const t = new THREE.DataArrayTexture(new Uint8Array(size * size * 4 * n), size, size, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  const A = mk(size, n), N = mk(size, n); const img = async (u) => createImageBitmap(await (await fetch(asset(u))).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  for (let i = 0; i < n; i += 4) { const k = [...Array(Math.min(4, n - i)).keys()].map((q) => q + i); const im = await Promise.all(k.flatMap((q) => [img(`tex/${q}_c.webp`), img(`tex/${q}_n.webp`)])); im.forEach((b, j) => { g.drawImage(b, 0, 0, size, size); ((j & 1 ? N : A).image.data as Uint8Array).set(g.getImageData(0, 0, size, size).data, size * size * 4 * (i + (j >> 1))); b.close(); onStep(); }); }
  { /* close-ups for people, weapons and vehicles: half the size is enough, they are a hand wide */ const m = Object.keys(CLOSE).length, z = Math.min(512, size / 2), D = mk(z, m); await Promise.all([...Array(m).keys()].map(async (i) => { const b = await img(`tex/d${i}.webp`); g.drawImage(b, 0, 0, z, z); (D.image.data as Uint8Array).set(g.getImageData(0, 0, z, z).data, z * z * 4 * i); b.close(); onStep(); })); U.uDet.value = D; }
  heights(A.image.data as Uint8Array, N.image.data as Uint8Array, size);
  layerStats(A.image.data as Uint8Array, size).forEach((v, i) => U.uLum.value[i].set(...v)); U.uAlb.value = A; U.uNrm.value = N;
}
/** LEVEL 3: height and occlusion worked out of each colour picture, kept in the alpha channels that nothing else reads. Height is what stands out from its surroundings; occlusion is how deep a dark spot sits below them */
function heights(a: Uint8Array, nn: Uint8Array, size: number) {
  const q = 4, S = size / q, lo = new Float32Array(S * S), t = new Float32Array(S * S), R = Math.max(1, S >> 5);
  const blur = (s: Float32Array, d: Float32Array, dx: number, dy: number, r: number) => { for (let j = 0; j < S; j++) { let w = 0; const o = j * dy; for (let k = -r; k <= r; k++) w += s[o + ((k + S) % S) * dx]; for (let i = 0; i < S; i++) { d[o + i * dx] = w / (2 * r + 1); w += s[o + ((i + r + 1) % S) * dx] - s[o + ((i - r + S) % S) * dx]; } } };
  for (let l = 0; l < layers.length; l++) { const o = size * size * 4 * l, lum = (i: number) => (a[o + i * 4] * 77 + a[o + i * 4 + 1] * 151 + a[o + i * 4 + 2] * 28) / 65280; lo.fill(0); for (let y = 0; y < size; y += 2) for (let x = 0; x < size; x += 2) lo[((y / q) | 0) * S + ((x / q) | 0)] += lum(y * size + x) / (q * q / 4); blur(lo, t, 1, S, R); blur(t, lo, S, 1, R);
    let v = 0; for (let i = 0; i < size * size; i += 37) { const d = lum(i) - lo[(((i / size) | 0) / q | 0) * S + (((i % size) / q) | 0)]; v += d * d; } const sd = Math.sqrt(v / (size * size / 37)) || 1, k = 0.2 / Math.max(sd, 0.012), flat = FLAT.has(layers[l].name) ? 0.25 : 1;
    for (let y = 0; y < size; y++) { const r = ((y / q) | 0) * S; for (let x = 0; x < size; x++) { const i = y * size + x, d = lum(i) - lo[r + ((x / q) | 0)]; a[o + i * 4 + 3] = Math.max(0, Math.min(255, (0.5 + d * k * flat) * 255)); nn[o + i * 4 + 3] = 255 * (1 - Math.max(0, Math.min(1, (-d - sd * 0.6) * k * 1.1)) * flat); } } }
}
/** pictures whose dark parts are colour, not depth */
const FLAT = new Set(['marble', 'goods', 'penny', 'lino', 'wood', 'plastic']);
let aniso = 8;
/** sharper at a slant from LEVEL 3: 16 samples along the slope. Set on the live textures, so nothing is uploaded twice */
export function anisotropy(r: THREE.WebGLRenderer) { const want = uLevel.value >= 3 ? 16 : 8; if (want == aniso) return; const g = r.getContext() as WebGL2RenderingContext, x = g.getExtension('EXT_texture_filter_anisotropic'); let ok = !!x; if (x) for (const t of [U.uAlb.value, U.uNrm.value, U.uDet.value]) { const h = (r.properties.get(t) as any)?.__webglTexture; if (!h) { ok = false; continue; } r.state.activeTexture(g.TEXTURE0); r.state.bindTexture(g.TEXTURE_2D_ARRAY, h); g.texParameterf(g.TEXTURE_2D_ARRAY, x.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(want, g.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); } if (ok || !x) aniso = want; }
export const loadTex = (u: string, srgb = false, repeat = true) => new Promise<THREE.Texture>((ok, no) => new THREE.TextureLoader().load(asset(u), (t) => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; ok(t); }, undefined, no));
