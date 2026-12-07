import * as THREE from 'three';
import { makeGlass } from '../lib/glass.js';
import { makeRenderer, studioEnv, keyLight, spot, renderDOF, backdropPlane, contactShadow, block, woodTexture, orangeSlice, starAnise, cinnamon, firSprig } from '../lib/stage.js';
import { grain, vignette, bokeh, glow, snow, steam, linear } from '../lib/fx.js';

function toScreen(v, cam, W, H) { const p = v.clone().project(cam); return { x: (p.x + 1) / 2, y: (1 - p.y) / 2 }; }

export default async function ({ W, H, gl, bg, fx }) {
  // ---- background (night market) ----
  linear(bg, [[0, '#090d1a'], [0.6, '#121628'], [1, '#1b1824']], 180);
  glow(bg, { x: 0.82, y: 0.2, r: 0.5, color: '255,150,70', a: 0.28 });
  glow(bg, { x: 0.1, y: 0.35, r: 0.35, color: '255,120,60', a: 0.14 });
  bokeh(bg, { count: 46, seed: 4, colors: ['255,196,120', '255,170,90', '255,226,170', '230,90,60'], minR: 0.018, maxR: 0.075, area: [0, 0, 1, 0.62], alpha: [0.18, 0.55], blur: 0.003 });
  // fairy lights along a curve
  const g2 = bg.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const t = i / 25, x = -0.05 + t * 1.1, y = 0.08 + Math.sin(t * Math.PI) * 0.16 + (i % 2) * 0.006;
    bokeh(bg, { count: 1, seed: 100 + i, colors: ['255,214,150'], minR: 0.007, maxR: 0.012, area: [x, y, x + 0.001, y + 0.001], alpha: [0.45, 0.75], blur: 0.002 });
  }
  // ---- 3D ----
  const r = makeRenderer(gl, W, H);
  r.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.environment = studioEnv(r, {
    wall: '#140f12', boxes: [
      { pos: [-18, 10, 12], size: [3, 26], color: '#ffe0bc', i: 24 },
      { pos: [16, 12, 16], size: [2, 24], color: '#fff0de', i: 16 },
      { pos: [22, 14, -14], size: [8, 8], color: '#ffcf8a', i: 2.4 },
      { pos: [10, 8, 26], size: [6, 18], color: '#d6dbe6', i: 0.55 },
      { pos: [0, 32, 0], size: [24, 10], color: '#ffd9a8', i: 0.8, top: true },
      { pos: [-12, 6, 24], size: [3, 10], color: '#ff9a55', i: 1.6 },
    ],
  });
  const wood = woodTexture({ base: '#33221a', dark: '#140c08', snowDust: 0 });
  wood.repeat.set(2.4, 1.2);
  const counter = block({ w: 140, h: 6, d: 40, color: '#ffffff', map: wood, radius: 0.6 });
  counter.position.set(0, -3, 6);
  counter.material.roughness = 0.42; counter.material.bumpMap = wood; counter.material.bumpScale = 0.6;
  scene.add(counter);
  spot(scene, { pos: [-30, 70, 45], target: [1, 4, 2], intensity: 14000, color: '#ffd9b0', angle: 0.3, penumbra: 1, radius: 10 });
  spot(scene, { pos: [34, 30, -46], target: [0, 10, 0], intensity: 9000, color: '#ffae6a', angle: 0.3, penumbra: 1, shadow: false });
  scene.add(new THREE.HemisphereLight('#ffd7b0', '#1a1010', 0.12));

  const glass = makeGlass({ color: 'schwarz', lid: false, liquid: { level: 18.4, color: '#5a0f16' } });
  glass.position.set(-3.5, 0, 0); glass.rotation.y = 0.3; scene.add(glass);
  const o = orangeSlice({ r: 1.9 }); o.position.set(-3.5 + 0.9, 18.48, 0.5); o.rotation.set(0.12, 0, -0.08); scene.add(o);
  const a1 = starAnise({ r: 1.0 }); a1.position.set(-3.5 - 1.2, 18.45, -0.7); scene.add(a1);
  const cup = makeGlass({ color: 'schwarz', stem: false, lid: true });
  cup.position.set(5.6, 0, 2.5); cup.rotation.y = -0.8; scene.add(cup);
  [[-3.5, 0, 0, 5], [5.6, 0, 2.5, 4.6]].forEach(([x, y, z, rr]) => { const c = contactShadow(rr, 0.75, '#000'); c.position.set(x, 0.03, z); scene.add(c); });
  const cin = new THREE.Group();
  for (let i = 0; i < 3; i++) { const c = cinnamon({ len: 9 + i, r: 0.5 }); c.rotation.y = Math.PI / 2; c.position.set(0, 0.55 + (i === 2 ? 0.85 : 0), (i - 1) * 0.95 - (i === 2 ? 0.95 : 0)); cin.add(c); }
  cin.position.set(-12, 0, 8); cin.rotation.y = 0.5; scene.add(cin);
  const a2 = starAnise({ r: 1.2 }); a2.position.set(-5.5, 0.2, 9); a2.rotation.z = 0.4; scene.add(a2);
  const o2 = orangeSlice({ r: 2.3 }); o2.position.set(1.5, 0.15, 10); o2.rotation.set(0, 0, 0.0); scene.add(o2);
  const fir = firSprig({ length: 26, seed: 5, color: '#1d3a27' }); fir.position.set(10, 0.3, -6); fir.rotation.set(0, 2.6, 0.05); scene.add(fir);

  const cam = new THREE.PerspectiveCamera(19.5, W / H, 1, 1000);
  cam.position.set(3, 44, 86); cam.lookAt(0.2, 9.4, 2.5);
  backdropPlane(scene, cam, bg, 260);
  renderDOF(r, scene, cam, { focus: 91, aperture: 0.00022, maxblur: 0.009 });
  // ---- fx ----
  const top = toScreen(new THREE.Vector3(-3.5, 19.5, 0), cam, W, H);
  steam(fx, { x: top.x, y: top.y, w: 0.05, h: 0.2, a: 0.12, wisps: 6, seed: 4 });
  // snow dusting on counter edge
  snow(fx, { count: 140, seed: 7, minR: 0.0014, maxR: 0.0034, alpha: [0.35, 0.8], area: [0, 0, 1, 0.62] });
  snow(fx, { count: 18, seed: 8, minR: 0.006, maxR: 0.013, alpha: [0.18, 0.4], blurFar: 0.005 });
  vignette(fx, 0.45, '5,5,10', 0.4); grain(fx, 3.5);
}
