// Amifara 2-in-1 Thermo-Weinglas – procedural model (units: cm)
import * as THREE from 'three';

export const COLORS = {
  bordeaux: '#5e1622',
  schwarz: '#141416',
  mokka: '#4e3a30',
  gruen: '#0c4a33',
  rose: '#e7aab8',
  pink: '#e2408f',
};

function smoothProfile(ctrl, samples = 120) {
  const curve = new THREE.SplineCurve(ctrl.map(([r, h]) => new THREE.Vector2(r, h)));
  return curve.getSpacedPoints(samples);
}

// ---------- texture helpers ----------
let glitterTex = null;
function glitterNormal() {
  if (glitterTex) return glitterTex;
  const s = 512, c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  g.fillStyle = 'rgb(128,128,255)';
  g.fillRect(0, 0, s, s);
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * s, y = Math.random() * s;
    const r = Math.floor(128 + (Math.random() - 0.5) * 230);
    const gg = Math.floor(128 + (Math.random() - 0.5) * 230);
    g.fillStyle = `rgb(${r},${gg},230)`;
    g.fillRect(x, y, 1.6, 1.6);
  }
  glitterTex = new THREE.CanvasTexture(c);
  glitterTex.wrapS = glitterTex.wrapT = THREE.RepeatWrapping;
  glitterTex.repeat.set(6, 6);
  return glitterTex;
}

export function coatMaterial(name) {
  const color = new THREE.Color(COLORS[name] || name);
  const light = ['rose', 'pink'].includes(name);
  const m = new THREE.MeshPhysicalMaterial({
    color,
    roughness: light ? 0.32 : (name === 'schwarz' ? 0.17 : 0.24),
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.0,
  });
  if (name === 'pink') {
    m.normalMap = glitterNormal();
    m.normalScale = new THREE.Vector2(0.35, 0.35);
    m.metalness = 0.25;
    m.roughness = 0.3;
  }
  return m;
}

export const steelMaterial = () =>
  new THREE.MeshStandardMaterial({ color: '#cfd2d4', metalness: 1.0, roughness: 0.22 });

// ---------- profiles ----------
// bowl outer (r,h) from base centre upwards – base sits at h = 8.42 in assembled glass
const BOWL_OUTER = [
  [1.45, 8.42], [2.1, 8.5], [2.75, 8.7], [3.3, 9.05], [3.75, 9.6], [4.08, 10.25],
  [4.27, 10.95], [4.32, 11.5], [4.27, 12.2], [4.12, 13.15], [3.93, 14.2], [3.71, 15.3],
  [3.48, 16.35], [3.27, 17.45], [3.13, 18.5], [3.08, 19.3],
];
export const RIM_H = 19.3;
export const BASE_H = 8.42;

function bowlOuterPoints() {
  const pts = [new THREE.Vector2(0, BASE_H - 0.02), new THREE.Vector2(1.3, BASE_H - 0.02)];
  return pts.concat(smoothProfile(BOWL_OUTER, 140));
}

export function radiusAt(h) {
  const pts = smoothProfile(BOWL_OUTER, 400);
  let best = pts[0];
  for (const p of pts) if (Math.abs(p.y - h) < Math.abs(best.y - h)) best = p;
  return best.x;
}

// stem + foot from the floor (h=0) up to the collar (h=8.42)
const STEM = [
  [4.06, 0.0], [4.18, 0.09], [4.2, 0.24], [4.1, 0.4], [3.55, 0.56], [2.75, 0.82],
  [1.9, 1.22], [1.2, 1.78], [0.76, 2.5], [0.53, 3.4], [0.45, 4.5], [0.43, 6.0],
  [0.45, 7.15], [0.56, 7.78], [0.82, 8.14], [1.14, 8.36], [1.26, 8.42],
];

