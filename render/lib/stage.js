import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function makeRenderer(canvas, w, h, { alpha = false } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha, preserveDrawingBuffer: true });
  r.setPixelRatio(1);
  r.setSize(w, h, false);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NeutralToneMapping;
  r.toneMappingExposure = 1.0;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.VSMShadowMap;
  if (alpha) r.setClearColor(0x000000, 0);
  return r;
}

/** Studio environment: tinted room with softbox strips -> PMREM */
export function studioEnv(renderer, { wall = '#7a6a60', boxes = null, intensity = 1 } = {}) {
  const env = new THREE.Scene();
  const room = new THREE.Mesh(
    new THREE.SphereGeometry(50, 32, 16),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(wall).multiplyScalar(0.35 * intensity), side: THREE.BackSide })
  );
  env.add(room);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: new THREE.Color(wall).multiplyScalar(0.18) }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -8;
  env.add(floor);
  const defs = boxes || [
    { pos: [-22, 8, 10], size: [6, 30], color: '#ffffff', i: 3.2 },
    { pos: [20, 10, 6], size: [4, 26], color: '#fff3e6', i: 1.8 },
    { pos: [0, 30, 0], size: [30, 12], color: '#ffffff', i: 1.4, top: true },
    { pos: [4, 6, -24], size: [8, 20], color: '#ffe9d6', i: 0.8 },
  ];
  for (const b of defs) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(b.size[0], b.size[1]),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(b.color).multiplyScalar(b.i * intensity), side: THREE.DoubleSide })
    );
    m.position.set(...b.pos);
    if (b.top) m.rotation.x = Math.PI / 2;
    else m.lookAt(0, b.pos[1] * 0.5, 0);
    env.add(m);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(env, 0.02);
  pmrem.dispose();
  return rt.texture;
}

export function keyLight(scene, { pos = [-30, 45, 30], target = [0, 6, 0], intensity = 2.4, color = '#fff6ee', radius = 10, size = 30, bias = -0.0004 } = {}) {
  const l = new THREE.DirectionalLight(color, intensity);
  l.position.set(...pos);
  l.target.position.set(...target);
  l.castShadow = true;
  l.shadow.mapSize.set(4096, 4096);
  const c = l.shadow.camera;
  c.left = -size; c.right = size; c.top = size; c.bottom = -size; c.near = 1; c.far = 200;
  l.shadow.radius = radius;
  l.shadow.blurSamples = 25;
  l.shadow.bias = bias;
  l.shadow.normalBias = 0.02;
  scene.add(l, l.target);
  return l;
}

/** soft dark radial blob under an object (fake ambient occlusion) */
export function contactShadow(radius, opacity = 0.55, color = '#1a0e0a') {
  const s = 256, c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grd.addColorStop(0, 'rgba(0,0,0,1)');
  grd.addColorStop(0.35, 'rgba(0,0,0,0.55)');
  grd.addColorStop(0.7, 'rgba(0,0,0,0.12)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.02;
  m.renderOrder = 1;
  return m;
}

/** seamless backdrop (floor curving into wall) */
export function sweep(color, { width = 400, depth = 120, height = 160, radius = 40, roughness = 0.95, map = null } = {}) {
  const shape = [];
  const n = 40;
  // profile in (z,y): floor from z=depth to z=-? then curve up into wall at z = -back
  const back = -40;
  shape.push(new THREE.Vector2(depth, 0));
  shape.push(new THREE.Vector2(back + radius, 0));
  for (let i = 1; i <= n; i++) {
    const a = (i / n) * (Math.PI / 2);
    shape.push(new THREE.Vector2(back + radius - Math.sin(a) * radius, radius - Math.cos(a) * radius));
  }
  shape.push(new THREE.Vector2(back, height));
  const pos = [], uv = [], idx = [];
  const total = shape.length;
  for (let i = 0; i < total; i++) {
    for (let j = 0; j < 2; j++) {
      const x = j === 0 ? -width / 2 : width / 2;
      pos.push(x, shape[i].y, shape[i].x);
      uv.push(j, i / (total - 1));
    }
  }
  for (let i = 0; i < total - 1; i++) {
    const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, map, side: THREE.DoubleSide });
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  return m;
}

