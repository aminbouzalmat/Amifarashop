import * as THREE from 'three';
import { makeGlass } from '../lib/glass.js';
import { makeRenderer, studioEnv, keyLight, contactShadow, sweep, placeGobo, renderDOF, plinth, travertine, berrySprig } from '../lib/stage.js';
import { grain } from '../lib/fx.js';
export default async function ({ W, H, gl, fx, overlay }) {
  const r = makeRenderer(gl, W, H);
  const scene = new THREE.Scene();
  scene.environment = studioEnv(r, { wall: '#d6c7b9' });
  scene.add(sweep('#efe6dc', { depth: 160, width: 600 }));
  const key = keyLight(scene, { pos: [-55, 55, 40], target: [8, 8, -6], intensity: 3.2, color: '#fff1e2', size: 70, radius: 9 });
  key.shadow.mapSize.set(2048, 2048);
  placeGobo(scene, key, { w: 120, h: 80, bars: 2, rows: 1, thick: 2.4, t: 0.35 });
  scene.add(new THREE.HemisphereLight('#fff7f0', '#cbb6a4', 1.25));
  const pl = plinth({ r: 13, h: 3.4, color: '#e9ddd0', map: travertine({ bands: 0, elong: 0 }) }); pl.position.set(24, 0, 0); scene.add(pl);
  const g = makeGlass({ color: 'bordeaux' }); g.position.set(20.5, 3.4, -1.5); g.rotation.y = -0.3; scene.add(g);
  const c = makeGlass({ color: 'bordeaux', stem: false, lid: false }); c.position.set(29, 3.4, 3); c.rotation.y = 0.5; scene.add(c);
  [[20.5, -1.5, 5.2], [29, 3, 4.8]].forEach(([x, z, rr]) => { const s = contactShadow(rr, 0.5, '#2a1810'); s.position.set(x, 3.43, z); scene.add(s); });
  const b = berrySprig({ length: 30, berries: 70, seed: 81, spread: 8 }); b.scale.setScalar(0.7); b.position.set(40, 0, -12); b.rotation.set(0, 0.6, 0.25); scene.add(b);
  const cam = new THREE.PerspectiveCamera(20, W / H, 1, 1000);
  cam.position.set(4, 22, 100); cam.lookAt(4, 11.5, 0);
  renderDOF(r, scene, cam, { focus: 102, aperture: 0.0001, maxblur: 0.004 });
  grain(fx, 2.5);
  const s = W / 1200;
  overlay.innerHTML = `
  <div style="position:absolute;left:${76 * s}px;top:${0}px;bottom:0;width:${560 * s}px;display:flex;flex-direction:column;justify-content:center;gap:${22 * s}px;color:#27211a">
    <div style="font-family:Michroma;font-size:${46 * s}px;line-height:1.18;letter-spacing:0.01em;text-transform:uppercase">Ein Glas.<br>Zwei Formen.</div>
    <div style="font-family:Manrope;font-weight:400;font-size:${23 * s}px;line-height:1.5;max-width:${440 * s}px">2-in-1 Thermo-Weinglas mit magnetischem Stiel – Weinglas und Becher in einem. In sechs Farben.</div>
    <div style="margin-top:${18 * s}px;font-family:Michroma;font-size:${22 * s}px;letter-spacing:0.12em;color:#5b1a26">AMIFARA</div>
  </div>`;
}
