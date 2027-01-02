import * as THREE from 'three';
import { U } from './Materials';
import { clamp } from '../core/util';
/** LEVEL 5: what happens between the lens and the wall. Air that light falls through, shade where things meet, and the focus of a film lens */
export const LAMPS = 7;
/** lamps whose cone of light can be seen in the air. p: place and how wide; d: where it points and the edge of the cone; c: colour and reach */
export const A = { uLp: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -99, 0, 0.1)) }, uLd: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -1, 0, 0.5)) }, uLc: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, 0, 0, 1)) }, uIn: { value: 0 } };
const WP = `vec3 wp(vec2 uv,float d){ vec4 p=iVP*vec4(uv*2.-1.,d*2.-1.,1.); return p.xyz/p.w; }\n`;
/** The air, and the shade in corners, both at half size and with a 4 x 4 pattern that the last pass takes out again */
export const AIR = /* glsl */ `layout(location=1) out highp vec4 oAO; uniform highp sampler2D tD; uniform highp sampler3D uVolR,uVolG,uVolB; uniform highp sampler2DShadow uSunMap; uniform mat4 uSunM; uniform vec3 uVolMin,uVolInv,cam,uSunD,uSunC; uniform mat4 iVP; uniform float uTime,uDens,uAO,uNight,uSunny,uRain,uIn; uniform vec2 px; uniform int STEPS; uniform float fy; uniform vec4 uLp[${LAMPS}],uLd[${LAMPS}],uLc[${LAMPS}];
${WP}
/* smoke and steam are never spread evenly: three slow waves that drift with the wind */
float haze(vec3 p){ vec3 q=p*vec3(.31,.47,.31)+vec3(uTime*.055,-uTime*.021,uTime*.034); float a=sin(q.x*2.1+1.7*sin(q.z*1.3+q.y))*sin(q.z*1.9+1.4*sin(q.y*1.7-q.x*.8)); float b=sin(q.x*4.7-q.y*3.1+2.*a)*sin(q.z*5.3+q.y*4.1); return 1.+.42*a+.22*b; }
float hg(float c,float g){ float k=1.+g*g-2.*g*c; return (1.-g*g)/(k*sqrt(k)); }
void main(){ float d=texture2D(tD,vUv).r; vec3 P=wp(vUv,d),r=P-cam; float L=length(r); vec3 rd=r/L; ivec2 ip=ivec2(gl_FragCoord.xy)&3; float dith=(float((ip.x*7+ip.y*11+ip.x*ip.y*5)%16)+.5)/16.;
 float thin=mix(1.,mix(.75,.36,uSunny),1.-uNight),D=uDens*thin,M=min(L,62.),n=float(STEPS),T=1.,prev=0.,sun=step(.001,uSunC.g); vec3 acc=vec3(0.); vec3 sc=uSunC*(hg(dot(rd,uSunD),.72)*.62+.05)*.8;
 for(int i=0;i<STEPS;i++){ float a=(float(i)+dith)/n,t=M*a*a,ds=t-prev; prev=t; vec3 p=cam+rd*t,q=(p-uVolMin)*uVolInv; vec4 R=texture(uVolR,q),G=texture(uVolG,q),B=texture(uVolB,q);
  /* drops and dust throw light forward: looking towards a lamp the air is brighter than looking away from it */ vec3 c=min(max(vec3(R.x,G.x,B.x)+.45*vec3(dot(R.yzw,rd),dot(G.yzw,rd),dot(B.yzw,rd)),vec3(R.x,G.x,B.x)*.35),vec3(2.))*.58;
  float hz=haze(p); if(sun>.5){ vec3 k=(uSunM*vec4(p,1.)).xyz; float s=any(lessThan(k,vec3(0.)))||any(greaterThan(k,vec3(1.)))?1.:texture(uSunMap,vec3(k.xy,k.z-.0004)); c+=sc*s*(uIn>.5?2.6:1.); }
  float h=D*hz*(.55+.9*exp(-max(p.y,0.)*.16)); float e=exp(-h*ds); acc+=T*(1.-e)*c; T*=e; }
 /* cones under lamps and in front of cars: four looks each, closer together where the ray passes nearest to the lamp */
 for(int i=0;i<${LAMPS};i++){ vec4 lc=uLc[i]; if(lc.r+lc.g+lc.b<.001) continue; vec3 q=uLp[i].xyz-cam; float b=dot(rd,q),s=sqrt(max(dot(q,q)-b*b,.0)+uLp[i].w*uLp[i].w); if(s>lc.w) continue; float w=sqrt(max(lc.w*lc.w-s*s,0.)),t0=max(b-w,0.),t1=min(b+w,L); if(t1<=t0) continue; float a0=atan((t0-b)/s),a1=atan((t1-b)/s); float g=0.;
  for(int j=0;j<4;j++){ float a=mix(a0,a1,(float(j)+dith)*.25),t=b+s*tan(a); vec3 v=cam+rd*t-uLp[i].xyz; float l=length(v)+1e-3,f=1.-l*l/(lc.w*lc.w); g+=smoothstep(uLd[i].w,mix(uLd[i].w,1.,.55),dot(v/l,uLd[i].xyz))*f*f*haze(v+uLp[i].xyz); }
  acc+=lc.rgb*g*.25*(a1-a0)/s*(D+.001)*(.14+.22*uRain)*(hg(clamp(b/max(length(q),.1),-1.,1.),.35)*.6+.4); }
 float fT=exp(-max(L-25.,0.)*D*.55); vec3 far_=mix(vec3(.10,.085,.085),vec3(.06,.075,.11),clamp(rd.y*3.,0.,1.))*mix(1.,4.,step(.999,uNight)); { vec3 a=mix(vec3(.80,.90,1.04),vec3(.50,.78,1.22)+vec3(.9,.62,.3)*pow(max(dot(rd,uSunD),0.),6.),uSunny); far_=mix(a,far_,uNight); } if(d<.99999){ acc+=T*(1.-fT)*far_; T*=fT; }
 /* Shade: how much of the sky over this spot is hidden, found by looking for the horizon left and right along two lines */
 float ao=1.; if(uAO>.5&&d<.99999&&L<60.){ vec2 cu=(floor(vUv/px+.01)+.5)*px; P=wp(cu,texture2D(tD,cu).r); vec3 dx=wp(cu+vec2(px.x,0.),texture2D(tD,cu+vec2(px.x,0.)).r)-P,dx2=P-wp(cu-vec2(px.x,0.),texture2D(tD,cu-vec2(px.x,0.)).r),dy=wp(cu+vec2(0.,px.y),texture2D(tD,cu+vec2(0.,px.y)).r)-P,dy2=P-wp(cu-vec2(0.,px.y),texture2D(tD,cu-vec2(0.,px.y)).r); vec3 N=normalize(cross(dot(dx,dx)<dot(dx2,dx2)?dx:dx2,dot(dy,dy)<dot(dy2,dy2)?dy:dy2)),V=normalize(cam-P); if(dot(N,V)<0.) N=-N; P+=N*(.004*L+.006);
  const float R=1.9; float pr=clamp(R*fy/max(L,.6)*.5,0.,.30),sum=0.,all=0.,asp=px.x/px.y; 
  if(pr>px.y*3.) for(int s=0;s<2;s++){ float an=(float(s)+dith)*1.5708; vec2 o=vec2(cos(an),sin(an)); vec3 S=normalize(wp(cu+vec2(o.x*asp,o.y)*px.y*8.,texture2D(tD,cu).r)-P); S=normalize(S-V*dot(S,V)); vec3 ax=cross(S,V),pn=N-ax*dot(N,ax); float pl=length(pn)+1e-4,cn=clamp(dot(pn,V)/pl,-1.,1.),nn=sign(dot(pn,S))*acos(cn);
   vec2 H=vec2(-1.);
   for(int side=0;side<2;side++){ float sg=side==0?-1.:1.,hh=-1.; for(int j=0;j<5;j++){ float k=(float(j)+.35+fract(dith*7.+float(s)*.5)*.65)/5.; k*=k; vec2 u=cu+vec2(o.x*asp,o.y)*sg*max(pr*k,px.y*(float(j)+1.5)); u=(floor(u/px)+.5)*px; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) break; vec3 w=wp(u,texture2D(tD,u).r)-P; float l=length(w); float c=mix(-1.,dot(w/l,V),clamp(1.6-1.6*l/R,0.,1.)); hh=c>hh?c:mix(hh,c,.12); } if(side==0) H.x=hh; else H.y=hh; }
   float a=-acos(clamp(H.x,-1.,1.)),b=acos(clamp(H.y,-1.,1.)); a=nn+max(a-nn,-1.5708); b=nn+min(b-nn,1.5708); all+=pl*(cn+nn*sin(nn)); sum+=pl*.25*((-cos(2.*a-nn)+cn+2.*a*sin(nn))+(-cos(2.*b-nn)+cn+2.*b*sin(nn))); }
  /* measured against the open sky as the same two lines would see it: a bare floor comes out as exactly 1 */ ao=all>0.?clamp(sum/all*1.04,0.,1.):1.; ao=mix(ao,ao*ao,.85); ao=mix(ao,1.,smoothstep(35.,60.,L)); }
 gl_FragColor=vec4(acc,T); oAO=vec4(ao); }`;