export function noiseTexture({ size = 1024, base = '#d8c8b8', spots = 18000, contrast = 22, scale = 1, veins = 0 } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  const b = new THREE.Color(base);
  for (let i = 0; i < spots; i++) {
    const x = Math.random() * size, y = Math.random() * size;
    const r = (Math.random() ** 3) * 3.2 * scale + 0.3;
    const d = (Math.random() - 0.5) * contrast;
    const col = `rgba(${Math.round(b.r * 255 + d)},${Math.round(b.g * 255 + d)},${Math.round(b.b * 255 + d)},${0.35 + Math.random() * 0.5})`;
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(x, y, r * (1 + Math.random() * 2), r, Math.random() * 3, 0, Math.PI * 2);
    g.fill();
  }
  for (let v = 0; v < veins; v++) {
    g.strokeStyle = `rgba(0,0,0,${0.03 + Math.random() * 0.04})`;
    g.lineWidth = 1 + Math.random() * 3;
    g.beginPath();
    let y = Math.random() * size;
    g.moveTo(0, y);
    for (let x = 0; x <= size; x += 16) { y += (Math.random() - 0.5) * 10; g.lineTo(x, y); }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export function woodTexture({ size = 1024, base = '#3a2416', dark = '#22140b', snowDust = 0, planks = true } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 260; i++) {
    const y = Math.random() * size;
    g.strokeStyle = i % 3 ? `rgba(20,10,4,${0.08 + Math.random() * 0.14})` : `rgba(120,80,50,${0.05 + Math.random() * 0.08})`;
    g.lineWidth = 0.6 + Math.random() * 2.6;
    g.beginPath();
    let yy = y;
    g.moveTo(0, yy);
    const amp = Math.random() * 6, f = 0.002 + Math.random() * 0.01, ph = Math.random() * 6;
    for (let x = 0; x <= size; x += 8) g.lineTo(x, yy + Math.sin(x * f + ph) * amp);
    g.stroke();
  }
  if (planks) for (let k = 1; k < 4; k++) { g.fillStyle = dark; g.fillRect(0, (k * size) / 4 - 2, size, 3); }
  for (let i = 0; i < snowDust; i++) {
    const x = Math.random() * size, y = Math.random() * size, rr = 0.6 + Math.random() ** 3 * 3;
    g.fillStyle = `rgba(255,255,255,${0.35 + Math.random() * 0.55})`;
    g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export function plinth({ r = 9, h = 6, color = '#d9c8b6', map = null } = {}) {
  const side = map ? map.clone() : null;
  if (side) { side.repeat.set(3, h / 20); side.needsUpdate = true; }
  const top = map ? map.clone() : null;
  if (top) { top.repeat.set(r / 14, r / 14); top.needsUpdate = true; }
  const mk = (m) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, map: m });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 160, 1), [mk(side), mk(top), mk(top)]);
  m.position.y = h / 2;
  m.castShadow = true;
  m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m);
  return g;
}

export function vase({ color = '#e9e0d4', h = 16 } = {}) {
  const pts = [[0, 0], [3.2, 0], [3.6, 0.4], [4.2, 3], [4.4, 6], [3.8, 10], [2.2, 13], [1.6, h - 1], [1.9, h], [1.5, h], [1.2, h - 1.5]].map(([x, y]) => new THREE.Vector2(x, y));
  const curve = new THREE.SplineCurve(pts);
  const m = new THREE.Mesh(new THREE.LatheGeometry(curve.getSpacedPoints(80), 96), new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, clearcoat: 0.3 }));
  m.castShadow = m.receiveShadow = true;
  return m;
}

export function block({ w = 30, h = 6, d = 14, color = '#d9c8b6', map = null, radius = 0.4 } = {}) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, radius), new THREE.MeshStandardMaterial({ color, roughness: 0.9, map }));
  m.position.y = h / 2;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// ---------- props ----------
