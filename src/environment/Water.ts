import * as THREE from 'three';
import { U } from '../rendering/Materials';
/** Harbour water: three sizes of wave, the mirror image of the city pulled into long streaks by them, green depth below. Uses the street's mirror picture, corrected for how far the water lies below it. */
export function waterMaterial(calm = 0) {
  return new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uNight: U.uNight, uSunny: U.uSunny, uSunD: U.uSunD, uSunC: U.uSunC, uRain: U.uRain, uRefl: U.uRefl, uReflM: U.uReflM, uReflOn: U.uReflOn, uNoise: U.uPuddle, calm: { value: calm } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `varying vec3 vW; uniform float uTime,uNight,uRain,uReflOn,calm,uSunny; uniform vec3 uSunD,uSunC; uniform sampler2D uRefl,uNoise; uniform mat4 uReflM;
      float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
      vec2 gr(vec2 p){ float e=.12,a=vn(p); return vec2(vn(p+vec2(e,0.))-a,vn(p+vec2(0.,e))-a)/e; }
      void main(){ vec3 v=vW-cameraPosition; float L=length(v); v/=L; float far=clamp(L/90.,0.,1.);
       vec2 p=vW.xz; vec2 n=gr(p*.34+vec2(uTime*.22,uTime*.31))*.34*(1.-.45*far)+gr(mat2(.8,-.6,.6,.8)*p*1.1+vec2(-uTime*.55,uTime*.4))*.22*(1.-.8*far)+gr(p*3.7+vec2(uTime*.9,-uTime*1.1))*.13*(1.-smoothstep(8.,34.,L)); n*=mix(1.,.28,calm);
       if(uRain>.01&&L<30.){ for(int k=0;k<2;k++){ vec2 c=p*(k==0?1.9:3.1)+float(k)*7.3,id=floor(c),f=fract(c)-.5; float h=h1(id),t=fract(uTime*(.9+h*.5)+h); float r=length(f); n+=f/max(r,.02)*sin((r-t*.45)*42.)*smoothstep(.09,.0,abs(r-t*.45))*(1.-t)*.35*uRain; } }
       vec3 N=normalize(vec3(-n.x,1.,-n.y)); float nv=max(dot(N,-v),.0); float F=.02+.98*pow(1.-nv,5.); F=mix(F,F*.72,far); // distant waves hide their mirror side
       vec3 body=mix(mix(vec3(.10,.20,.19),vec3(.045,.26,.27),uSunny),vec3(.004,.011,.014),uNight); float crest=smoothstep(.25,.75,vn(p*.34+vec2(uTime*.22,uTime*.31))); body*=.75+.5*crest;
       vec3 sky; vec3 R=reflect(v,N); R.y=abs(R.y); { float y=R.y; sky=mix(mix(mix(vec3(1.35,1.36,1.38),vec3(1.0,1.1,1.25),smoothstep(0.,.5,y)),mix(vec3(1.5,1.75,2.0),vec3(.38,.72,1.5),smoothstep(0.,.45,y)),uSunny),mix(vec3(.20,.11,.085),vec3(.016,.024,.055),smoothstep(0.,.35,y)),uNight); }
       vec3 s=sky; if(uReflOn>.5){ float k=cameraPosition.y/max(cameraPosition.y-vW.y,.01); vec3 P0=cameraPosition+(vW-cameraPosition)*k; vec4 q=uReflM*vec4(P0.x,0.,P0.z,1.); vec2 uv=q.xy/q.w; vec2 off=N.xz*vec2(.16,.30); float sp=mix(.018,.055,far)*mix(1.,.2,calm),j=h1(gl_FragCoord.xy)-.5; vec3 a=vec3(0.); float w=0.; for(int i=-3;i<=3;i++){ float t=(float(i)+j)/3.; float g=exp(-t*t*1.3); vec2 c=uv+off+vec2(t*.0035,t*sp); a+=min(textureLod(uRefl,clamp(c,.002,.998),1.6+far*1.2).rgb,vec3(7.))*g; w+=g; } s=a/w; float edge=smoothstep(0.,.05,min(min(uv.x+off.x,1.-uv.x-off.x),min(uv.y+off.y,1.-uv.y-off.y))); s=mix(sky,s,edge); }
       vec3 c=mix(body,s,clamp(F*1.15,0.,1.)); if(uSunC.g>.001){ vec3 H=normalize(uSunD-v); c+=uSunC*pow(max(dot(N,H),0.),mix(260.,70.,far))*mix(5.,1.6,far); } gl_FragColor=vec4(c,1.); }` });
}