export const airUniforms = () => ({ tD: { value: null }, uVolR: U.uVolR, uVolG: U.uVolG, uVolB: U.uVolB, uSunMap: U.uSunMap, uSunM: U.uSunM, uSunC: U.uSunC, uVolMin: U.uVolMin, uVolInv: U.uVolInv, cam: { value: new THREE.Vector3() }, iVP: { value: new THREE.Matrix4() }, uTime: U.uTime, uNight: U.uNight, uSunny: U.uSunny, uRain: U.uRain, uSunD: U.uSunD, uDens: { value: 0.02 }, uAO: { value: 1 }, px: { value: new THREE.Vector2() }, STEPS: { value: 12 }, fy: { value: 1 }, ...A });
/** depth of field 1: a half-size picture, with the size of the blur of each spot in alpha. Negative: nearer than the focus. uF: 1 / focus, blur behind, blur in front, widest */
export const COC = /* glsl */ `uniform sampler2D t; uniform highp sampler2D tD; uniform vec2 px; uniform vec4 uF; uniform float near,far; float lz(float d){ return near*far/(far-d*(far-near)); }
void main(){ vec3 a=vec3(0.); float w=0.,zn=1e9; for(int i=0;i<4;i++){ vec2 u=vUv+(vec2(i&1,i>>1)-.5)*px; vec3 c=texture2D(t,u).rgb; float k=1./(1.+max(c.r,max(c.g,c.b))*.15); a+=c*k; w+=k; zn=min(zn,lz(texture2D(tD,u).r)); } float q=uF.x-1./zn,c=q>0.?clamp(q*uF.y-.06,0.,1.):-clamp(-q*uF.z-.06,0.,1.); gl_FragColor=vec4(min(a/w,vec3(40.)),c); }`;
/** depth of field 2: 36 looks in a spiral. Lamps out of focus become ovals, as through an anamorphic lens; what is near spreads over what is sharp, never the other way round */
export const BOKEH = /* glsl */ `uniform sampler2D t; uniform vec4 uF; uniform vec2 px; 
void main(){ vec4 m=texture2D(t,vUv); vec3 a=m.rgb; float w=1.,nb=max(-m.a,0.),R=uF.w; float asp=px.x/px.y; vec2 ip=mod(floor(gl_FragCoord.xy),2.); float j=(ip.x*.5+ip.y*.25)*.17;
 for(int i=0;i<36;i++){ float k=sqrt((float(i)+.5)/36.),an=float(i)*2.39996+j; vec2 u=vUv+vec2(cos(an)*asp*.72,sin(an)*1.12)*k*R; vec4 s=texture2D(t,u); float c=abs(s.a); if(s.a>m.a) c=min(c,abs(m.a)*1.6+max(0.,-m.a)); float in_=smoothstep(k-.16,k+.06,c); float l=max(s.r,max(s.g,s.b)); float e=in_*(1.+min(l*.6,6.)*c)*(1.+.35*smoothstep(.7,1.,k)*c); a+=s.rgb*e; w+=e; if(s.a<0.) nb=max(nb,-s.a*in_*.9); } gl_FragColor=vec4(a/w,smoothstep(.04,.30,max(abs(m.a),nb))); }`;