export function giftBox({ w = 8, h = 6, d = 8, paper = '#5b1a26', ribbon = '#e6dcd2', bow = true, ribbonW = 0.9 } = {}) {
  const g = new THREE.Group();
  const paperMat = new THREE.MeshStandardMaterial({ color: paper, roughness: 0.62 });
  const ribMat = new THREE.MeshPhysicalMaterial({ color: ribbon, roughness: 0.35, sheen: 1, sheenColor: new THREE.Color(ribbon), sheenRoughness: 0.4 });
  const box = new THREE.Mesh(new RoundedBoxGeometry(w, h * 0.82, d, 3, 0.12), paperMat);
  box.position.y = (h * 0.82) / 2;
  const lid = new THREE.Mesh(new RoundedBoxGeometry(w + 0.25, h * 0.22, d + 0.25, 3, 0.1), paperMat);
  lid.position.y = h * 0.82 + (h * 0.22) / 2 - 0.08;
  [box, lid].forEach((m) => { m.castShadow = m.receiveShadow = true; g.add(m); });
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(ribbonW, h + 0.06, d + 0.32), ribMat);
  r1.position.y = (h + 0.06) / 2 - 0.02;
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.32, h + 0.06, ribbonW), ribMat);
  r2.position.y = (h + 0.06) / 2 - 0.02;
  [r1, r2].forEach((m) => { m.castShadow = m.receiveShadow = true; g.add(m); });
  if (bow) {
    const top = h + 0.04;
    const loopGeo = new THREE.CylinderGeometry(1, 1, ribbonW, 48, 1, true);
    loopGeo.rotateX(Math.PI / 2);
    const loopMat = ribMat.clone(); loopMat.side = THREE.DoubleSide;
    for (const s of [-1, 1]) {
      const loop = new THREE.Mesh(loopGeo, loopMat);
      loop.scale.set(1.35, 0.8, 1);
      loop.position.set(s * 1.25, top + 0.72, 0);
      loop.rotation.set(0, s * 0.45, s * 0.3);
      loop.castShadow = true;
      g.add(loop);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(ribbonW * 0.9, 0.05, 2.4), ribMat);
      tail.position.set(s * 0.7, top + 0.03, 1.0 * s);
      tail.rotation.y = s * 0.55;
      g.add(tail);
    }
    const knot = new THREE.Mesh(new THREE.SphereGeometry(ribbonW * 0.55, 24, 16), ribMat);
    knot.scale.set(1, 0.85, 1.1);
    knot.position.y = top + 0.4;
    g.add(knot);
  }
  return g;
}

/** branch of red berries (ilex) */
export function berrySprig({ length = 30, berries = 60, seed = 1, berryColor = '#a3101e', stemColor = '#3b2318', spread = 7 } = {}) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const g = new THREE.Group();
  const stemMat = new THREE.MeshStandardMaterial({ color: stemColor, roughness: 0.85 });
  const berryMat = new THREE.MeshPhysicalMaterial({ color: berryColor, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 });
  const branches = [];
  const main = [];
  for (let i = 0; i <= 8; i++) main.push(new THREE.Vector3(Math.sin(i * 0.6) * 0.8, (i / 8) * length, Math.cos(i * 0.4) * 0.4));
  branches.push(main);
  for (let b = 0; b < 7; b++) {
    const t = 0.35 + rnd() * 0.6;
    const base = new THREE.CatmullRomCurve3(main).getPoint(t);
    const dir = new THREE.Vector3((rnd() - 0.5) * 2, 0.8 + rnd(), (rnd() - 0.5) * 1.2).normalize();
    const len = 4 + rnd() * spread;
    const pts = [base.clone()];
    for (let i = 1; i <= 4; i++) pts.push(base.clone().add(dir.clone().multiplyScalar((len * i) / 4)).add(new THREE.Vector3(0, -0.1 * i * i, 0)));
    branches.push(pts);
  }
  const ends = [];
  branches.forEach((pts, bi) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, bi === 0 ? 0.22 : 0.12, 8), stemMat);
    tube.castShadow = true;
    g.add(tube);
    const n = bi === 0 ? 14 : 8;
    for (let i = 0; i < n; i++) ends.push(curve.getPoint(0.35 + rnd() * 0.65));
  });
  const geo = new THREE.SphereGeometry(1, 20, 14);
  for (let i = 0; i < berries; i++) {
    const p = ends[Math.floor(rnd() * ends.length)].clone();
    p.add(new THREE.Vector3((rnd() - 0.5) * 1.2, (rnd() - 0.5) * 1.2, (rnd() - 0.5) * 1.2));
    const m = new THREE.Mesh(geo, berryMat);
    const sc = 0.42 + rnd() * 0.18;
    m.scale.setScalar(sc);
    m.position.copy(p);
    m.castShadow = true;
    g.add(m);
  }
  return g;
}

