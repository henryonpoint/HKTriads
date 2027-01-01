import * as THREE from 'three';
import { U } from './Materials';
/** Sunshine for the parts of the city that have a clear sky. The sun keeps one place, so its shadow picture of everything that stands still is drawn once at load and only read afterwards. */
export class Sun {
  private rt: THREE.WebGLRenderTarget; constructor(readonly dir = new THREE.Vector3(-0.5, 0.8, 0.46).normalize(), private size = 4096) {}
  /** draws the shadow picture. `box`: what has to be inside; whatever stands between it and the sun is caught as well */
  bake(gl: THREE.WebGLRenderer, scene: THREE.Scene, box: THREE.Box3, skip: (o: THREE.Object3D) => boolean) {
    const c = new THREE.OrthographicCamera(), L = new THREE.Box3(), v = new THREE.Vector3(); c.position.copy(this.dir).multiplyScalar(200); c.lookAt(0, 0, 0); c.updateMatrixWorld(true); for (let i = 0; i < 8; i++) L.expandByPoint(v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(c.matrixWorldInverse));
    c.left = L.min.x; c.right = L.max.x; c.bottom = L.min.y; c.top = L.max.y; c.near = -250; c.far = -L.min.z + 2; c.updateProjectionMatrix(); c.layers.enableAll();
    const d = new THREE.DepthTexture(this.size, this.size, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; this.rt = new THREE.WebGLRenderTarget(this.size, this.size, { depthTexture: d, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
    const M = (inst: string) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, colorWrite: false, vertexShader: `${inst ? 'attribute mat4 aM;' : ''} void main(){ gl_Position=projectionMatrix*viewMatrix*${inst || 'modelMatrix'}*vec4(position,1.); }`, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }' }), flat = M(''), many = M('aM'), was: [THREE.Mesh, THREE.Material | THREE.Material[], boolean][] = [];
    scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; was.push([m, m.material, m.visible]); const no = skip(m) || (m as any).isSkinnedMesh || (m as any).isInstancedMesh || !(Array.isArray(m.material) ? m.material[0] : m.material).depthWrite; if (no) m.visible = false; else m.material = m.geometry.attributes.aM ? many : flat; });
    const t = gl.getRenderTarget(), sm = scene.matrixWorldAutoUpdate; gl.setRenderTarget(this.rt); gl.clear(); gl.render(scene, c); gl.setRenderTarget(t); scene.matrixWorldAutoUpdate = sm; for (const [m, a, s] of was) { m.material = a; m.visible = s; } flat.dispose(); many.dispose();
    U.uSunMap.value = d; U.uSunM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); U.uSunD.value.copy(this.dir);
  }
  /** `day` 0-1, `clear` 0-1. The lower the day, the redder the sun */
  set(day: number, clear: number) { const k = day * clear, low = 1 - day; U.uSunny.value = clear; U.uSunC.value.set(4.3, 3.95 - 1.3 * low, 3.3 - 2.2 * low).multiplyScalar(k * (1 - 0.35 * low)); U.uSky.value.set(1 - 0.5 * k, 1 - 0.38 * k, 1 - 0.2 * k); }
}
