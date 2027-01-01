import { StreetDetail } from './StreetDetail';
import * as THREE from 'three';
import { Builder } from './Builder';
import { buildDistrict, District } from './District';
import { LightVolume } from '../rendering/LightVolume';
import { U, surfaceMaterial, signMaterial, windowMaterial, loadSurfaceArrays, loadTex } from '../rendering/Materials';
import { lin } from '../core/util';
export class World {
  scene = new THREE.Scene(); b = new Builder(); detail: StreetDetail; vol = new LightVolume(); d: District; sky: THREE.Mesh; skyU: any; lampLight: THREE.Light[] = []; tex: Record<string, THREE.Texture> = {};
  async load(tex: number, step: (label: string, f: number) => void) {
    let k = 0; const [, atlas, mask, puddle] = await Promise.all([loadSurfaceArrays(tex, () => step('Laying the streets', 0.02 + (k++ / 64) * 0.3)), loadTex('signs/atlas.webp', true, false), loadTex('tex/mask.webp'), loadTex('tex/puddle.webp')]); U.uMask.value = mask; U.uPuddle.value = puddle; for (const n of ['fx_puff', 'fx_rain-splash', 'fx_spark', 'fx_soft-dot', 'decal_crack', 'decal_stain', 'decal_manhole', 'decal_leak']) this.tex[n] = await loadTex(`tex/${n}.webp`, true, false);
    step('Raising Cheung Lok Street', 0.34); await new Promise((r) => setTimeout(r)); this.d = buildDistrict(this.b);
    const sign = signMaterial(atlas); sign.vertexColors = true; (this as any).signMat = sign; (this as any).atlas = atlas; const mats = { surf: surfaceMaterial(), small: surfaceMaterial(), ground: surfaceMaterial(true), sign, win: windowMaterial() }; this.b.build(mats, this.scene); this.detail = new StreetDetail(); this.scene.add(this.detail.root); await this.detail.build(this.b.props, (f) => step('Dressing the stalls', 0.35 + f * 0.05));
    await this.vol.bake(this.b.lights, this.b.occ, [0.2, 0.245, 0.36], (f) => step('Lighting the signs', 0.4 + f * 0.25)); [U.uVolR.value, U.uVolG.value, U.uVolB.value] = this.vol.tex; U.uVolMin.value.copy(this.vol.min); U.uVolInv.value.set(1 / this.vol.size.x, 1 / this.vol.size.y, 1 / this.vol.size.z);
    this.makeSky(); this.skyline();
  }
  /** shows both versions of every prop, for the loading screen to upload; returns the way back */
  warm() { const d = this.detail, vis = d.root.visible; d.root.visible = d.warming = true; this.b.show(false); return () => { d.root.visible = vis; d.warming = false; this.b.show(vis); }; }
  private makeSky() {
    this.skyU = { uTime: U.uTime, uNight: U.uNight, uRain: U.uRain, uCloud: { value: 0.8 } };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(260, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: this.skyU, vertexShader: `varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p.xyww; }`, fragmentShader: /* glsl */ `varying vec3 d; uniform float uTime,uNight,uRain,uCloud; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.1; a*=.5; } return s; }
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 top=mix(vec3(.10,.15,.28),vec3(.014,.022,.055),uNight),mid=mix(vec3(.30,.34,.45),vec3(.045,.058,.11),uNight),hor=mix(vec3(.75,.48,.34),vec3(.24,.125,.095),uNight); float west=smoothstep(.1,1.,-v.x*.9+.2); vec3 c=mix(hor*(.55+.75*west),mid,smoothstep(0.,.28,y)); c=mix(c,top,smoothstep(.2,.8,y));
       vec2 q=v.xz/(y+.16)*1.1+vec2(uTime*.006,uTime*.002); float f=fbm(q),g=fbm(q*2.3+f*1.4); float cl=smoothstep(.42,.78,f*.65+g*.4)*uCloud; vec3 cc=mix(vec3(.045,.046,.066),vec3(.20,.115,.085),pow(1.-y,3.))*mix(5.,1.,uNight); cc+=vec3(.10,.05,.03)*smoothstep(.35,.0,y)*(.5+g); c=mix(c,cc*(.6+.9*g),cl*.88); gl_FragColor=vec4(c,1.); }` })); this.sky.renderOrder = -10; this.sky.frustumCulled = false; this.sky.matrixAutoUpdate = true; this.scene.add(this.sky);
  }
  /** distant city: instanced towers with procedurally lit windows */
  private skyline() {
    const r = this.b.rng, n = 190, g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: { uNight: U.uNight }, vertexShader: `varying vec3 p,nn; varying float s; varying float dd; void main(){ vec4 w=instanceMatrix*vec4(position,1.); p=w.xyz; nn=normal; s=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071); vec4 v=viewMatrix*w; dd=length(v.xyz); gl_Position=projectionMatrix*v; }`, fragmentShader: `varying vec3 p,nn; varying float s,dd; uniform float uNight; float h(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23))+s*40.)*43758.5);} void main(){ vec2 q=vec2(abs(nn.x)>.5?p.z:p.x,p.y); vec2 i=floor(q/vec2(2.6,3.)),f=fract(q/vec2(2.6,3.)); float w=step(.22,f.x)*step(f.x,.78)*step(.28,f.y)*step(f.y,.8)*step(abs(nn.y),.5); float l=step(.60,h(i)); vec3 c=mix(vec3(1.,.66,.34),vec3(.75,.9,1.),step(.6,h(i+3.))); vec3 b=mix(vec3(.12,.12,.15),vec3(.018,.021,.034),uNight); b+=c*w*l*(.25+h(i+9.))*.75*uNight; float fg=1.-exp(-dd*.0062); b=mix(b,mix(vec3(.5,.42,.4),vec3(.085,.062,.066),uNight),fg); gl_FragColor=vec4(b,1.); }` }), n); const M = new THREE.Matrix4(); let i = 0; while (i < n) { const a = r.f(0, 6.283), R = r.f(95, 235), x = 14 + Math.cos(a) * R, z = Math.sin(a) * R; if (x > -46 && x < 74 && Math.abs(z) < 108) continue; const w = r.f(12, 24), d = r.f(12, 24), h = r.f(35, 75) + (r.chance(0.12) ? r.f(30, 90) : 0) * (R / 200); M.makeScale(w, h, d).setPosition(x, 0, z); m.setMatrixAt(i++, M); } m.frustumCulled = false; this.scene.add(m);
    // infill behind the playable blocks
    const m2 = new THREE.InstancedMesh(g, m.material as any, 26); i = 0; for (let z = -75; z < 78; z += 12) for (const x of [-34, 65]) { M.makeScale(18, r.f(30, 62), 11.6).setPosition(x, 0, z + 6); m2.setMatrixAt(i++, M); } m2.count = i; m2.frustumCulled = false; this.scene.add(m2);
  }
  /** local reflections: photograph the finished street once into a prefiltered environment map */
  captureEnv(gl: THREE.WebGLRenderer) { /* always the same picture, whatever LEVEL the game starts in */ const vis = this.detail.root.visible; this.detail.root.visible = false; this.b.show(false); const p = new THREE.PMREMGenerator(gl), rt = p.fromScene(this.scene, 0, 0.3, 300, { size: 256, position: new THREE.Vector3(0, 3, 12) } as any); this.scene.environment = rt.texture; this.scene.environmentIntensity = 1; p.dispose(); this.detail.root.visible = vis; this.b.show(vis); }
}