/** depth of field 3: closes the small gaps between the looks */
export const SOFT = /* glsl */ `uniform sampler2D t; uniform vec2 px; void main(){ vec4 a=texture2D(t,vUv)*.28; for(int i=0;i<4;i++) a+=texture2D(t,vUv+(vec2(i&1,i>>1)*2.-1.)*px)*.12; for(int i=0;i<4;i++){ float s=i<2?1.5:-1.5; a+=texture2D(t,vUv+(i%2==0?vec2(s,0.):vec2(0.,s))*px)*.06; } gl_FragColor=a; }`;
/** what the lens is asked for: sharp at `at` metres; 0 blurs nothing. Racks from one distance to the next like a focus puller */
export class Lens {
  want = { at: 0, behind: 0, front: 0 }; private q = 0.3; behind = 0; front = 0;
  tick(dt: number, cut: boolean) { const w = this.want, k = cut ? 1 : 1 - Math.exp(-dt * 5.5); if (w.at > 0) this.q += (1 / Math.max(w.at, 0.3) - this.q) * (this.behind + this.front < 0.02 ? 1 : k); const j = cut ? 1 : 1 - Math.exp(-dt * 7); this.behind += ((w.at > 0 ? w.behind : 0) - this.behind) * j; this.front += ((w.at > 0 ? w.front : 0) - this.front) * j; if (this.behind < 0.004) this.behind = 0; if (this.front < 0.004) this.front = 0; }
  get on() { return this.behind + this.front > 0.01; }
  set(v: THREE.Vector4, wide: number) { v.set(this.q, this.behind, this.front, wide); }
}
/** picks the lamps near the camera that can be seen from it, and fades them in and out */
export class Cones {
  private s: { k: any; f: number }[] = Array.from({ length: LAMPS }, () => ({ k: null, f: 0 })); private t = 0; private best: any[] = []; private o = new THREE.Vector3();
  constructor(private lights: { p: number[]; c: number[]; r: number; dir?: number[]; both?: boolean }[], private clear: (a: THREE.Vector3, b: THREE.Vector3) => boolean) { this.lights = lights.filter((l) => l.dir && !l.both && Math.max(...l.c) > 1.5 && (l.dir[1] < -0.7 || Math.max(...l.c) > 6)); }
  /** `cars`: headlamps, as [x, y, z, dx, dy, dz, strength] */
  tick(cam: THREE.Vector3, dt: number, night: number, cars: number[][], cut: boolean) {
    if ((this.t -= dt) < 0 || cut) { this.t = 0.35; const c: { l: any; w: number }[] = []; for (const l of this.lights) { const d2 = (l.p[0] - cam.x) ** 2 + (l.p[1] - cam.y) ** 2 + (l.p[2] - cam.z) ** 2; if (d2 > 1200) continue; c.push({ l, w: Math.max(...l.c) / (d2 + 12) }); } c.sort((a, b) => b.w - a.w); this.best = []; const room = LAMPS - 2; for (let i = 0; i < c.length && i < 18 && this.best.length < room; i++) { const l = c[i].l; this.o.set(l.p[0] + l.dir[0] * 0.45, l.p[1] + l.dir[1] * 0.45, l.p[2] + l.dir[2] * 0.45); if (this.clear(cam, this.o)) this.best.push(l); } }
    for (let i = 0; i < LAMPS - 2; i++) { const s = this.s[i]; const keep = s.k && this.best.includes(s.k); if (!keep && (s.f <= 0 || cut)) { s.k = this.best.find((l) => !this.s.some((q) => q.k == l)) ?? null; s.f = cut && s.k ? 1 : 0; } s.f = clamp(s.f + (s.k && this.best.includes(s.k) ? dt : -dt) / 0.5); const C = A.uLc.value[i]; if (!s.k || s.f <= 0) { C.set(0, 0, 0, 1); continue; } const l = s.k, g = s.f * s.f * (3 - 2 * s.f) * (0.12 + 0.88 * night), R = Math.min(l.r, 11); A.uLp.value[i].set(l.p[0], l.p[1], l.p[2], 0.5); A.uLd.value[i].set(l.dir[0], l.dir[1], l.dir[2], 0.42); C.set(l.c[0] * g, l.c[1] * g, l.c[2] * g, R); }
    for (let i = 0; i < 2; i++) { const q = cars[i], n = LAMPS - 2 + i, C = A.uLc.value[n]; if (!q) { C.set(0, 0, 0, 1); continue; } A.uLp.value[n].set(q[0], q[1], q[2], 0.16); A.uLd.value[n].set(q[3], q[4], q[5], 0.86); C.set(q[6], q[6] * 0.86, q[6] * 0.66, 15); }
  }
}