/** fir sprig with instanced needles */
export function firSprig({ length = 24, seed = 3, color = '#1f3d2a', side = 9 } = {}) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const g = new THREE.Group();
  const stemMat = new THREE.MeshStandardMaterial({ color: '#4a3020', roughness: 0.9 });
  const needleMat = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
  const twigs = [];
  const main = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(length * 0.33, 0.6, 0.3), new THREE.Vector3(length * 0.66, 1.0, -0.2), new THREE.Vector3(length, 0.8, 0)];
  twigs.push({ pts: main, r: 0.16 });
  for (let i = 0; i < side; i++) {
    const t = 0.1 + (i / side) * 0.85;
    const base = new THREE.CatmullRomCurve3(main).getPoint(t);
    const sgn = i % 2 ? 1 : -1;
    const len = (length * 0.38) * (1 - t * 0.55) * (0.8 + rnd() * 0.4);
    const dir = new THREE.Vector3(0.7, 0.05 + rnd() * 0.1, sgn * 0.9).normalize();
    twigs.push({ pts: [base, base.clone().add(dir.clone().multiplyScalar(len * 0.5)), base.clone().add(dir.clone().multiplyScalar(len))], r: 0.07 });
  }
  const needleGeo = new THREE.CylinderGeometry(0.035, 0.06, 1.6, 5);
  needleGeo.translate(0, 0.8, 0);
  let count = 0;
  const per = [];
  twigs.forEach((tw) => {
    const curve = new THREE.CatmullRomCurve3(tw.pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, tw.r, 6), stemMat);
    tube.castShadow = true;
    g.add(tube);
    const n = Math.round(curve.getLength() * 9);
    per.push({ curve, n });
    count += n * 2;
  });
  const inst = new THREE.InstancedMesh(needleGeo, needleMat, count);
  inst.castShadow = true;
  inst.receiveShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();
  let k = 0;
  per.forEach(({ curve, n }) => {
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const p = curve.getPoint(t);
      const tan = curve.getTangent(t);
      for (const side2 of [-1, 1]) {
        const up = new THREE.Vector3(0, 1, 0);
        const perp = new THREE.Vector3().crossVectors(tan, up).normalize().multiplyScalar(side2);
        const dir = perp.clone().multiplyScalar(0.85).add(tan.clone().multiplyScalar(0.45)).add(up.clone().multiplyScalar(0.25 + rnd() * 0.25)).normalize();
        q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        const L = (0.8 + rnd() * 0.35) * (1 - t * 0.3);
        sc.set(1, L, 1);
        m4.compose(p, q, sc);
        inst.setMatrixAt(k++, m4);
      }
    }
  });
  g.add(inst);
  return g;
}