// ---------- builders ----------
function lathe(points, mat, seg = 160) {
  const g = new THREE.LatheGeometry(points, seg);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function makeLid(coat) {
  const grp = new THREE.Group();
  const r = 3.2, h0 = 0, h1 = 1.18;
  const pts = smoothProfile([
    [3.02, h0 - 0.02], [3.17, h0 + 0.03], [r, 0.2], [r, h1 - 0.22], [r - 0.06, h1 - 0.06],
    [r - 0.24, h1], [2.6, h1 - 0.03], [1.5, h1 - 0.06], [0.0, h1 - 0.06],
  ], 80);
  pts.unshift(new THREE.Vector2(0, h0 + 0.1), new THREE.Vector2(2.9, h0 + 0.1));
  grp.add(lathe(pts, coat));
  // subtle groove ring
  const groove = new THREE.Mesh(
    new THREE.TorusGeometry(r + 0.002, 0.018, 8, 160),
    new THREE.MeshStandardMaterial({ color: '#000', roughness: 0.6, transparent: true, opacity: 0.35 })
  );
  groove.rotation.x = Math.PI / 2;
  groove.position.y = 0.34;
  grp.add(groove);
  // drinking slot with slider
  const slotShape = new THREE.Shape();
  const w = 1.5, d = 0.42, rr = 0.2;
  slotShape.moveTo(-w / 2 + rr, -d / 2);
  slotShape.lineTo(w / 2 - rr, -d / 2);
  slotShape.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + rr);
  slotShape.lineTo(w / 2, d / 2 - rr);
  slotShape.quadraticCurveTo(w / 2, d / 2, w / 2 - rr, d / 2);
  slotShape.lineTo(-w / 2 + rr, d / 2);
  slotShape.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - rr);
  slotShape.lineTo(-w / 2, -d / 2 + rr);
  slotShape.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + rr, -d / 2);
  const slot = new THREE.Mesh(
    new THREE.ExtrudeGeometry(slotShape, { depth: 0.04, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ color: '#0a0606', roughness: 0.5 })
  );
  slot.rotation.x = -Math.PI / 2;
  slot.position.set(0, h1 - 0.045, 2.15);
  grp.add(slot);
  const slider = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.5), coat);
  slider.position.set(0, h1 - 0.0, 1.0);
  slider.castShadow = true;
  grp.add(slider);
  return grp;
}

function makeInterior(steel, coat) {
  // steel band on outer top, lip, inner wall
  const outerTop = smoothProfile(BOWL_OUTER, 400).filter((p) => p.y >= RIM_H - 0.32);
  const pts = outerTop.map((p) => p.clone());
  const rimR = pts[pts.length - 1].x;
  pts.push(new THREE.Vector2(rimR - 0.05, RIM_H + 0.06));
  pts.push(new THREE.Vector2(rimR - 0.16, RIM_H + 0.08));
  pts.push(new THREE.Vector2(rimR - 0.26, RIM_H + 0.02));
  // inner wall: offset of outer by ~0.3cm, down to inner floor
  const inner = smoothProfile(BOWL_OUTER, 160)
    .filter((p) => p.y > 9.25)
    .reverse()
    .map((p) => new THREE.Vector2(Math.max(0, p.x - 0.3), p.y));
  inner.forEach((p) => pts.push(p));
  pts.push(new THREE.Vector2(1.6, 9.2), new THREE.Vector2(0, 9.2));
  return lathe(pts, steel);
}

export function makeLiquid(level, color = '#3d0a12') {
  const r = radiusAt(level) - 0.3;
  const g = new THREE.CircleGeometry(r, 128);
  const m = new THREE.Mesh(
    g,
    new THREE.MeshPhysicalMaterial({ color, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.2 })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = level;
  m.receiveShadow = true;
  return m;
}

/**
 * opts: { color, stem=true, lid=true, liquid=null|{level,color}, explode=0 }
 * Returns a group whose origin is on the floor (h=0) under the glass.
 * For a stemless cup the bowl base sits on the floor.
 */
export function makeGlass(opts = {}) {
  const { color = 'bordeaux', stem = true, lid = true, liquid = null, explode = 0, lidTilt = 0 } = opts;
  const open = opts.open ?? (!lid || explode > 0);
  const coat = coatMaterial(color);
  const steel = steelMaterial();
  const root = new THREE.Group();
  const bowl = new THREE.Group();

  // outer coat (stop below steel band when lid is off)
  let outer = bowlOuterPoints();
  if (open) outer = outer.filter((p) => p.y <= RIM_H - 0.3);
  bowl.add(lathe(outer, coat));
  if (open) bowl.add(makeInterior(steel, coat));
  // magnet disc under the bowl
  const mag = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.04, 64), steel);
  mag.position.y = BASE_H - 0.03;
  bowl.add(mag);

  if (lid) {
    const l = makeLid(coat);
    l.position.y = RIM_H - 0.02 + explode * 2.6;
    if (lidTilt) { l.rotation.x = lidTilt; l.position.z = -lidTilt * 2; }
    bowl.add(l);
  }
  if (liquid) bowl.add(makeLiquid(liquid.level ?? 15.5, liquid.color));

  root.add(bowl);

  if (stem) {
    const s = lathe(smoothProfile(STEM, 160).concat([new THREE.Vector2(0, 8.42)]), coat);
    const bottomCap = [new THREE.Vector2(0, 0), new THREE.Vector2(4.06, 0)];
    s.add(lathe(bottomCap, coat));
    const sGroup = new THREE.Group();
    sGroup.add(s);
    const sm = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.05, 64), steel);
    sm.position.y = 8.43;
    sGroup.add(sm);
    root.add(sGroup);
    bowl.position.y = explode * 2.2;
    root.userData.stem = sGroup;
  } else {
    bowl.position.y = -BASE_H + 0.02;
  }
  root.userData.bowl = bowl;
  root.userData.height = stem ? 20.5 + explode * 4.8 : 20.5 - BASE_H + (lid ? 0 : -1.1);
  return root;
}
