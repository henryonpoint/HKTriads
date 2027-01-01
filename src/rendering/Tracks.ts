import * as THREE from 'three';
import { U } from './Materials';
import { at } from './Level';
/**
 * Footprints and tyre marks (LEVEL 2): each one is a small quad drawn into a height picture of the 32 m round the camera.
 * The ground shader reads it to press silt, dust and water aside. The marks are kept in a ring and redrawn when one is added
 * or the picture has moved, so nothing has to be scrolled or faded.
 */
const N = 900, SIZE = 1024, HALF = 16;
export class Tracks {
  private rt: THREE.WebGLRenderTarget; private scene = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1); private a = new Float32Array(N * 4); private b = new Float32Array(N * 4); private ia: THREE.InstancedBufferAttribute; private ib: THREE.InstancedBufferAttribute; private n = 0; private dirty = false; private wait = 0; private u = { uC: { value: new THREE.Vector2(1e9, 1e9) }, uT: { value: 0 } };
  constructor() {
    this.b.fill(-1e4); const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('a', (this.ia = new THREE.InstancedBufferAttribute(this.a, 4))); g.setAttribute('b', (this.ib = new THREE.InstancedBufferAttribute(this.b, 4))); g.instanceCount = N;
    const m = new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 a,b; uniform vec2 uC; uniform float uT; varying vec2 q; varying float k,w; void main(){ q=position.xy; w=b.x; float age=uT-b.y; k=age<0.?0.:b.z*(1.-smoothstep(b.w*.5,b.w,age)); vec2 s=b.x>.5?vec2(.13,.56):vec2(.075,.165); float c=cos(a.z),n=sin(a.z); vec2 p=position.xy*s*a.w; p=vec2(p.x*c+p.y*n,-p.x*n+p.y*c)+a.xy; gl_Position=vec4((p-uC)/${HALF}.,0.,1.); if(k<=0.) gl_Position=vec4(9.); }`,
      fragmentShader: `varying vec2 q; varying float k,w; void main(){ float d; if(w>.5){ float t=abs(fract(q.y*9.+abs(q.x)*1.6)-.5)*2.; d=(1.-smoothstep(.72,.98,abs(q.x)))*(.72+.28*t); } else { /* sole, waist, heel */ float hw=q.y>-.1?.82-.5*pow(max(q.y-.25,0.)/.75,2.2)*1.2:.55+.12*smoothstep(-.2,-.6,q.y); float e=abs(q.x+.1*q.y)-hw; d=(1.-smoothstep(-.12,.08,e))*(1.-smoothstep(.84,1.,abs(q.y)))*mix(.55,1.,smoothstep(.02,.2,abs(q.y+.22))); } float r=length(q); gl_FragColor=vec4(d*k,smoothstep(.55,.85,r)*(1.-smoothstep(.85,1.,r))*k*(1.-w)*(1.-d),0.,1.); }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; this.scene.add(o);
  }
  private add(x: number, z: number, yaw: number, s: number, kind: number, k: number, life: number) { const i = (this.n++ % N) * 4; this.a.set([x, z, yaw, s], i); this.b.set([kind, U.uTime.value, k, life], i); this.dirty = true; }
  /** one shoe coming down; side -1 or 1 */
  foot(p: THREE.Vector3, yaw: number, side: number, s = 1) { if (at(2)) this.add(p.x + Math.cos(yaw) * side * 0.085, p.z - Math.sin(yaw) * side * 0.085, yaw + side * 0.1, s, 0, 1, 70); }
  /** one metre of tyre */
  tyre(x: number, z: number, yaw: number, w = 1) { if (at(2)) this.add(x, z, yaw, w, 1, 0.85, 45); }
  clear() { this.b.fill(-1e4); this.dirty = true; }
  draw(gl: THREE.WebGLRenderer, c: THREE.Vector3) {
    const W = U.uTrackW.value; if (!at(2)) { W.w = 0; return; } const px = (2 * HALF) / SIZE, far = Math.max(Math.abs(c.x - W.x), Math.abs(c.z - W.y)) > 3; if (!far && W.w && (!this.dirty || --this.wait > 0)) return; this.wait = 3; this.dirty = false;
    this.rt ??= new THREE.WebGLRenderTarget(SIZE, SIZE, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8 }); if (far || !W.w) W.set(Math.round(c.x / px) * px, Math.round(c.z / px) * px, HALF, 1); this.u.uC.value.set(W.x, W.y); this.u.uT.value = U.uTime.value; this.ia.needsUpdate = this.ib.needsUpdate = true; U.uTrack.value = this.rt.texture;
    const old = gl.getRenderTarget(), cl = gl.getClearColor(new THREE.Color()).clone(), ca = gl.getClearAlpha(); gl.setRenderTarget(this.rt); gl.setClearColor(0, 1); gl.clear(); gl.render(this.scene, this.cam); gl.setRenderTarget(old); gl.setClearColor(cl, ca);
  }
}