export function orangeSlice({ r = 2.6 } = {}) {
  const s = 512, c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  g.fillStyle = '#b5470e';
  g.beginPath(); g.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f2d39a';
  g.beginPath(); g.arc(s / 2, s / 2, s * 0.45, 0, Math.PI * 2); g.fill();
  const seg = 11;
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2 + 0.03, a1 = ((i + 1) / seg) * Math.PI * 2 - 0.03;
    const grd = g.createRadialGradient(s / 2, s / 2, s * 0.05, s / 2, s / 2, s * 0.42);
    grd.addColorStop(0, '#e89a2c'); grd.addColorStop(1, '#d4631a');
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(s / 2 + Math.cos((a0 + a1) / 2) * s * 0.05, s / 2 + Math.sin((a0 + a1) / 2) * s * 0.05);
    g.arc(s / 2, s / 2, s * 0.42, a0, a1);
    g.closePath();
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.25, 64), [
    new THREE.MeshStandardMaterial({ color: '#b5470e', roughness: 0.6 }),
    new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.35, clearcoat: 0.6 }),
    new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.35, clearcoat: 0.6 }),
  ]);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function starAnise({ r = 1.6 } = {}) {
  const shape = new THREE.Shape();
  const pts = 8;
  for (let i = 0; i <= pts * 2; i++) {
    const a = (i / (pts * 2)) * Math.PI * 2;
    const rr = i % 2 === 0 ? r : r * 0.32;
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.25, bevelEnabled: true, bevelThickness: 0.18, bevelSize: 0.22, bevelSegments: 3 });
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#5a2d16', roughness: 0.75 }));
  m.rotation.x = -Math.PI / 2;
  m.castShadow = true;
  return m;
}

export function cinnamon({ len = 9, r = 0.55 } = {}) {
  const shape = new THREE.Shape();
  // rolled bark: spiral cross-section
  const turns = 1.6, n = 60;
  const outer = [], inner = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = t * turns * Math.PI * 2;
    const rr = r * (0.55 + 0.45 * t);
    outer.push(new THREE.Vector2(Math.cos(a) * rr, Math.sin(a) * rr));
    inner.push(new THREE.Vector2(Math.cos(a) * (rr - 0.09), Math.sin(a) * (rr - 0.09)));
  }
  shape.moveTo(outer[0].x, outer[0].y);
  outer.forEach((p) => shape.lineTo(p.x, p.y));
  inner.reverse().forEach((p) => shape.lineTo(p.x, p.y));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false, curveSegments: 4 });
  geo.translate(0, 0, -len / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#7a3f1d', roughness: 0.85 }));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function candle({ r = 2.2, h = 7, color = '#efe4d6' } = {}) {
  const g = new THREE.Group();
  const wax = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, h, 64),
    new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, transmission: 0.0, sheen: 0.4, sheenColor: new THREE.Color('#fff2e0') })
  );
  wax.position.y = h / 2;
  wax.castShadow = wax.receiveShadow = true;
  g.add(wax);
  const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), new THREE.MeshBasicMaterial({ color: '#1a120c' }));
  wick.position.y = h + 0.2;
  g.add(wick);
  // flame
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd28a').multiplyScalar(3) }));
  flame.scale.set(1, 2.4, 1);
  flame.position.y = h + 0.95;
  g.add(flame);
  const light = new THREE.PointLight('#ffb766', 40, 60, 2);
  light.position.y = h + 1.2;
  g.add(light);
  g.userData.flameY = h + 0.95;
  return g;
}

/** velvet drape: displaced plane */
export function drape({ w = 40, d = 26, color = '#5b1a26', folds = 6, height = 1.6, seed = 2 } = {}) {
  const geo = new THREE.PlaneGeometry(w, d, 220, 160);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const u = (x / w + 0.5), v = (z / d + 0.5);
    let y = Math.sin(u * folds * Math.PI + Math.sin(v * 3 + seed) * 1.6) * height * (0.4 + v * 0.8);
    y += Math.sin(v * 9 + u * 4 + seed) * 0.25;
    y = Math.max(y, -0.2) + height * 0.25;
    p.setY(i, y);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color, roughness: 0.85, sheen: 1, sheenRoughness: 0.35, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.35) }));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** window-frame occluder for gobo shadows */
