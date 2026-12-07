import * as THREE from 'three';
import { makeGlass } from '../lib/glass.js';
import { makeRenderer, studioEnv, keyLight, contactShadow, sweep, giftBox, berrySprig, firSprig, placeGobo, renderDOF } from '../lib/stage.js';
import { grain, vignette } from '../lib/fx.js';
export default async function ({ W, H, gl, fx }) {
  const r = makeRenderer(gl, W, H);
  const scene = new THREE.Scene();
  scene.environment = studioEnv(r, { wall: '#ddd0c4' });
  scene.add(sweep('#f1e9e0', { depth: 160 }));
  const key = keyLight(scene, { pos: [-58, 50, 36], target: [-2, 4, -2], intensity: 3.4, color: '#fff1e2', size: 60, radius: 7 });
  key.shadow.mapSize.set(2048, 2048);
  placeGobo(scene, key, { w: 66, h: 64, bars: 1, rows: 1, thick: 2.4, t: 0.35 });
  scene.add(new THREE.HemisphereLight('#fff7f0', '#cbb6a4', 0.75));
  const b1 = giftBox({ w: 13, h: 11, d: 11, paper: '#5b1a26', ribbon: '#e6dcd2' }); b1.position.set(-12, 0, -9); b1.rotation.y = 0.35; scene.add(b1);
  const b2 = giftBox({ w: 9, h: 6.5, d: 9, paper: '#e3d6c8', ribbon: '#5b1a26' }); b2.position.set(12.5, 0, -4); b2.rotation.y = -0.5; scene.add(b2);
  const b3 = giftBox({ w: 6, h: 4.2, d: 6, paper: '#27211a', ribbon: '#c9a96a', bow: true, ribbonW: 0.6 }); b3.position.set(-5.5, 0, 6.5); b3.rotation.y = -0.4; scene.add(b3);
  const g = makeGlass({ color: 'gruen' }); g.position.set(2, 0, 0); g.rotation.y = -0.3; scene.add(g);
  const cup = makeGlass({ color: 'mokka', stem: false, lid: true }); cup.position.set(9, 0, 7); cup.rotation.y = 0.6; scene.add(cup);
  [[2, 0, 0, 5.2], [9, 0, 7, 4.6], [-12, 0, -9, 9], [12.5, 0, -4, 7], [-5.5, 0, 6.5, 4.6]].forEach(([x, y, z, rr]) => { const c = contactShadow(rr, 0.45, '#2a1810'); c.position.set(x, 0.03, z); scene.add(c); });
  const f = firSprig({ length: 22, seed: 9, color: '#1f3b29' }); f.scale.setScalar(0.8); f.position.set(-24, 0.4, 4); f.rotation.set(0, -0.15, 0.03); scene.add(f);
  const be = berrySprig({ length: 20, berries: 40, seed: 31, spread: 6 }); be.scale.setScalar(0.7); be.position.set(-17, 0.6, 9); be.rotation.set(-Math.PI / 2 + 0.08, 0, 1.0); scene.add(be);
  const cam = new THREE.PerspectiveCamera(21, W / H, 1, 1000);
  cam.position.set(2, 36, 96); cam.lookAt(0, 8.6, 0);
  renderDOF(r, scene, cam, { focus: 101, aperture: 0.00016, maxblur: 0.006 });
  grain(fx, 3); vignette(fx, 0.12, '60,30,20', 0.5);
}
