import * as THREE from 'three';
import { makeGlass } from '../lib/glass.js';
import { makeRenderer, studioEnv, spot, renderDOF, backdropPlane, contactShadow, snowGround, firSprig, berrySprig, starAnise, cinnamon, pineCone } from '../lib/stage.js';
import { grain, vignette, bokeh, glow, snow, steam, linear, band } from '../lib/fx.js';
export default async function ({ W, H, gl, bg, fx }) {
  linear(bg, [[0, '#1c070d'], [0.2, '#260910'], [0.4, '#280a11'], [1, '#280a11']], 180);
  glow(bg, { x: 0.7, y: 0.02, r: 0.3, color: '255,140,100', a: 0.16 });
  glow(bg, { x: 0.15, y: 0.02, r: 0.25, color: '230,90,90', a: 0.1 });
  bokeh(bg, { count: 44, seed: 21, colors: ['255,200,130', '255,176,100', '255,230,190', '200,60,70'], minR: 0.015, maxR: 0.065, area: [0, 0.0, 1, 0.22], alpha: [0.12, 0.42], blur: 0.003 });
  const r = makeRenderer(gl, W, H);
  r.toneMappingExposure = 1.0;
  const scene = new THREE.Scene();
  scene.environment = studioEnv(r, { wall: '#2a0e14', boxes: [
    { pos: [-20, 10, 12], size: [3, 26], color: '#ffe0c0', i: 20 },
    { pos: [17, 12, 15], size: [2, 24], color: '#fff2e6', i: 12 },
    { pos: [10, 10, -22], size: [10, 8], color: '#ffb070', i: 5 },
    { pos: [0, 30, 0], size: [20, 8], color: '#e8eefc', i: 1.5, top: true },
  ] });
  scene.fog = new THREE.Fog('#2c0d14', 70, 150);
  const ground = snowGround({ seed: 8, w: 260, d: 180 }); scene.add(ground);
  const far = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), ground.material.clone()); far.rotation.x = -Math.PI / 2; far.position.y = -0.9; far.receiveShadow = true; scene.add(far);
  spot(scene, { pos: [-40, 60, 40], target: [0, 4, 0], intensity: 12000, color: '#ffe6d0', angle: 0.32, penumbra: 1, radius: 8 });
  spot(scene, { pos: [36, 28, -40], target: [0, 10, 0], intensity: 9000, color: '#ffb27a', angle: 0.3, penumbra: 1, shadow: false });
  scene.add(new THREE.HemisphereLight('#c9d4ec', '#3a1a1a', 0.35));
  const hx = (x, z) => ground.userData.heightAt(x, z);
  const glass = makeGlass({ color: 'bordeaux', lid: false, liquid: { level: 18.7, color: '#5c0d16' } });
  glass.position.set(-4, hx(-4, 0) - 0.25, 0); glass.rotation.y = 0.2; scene.add(glass);
  const cup = makeGlass({ color: 'bordeaux', stem: false, lid: true });
  cup.position.set(5.5, hx(5.5, 3.5) - 0.35, 3.5); cup.rotation.y = -0.7; scene.add(cup);
  const a1 = starAnise({ r: 0.95 }); a1.position.set(-4.9, glass.position.y + 18.75, -0.5); scene.add(a1);
  const fir1 = firSprig({ length: 26, seed: 4, color: '#1d3b28' }); fir1.position.set(-24, hx(-24, -6) + 0.2, -6); fir1.rotation.set(0, 0.25, 0.04); scene.add(fir1);
  const fir2 = firSprig({ length: 22, seed: 12, color: '#21422d' }); fir2.position.set(24, hx(24, -10) + 0.2, -10); fir2.rotation.set(0, 2.7, 0.04); scene.add(fir2);
  const be = berrySprig({ length: 18, berries: 36, seed: 41, spread: 6 }); be.scale.setScalar(0.75); be.position.set(11, hx(11, 9) + 0.6, 9); be.rotation.set(-Math.PI / 2 + 0.1, 0, -1.9); scene.add(be);
  const pc = pineCone({}); pc.position.set(-14, hx(-14, 8) + 0.8, 8); pc.rotation.set(Math.PI / 2 - 0.2, 0, 0.6); scene.add(pc);
  const cin = cinnamon({ len: 9, r: 0.5 }); cin.position.set(-8, hx(-8, 10) + 0.5, 10); cin.rotation.set(0, 1.2, 0); scene.add(cin);
  const cam = new THREE.PerspectiveCamera(20, W / H, 1, 1000);
  cam.position.set(2, 35, 94); cam.lookAt(0.5, 10.2, 0);
  backdropPlane(scene, cam, bg, 280);
  renderDOF(r, scene, cam, { focus: 96, aperture: 0.0002, maxblur: 0.009 });
  band(fx, { y0: 0.06, y1: 0.22, color: '40,10,17', a: 0.7 });
  bokeh(fx, { count: 14, seed: 77, colors: ['255,200,130', '255,176,100'], minR: 0.012, maxR: 0.04, area: [0.55, 0.0, 1, 0.16], alpha: [0.12, 0.35], blur: 0.003 });
  const top = new THREE.Vector3(-4, glass.position.y + 19.6, 0).project(cam);
  steam(fx, { x: (top.x + 1) / 2, y: (1 - top.y) / 2, w: 0.04, h: 0.2, a: 0.13, wisps: 6, seed: 9 });
  snow(fx, { count: 500, seed: 33, minR: 0.0006, maxR: 0.0013, alpha: [0.5, 1], area: [0, 0.55, 1, 1] });
  snow(fx, { count: 220, seed: 31, minR: 0.0012, maxR: 0.0032, alpha: [0.35, 0.85] });
  snow(fx, { count: 22, seed: 32, minR: 0.006, maxR: 0.014, alpha: [0.2, 0.45], blurFar: 0.005 });
  vignette(fx, 0.4, '15,2,5', 0.42); grain(fx, 3);
}