export function windowGobo({ w = 60, h = 80, bars = 2, rows = 2, thick = 3.2 } = {}) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#000' });
  mat.colorWrite = false;
  const add = (x, y, sw, sh) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, 1), mat);
    m.position.set(x, y, 0);
    m.castShadow = true;
    g.add(m);
  };
  // outer frame large so everything else is shadowed
  const big = 400;
  add(0, h / 2 + big / 2, big * 2, big);
  add(0, -h / 2 - big / 2, big * 2, big);
  add(-w / 2 - big / 2, 0, big, h);
  add(w / 2 + big / 2, 0, big, h);
  for (let i = 1; i <= bars; i++) add(-w / 2 + (i * w) / (bars + 1), 0, thick, h);
  for (let j = 1; j <= rows; j++) add(0, -h / 2 + (j * h) / (rows + 1), w, thick);
  return g;
}

export function placeGobo(scene, light, opts = {}) {
  const gobo = windowGobo(opts);
  const t = opts.t ?? 0.45;
  gobo.position.lerpVectors(light.position, light.target.position, t);
  gobo.lookAt(light.position);
  if (opts.roll) gobo.rotateZ(opts.roll);
  gobo.traverse((o) => { if (o.material) { o.material.depthWrite = false; } });
  gobo.userData.isGobo = true;
  scene.add(gobo);
  return gobo;
}

