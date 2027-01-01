import * as THREE from 'three';
import { Renderer, PRESETS } from './rendering/Renderer';
import { World } from './environment/World';
import { Rain } from './rendering/Rain';
import { U } from './rendering/Materials';
(async () => {
  const q = new URLSearchParams(location.search), cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%'; document.body.append(cv); document.body.style.cssText = 'margin:0;background:#000';
  const r = new Renderer(cv, PRESETS[q.get('q') ?? 'high']), w = new World(), t0 = performance.now(); await w.load(r.q.tex, () => 0); const t1 = performance.now(); const rain = new Rain(w.scene, w.b.occ, w.tex['fx_rain-splash']); w.captureEnv(r.gl); console.log('load', Math.round(t1 - t0), 'quads', w.b.quads, 'lights', w.b.lights.length, 'cols', w.b.cols.length);
  const cam = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.1, 320); w.scene.add(cam);
  (window as any).shot = (x, y, z, tx, ty, tz, rn = 0.6, fov = 52) => { cam.fov = fov; cam.updateProjectionMatrix(); cam.position.set(x, y, z); cam.lookAt(tx, ty, tz); cam.updateMatrixWorld(); U.uRain.value = rn; U.uTime.value += 3.3; rain.update(cam.position); w.sky.position.copy(cam.position); w.scene.updateMatrixWorld(); r.render(w.scene, cam, 10, w.vol.at(cam.position), 0.0045 + rn * 0.0035); const i = r.gl.info.render; return [i.calls, i.triangles, r.exposure.toFixed(2)]; }; (window as any).ready = 1;
})();
