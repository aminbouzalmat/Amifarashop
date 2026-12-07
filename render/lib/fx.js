// 2D post / atmosphere helpers (canvas 2D)
export function rng(seed = 1) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

export function grain(c, amount = 10, seed = 5) {
  const g = c.getContext('2d');
  const W = c.width, H = c.height;
  const tile = document.createElement('canvas'); tile.width = tile.height = 256;
  const tg = tile.getContext('2d'); const id = tg.createImageData(256, 256); const r = rng(seed);
  for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (r() - 0.5) * 2 * amount * 6; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  tg.putImageData(id, 0, 0);
  g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = amount / 40;
  g.fillStyle = g.createPattern(tile, 'repeat'); g.fillRect(0, 0, W, H); g.restore();
}

export function vignette(c, strength = 0.35, color = '0,0,0', inner = 0.45) {
  const g = c.getContext('2d'); const W = c.width, H = c.height;
  const grd = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * inner, W / 2, H / 2, Math.hypot(W, H) / 2);
  grd.addColorStop(0, `rgba(${color},0)`); grd.addColorStop(1, `rgba(${color},${strength})`);
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
}

/** bokeh discs: list of {x,y,r,color,a} in relative units */
export function bokeh(c, { count = 40, seed = 3, colors = ['255,200,120'], minR = 0.01, maxR = 0.05, area = [0, 0, 1, 0.6], alpha = [0.15, 0.6], blur = 0.004, ring = true } = {}) {
  const g = c.getContext('2d'); const W = c.width, H = c.height; const r = rng(seed); const S = Math.min(W, H);
  g.save(); g.globalCompositeOperation = 'screen';
  for (let i = 0; i < count; i++) {
    const x = (area[0] + r() * (area[2] - area[0])) * W, y = (area[1] + r() * (area[3] - area[1])) * H;
    const rad = (minR + r() ** 1.6 * (maxR - minR)) * S; const col = colors[Math.floor(r() * colors.length)];
    const a = alpha[0] + r() * (alpha[1] - alpha[0]);
    g.filter = `blur(${blur * S}px)`;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, `rgba(${col},${a * 0.75})`); grd.addColorStop(ring ? 0.82 : 0.6, `rgba(${col},${a * 0.85})`);
    grd.addColorStop(ring ? 0.93 : 1, `rgba(${col},${ring ? a : 0})`); grd.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

export function glow(c, { x = 0.5, y = 0.5, r = 0.5, color = '255,170,90', a = 0.5 } = {}) {
  const g = c.getContext('2d'); const W = c.width, H = c.height; const S = Math.max(W, H);
  const grd = g.createRadialGradient(x * W, y * H, 0, x * W, y * H, r * S);
  grd.addColorStop(0, `rgba(${color},${a})`); grd.addColorStop(1, `rgba(${color},0)`);
  g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = grd; g.fillRect(0, 0, W, H); g.restore();
}

export function snow(c, { count = 300, seed = 9, minR = 0.0012, maxR = 0.004, alpha = [0.35, 0.9], blurFar = 0.0, area = [0, 0, 1, 1], color = '255,255,255', streak = 0 } = {}) {
  const g = c.getContext('2d'); const W = c.width, H = c.height; const r = rng(seed); const S = Math.min(W, H);
  g.save();
  for (let i = 0; i < count; i++) {
    const x = (area[0] + r() * (area[2] - area[0])) * W, y = (area[1] + r() * (area[3] - area[1])) * H;
    const rad = (minR + r() ** 2.2 * (maxR - minR)) * S; const a = alpha[0] + r() * (alpha[1] - alpha[0]);
    if (blurFar) g.filter = `blur(${blurFar * S * (rad / (maxR * S))}px)`;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, `rgba(${color},${a})`); grd.addColorStop(0.6, `rgba(${color},${a * 0.6})`); grd.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = grd; g.beginPath();
    if (streak) g.ellipse(x, y, rad, rad * (1 + streak), 0.15, 0, Math.PI * 2); else g.arc(x, y, rad, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

export function steam(c, { x = 0.5, y = 0.5, w = 0.08, h = 0.25, seed = 2, a = 0.16, wisps = 5 } = {}) {
  const g = c.getContext('2d'); const W = c.width, H = c.height; const r = rng(seed);
  g.save(); g.globalCompositeOperation = 'screen';
  for (let k = 0; k < wisps; k++) {
    g.filter = `blur(${0.006 * W}px)`;
    g.strokeStyle = `rgba(255,248,240,${a * (0.5 + r() * 0.5)})`; g.lineWidth = (0.006 + r() * 0.01) * W; g.lineCap = 'round';
    g.beginPath(); let px = x * W + (r() - 0.5) * w * W, py = y * H; g.moveTo(px, py);
    const ph = r() * 6, amp = (0.01 + r() * 0.02) * W;
    for (let t = 0; t <= 1; t += 0.04) { g.lineTo(px + Math.sin(t * 7 + ph) * amp * t, py - t * h * H); }
    g.stroke();
  }
  g.restore();
}

export function linear(c, stops, angle = 90) {
  const g = c.getContext('2d'); const W = c.width, H = c.height;
  const a = (angle * Math.PI) / 180; const cx = W / 2, cy = H / 2; const L = Math.abs(W * Math.sin(a)) + Math.abs(H * Math.cos(a));
  const grd = g.createLinearGradient(cx - Math.sin(a) * L / 2, cy + Math.cos(a) * L / 2, cx + Math.sin(a) * L / 2, cy - Math.cos(a) * L / 2);
  stops.forEach(([o, col]) => grd.addColorStop(o, col)); g.fillStyle = grd; g.fillRect(0, 0, W, H);
}
export function band(c, { y0 = 0.05, y1 = 0.2, color = '44,13,20', a = 0.9 } = {}) {
  const g = c.getContext('2d'); const W = c.width, H = c.height;
  const grd = g.createLinearGradient(0, y0 * H, 0, y1 * H);
  grd.addColorStop(0, `rgba(${color},0)`); grd.addColorStop(0.5, `rgba(${color},${a})`); grd.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = grd; g.fillRect(0, y0 * H, W, (y1 - y0) * H);
}
