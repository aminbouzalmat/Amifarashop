import * as THREE from 'three';
import { makeGlass } from '../lib/glass.js';
import { makeRenderer, studioEnv, spot, renderDOF, backdropPlane, contactShadow, block, woodTexture, candle, drape, wineBottle } from '../lib/stage.js';
import { grain, vignette, bokeh, glow, linear } from '../lib/fx.js';

export default async function ({ W, H, gl, bg, fx }) {
  linear(bg, [[0, '#1a110d'], [0.6, '#2a1a12'], [1, '#2e1d14']], 180);
  glow(bg, { x: 0.05, y: 0.55, r: 0.6, color: '255,140,60', a: 0.45 });
  glow(bg, { x: 0.75, y: 0.3, r: 0.35, color: '255,190,120', a: 0.12 });
  bokeh(bg, { count: 22, seed: 12, colors: ['255,190,110', '255,160,80', '255,220,170'], minR: 0.02, maxR: 0.07, area: [0.45, 0.02, 1, 0.55], alpha: [0.12, 0.4], blur: 0.004 });
  bokeh(bg, { count: 10, seed: 19, colors: ['255,150,70'], minR: 0.04, maxR: 0.1, area: [0, 0.2, 0.3, 0.7], alpha: [0.1, 0.25], blur: 0.006, ring: false });

  const r = makeRenderer(gl, W, H);
  r.toneMappingExposure = 1.08;
  const scene = new THREE.Scene();
  scene.environment = studioEnv(r, {
    wall: '#2a1a12', boxes: [
      { pos: [-20, 8, 10], size: [3, 22], color: '#ffc58f', i: 18 },
      { pos: [17, 12, 15], size: [2, 22], color: '#ffe6cc', i: 10 },
      { pos: [-14, 4, -18], size: [10, 8], color: '#ff9a50', i: 4 },
      { pos: [0, 30, 0], size: [20, 8], color: '#ffd9b0', i: 1.2, top: true },
    ],
  });
  const wood = woodTexture({ base: '#4a2c1c', dark: '#2a160c', planks: false });
  wood.repeat.set(2.2, 1.4);
  const table = block({ w: 160, h: 6, d: 50, color: '#ffffff', map: wood, radius: 0.6 });
  table.position.set(0, -3, 4); table.material.roughness = 0.38; table.material.bumpMap = wood; table.material.bumpScale = 0.5;
  scene.add(table);
  spot(scene, { pos: [-60, 30, 20], target: [2, 8, 0], intensity: 16000, color: '#ffc896', angle: 0.35, penumbra: 1, radius: 12 });
  spot(scene, { pos: [20, 60, 50], target: [2, 6, 2], intensity: 5000, color: '#ffe3c8', angle: 0.35, penumbra: 1, radius: 10 });
  scene.add(new THREE.HemisphereLight('#ffd2a8', '#1a0e08', 0.18));

  const wb = wineBottle(); wb.position.set(15, 0, -20); wb.rotation.y = 0.4; scene.add(wb);
  const glass = makeGlass({ color: 'rose', lid: false, liquid: { level: 18.45, color: '#4a0910' } });
  glass.position.set(-2.5, 0, 2); glass.rotation.y = 0.2; scene.add(glass);
  const cup = makeGlass({ color: 'rose', stem: false, lid: true });
  cup.position.set(7.4, 0, -2.5); cup.rotation.y = -0.9; scene.add(cup);
  const c1 = candle({ r: 2.1, h: 9 }); c1.position.set(-15, 0, -7); scene.add(c1);
  const c2 = candle({ r: 1.8, h: 5.5 }); c2.position.set(-10.5, 0, -10); scene.add(c2);
  [[-2.5, 0, 2, 5], [7.4, 0, -2.5, 4.6], [-15, 0, -7, 3.6], [-10.5, 0, -10, 3], [15, 0, -20, 4.5]].forEach(([x, y, z, rr]) => { const c = contactShadow(rr, 0.7, '#000'); c.position.set(x, 0.03, z); scene.add(c); });

  const cam = new THREE.PerspectiveCamera(20, W / H, 1, 1000);
  cam.position.set(4, 48, 84); cam.lookAt(0, 9.8, -1);
  backdropPlane(scene, cam, bg, 260);
  renderDOF(r, scene, cam, { focus: 92, aperture: 0.00022, maxblur: 0.009 });
  for (const c of [c1, c2]) {
    const p = new THREE.Vector3(c.position.x, c.userData.flameY, c.position.z).project(cam);
    const x = (p.x + 1) / 2, y = (1 - p.y) / 2;
    glow(fx, { x, y, r: 0.09, color: '255,180,90', a: 0.55 });
    glow(fx, { x, y, r: 0.025, color: '255,230,180', a: 0.7 });
  }
  vignette(fx, 0.42, '10,4,2', 0.42); grain(fx, 3.5);
}
