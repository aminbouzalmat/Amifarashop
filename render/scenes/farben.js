import * as THREE from 'three';
import { makeGlass } from '../lib/glass.js';
import { makeRenderer, studioEnv, keyLight, contactShadow, sweep, placeGobo, renderDOF, travertine } from '../lib/stage.js';
import { grain, vignette } from '../lib/fx.js';
export default async function ({ W, H, gl, fx }) {
  const r = makeRenderer(gl, W, H);
  const scene = new THREE.Scene();
  scene.environment = studioEnv(r, { wall: '#d6c7b9' });
  const tex = travertine({ base: '#e6dacb' }); tex.repeat.set(4, 4);
  const sw = sweep('#efe5da', { depth: 160 }); scene.add(sw);
  const key = keyLight(scene, { pos: [-55, 55, 40], target: [0, 4, 0], intensity: 3.2, color: '#fff1e2', size: 60, radius: 9 });
  key.shadow.mapSize.set(2048, 2048);
  placeGobo(scene, key, { w: 70, h: 70, bars: 1, rows: 1, thick: 2.4, t: 0.35 });
  scene.add(new THREE.HemisphereLight('#fff7f0', '#cbb6a4', 0.8));
  const back = [['gruen', -12.5, -8], ['bordeaux', 0, -10], ['schwarz', 12.5, -8]];
  const front = [['rose', -7, 3.5], ['pink', 7, 3.5], ['mokka', 0, 14]];
  back.forEach(([c, x, z], i) => { const g = makeGlass({ color: c }); g.position.set(x, 0, z); g.rotation.y = -0.4 + i * 0.3; scene.add(g); const s = contactShadow(5.2, 0.45, '#2a1810'); s.position.set(x, 0.03, z); scene.add(s); });
  front.forEach(([c, x, z], i) => { const g = makeGlass({ color: c, stem: false }); g.position.set(x, 0, z); g.rotation.y = 0.5 - i * 0.4; scene.add(g); const s = contactShadow(4.8, 0.45, '#2a1810'); s.position.set(x, 0.03, z); scene.add(s); });
  scene.children.filter((o) => o.isGroup).forEach((o) => {});
  const cam = new THREE.PerspectiveCamera(23, W / H, 1, 1000);
  cam.position.set(0, 44, 96); cam.lookAt(0, 8.2, 1);
  renderDOF(r, scene, cam, { focus: 104, aperture: 0.0001, maxblur: 0.004 });
  grain(fx, 3); vignette(fx, 0.12, '60,30,20', 0.5);
}