export function travertine({ size = 1024, base = '#e2d2c0', seed = 4, bands = 70, elong = 1 } = {}) {
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, size, size);
  // horizontal bands
  for (let i = 0; i < bands; i++) {
    const y = rnd() * size, hh = 2 + rnd() * 18;
    g.fillStyle = rnd() > 0.5 ? `rgba(255,250,240,${0.05 + rnd() * 0.08})` : `rgba(120,90,60,${0.03 + rnd() * 0.06})`;
    g.fillRect(0, y, size, hh);
  }
  // pores
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * size, y = rnd() * size, h = 0.6 + rnd() * 1.6, w = elong ? 1 + rnd() ** 3 * 14 : h * (1 + rnd());
    g.fillStyle = `rgba(110,82,58,${0.18 + rnd() * 0.3})`;
    g.beginPath(); g.ellipse(x, y, w, h, 0, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 16000; i++) {
    g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '90,70,50'},${0.04 + rnd() * 0.06})`;
    g.fillRect(rnd() * size, rnd() * size, 1.2, 1.2);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

export function spot(scene, { pos = [-25, 60, 40], target = [0, 8, 0], intensity = 4000, color = '#ffd2a0', angle = 0.4, penumbra = 0.9, shadow = true, radius = 8, decay = 2, distance = 0 } = {}) {
  const l = new THREE.SpotLight(color, intensity, distance, angle, penumbra, decay);
  l.position.set(...pos); l.target.position.set(...target);
  if (shadow) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.radius = radius; l.shadow.blurSamples = 20; l.shadow.bias = -0.0004; l.shadow.camera.near = 5; l.shadow.camera.far = 300; }
  scene.add(l, l.target);
  return l;
}

import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export function renderDOF(renderer, scene, cam, { focus = 80, aperture = 0.0015, maxblur = 0.008 } = {}) {
  const size = renderer.getSize(new THREE.Vector2());
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
  const comp = new EffectComposer(renderer, rt);
  comp.addPass(new RenderPass(scene, cam));
  const bp = new BokehPass(scene, cam, { focus, aperture, maxblur });
  const orig = bp.render.bind(bp);
  bp.render = (...args) => {
    const gobos = scene.children.filter((o) => o.userData.isGobo);
    gobos.forEach((o) => (o.visible = false));
    orig(...args);
    gobos.forEach((o) => (o.visible = true));
  };
  comp.addPass(bp);
  comp.addPass(new OutputPass());
  comp.render();
}

/** big background plane textured with a 2D canvas, placed behind the scene facing the camera */
export function backdropPlane(scene, cam, canvas, dist = 200) {
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  const h = 2 * Math.tan((cam.fov * Math.PI) / 360) * dist * 1.08;
  const w = h * cam.aspect;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, depthWrite: true, fog: false }));
  const dir = new THREE.Vector3(); cam.getWorldDirection(dir);
  m.position.copy(cam.position).add(dir.multiplyScalar(dist));
  m.quaternion.copy(cam.quaternion);
  scene.add(m);
  return m;
}

export function wineBottle({ color = '#0f2a1c', label = '#e9dfd2' } = {}) {
  const g = new THREE.Group();
  const pts = [[0, 0], [3.5, 0], [3.7, 0.3], [3.7, 19], [3.4, 21.5], [2.2, 24.5], [1.45, 27], [1.4, 32], [1.55, 32.3], [1.55, 33], [0, 33]].map(([x, y]) => new THREE.Vector2(x, y));
  const curve = new THREE.SplineCurve(pts);
  const glassMat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, metalness: 0.1 });
  const m = new THREE.Mesh(new THREE.LatheGeometry(curve.getSpacedPoints(160), 96), glassMat);
  m.castShadow = m.receiveShadow = true; g.add(m);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.58, 4, 48), new THREE.MeshStandardMaterial({ color: '#5b1a26', roughness: 0.5 }));
  cap.position.y = 31.2; g.add(cap);
  return g;
}

export function snowGround({ w = 220, d = 160, seed = 6, color = '#f4f6fa' } = {}) {
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const geo = new THREE.PlaneGeometry(w, d, 520, 380);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const bumps = Array.from({ length: 40 }, () => [(rnd() - 0.5) * w, (rnd() - 0.5) * d, 4 + rnd() * 14, 0.3 + rnd() * 1.4]);
  for (let i = 0; i < 260; i++) bumps.push([(rnd() - 0.5) * 120, (rnd() - 0.5) * 80, 0.8 + rnd() * 2.5, 0.08 + rnd() * 0.3]);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    let y = 0;
    for (const [bx, bz, br, bh] of bumps) { const dd = ((x - bx) ** 2 + (z - bz) ** 2) / (br * br); y += bh * Math.exp(-dd); }
    y += Math.sin(x * 0.9 + z * 0.4) * 0.05 + Math.sin(x * 2.3 - z * 1.7) * 0.03;
    p.setY(i, y - 0.6);
  }
  geo.computeVertexNormals();
  // sparkle normal map
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 14000; i++) { g.fillStyle = `rgb(${Math.floor(128 + (rnd() - 0.5) * 200)},${Math.floor(128 + (rnd() - 0.5) * 200)},220)`; g.fillRect(rnd() * 512, rnd() * 512, 1.3, 1.3); }
  const nm = new THREE.CanvasTexture(c); nm.wrapS = nm.wrapT = THREE.RepeatWrapping; nm.repeat.set(30, 22);
  const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.7, normalMap: nm, normalScale: new THREE.Vector2(0.5, 0.5), sheen: 0.6, sheenColor: new THREE.Color('#ffffff'), clearcoat: 0.2, clearcoatRoughness: 0.4 });
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true;
  m.userData.heightAt = (x, z) => { let y = 0; for (const [bx, bz, br, bh] of bumps) { const dd = ((x - bx) ** 2 + (z - bz) ** 2) / (br * br); y += bh * Math.exp(-dd); } return y - 0.6; };
  return m;
}

export function pineCone({ h = 5, r = 1.8, seed = 2 } = {}) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#5a3a22', roughness: 0.8 });
  const scale = new THREE.SphereGeometry(1, 10, 8); scale.scale(0.55, 0.18, 0.45);
  const n = 70;
  for (let i = 0; i < n; i++) {
    const t = i / n; const a = i * 2.39996; const rr = r * Math.sin(Math.PI * (0.12 + t * 0.82)) ;
    const m = new THREE.Mesh(scale, mat);
    m.position.set(Math.cos(a) * rr * 0.8, t * h, Math.sin(a) * rr * 0.8);
    m.rotation.set(0, -a, 0.55);
    m.scale.setScalar(0.7 + Math.sin(Math.PI * t) * 0.6);
    m.castShadow = true; g.add(m);
  }
  return g;
}
