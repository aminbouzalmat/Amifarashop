import * as THREE from 'three';
import { makeGlass } from '../lib/glass.js';
import { makeRenderer, studioEnv, spot, renderDOF, backdropPlane, contactShadow, block, woodTexture, firSprig, berrySprig } from '../lib/stage.js';
import { grain, vignette, bokeh, glow, snow, linear } from '../lib/fx.js';
export default async function ({ W, H, gl, bg, fx }) {
  linear(bg, [[0, '#120e0b'], [0.6, '#1b1511'], [1, '#221a14']], 180);
  glow(bg, { x: 0.5, y: 0.75, r: 0.45, color: '255,170,100', a: 0.14 });
  bokeh(bg, { count: 60, seed: 51, colors: ['255,200,130', '255,176,100', '255,226,180'], minR: 0.012, maxR: 0.05, area: [0.02, 0.35, 0.98, 0.85], alpha: [0.08, 0.32], blur: 0.003 });
  const r = makeRenderer(gl, W, H);
  const scene = new THREE.Scene();
  scene.environment = studioEnv(r, { wall: '#16110e', boxes: [
    { pos: [-20, 12, 14], size: [3, 26], color: '#ffe2c4', i: 22 },
    { pos: [18, 12, 16], size: [2, 24], color: '#fff1e2', i: 14 },
    { pos: [0, 30, 6], size: [26, 6], color: '#ffd9b0', i: 3, top: true },
  ] });
  const wood = woodTexture({ base: '#2a1d15', dark: '#120b07', planks: false }); wood.repeat.set(3, 1.5);
  const table = block({ w: 300, h: 6, d: 80, color: '#ffffff', map: wood, radius: 0.5 }); table.position.set(0, -3, 0);
  table.material.roughness = 0.35; table.material.bumpMap = wood; table.material.bumpScale = 0.4; scene.add(table);
  spot(scene, { pos: [0, 90, 50], target: [0, 4, 0], intensity: 26000, color: '#ffe0bf', angle: 0.34, penumbra: 1, radius: 10 });
  spot(scene, { pos: [-50, 30, -40], target: [0, 10, 0], intensity: 9000, color: '#ffb47a', angle: 0.35, penumbra: 1, shadow: false });
  spot(scene, { pos: [50, 30, -40], target: [0, 10, 0], intensity: 9000, color: '#ffb47a', angle: 0.35, penumbra: 1, shadow: false });
  scene.add(new THREE.HemisphereLight('#ffd9b5', '#120a06', 0.12));
  const order = ['mokka', 'gruen', 'bordeaux', 'rose', 'schwarz', 'pink'];
  order.forEach((c, i) => {
    const x = (i - 2.5) * 9.4, z = -Math.abs(i - 2.5) * 3.2 + 4;
    const g = makeGlass({ color: c }); g.position.set(x, 0, z); g.rotation.y = -0.6 + i * 0.25; scene.add(g);
    const s = contactShadow(5.2, 0.7, '#000'); s.position.set(x, 0.03, z); scene.add(s);
  });
  const f1 = firSprig({ length: 24, seed: 61, color: '#1c3826' }); f1.position.set(-44, 0.3, 8); f1.rotation.set(0, -0.3, 0.03); scene.add(f1);
  const f2 = firSprig({ length: 24, seed: 62, color: '#1c3826' }); f2.position.set(44, 0.3, 8); f2.rotation.set(0, Math.PI + 0.3, 0.03); scene.add(f2);
  const b1 = berrySprig({ length: 16, berries: 30, seed: 63, spread: 5 }); b1.scale.setScalar(0.7); b1.position.set(-30, 0.6, 14); b1.rotation.set(-Math.PI / 2 + 0.1, 0, 0.9); scene.add(b1);
  const b2 = berrySprig({ length: 16, berries: 30, seed: 64, spread: 5 }); b2.scale.setScalar(0.7); b2.position.set(31, 0.6, 14); b2.rotation.set(-Math.PI / 2 + 0.1, 0, -2.3); scene.add(b2);
  const cam = new THREE.PerspectiveCamera(17, W / H, 1, 1000);
  cam.position.set(0, 31, 150); cam.lookAt(0, 17, 0);
  backdropPlane(scene, cam, bg, 320);
  renderDOF(r, scene, cam, { focus: 150, aperture: 0.00012, maxblur: 0.008 });
  snow(fx, { count: 260, seed: 71, minR: 0.001, maxR: 0.0026, alpha: [0.3, 0.8] });
  snow(fx, { count: 20, seed: 72, minR: 0.004, maxR: 0.009, alpha: [0.15, 0.35], blurFar: 0.004 });
  vignette(fx, 0.5, '8,6,4', 0.38); grain(fx, 3);
}
