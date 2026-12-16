// render.js — all canvas painting. Pure function of (level, side, state):
// seeded props, so ORIGINAL and CHANGED are pixel-identical except for the
// 7 defined differences. Layered, shaded, patterned — never flat shapes.
// Giant subject fills the panel; dense environment behind and in front.

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const TAU = Math.PI * 2;
function circ(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } }
function ell(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function grad(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  return g;
}
function rr(c, x, y, w, h, r, fill) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function poly(c, pts, fill) {
  c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); }
}
function glow(c, x, y, r, color, alpha = 0.55) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.save(); c.globalAlpha = alpha; c.fillStyle = g;
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore();
}
function eye(c, x, y, r, iris = '#ffb703') {
  circ(c, x, y, r, '#ffffff');
  circ(c, x, y, r * 0.62, iris);
  circ(c, x, y, r * 0.34, '#14081f');
  circ(c, x - r * 0.22, y - r * 0.26, r * 0.2, '#ffffff');
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.strokeStyle = 'rgba(10,4,30,.55)'; c.lineWidth = r * 0.14; c.stroke();
}
function starShape(c, x, y, r, fill, rot = -Math.PI / 2) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r, a = rot + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fillStyle = fill; c.fill();
}

/* ============================== ENVIRONMENT ============================== */

function skyAndLights(c, W, H, lv, t) {
  c.fillStyle = grad(c, 0, 0, 0, H, [[0, lv.sky[0]], [0.42, lv.sky[1]], [0.72, lv.sky[2]], [1, lv.sky[3]]]);
  c.fillRect(0, 0, W, H);
  const R = rng(lv.seed);
  // stars / snow / bubbles / fireflies depending on world
  const underwater = lv.prop === 'reef';
  for (let i = 0; i < 150; i++) {
    const x = R() * W, y = R() * H * 0.72, r = 0.8 + R() * 2.4;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.7 + i * 1.31));
    c.save(); c.globalAlpha = tw * (underwater ? 0.5 : 0.95);
    circ(c, x, y, underwater ? r * 2.1 : r, underwater ? 'rgba(190,245,255,.8)' : '#fff6d8');
    if (!underwater && i % 17 === 0) starShape(c, x, y, r * 3.4, '#ffeeb8');
    c.restore();
  }
  // aurora ribbons
  if (lv.prop.includes('Aurora') || lv.prop === 'auroraPines') {
    for (let band = 0; band < 3; band++) {
      c.save(); c.globalAlpha = 0.34 - band * 0.08;
      c.beginPath();
      for (let x = -20; x <= W + 20; x += 24) {
        const y = H * (0.1 + band * 0.07) + Math.sin(x / W * 5.2 + band * 1.4 + t * 0.4) * H * 0.045;
        x === -20 ? c.moveTo(x, y) : c.lineTo(x, y);
      }
      for (let x = W + 20; x >= -20; x -= 24) {
        const y = H * (0.24 + band * 0.07) + Math.sin(x / W * 5.2 + band * 1.4 + t * 0.4) * H * 0.045;
        c.lineTo(x, y);
      }
      c.closePath();
      c.fillStyle = grad(c, 0, 0, 0, H * 0.4, [[0, '#37ffb0'], [0.6, '#12c07a'], [1, 'rgba(18,192,122,0)']]);
      c.fill(); c.restore();
    }
  }
  // big moon / sun — a hero disc, never an empty sky
  const sunWorld = ['volcano', 'garden', 'bamboo', 'islandSea'].includes(lv.prop);
  const mx = W * 0.845, my = H * 0.155, mr = W * 0.082;
  glow(c, mx, my, mr * 3.1, sunWorld ? '#ffb703' : '#cfe4ff', 0.5);
  circ(c, mx, my, mr, grad(c, mx - mr, my - mr, mx + mr, my + mr,
    sunWorld ? [[0, '#fff3c4'], [0.55, '#ffb703'], [1, '#ff8500']] : [[0, '#ffffff'], [0.6, '#e8f1ff'], [1, '#b9cdec']]));
  if (!sunWorld) { // moon craters + sleepy face shading
    circ(c, mx - mr * 0.34, my - mr * 0.2, mr * 0.17, 'rgba(150,175,220,.5)');
    circ(c, mx + mr * 0.3, my + mr * 0.36, mr * 0.13, 'rgba(150,175,220,.45)');
    circ(c, mx + mr * 0.42, my - mr * 0.42, mr * 0.1, 'rgba(150,175,220,.4)');
  }
  // fireworks over festival worlds
  if (['lanternCity', 'jungle', 'garden'].includes(lv.prop)) {
    const cols = ['#ffd60a', '#ff5d8f', '#4dd8ff', '#8affc1'];
    [[0.14, 0.13], [0.38, 0.07], [0.63, 0.16]].forEach(([fx, fy], fi) => {
      const cx = fx * W, cy = fy * H, rad = W * (0.055 + fi * 0.012);
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * TAU + fi, rr2 = rad * (0.55 + ((i * 37) % 10) / 16);
        c.save(); c.globalAlpha = 0.85; c.strokeStyle = cols[(i + fi) % 4]; c.lineWidth = W * 0.0032;
        c.beginPath(); c.moveTo(cx + Math.cos(a) * rr2 * 0.55, cy + Math.sin(a) * rr2 * 0.55);
        c.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2); c.stroke();
        circ(c, cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2, W * 0.0038, cols[(i + fi) % 4]);
        c.restore();
      }
    });
  }
  // layered clouds (back pale, front warm-lit)
  for (let layer = 0; layer < 3; layer++) {
    const R2 = rng(lv.seed + layer * 77);
    for (let i = 0; i < 7; i++) {
      const cx = R2() * W, cy = H * (0.06 + layer * 0.13) + R2() * H * 0.08;
      const s = W * (0.07 + R2() * 0.09) * (1 + layer * 0.25);
      c.save(); c.globalAlpha = 0.16 + layer * 0.13;
      const col = layer === 2 ? '#ffd9b0' : '#cdbcf5';
      ell(c, cx, cy, s, s * 0.3, col); ell(c, cx - s * 0.55, cy + s * 0.08, s * 0.62, s * 0.24, col);
      ell(c, cx + s * 0.58, cy + s * 0.06, s * 0.66, s * 0.26, col); ell(c, cx + s * 0.1, cy - s * 0.2, s * 0.55, s * 0.26, col);
      c.restore();
    }
  }
}

function distantLand(c, W, H, lv) {
  const R = rng(lv.seed + 500);
  // far mountain / hill silhouettes, two depths
  [[0.62, 'rgba(24,16,64,.55)', 0.16], [0.72, 'rgba(16,10,48,.8)', 0.13]].forEach(([base, col, amp], li) => {
    c.beginPath(); c.moveTo(0, H * base);
    for (let x = 0; x <= W; x += W / 14) {
      c.lineTo(x, H * base - Math.abs(Math.sin(x / W * (4 + li * 2) + li * 2.2)) * H * amp - R() * H * 0.02);
    }
    c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fillStyle = col; c.fill();
    // snow / rim light on the far ridge
    if (li === 0) {
      c.save(); c.globalAlpha = 0.35; c.strokeStyle = '#ffd9b0'; c.lineWidth = W * 0.003;
      c.beginPath(); c.moveTo(0, H * base);
      for (let x = 0; x <= W; x += W / 14) c.lineTo(x, H * base - Math.abs(Math.sin(x / W * 4)) * H * amp);
      c.stroke(); c.restore();
    }
  });
  // floating islands with waterfalls (sky worlds)
  if (['lanternCity', 'skyFalls', 'cloudSea'].includes(lv.prop)) {
    [[0.1, 0.52, 0.085], [0.9, 0.46, 0.07], [0.68, 0.34, 0.05]].forEach(([fx, fy, fs], ii) => {
      const x = fx * W, y = fy * H, s = fs * W;
      // waterfall first (behind rock)
      c.save(); c.globalAlpha = 0.55;
      c.fillStyle = grad(c, 0, y, 0, y + s * 2.6, [[0, '#bfe9ff'], [1, 'rgba(120,200,255,0)']]);
      c.fillRect(x - s * 0.16, y + s * 0.3, s * 0.32, s * 2.6);
      c.globalAlpha = 0.8; c.fillStyle = '#eaf8ff';
      for (let i = -1; i <= 1; i++) c.fillRect(x + i * s * 0.1 - 1.5, y + s * 0.3, 3, s * (2.1 + ((ii + i + 3) % 3) * 0.3));
      c.restore();
      poly(c, [[x - s, y], [x + s, y], [x + s * 0.42, y + s * 0.85], [x, y + s * 1.25], [x - s * 0.45, y + s * 0.8]],
        grad(c, x, y, x, y + s * 1.25, [[0, '#5a4a8a'], [1, '#241457']]));
      ell(c, x, y, s, s * 0.24, grad(c, x, y - s * 0.24, x, y + s * 0.24, [[0, '#2fae72'], [1, '#14684a']]));
      // tiny house + tree on top
      rr(c, x - s * 0.3, y - s * 0.52, s * 0.55, s * 0.42, 3, '#3a2060');
      poly(c, [[x - s * 0.42, y - s * 0.5], [x - s * 0.02, y - s * 0.82], [x + s * 0.38, y - s * 0.5]], '#c73e5a');
      rr(c, x - s * 0.14, y - s * 0.4, s * 0.16, s * 0.18, 2, '#ffd60a');
      circ(c, x + s * 0.55, y - s * 0.42, s * 0.3, '#1f8a5a');
      circ(c, x + s * 0.42, y - s * 0.3, s * 0.2, '#2fae72');
    });
  }
  if (lv.prop === 'volcano') { // hero volcano behind the phoenix
    const vx = W * 0.5, vy = H * 0.86, vw = W * 0.62, vh = H * 0.52;
    poly(c, [[vx - vw / 2, vy], [vx - vw * 0.13, vy - vh], [vx + vw * 0.13, vy - vh], [vx + vw / 2, vy]],
      grad(c, vx, vy - vh, vx, vy, [[0, '#5e2438'], [1, '#2b0f26']]));
    ell(c, vx, vy - vh, vw * 0.13, H * 0.022, '#ff6b1a');
    glow(c, vx, vy - vh, W * 0.16, '#ff8500', 0.6);
    for (let i = -2; i <= 2; i++) { // lava rivers
      c.beginPath(); c.moveTo(vx + i * vw * 0.045, vy - vh + 4);
      c.bezierCurveTo(vx + i * vw * 0.09, vy - vh * 0.62, vx + i * vw * 0.07, vy - vh * 0.3, vx + i * vw * 0.16, vy);
      c.strokeStyle = i % 2 ? '#ffb703' : '#ff6b1a'; c.lineWidth = W * 0.008; c.lineCap = 'round'; c.stroke();
    }
  }
}

function pagoda(c, x, base, w, h, hue) {
  const tiers = 3 + Math.floor(h / (w * 1.5));
  let y = base, tw = w;
  for (let i = 0; i < tiers; i++) {
    const th = h / tiers;
    rr(c, x - tw / 2, y - th * 0.72, tw, th * 0.72, 3,
      grad(c, x - tw / 2, y - th, x + tw / 2, y, [[0, hue], [1, '#160b38']]));
    // lit windows with mullions
    const cols = Math.max(2, Math.round(tw / 22));
    for (let k = 0; k < cols; k++) {
      const wx = x - tw / 2 + (k + 0.5) * (tw / cols);
      rr(c, wx - tw / cols * 0.26, y - th * 0.58, tw / cols * 0.52, th * 0.4, 2, (k + i) % 3 ? '#ffd60a' : '#ff9a3c');
    }
    // tiled roof with upturned eaves + ridge lines
    const rw = tw * 1.34, ry = y - th * 0.72;
    poly(c, [[x - rw / 2, ry + th * 0.06], [x - rw * 0.34, ry - th * 0.3], [x + rw * 0.34, ry - th * 0.3], [x + rw / 2, ry + th * 0.06], [x + rw * 0.3, ry + th * 0.16], [x - rw * 0.3, ry + th * 0.16]],
      grad(c, x, ry - th * 0.3, x, ry + th * 0.16, [[0, '#8a2b4a'], [1, '#4a1030']]));
    c.save(); c.strokeStyle = 'rgba(255,190,160,.4)'; c.lineWidth = 1.4;
    for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(x + k * rw * 0.11, ry - th * 0.28); c.lineTo(x + k * rw * 0.15, ry + th * 0.1); c.stroke(); }
    c.restore();
    circ(c, x - rw / 2, ry + th * 0.04, 3.2, '#ffb703'); circ(c, x + rw / 2, ry + th * 0.04, 3.2, '#ffb703');
    y -= th * 0.94; tw *= 0.78;
  }
  c.beginPath(); c.moveTo(x, y + 4); c.lineTo(x, y - h * 0.09);
  c.strokeStyle = '#ffb703'; c.lineWidth = 3; c.stroke();
  circ(c, x, y - h * 0.1, 4.5, '#ffd60a'); glow(c, x, y - h * 0.1, 20, '#ffb703', 0.7);
}

function pine(c, x, base, s, snow) {
  rr(c, x - s * 0.05, base - s * 0.3, s * 0.1, s * 0.3, 3, '#4a2c17');
  for (let i = 0; i < 4; i++) {
    const w = s * (0.62 - i * 0.13), y = base - s * (0.22 + i * 0.21);
    poly(c, [[x - w, y], [x, y - s * 0.34], [x + w, y]],
      grad(c, x, y - s * 0.34, x, y, [[0, '#1f8a5a'], [1, '#0c4a34']]));
    if (snow) poly(c, [[x - w * 0.42, y - s * 0.17], [x, y - s * 0.34], [x + w * 0.42, y - s * 0.17], [x, y - s * 0.1]], 'rgba(255,255,255,.92)');
  }
}

function propRow(c, W, H, lv) {
  const R = rng(lv.seed + 900);
  const base = H * 0.865;
  const n = 11;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * (W / n) + (R() - 0.5) * W * 0.03;
    const s = W * (0.055 + R() * 0.05);
    switch (lv.prop) {
      case 'lanternCity': case 'jungle':
        if (i % 3 === 1) pine(c, x, base, s * 1.5, false);
        else pagoda(c, x, base, s * 0.95, s * (1.9 + R() * 1.3), i % 2 ? '#3a2060' : '#2b1a6e');
        break;
      case 'forest': case 'snowAurora': case 'auroraPines':
        pine(c, x, base, s * (1.7 + R()), lv.prop !== 'forest');
        if (i % 4 === 2) { // cabin with warm window
          rr(c, x - s * 0.5, base - s * 0.55, s, s * 0.55, 3, '#4a2c17');
          poly(c, [[x - s * 0.62, base - s * 0.52], [x, base - s * 0.95], [x + s * 0.62, base - s * 0.52]], '#7a3a1a');
          rr(c, x - s * 0.16, base - s * 0.42, s * 0.32, s * 0.3, 2, '#ffd60a');
        }
        break;
      case 'bamboo':
        for (let k = -1; k <= 1; k++) {
          const bx = x + k * s * 0.34, bh = s * (2.4 + R() * 1.6);
          rr(c, bx - s * 0.07, base - bh, s * 0.14, bh, s * 0.06,
            grad(c, bx - s * 0.07, 0, bx + s * 0.07, 0, [[0, '#57b87a'], [0.5, '#2fae72'], [1, '#14684a']]));
          c.strokeStyle = 'rgba(10,60,35,.6)'; c.lineWidth = 2;
          for (let yy = base - bh + s * 0.4; yy < base; yy += s * 0.42) { c.beginPath(); c.moveTo(bx - s * 0.07, yy); c.lineTo(bx + s * 0.07, yy); c.stroke(); }
          for (let lf = 0; lf < 5; lf++) {
            const ly = base - bh + R() * bh * 0.4, dir = lf % 2 ? 1 : -1;
            ell(c, bx + dir * s * 0.3, ly, s * 0.34, s * 0.09, '#3fae6a', dir * 0.6);
          }
        }
        break;
      case 'reef':
        for (let k = 0; k < 4; k++) { // coral branches + anemone
          const cx2 = x + (R() - 0.5) * s, ch = s * (0.7 + R() * 0.9);
          c.strokeStyle = ['#ff6b9d', '#ff9a3c', '#c77dff', '#ff5d5d'][(i + k) % 4];
          c.lineWidth = s * 0.13; c.lineCap = 'round';
          c.beginPath(); c.moveTo(cx2, base);
          c.quadraticCurveTo(cx2 + (R() - 0.5) * s * 0.5, base - ch * 0.6, cx2 + (R() - 0.5) * s * 0.7, base - ch);
          c.stroke(); circ(c, cx2, base - ch * 0.55, s * 0.09, '#ffe3f0');
        }
        ell(c, x, base - s * 0.12, s * 0.55, s * 0.2, '#0e7a8b');
        break;
      case 'garden':
        circ(c, x, base - s * 0.42, s * 0.52, grad(c, x, base - s, x, base, [[0, '#2fae72'], [1, '#14684a']]));
        for (let k = 0; k < 9; k++) {
          const a = R() * TAU, d = R() * s * 0.44;
          circ(c, x + Math.cos(a) * d, base - s * 0.42 + Math.sin(a) * d * 0.8, s * 0.13,
            ['#ff2e88', '#ff6b9d', '#ffd60a', '#ffffff'][(i + k) % 4]);
          circ(c, x + Math.cos(a) * d, base - s * 0.42 + Math.sin(a) * d * 0.8, s * 0.05, '#ffb703');
        }
        if (i % 3 === 0) { rr(c, x - 3, base - s * 1.5, 6, s * 1.1, 3, '#3a2060'); circ(c, x, base - s * 1.58, s * 0.17, '#ffd60a'); glow(c, x, base - s * 1.58, s * 0.55, '#ffb703', 0.65); }
        break;
      case 'volcano':
        poly(c, [[x - s * 0.7, base], [x - s * 0.2, base - s * (0.8 + R())], [x + s * 0.35, base - s * 0.6], [x + s * 0.7, base]], '#38102b');
        circ(c, x, base - s * 0.75, s * 0.1, '#ff6b1a'); glow(c, x, base - s * 0.75, s * 0.5, '#ff8500', 0.55);
        break;
      default: // cloudSea / islandSea / skyFalls: islets, lotus, mini houses
        ell(c, x, base - s * 0.18, s * 0.72, s * 0.3, grad(c, x, base - s * 0.5, x, base, [[0, '#2fae72'], [1, '#14684a']]));
        if (i % 2) pagoda(c, x, base - s * 0.3, s * 0.6, s * 1.25, '#2b1a6e');
        else { circ(c, x, base - s * 0.62, s * 0.34, '#1f8a5a'); circ(c, x - s * 0.3, base - s * 0.45, s * 0.24, '#2fae72'); }
        for (let k = 0; k < 3; k++) { // lotus blooms
          const lx = x + (R() - 0.5) * s * 1.3, ly = base + s * 0.16;
          ell(c, lx, ly, s * 0.2, s * 0.09, '#ff9ecb'); ell(c, lx, ly - s * 0.08, s * 0.1, s * 0.14, '#ff6b9d');
          circ(c, lx, ly - s * 0.06, s * 0.05, '#ffd60a');
        }
    }
  }
}

function groundAndWater(c, W, H, lv, t) {
  const y0 = H * 0.845;
  const snowy = ['snowAurora', 'auroraPines'].includes(lv.prop);
  c.fillStyle = grad(c, 0, y0, 0, H, snowy
    ? [[0, '#ffffff'], [1, '#bcd6ee']]
    : [[0, lv.ground], [1, '#0a0626']]);
  c.beginPath(); c.moveTo(0, y0);
  for (let x = 0; x <= W; x += W / 16) c.lineTo(x, y0 + Math.sin(x / W * 7 + lv.seed) * H * 0.006);
  c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
  if (snowy) { // sparkle drifts
    const R = rng(lv.seed + 31);
    for (let i = 0; i < 40; i++) starShape(c, R() * W, y0 + R() * (H - y0), 3 + R() * 4, 'rgba(255,255,255,.95)');
    return;
  }
  // water shimmer + lantern reflections
  const R = rng(lv.seed + 47);
  for (let i = 0; i < 90; i++) {
    const x = R() * W, y = y0 + 6 + R() * (H - y0 - 12), len = W * (0.012 + R() * 0.045);
    c.save(); c.globalAlpha = 0.16 + R() * 0.4;
    c.strokeStyle = ['#ffd60a', '#ff9a3c', '#9fd8ff', '#ff9ecb'][i % 4];
    c.lineWidth = 2 + R() * 2.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y); c.stroke(); c.restore();
  }
  // boats with sails + lantern (festival / sea worlds)
  if (['lanternCity', 'islandSea', 'cloudSea', 'skyFalls', 'jungle'].includes(lv.prop)) {
    [[0.2, 0.925, 1], [0.76, 0.945, -1]].forEach(([fx, fy, dir]) => {
      const x = fx * W, y = fy * H, s = W * 0.052;
      ell(c, x, y + s * 0.34, s * 1.05, s * 0.13, 'rgba(255,170,60,.28)');
      poly(c, [[x - s, y], [x + s, y], [x + s * 0.66, y + s * 0.42], [x - s * 0.66, y + s * 0.42]],
        grad(c, x, y, x, y + s * 0.42, [[0, '#8a4a22'], [1, '#4a2410']]));
      c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - s * 1.25); c.strokeStyle = '#2b1608'; c.lineWidth = 4; c.stroke();
      poly(c, [[x, y - s * 1.25], [x, y - s * 0.1], [x + dir * s * 0.82, y - s * 0.12]],
        grad(c, x, y - s * 1.25, x, y, [[0, '#fff6e0'], [1, '#ffcf8a']]));
      circ(c, x - dir * s * 0.55, y - s * 0.32, s * 0.2, '#ff5d3c');
      glow(c, x - dir * s * 0.55, y - s * 0.32, s * 0.62, '#ff8500', 0.75);
    });
  }
}

function stringLights(c, W, H, lv) {
  if (!['lanternCity', 'jungle', 'garden', 'forest'].includes(lv.prop)) return;
  const cols = ['#ff5d3c', '#ffd60a', '#ff2e88', '#12c07a', '#4dd8ff'];
  [[0, 0.015, 0.46, 0.1], [1, 0.015, 0.54, 0.1]].forEach(([x0, y0, x1, y1], si) => {
    c.beginPath();
    for (let i = 0; i <= 24; i++) {
      const p = i / 24, x = (x0 + (x1 - x0) * p) * W;
      const y = (y0 + (y1 - y0) * p + Math.sin(p * Math.PI) * 0.055) * H;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.strokeStyle = 'rgba(20,8,40,.8)'; c.lineWidth = 2.4; c.stroke();
    for (let i = 1; i < 9; i++) {
      const p = i / 9, x = (x0 + (x1 - x0) * p) * W;
      const y = (y0 + (y1 - y0) * p + Math.sin(p * Math.PI) * 0.055) * H + H * 0.016;
      const r = W * 0.0135, col = cols[(i + si * 2) % cols.length];
      glow(c, x, y, r * 2.6, col, 0.65);
      ell(c, x, y, r * 0.82, r, col);
      c.strokeStyle = 'rgba(90,20,0,.55)'; c.lineWidth = 1.2;
      [-0.45, 0, 0.45].forEach(o => { c.beginPath(); c.ellipse(x, y, Math.abs(o) * r + 1.5, r, 0, 0, TAU); c.stroke(); });
    }
  });
}

/* ============================== GIANT SUBJECTS ============================== */

function scalesAlong(c, pts, w, colA, colB) {
  pts.forEach(([x, y], i) => {
    if (i % 2) return;
    for (let row = -1; row <= 1; row++) {
      c.beginPath();
      c.arc(x + (row % 2) * w * 0.16, y + row * w * 0.3, w * 0.21, 0.15 * Math.PI, 0.85 * Math.PI);
      c.strokeStyle = row === 0 ? colB : colA; c.lineWidth = w * 0.055; c.stroke();
    }
  });
}

function drawDragon(c, W, H, lv, t) {
  const bob = Math.sin(t * 1.4) * H * 0.006;
  // serpent body: thick shaded ribbon along a sine spine, tail left → head right
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const p = i / 40;
    pts.push([W * (0.055 + p * 0.72), H * (0.47 - p * 0.13) + Math.sin(p * Math.PI * 2.15 + 0.5) * H * 0.085 + bob]);
  }
  const ribbon = (width, style, dy = 0) => {
    c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y + dy) : c.moveTo(x, y + dy));
    c.strokeStyle = style; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  };
  ribbon(W * 0.148, '#043d2c', H * 0.012);                       // drop shade
  ribbon(W * 0.14, grad(c, 0, H * 0.2, 0, H * 0.62, [[0, lv.body[0]], [0.55, '#0a9a68'], [1, lv.body[1]]]));
  ribbon(W * 0.062, grad(c, 0, H * 0.3, 0, H * 0.66, [[0, '#ffeec2'], [1, lv.belly]]), H * 0.042); // belly
  // belly segment lines
  c.save(); c.strokeStyle = 'rgba(160,105,20,.55)'; c.lineWidth = W * 0.004;
  pts.forEach(([x, y], i) => { if (i % 3 === 0) { c.beginPath(); c.moveTo(x - W * 0.026, y + H * 0.02); c.quadraticCurveTo(x, y + H * 0.058, x + W * 0.026, y + H * 0.02); c.stroke(); } });
  c.restore();
  scalesAlong(c, pts, W * 0.13, 'rgba(4,80,55,.5)', 'rgba(140,255,205,.45)');
  // dorsal fins: gold-teal spikes along the spine
  pts.forEach(([x, y], i) => {
    if (i % 3 || i < 2) return;
    const s = W * (0.026 + 0.014 * Math.sin(i / 40 * Math.PI));
    poly(c, [[x - s * 0.7, y - W * 0.058], [x + s * 0.15, y - W * 0.058 - s * 1.5], [x + s * 0.85, y - W * 0.052]],
      grad(c, x, y - W * 0.06 - s * 1.5, x, y, [[0, '#ffd60a'], [1, '#0a9a68']]));
  });
  // tail flame fin
  const [tx, ty] = pts[0];
  [[-1.5, '#ff5d3c'], [-1.05, '#ff9a3c'], [-0.62, '#ffd60a']].forEach(([k, col], i) => {
    c.beginPath();
    c.moveTo(tx + W * 0.01, ty);
    c.quadraticCurveTo(tx + W * 0.026 * k, ty - H * (0.1 - i * 0.018), tx + W * 0.04 * k, ty - H * (0.035 - i * 0.03));
    c.quadraticCurveTo(tx + W * 0.024 * k, ty + H * 0.045, tx + W * 0.01, ty + H * 0.02);
    c.fillStyle = col; c.fill();
  });
  // legs with claws
  [[0.3, 1], [0.63, 1]].forEach(([fx]) => {
    const p = pts[Math.round(((fx - 0.055) / 0.72) * 40)];
    const hx = p[0], hy = p[1] + H * 0.055;
    c.beginPath(); c.moveTo(hx, hy);
    c.quadraticCurveTo(hx + W * 0.045, hy + H * 0.075, hx + W * 0.02, hy + H * 0.135);
    c.strokeStyle = lv.body[1]; c.lineWidth = W * 0.042; c.lineCap = 'round'; c.stroke();
    c.beginPath(); c.moveTo(hx, hy);
    c.quadraticCurveTo(hx + W * 0.04, hy + H * 0.07, hx + W * 0.018, hy + H * 0.13);
    c.strokeStyle = lv.body[0]; c.lineWidth = W * 0.03; c.stroke();
    for (let k = -1; k <= 1; k++) // ivory claws
      poly(c, [[hx + W * 0.02 + k * W * 0.016, hy + H * 0.135], [hx + W * (0.032 + k * 0.02), hy + H * 0.185], [hx + W * 0.032 + k * W * 0.016, hy + H * 0.135]], '#fff6e0');
  });
  // flaming pearl near the front claw
  const px = W * 0.705, py = H * 0.545 + bob;
  glow(c, px, py, W * 0.075, '#ffb703', 0.85);
  circ(c, px, py, W * 0.03, grad(c, px - 20, py - 20, px + 24, py + 24, [[0, '#ffffff'], [0.5, '#ffd60a'], [1, '#ff8500']]));
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * TAU + t * 0.8;
    poly(c, [[px + Math.cos(a) * W * 0.032, py + Math.sin(a) * W * 0.032],
             [px + Math.cos(a + 0.32) * W * 0.055, py + Math.sin(a + 0.32) * W * 0.055],
             [px + Math.cos(a + 0.6) * W * 0.032, py + Math.sin(a + 0.6) * W * 0.032]], i % 2 ? '#ff9a3c' : '#ffd60a');
  }
  /* ---- HEAD: the hero, big and readable ---- */
  const hx = W * 0.815, hy = H * 0.295 + bob, hs = W * 0.105;
  // mane spikes behind skull
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.72 + i * 0.14), len = hs * (0.95 + (i % 3) * 0.28);
    poly(c, [[hx + Math.cos(a) * hs * 0.55, hy + Math.sin(a) * hs * 0.55],
             [hx + Math.cos(a + 0.16) * len, hy + Math.sin(a + 0.16) * len],
             [hx + Math.cos(a + 0.34) * hs * 0.55, hy + Math.sin(a + 0.34) * hs * 0.55]],
      ['#ff5d3c', '#ff9a3c', '#ffd60a'][i % 3]);
  }
  // horns (gold, ringed, swept back)
  [[-0.32, -1], [0.18, -1]].forEach(([ox]) => {
    c.beginPath(); c.moveTo(hx + ox * hs, hy - hs * 0.62);
    c.quadraticCurveTo(hx + (ox - 0.55) * hs, hy - hs * 1.35, hx + (ox - 1.05) * hs, hy - hs * 1.28);
    c.strokeStyle = '#e8a81c'; c.lineWidth = hs * 0.21; c.lineCap = 'round'; c.stroke();
    c.beginPath(); c.moveTo(hx + ox * hs, hy - hs * 0.64);
    c.quadraticCurveTo(hx + (ox - 0.5) * hs, hy - hs * 1.3, hx + (ox - 0.98) * hs, hy - hs * 1.24);
    c.strokeStyle = '#ffd60a'; c.lineWidth = hs * 0.12; c.stroke();
    c.beginPath(); c.moveTo(hx + (ox - 0.42) * hs, hy - hs * 1.02);
    c.lineTo(hx + (ox - 0.3) * hs, hy - hs * 1.42);
    c.strokeStyle = '#ffd60a'; c.lineWidth = hs * 0.1; c.stroke();
  });
  // skull + snout
  ell(c, hx, hy, hs * 0.92, hs * 0.8, grad(c, hx - hs, hy - hs, hx + hs, hy + hs, [[0, '#2ee6a0'], [0.55, lv.body[0]], [1, lv.body[1]]]), -0.12);
  rr(c, hx + hs * 0.28, hy - hs * 0.18, hs * 1.02, hs * 0.62, hs * 0.3,
    grad(c, hx, hy - hs * 0.2, hx, hy + hs * 0.5, [[0, '#35d99a'], [1, '#0a8a5e']]));
  ell(c, hx + hs * 1.16, hy + hs * 0.06, hs * 0.2, hs * 0.3, '#0a8a5e');
  circ(c, hx + hs * 1.14, hy - hs * 0.04, hs * 0.085, '#043d2c');       // nostril
  circ(c, hx + hs * 1.2, hy + hs * 0.2, hs * 0.07, '#043d2c');
  // smoke curls from nostril
  c.save(); c.strokeStyle = 'rgba(255,240,220,.75)'; c.lineWidth = hs * 0.07; c.lineCap = 'round';
  c.beginPath(); c.moveTo(hx + hs * 1.28, hy - hs * 0.06);
  c.bezierCurveTo(hx + hs * 1.62, hy - hs * 0.3, hx + hs * 1.4, hy - hs * 0.62, hx + hs * 1.72, hy - hs * 0.78);
  c.stroke(); c.restore();
  // open jaw, teeth, tongue
  poly(c, [[hx + hs * 0.3, hy + hs * 0.42], [hx + hs * 1.24, hy + hs * 0.4], [hx + hs * 1.05, hy + hs * 0.86], [hx + hs * 0.42, hy + hs * 0.8]], '#7a1030');
  ell(c, hx + hs * 0.78, hy + hs * 0.72, hs * 0.34, hs * 0.15, '#ff5d8f', -0.15);
  for (let i = 0; i < 5; i++)
    poly(c, [[hx + hs * (0.42 + i * 0.19), hy + hs * 0.42], [hx + hs * (0.5 + i * 0.19), hy + hs * 0.66], [hx + hs * (0.58 + i * 0.19), hy + hs * 0.42]], '#ffffff');
  poly(c, [[hx + hs * 1.08, hy + hs * 0.4], [hx + hs * 1.18, hy + hs * 0.78], [hx + hs * 1.28, hy + hs * 0.4]], '#ffffff'); // fang
  // beard + whiskers (long, flowing)
  c.save(); c.lineCap = 'round';
  [[0.9, 1.5, '#fff3d6', 0.09], [1.05, 1.15, '#ffd60a', 0.07]].forEach(([ox, len, col, lw]) => {
    c.beginPath(); c.moveTo(hx + hs * ox, hy + hs * 0.18);
    c.bezierCurveTo(hx + hs * (ox + len * 0.5), hy - hs * 0.15, hx + hs * (ox + len * 0.75), hy + hs * 0.55, hx + hs * (ox + len), hy + hs * 0.3);
    c.strokeStyle = col; c.lineWidth = hs * lw; c.stroke();
  });
  for (let i = 0; i < 4; i++) {
    c.beginPath(); c.moveTo(hx + hs * (0.35 + i * 0.16), hy + hs * 0.78);
    c.quadraticCurveTo(hx + hs * (0.3 + i * 0.18), hy + hs * 1.25, hx + hs * (0.42 + i * 0.15), hy + hs * 1.5);
    c.strokeStyle = i % 2 ? '#ffd60a' : '#fff3d6'; c.lineWidth = hs * 0.075; c.stroke();
  }
  c.restore();
  // eye + fierce brow + cheek fin
  poly(c, [[hx - hs * 0.62, hy + hs * 0.1], [hx - hs * 1.15, hy + hs * 0.42], [hx - hs * 0.55, hy + hs * 0.52]], '#ff9a3c');
  poly(c, [[hx - hs * 0.6, hy + hs * 0.3], [hx - hs * 1.02, hy + hs * 0.66], [hx - hs * 0.42, hy + hs * 0.66]], '#ffd60a');
  eye(c, hx + hs * 0.18, hy - hs * 0.3, hs * 0.3, '#ffb703');
  c.beginPath(); c.moveTo(hx - hs * 0.18, hy - hs * 0.62); c.lineTo(hx + hs * 0.52, hy - hs * 0.44);
  c.strokeStyle = '#043d2c'; c.lineWidth = hs * 0.17; c.lineCap = 'round'; c.stroke();
  circ(c, hx + hs * 0.05, hy + hs * 0.28, hs * 0.14, 'rgba(255,120,90,.55)'); // cheek blush
}

function drawKoi(c, W, H, lv, t) {
  const cx = W * 0.5, cy = H * 0.44 + Math.sin(t * 1.3) * H * 0.008;
  // flowing tail + fins (translucent layers)
  [[-0.34, -0.16, '#ffb26b'], [-0.4, 0.05, '#ff9f2e'], [-0.32, 0.24, '#ffd9a0']].forEach(([ox, oy, col]) => {
    c.save(); c.globalAlpha = 0.85; c.beginPath();
    c.moveTo(cx - W * 0.2, cy);
    c.quadraticCurveTo(cx + ox * W, cy + oy * H - H * 0.12, cx + (ox - 0.09) * W, cy + oy * H);
    c.quadraticCurveTo(cx + ox * W, cy + oy * H + H * 0.12, cx - W * 0.2, cy + H * 0.03);
    c.fillStyle = col; c.fill(); c.restore();
  });
  ell(c, cx, cy, W * 0.3, H * 0.185, grad(c, cx, cy - H * 0.19, cx, cy + H * 0.19, [[0, '#ffd9a0'], [0.45, lv.body[0]], [1, lv.body[1]]]), -0.08);
  // red/white patches + scale arcs
  [[-0.12, -0.07, 0.09], [0.06, 0.06, 0.11], [0.16, -0.08, 0.07], [-0.02, -0.12, 0.06]].forEach(([ox, oy, r], i) =>
    ell(c, cx + ox * W, cy + oy * H, r * W, r * H * 0.72, i % 2 ? '#fff6e8' : '#e63946', 0.4));
  c.save(); c.strokeStyle = 'rgba(150,60,0,.35)'; c.lineWidth = W * 0.004;
  for (let i = 0; i < 9; i++) for (let j = -2; j <= 2; j++) {
    c.beginPath(); c.arc(cx - W * 0.2 + i * W * 0.052, cy + j * H * 0.062 + (i % 2) * H * 0.03, W * 0.03, 0.2, Math.PI - 0.2); c.stroke();
  }
  c.restore();
  ell(c, cx - W * 0.02, cy + H * 0.17, W * 0.09, H * 0.05, '#ffb26b', 0.7);  // pectoral fin
  ell(c, cx + W * 0.05, cy - H * 0.185, W * 0.1, H * 0.045, '#ff9f2e', -0.25); // dorsal
  eye(c, cx + W * 0.2, cy - H * 0.055, W * 0.032, '#3a1c00');
  ell(c, cx + W * 0.295, cy + H * 0.03, W * 0.028, H * 0.045, '#e63946');     // lips
  c.save(); c.strokeStyle = '#fff3d6'; c.lineWidth = W * 0.006; c.lineCap = 'round';
  [[-0.02], [0.09]].forEach(([oy]) => {
    c.beginPath(); c.moveTo(cx + W * 0.29, cy + oy * H);
    c.quadraticCurveTo(cx + W * 0.38, cy + oy * H - H * 0.05, cx + W * 0.42, cy + oy * H + H * 0.03); c.stroke();
  });
  c.restore();
  circ(c, cx + W * 0.16, cy + H * 0.05, W * 0.026, 'rgba(255,90,90,.6)');
}

function drawTurtle(c, W, H, lv) {
  const cx = W * 0.47, cy = H * 0.55;
  ell(c, cx - W * 0.3, cy + H * 0.13, W * 0.11, H * 0.055, lv.body[1], 0.65); // flippers
  ell(c, cx + W * 0.28, cy + H * 0.15, W * 0.12, H * 0.06, lv.body[1], -0.6);
  ell(c, cx - W * 0.26, cy - H * 0.1, W * 0.09, H * 0.045, lv.body[0], -0.7);
  // shell dome with hex plates
  c.beginPath(); c.ellipse(cx, cy, W * 0.34, H * 0.27, 0, Math.PI, TAU); c.closePath();
  c.fillStyle = grad(c, cx, cy - H * 0.27, cx, cy, [[0, '#3fae6a'], [0.6, lv.body[0]], [1, lv.body[1]]]); c.fill();
  c.save(); c.beginPath(); c.ellipse(cx, cy, W * 0.34, H * 0.27, 0, Math.PI, TAU); c.clip();
  c.strokeStyle = 'rgba(8,60,35,.65)'; c.lineWidth = W * 0.005;
  for (let row = 0; row < 4; row++) for (let col = -4; col <= 4; col++) {
    const hx2 = cx + col * W * 0.082 + (row % 2) * W * 0.041, hy2 = cy - H * 0.035 - row * H * 0.062;
    c.beginPath();
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.52; const px = hx2 + Math.cos(a) * W * 0.045, py = hy2 + Math.sin(a) * H * 0.04; k ? c.lineTo(px, py) : c.moveTo(px, py); }
    c.closePath(); c.stroke();
    if ((row + col) % 3 === 0) { c.fillStyle = 'rgba(255,214,10,.28)'; c.fill(); }
  }
  c.restore();
  ell(c, cx, cy + H * 0.02, W * 0.35, H * 0.075, '#0e5a3c'); // shell rim
  // village on the shell: pagoda, houses, lighthouse, trees
  pagoda(c, cx - W * 0.13, cy - H * 0.2, W * 0.075, H * 0.24, '#2b1a6e');
  rr(c, cx + W * 0.02, cy - H * 0.3, W * 0.045, H * 0.13, 4, '#ffffff');
  [[0, '#e63946'], [0.045, '#ffffff'], [0.09, '#e63946']].forEach(([o, col]) =>
    c.fillRect(cx + W * 0.02, cy - H * (0.3 - o), W * 0.045, H * 0.045));
  circ(c, cx + W * 0.042, cy - H * 0.325, W * 0.02, '#ffd60a'); glow(c, cx + W * 0.042, cy - H * 0.325, W * 0.07, '#ffb703', 0.8);
  pine(c, cx + W * 0.16, cy - H * 0.16, W * 0.09, false);
  pine(c, cx - W * 0.26, cy - H * 0.1, W * 0.07, false);
  // head
  const hx = cx + W * 0.4, hy = cy - H * 0.06;
  ell(c, hx - W * 0.05, hy + H * 0.03, W * 0.07, H * 0.055, lv.body[0], 0.4);
  ell(c, hx, hy, W * 0.075, H * 0.085, grad(c, hx, hy - H * 0.09, hx, hy + H * 0.09, [[0, '#57c98a'], [1, lv.body[1]]]));
  eye(c, hx + W * 0.028, hy - H * 0.025, W * 0.024, '#14684a');
  c.beginPath(); c.arc(hx + W * 0.035, hy + H * 0.028, W * 0.03, 0.15, Math.PI * 0.75);
  c.strokeStyle = '#0c4a34'; c.lineWidth = W * 0.006; c.lineCap = 'round'; c.stroke();
  circ(c, hx - W * 0.01, hy + H * 0.035, W * 0.02, 'rgba(255,120,120,.6)');
  starShape(c, hx - W * 0.01, hy - H * 0.1, W * 0.026, '#ffd60a'); // star hairpin
}

function drawPhoenix(c, W, H, lv, t) {
  const cx = W * 0.5, cy = H * 0.42;
  // tail ribbons
  for (let i = -3; i <= 3; i++) {
    c.beginPath(); c.moveTo(cx + i * W * 0.02, cy + H * 0.14);
    c.bezierCurveTo(cx + i * W * 0.09, cy + H * 0.3, cx + i * W * 0.13 + Math.sin(t * 2 + i) * W * 0.012, cy + H * 0.38, cx + i * W * 0.1, cy + H * 0.47);
    c.strokeStyle = ['#ffd60a', '#ff9a3c', '#ff5d3c', '#c1121f'][(i + 3) % 4];
    c.lineWidth = W * 0.02; c.lineCap = 'round'; c.stroke();
    circ(c, cx + i * W * 0.1, cy + H * 0.475, W * 0.014, '#ffd60a');
  }
  // wings: layered feather fans
  [-1, 1].forEach(dir => {
    for (let layer = 0; layer < 3; layer++) {
      for (let i = 0; i < 6; i++) {
        const a = dir * (0.25 + i * 0.21) - Math.PI / 2 + dir * layer * 0.06;
        const len = W * (0.34 - layer * 0.07 - i * 0.016);
        const x0 = cx + dir * W * 0.045, y0 = cy - H * 0.02 + layer * H * 0.035;
        const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len * 0.82;
        c.beginPath(); c.moveTo(x0, y0);
        c.quadraticCurveTo((x0 + x1) / 2 + dir * W * 0.03, (y0 + y1) / 2 - H * 0.03, x1, y1);
        c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + H * 0.035, x0, y0 + H * 0.05);
        c.fillStyle = [['#c1121f', '#e63946'], ['#ff6b1a', '#ff9a3c'], ['#ffb703', '#ffd60a']][layer][i % 2];
        c.fill();
      }
    }
  });
  // body + neck + head
  ell(c, cx, cy + H * 0.05, W * 0.085, H * 0.16, grad(c, cx, cy - H * 0.12, cx, cy + H * 0.22, [[0, '#ffd60a'], [0.5, lv.body[0]], [1, lv.body[1]]]));
  c.save(); c.strokeStyle = 'rgba(255,240,200,.6)'; c.lineWidth = W * 0.004;
  for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(cx, cy - H * 0.02 + i * H * 0.04, W * (0.055 - i * 0.004), 0.25, Math.PI - 0.25); c.stroke(); }
  c.restore();
  const hx = cx + W * 0.035, hy = cy - H * 0.17;
  c.beginPath(); c.moveTo(cx, cy - H * 0.06); c.quadraticCurveTo(cx + W * 0.05, cy - H * 0.13, hx, hy + H * 0.03);
  c.strokeStyle = lv.body[0]; c.lineWidth = W * 0.055; c.lineCap = 'round'; c.stroke();
  ell(c, hx, hy, W * 0.052, H * 0.062, grad(c, hx, hy - H * 0.06, hx, hy + H * 0.06, [[0, '#ffd60a'], [1, '#ff7b1c']]), 0.25);
  for (let i = 0; i < 5; i++) { // crest flames
    const a = -Math.PI * (0.55 + i * 0.16);
    poly(c, [[hx + Math.cos(a) * W * 0.03, hy + Math.sin(a) * H * 0.045],
             [hx + Math.cos(a) * W * 0.085, hy + Math.sin(a) * H * 0.13],
             [hx + Math.cos(a + 0.3) * W * 0.03, hy + Math.sin(a + 0.3) * H * 0.045]],
      ['#ff5d3c', '#ffd60a', '#ff9a3c'][i % 3]);
  }
  poly(c, [[hx + W * 0.04, hy - H * 0.012], [hx + W * 0.115, hy + H * 0.018], [hx + W * 0.038, hy + H * 0.045]], '#ffb703'); // beak
  eye(c, hx + W * 0.018, hy - H * 0.018, W * 0.017, '#7a1030');
  circ(c, hx - W * 0.012, hy + H * 0.028, W * 0.016, 'rgba(255,90,90,.65)');
}

function drawWhale(c, W, H, lv, t) {
  const cx = W * 0.48, cy = H * 0.46 + Math.sin(t * 1.1) * H * 0.008;
  // tail fluke
  poly(c, [[cx - W * 0.3, cy - H * 0.02], [cx - W * 0.45, cy - H * 0.17], [cx - W * 0.4, cy + H * 0.01], [cx - W * 0.45, cy + H * 0.15], [cx - W * 0.3, cy + H * 0.06]],
    grad(c, cx - W * 0.45, cy, cx - W * 0.28, cy, [[0, lv.body[1]], [1, lv.body[0]]]));
  ell(c, cx, cy, W * 0.34, H * 0.2, grad(c, cx, cy - H * 0.2, cx, cy + H * 0.2, [[0, '#8fc3ee'], [0.45, lv.body[0]], [1, lv.body[1]]]), -0.05);
  // belly + pleats
  c.save(); c.beginPath(); c.ellipse(cx + W * 0.03, cy + H * 0.075, W * 0.29, H * 0.125, -0.05, 0, TAU); c.clip();
  c.fillStyle = grad(c, cx, cy, cx, cy + H * 0.2, [[0, '#ffffff'], [1, lv.belly]]); c.fillRect(cx - W * 0.35, cy, W * 0.7, H * 0.22);
  c.strokeStyle = 'rgba(70,120,180,.5)'; c.lineWidth = W * 0.004;
  for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(cx - W * 0.24 + i * W * 0.07, cy + H * 0.03); c.quadraticCurveTo(cx - W * 0.22 + i * W * 0.07, cy + H * 0.13, cx - W * 0.18 + i * W * 0.07, cy + H * 0.19); c.stroke(); }
  c.restore();
  // spots + fin
  const R = rng(lv.seed + 8);
  for (let i = 0; i < 26; i++) circ(c, cx - W * 0.28 + R() * W * 0.55, cy - H * 0.16 + R() * H * 0.14, W * (0.006 + R() * 0.012), 'rgba(255,255,255,.5)');
  ell(c, cx + W * 0.02, cy + H * 0.17, W * 0.1, H * 0.045, lv.body[1], 0.55);
  // village + lanterns riding on the back
  pagoda(c, cx - W * 0.14, cy - H * 0.155, W * 0.062, H * 0.17, '#2b1a6e');
  pine(c, cx + W * 0.05, cy - H * 0.17, W * 0.075, false);
  [[-0.24, -0.13], [0.16, -0.15], [0.26, -0.1]].forEach(([ox, oy], i) => {
    const x = cx + ox * W, y = cy + oy * H;
    c.beginPath(); c.moveTo(x, y + H * 0.05); c.lineTo(x, y); c.strokeStyle = '#2b1608'; c.lineWidth = 3; c.stroke();
    circ(c, x, y - H * 0.015, W * 0.018, ['#ff5d3c', '#ffd60a', '#ff2e88'][i]);
    glow(c, x, y - H * 0.015, W * 0.05, '#ffb703', 0.7);
  });
  // spout
  c.save(); c.strokeStyle = 'rgba(200,240,255,.9)'; c.lineWidth = W * 0.007; c.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    c.beginPath(); c.moveTo(cx + W * 0.2, cy - H * 0.17);
    c.quadraticCurveTo(cx + W * (0.2 + i * 0.045), cy - H * 0.3, cx + W * (0.2 + i * 0.075), cy - H * 0.24);
    c.stroke(); circ(c, cx + W * (0.2 + i * 0.075), cy - H * 0.235, W * 0.009, '#dff4ff');
  }
  c.restore();
  eye(c, cx + W * 0.24, cy - H * 0.01, W * 0.028, '#123a6e');
  c.beginPath(); c.arc(cx + W * 0.26, cy + H * 0.045, W * 0.055, 0.2, Math.PI * 0.7);
  c.strokeStyle = '#123a6e'; c.lineWidth = W * 0.007; c.lineCap = 'round'; c.stroke();
  circ(c, cx + W * 0.19, cy + H * 0.055, W * 0.024, 'rgba(255,140,170,.65)');
}

function drawOwl(c, W, H, lv) {
  const cx = W * 0.5, cy = H * 0.47;
  // branch
  c.beginPath(); c.moveTo(W * 0.08, H * 0.8); c.quadraticCurveTo(cx, H * 0.86, W * 0.94, H * 0.78);
  c.strokeStyle = '#4a2c17'; c.lineWidth = W * 0.035; c.lineCap = 'round'; c.stroke();
  c.beginPath(); c.moveTo(W * 0.2, H * 0.815); c.quadraticCurveTo(W * 0.14, H * 0.72, W * 0.1, H * 0.68);
  c.lineWidth = W * 0.018; c.stroke();
  const R = rng(lv.seed + 12);
  for (let i = 0; i < 22; i++) ell(c, W * (0.06 + R() * 0.88), H * (0.66 + R() * 0.16), W * 0.02, H * 0.012, i % 2 ? '#1f8a5a' : '#2fae72', R() * 3);
  // wings (layered feathers)
  [-1, 1].forEach(dir => {
    for (let i = 0; i < 5; i++)
      ell(c, cx + dir * W * (0.19 + i * 0.012), cy - H * 0.06 + i * H * 0.075, W * 0.085, H * 0.11,
        ['#5e3a22', '#7a4a2a', '#8f5c33'][i % 3], dir * 0.35);
  });
  // body + belly scallops
  ell(c, cx, cy, W * 0.21, H * 0.3, grad(c, cx, cy - H * 0.3, cx, cy + H * 0.3, [[0, '#c98f5c'], [0.5, lv.body[0]], [1, lv.body[1]]]));
  ell(c, cx, cy + H * 0.13, W * 0.14, H * 0.19, grad(c, cx, cy, cx, cy + H * 0.32, [[0, '#fff3dc'], [1, lv.belly]]));
  c.save(); c.strokeStyle = 'rgba(140,90,40,.55)'; c.lineWidth = W * 0.004;
  for (let row = 0; row < 6; row++) for (let col = -2; col <= 2; col++) {
    c.beginPath(); c.arc(cx + col * W * 0.05 + (row % 2) * W * 0.025, cy + H * 0.02 + row * H * 0.05, W * 0.026, 0.2, Math.PI - 0.2); c.stroke();
  }
  c.restore();
  // ear tufts + face discs + huge eyes
  [-1, 1].forEach(dir => poly(c, [[cx + dir * W * 0.1, cy - H * 0.26], [cx + dir * W * 0.2, cy - H * 0.42], [cx + dir * W * 0.185, cy - H * 0.2]], lv.body[1]));
  ell(c, cx - W * 0.082, cy - H * 0.16, W * 0.095, H * 0.115, '#f5e3c8');
  ell(c, cx + W * 0.082, cy - H * 0.16, W * 0.095, H * 0.115, '#f5e3c8');
  eye(c, cx - W * 0.082, cy - H * 0.17, W * 0.052, '#ffb703');
  eye(c, cx + W * 0.082, cy - H * 0.17, W * 0.052, '#ffb703');
  poly(c, [[cx - W * 0.028, cy - H * 0.085], [cx + W * 0.028, cy - H * 0.085], [cx, cy - H * 0.02]], '#ff9a3c'); // beak
  circ(c, cx - W * 0.15, cy - H * 0.07, W * 0.026, 'rgba(255,130,130,.55)');
  circ(c, cx + W * 0.15, cy - H * 0.07, W * 0.026, 'rgba(255,130,130,.55)');
  starShape(c, cx + W * 0.16, cy - H * 0.3, W * 0.028, '#ffd60a'); // star clip
  // feet gripping branch
  [-1, 1].forEach(dir => {
    for (let k = -1; k <= 1; k++) {
      c.beginPath(); c.moveTo(cx + dir * W * 0.07 + k * W * 0.02, cy + H * 0.3);
      c.quadraticCurveTo(cx + dir * W * 0.07 + k * W * 0.03, cy + H * 0.345, cx + dir * W * 0.07 + k * W * 0.022, cy + H * 0.36);
      c.strokeStyle = '#ffb703'; c.lineWidth = W * 0.011; c.lineCap = 'round'; c.stroke();
    }
  });
  // fireflies
  for (let i = 0; i < 26; i++) {
    const x = R() * W, y = H * (0.15 + R() * 0.65);
    glow(c, x, y, W * 0.02, '#d8ff8a', 0.8); circ(c, x, y, 2.6, '#f4ffb8');
  }
}

function drawFox(c, W, H, lv) {
  const cx = W * 0.47, cy = H * 0.52;
  // giant curled tail with white tip
  c.beginPath(); c.moveTo(cx + W * 0.12, cy + H * 0.22);
  c.bezierCurveTo(cx + W * 0.42, cy + H * 0.3, cx + W * 0.46, cy - H * 0.08, cx + W * 0.3, cy - H * 0.14);
  c.bezierCurveTo(cx + W * 0.36, cy + H * 0.06, cx + W * 0.3, cy + H * 0.16, cx + W * 0.14, cy + H * 0.13);
  c.closePath(); c.fillStyle = grad(c, cx, cy - H * 0.15, cx, cy + H * 0.3, [[0, '#ffffff'], [0.6, lv.body[0]], [1, lv.body[1]]]); c.fill();
  ell(c, cx + W * 0.335, cy - H * 0.1, W * 0.075, H * 0.09, '#ffffff', 0.5);
  c.save(); c.strokeStyle = 'rgba(150,175,210,.6)'; c.lineWidth = W * 0.004;
  for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(cx + W * 0.3, cy + H * 0.05, W * (0.05 + i * 0.028), -0.6, 1.8); c.stroke(); }
  c.restore();
  // sitting body + chest
  ell(c, cx, cy + H * 0.1, W * 0.185, H * 0.24, grad(c, cx, cy - H * 0.14, cx, cy + H * 0.34, [[0, '#ffffff'], [1, lv.body[1]]]));
  ell(c, cx, cy + H * 0.14, W * 0.11, H * 0.18, '#ffffff');
  ell(c, cx - W * 0.13, cy + H * 0.31, W * 0.085, H * 0.045, lv.body[1]); // paws
  ell(c, cx + W * 0.1, cy + H * 0.32, W * 0.085, H * 0.045, lv.body[1]);
  // scarf (accent) with stripes + fringe
  rr(c, cx - W * 0.13, cy - H * 0.115, W * 0.26, H * 0.075, H * 0.035, lv.accent);
  c.save(); c.fillStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i < 5; i++) c.fillRect(cx - W * 0.11 + i * W * 0.05, cy - H * 0.115, W * 0.018, H * 0.075);
  c.restore();
  rr(c, cx + W * 0.07, cy - H * 0.05, W * 0.07, H * 0.17, 8, lv.accent);
  c.strokeStyle = lv.accent; c.lineWidth = 4;
  for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(cx + W * (0.08 + i * 0.018), cy + H * 0.12); c.lineTo(cx + W * (0.08 + i * 0.018), cy + H * 0.16); c.stroke(); }
  // head: ears, cheeks, snout
  const hy = cy - H * 0.24;
  [-1, 1].forEach(dir => {
    poly(c, [[cx + dir * W * 0.055, hy - H * 0.07], [cx + dir * W * 0.16, hy - H * 0.235], [cx + dir * W * 0.175, hy - H * 0.02]],
      grad(c, cx, hy - H * 0.235, cx, hy, [[0, lv.body[1]], [1, '#ffffff']]));
    poly(c, [[cx + dir * W * 0.095, hy - H * 0.09], [cx + dir * W * 0.145, hy - H * 0.185], [cx + dir * W * 0.15, hy - H * 0.05]], '#ffb3c8');
  });
  ell(c, cx, hy, W * 0.17, H * 0.145, grad(c, cx, hy - H * 0.15, cx, hy + H * 0.15, [[0, '#ffffff'], [1, '#dce8f5']]));
  ell(c, cx - W * 0.13, hy + H * 0.06, W * 0.07, H * 0.07, '#ffffff', 0.5); // cheek fluff
  ell(c, cx + W * 0.13, hy + H * 0.06, W * 0.07, H * 0.07, '#ffffff', -0.5);
  ell(c, cx, hy + H * 0.075, W * 0.075, H * 0.06, '#ffffff');
  ell(c, cx, hy + H * 0.045, W * 0.026, H * 0.02, '#2b2b3a'); // nose
  c.beginPath(); c.arc(cx, hy + H * 0.07, W * 0.032, 0.2, Math.PI - 0.2);
  c.strokeStyle = '#5a6a82'; c.lineWidth = W * 0.005; c.lineCap = 'round'; c.stroke();
  [-1, 1].forEach(dir => { // happy closed eyes
    c.beginPath(); c.arc(cx + dir * W * 0.082, hy - H * 0.015, W * 0.032, Math.PI * 1.08, Math.PI * 1.92);
    c.strokeStyle = '#2b2b3a'; c.lineWidth = W * 0.009; c.lineCap = 'round'; c.stroke();
    circ(c, cx + dir * W * 0.125, hy + H * 0.045, W * 0.028, 'rgba(255,140,170,.65)');
  });
  circ(c, cx, hy - H * 0.115, W * 0.02, lv.accent); glow(c, cx, hy - H * 0.115, W * 0.05, lv.accent, 0.7); // forehead gem
}

function drawPeacock(c, W, H, lv) {
  const cx = W * 0.5, cy = H * 0.62;
  // tail fan: three arcs of eye feathers filling the panel
  for (let ring = 0; ring < 3; ring++) {
    const n = 9 + ring * 4, len = H * (0.52 - ring * 0.1);
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (0.06 + 0.88 * (i / (n - 1))) + Math.PI; // fan upward
      const x1 = cx + Math.cos(a) * len * 1.06, y1 = cy + Math.sin(a) * len;
      c.beginPath(); c.moveTo(cx, cy);
      c.quadraticCurveTo(cx + Math.cos(a) * len * 0.55, cy + Math.sin(a) * len * 0.55, x1, y1);
      c.strokeStyle = ring % 2 ? '#0e7a5a' : '#12a06a'; c.lineWidth = W * 0.012; c.lineCap = 'round'; c.stroke();
      // barbs
      c.save(); c.globalAlpha = 0.5; c.strokeStyle = '#37d68a'; c.lineWidth = 2;
      for (let k = 1; k <= 4; k++) {
        const bx = cx + Math.cos(a) * len * k / 5.4, by = cy + Math.sin(a) * len * k / 5.4;
        c.beginPath(); c.moveTo(bx - W * 0.022, by + H * 0.014); c.lineTo(bx + W * 0.022, by - H * 0.014); c.stroke();
      }
      c.restore();
      // eye spot: gold → teal → royal blue
      ell(c, x1, y1, W * 0.034, H * 0.048, '#ffd60a', a + Math.PI / 2);
      ell(c, x1, y1, W * 0.026, H * 0.037, '#12c07a', a + Math.PI / 2);
      ell(c, x1, y1, W * 0.017, H * 0.026, '#0e9bb5', a + Math.PI / 2);
      ell(c, x1, y1, W * 0.009, H * 0.015, '#1d2f9e', a + Math.PI / 2);
    }
  }
  // body, neck, head, crest
  ell(c, cx, cy + H * 0.02, W * 0.095, H * 0.13, grad(c, cx, cy - H * 0.11, cx, cy + H * 0.15, [[0, '#37d6e0'], [0.5, lv.body[0]], [1, lv.body[1]]]));
  c.save(); c.strokeStyle = 'rgba(190,250,255,.65)'; c.lineWidth = W * 0.004;
  for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(cx, cy - H * 0.05 + i * H * 0.04, W * 0.06, 0.3, Math.PI - 0.3); c.stroke(); }
  c.restore();
  const hy = cy - H * 0.19;
  c.beginPath(); c.moveTo(cx, cy - H * 0.05); c.quadraticCurveTo(cx + W * 0.02, cy - H * 0.13, cx, hy + H * 0.03);
  c.strokeStyle = lv.body[0]; c.lineWidth = W * 0.05; c.lineCap = 'round'; c.stroke();
  ell(c, cx, hy, W * 0.045, H * 0.055, grad(c, cx, hy - H * 0.06, cx, hy + H * 0.06, [[0, '#37d6e0'], [1, lv.body[1]]]));
  for (let i = -2; i <= 2; i++) {
    c.beginPath(); c.moveTo(cx, hy - H * 0.045); c.lineTo(cx + i * W * 0.026, hy - H * 0.125);
    c.strokeStyle = '#0e9bb5'; c.lineWidth = 3.4; c.stroke();
    circ(c, cx + i * W * 0.026, hy - H * 0.135, W * 0.013, '#ffd60a');
  }
  poly(c, [[cx + W * 0.035, hy - H * 0.01], [cx + W * 0.095, hy + H * 0.015], [cx + W * 0.033, hy + H * 0.038]], '#5a6a82');
  eye(c, cx + W * 0.016, hy - H * 0.016, W * 0.015, '#0b2a4a');
  circ(c, cx - W * 0.02, hy + H * 0.026, W * 0.014, 'rgba(255,140,170,.7)');
  [-1, 1].forEach(dir => { // legs
    c.beginPath(); c.moveTo(cx + dir * W * 0.035, cy + H * 0.13); c.lineTo(cx + dir * W * 0.04, cy + H * 0.22);
    c.strokeStyle = '#8a6a3a'; c.lineWidth = W * 0.009; c.lineCap = 'round'; c.stroke();
  });
}

function drawOctopus(c, W, H, lv, t) {
  const cx = W * 0.5, cy = H * 0.4;
  // tentacles first (behind head), suckers along each
  for (let i = 0; i < 8; i++) {
    const dir = i < 4 ? -1 : 1, k = i % 4;
    const x0 = cx + dir * W * (0.05 + k * 0.055), y0 = cy + H * 0.16;
    const x1 = cx + dir * W * (0.16 + k * 0.085), y1 = cy + H * (0.34 + (k % 2) * 0.07);
    const x2 = cx + dir * W * (0.1 + k * 0.1), y2 = cy + H * (0.44 + Math.sin(t * 2 + i) * 0.012);
    c.beginPath(); c.moveTo(x0, y0);
    c.bezierCurveTo(x1, y0 + H * 0.08, x1, y1, x2, y2);
    c.strokeStyle = i % 2 ? lv.body[0] : lv.body[1];
    c.lineWidth = W * (0.052 - k * 0.006); c.lineCap = 'round'; c.stroke();
    for (let s = 1; s <= 4; s++) {
      const p = s / 5, sx = x0 + (x2 - x0) * p + Math.sin(p * 3) * W * 0.02, sy = y0 + (y2 - y0) * p;
      circ(c, sx, sy, W * 0.011, 'rgba(255,220,245,.85)');
    }
  }
  // head dome + spots + shine
  ell(c, cx, cy, W * 0.21, H * 0.24, grad(c, cx - W * 0.2, cy - H * 0.24, cx + W * 0.2, cy + H * 0.24, [[0, '#d66ac8'], [0.5, lv.body[0]], [1, lv.body[1]]]));
  const R = rng(lv.seed + 21);
  for (let i = 0; i < 30; i++) {
    const a = R() * TAU, d = R() * 0.85;
    circ(c, cx + Math.cos(a) * W * 0.19 * d, cy + Math.sin(a) * H * 0.21 * d - H * 0.03, W * (0.008 + R() * 0.016), 'rgba(255,190,240,.5)');
  }
  ell(c, cx - W * 0.09, cy - H * 0.14, W * 0.06, H * 0.09, 'rgba(255,255,255,.35)', 0.5);
  // bow + pearl necklace
  [[-1], [1]].forEach(([dir]) => ell(c, cx + W * 0.13 + dir * W * 0.035, cy - H * 0.21, W * 0.04, H * 0.028, '#ff2e88', dir * 0.5));
  circ(c, cx + W * 0.13, cy - H * 0.21, W * 0.018, '#ffd60a');
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.18 + 0.64 * i / 8);
    circ(c, cx + Math.cos(a) * W * 0.15, cy + H * 0.1 + Math.sin(a) * H * 0.09, W * 0.014,
      grad(c, cx, cy, cx, cy + H * 0.2, [[0, '#ffffff'], [1, '#c9b8e8']]));
  }
  eye(c, cx - W * 0.082, cy - H * 0.01, W * 0.042, '#3a0a4a');
  eye(c, cx + W * 0.082, cy - H * 0.01, W * 0.042, '#3a0a4a');
  c.beginPath(); c.arc(cx, cy + H * 0.055, W * 0.045, 0.25, Math.PI - 0.25);
  c.strokeStyle = '#3a0a4a'; c.lineWidth = W * 0.008; c.lineCap = 'round'; c.stroke();
  circ(c, cx - W * 0.14, cy + H * 0.06, W * 0.03, 'rgba(255,120,190,.65)');
  circ(c, cx + W * 0.14, cy + H * 0.06, W * 0.03, 'rgba(255,120,190,.65)');
  // little fish friends
  [[0.14, 0.3, 1], [0.87, 0.24, -1], [0.8, 0.62, -1]].forEach(([fx, fy, dir], i) => {
    const x = fx * W, y = fy * H, s = W * 0.035;
    ell(c, x, y, s, s * 0.55, ['#ffd60a', '#4dd8ff', '#ff9a3c'][i]);
    poly(c, [[x - dir * s, y], [x - dir * s * 1.7, y - s * 0.6], [x - dir * s * 1.7, y + s * 0.6]], ['#ffb703', '#2196f3', '#ff6b1a'][i]);
    circ(c, x + dir * s * 0.45, y - s * 0.12, s * 0.14, '#10203a');
  });
}

function drawDeer(c, W, H, lv) {
  const cx = W * 0.46, cy = H * 0.56;
  // legs
  [[-0.16, 0], [-0.1, 0.02], [0.13, 0], [0.19, 0.02]].forEach(([ox, oy]) => {
    c.beginPath(); c.moveTo(cx + ox * W, cy + H * 0.1);
    c.lineTo(cx + ox * W + W * 0.012, cy + H * (0.3 + oy));
    c.strokeStyle = lv.body[1]; c.lineWidth = W * 0.032; c.lineCap = 'round'; c.stroke();
    rr(c, cx + ox * W - W * 0.008, cy + H * (0.29 + oy), W * 0.04, H * 0.028, 4, '#3a2410');
  });
  ell(c, cx, cy, W * 0.26, H * 0.165, grad(c, cx, cy - H * 0.17, cx, cy + H * 0.17, [[0, '#d69a5c'], [0.55, lv.body[0]], [1, lv.body[1]]]), -0.04);
  ell(c, cx - W * 0.02, cy + H * 0.07, W * 0.2, H * 0.1, 'rgba(245,227,200,.85)'); // belly
  const R = rng(lv.seed + 33);
  for (let i = 0; i < 34; i++) circ(c, cx - W * 0.23 + R() * W * 0.46, cy - H * 0.13 + R() * H * 0.16, W * (0.008 + R() * 0.013), 'rgba(255,246,230,.85)');
  poly(c, [[cx - W * 0.25, cy - H * 0.06], [cx - W * 0.33, cy + H * 0.03], [cx - W * 0.24, cy + H * 0.07]], '#f5e3c8'); // tail
  // neck + head
  const hx = cx + W * 0.31, hy = cy - H * 0.27;
  c.beginPath(); c.moveTo(cx + W * 0.17, cy - H * 0.06);
  c.quadraticCurveTo(cx + W * 0.27, cy - H * 0.18, hx - W * 0.02, hy + H * 0.05);
  c.strokeStyle = lv.body[0]; c.lineWidth = W * 0.095; c.lineCap = 'round'; c.stroke();
  // antlers with hanging lanterns (the signature!)
  [-1, 1].forEach(dir => {
    const ax = hx + dir * W * 0.035, ay = hy - H * 0.07;
    c.save(); c.strokeStyle = '#e8dcc4'; c.lineCap = 'round';
    c.lineWidth = W * 0.016;
    c.beginPath(); c.moveTo(ax, ay);
    c.bezierCurveTo(ax + dir * W * 0.06, ay - H * 0.09, ax + dir * W * 0.13, ay - H * 0.13, ax + dir * W * 0.17, ay - H * 0.19);
    c.stroke();
    c.lineWidth = W * 0.011;
    [[0.05, 0.065, 0.1, 0.13], [0.1, 0.11, 0.16, 0.155], [0.14, 0.155, 0.2, 0.19]].forEach(([x0, y0, x1, y1]) => {
      c.beginPath(); c.moveTo(ax + dir * W * x0, ay - H * y0);
      c.quadraticCurveTo(ax + dir * W * (x0 + 0.03), ay - H * (y0 + 0.05), ax + dir * W * x1, ay - H * y1);
      c.stroke();
    });
    c.restore();
    [[0.1, 0.13, '#ff5d3c'], [0.16, 0.155, '#ffd60a'], [0.2, 0.19, '#ff2e88']].forEach(([ox, oy, col]) => {
      const lx = ax + dir * W * ox, ly = ay - H * oy + H * 0.045;
      c.beginPath(); c.moveTo(lx, ly - H * 0.045); c.lineTo(lx, ly - H * 0.018);
      c.strokeStyle = '#2b1608'; c.lineWidth = 2.4; c.stroke();
      glow(c, lx, ly, W * 0.045, col, 0.75);
      ell(c, lx, ly, W * 0.017, H * 0.026, col);
    });
  });
  [-1, 1].forEach(dir => ell(c, hx + dir * W * 0.075, hy - H * 0.045, W * 0.045, H * 0.028, lv.body[0], dir * 0.7)); // ears
  ell(c, hx, hy, W * 0.085, H * 0.1, grad(c, hx, hy - H * 0.1, hx, hy + H * 0.1, [[0, '#d69a5c'], [1, lv.body[1]]]), 0.18);
  ell(c, hx + W * 0.055, hy + H * 0.045, W * 0.05, H * 0.045, '#f5e3c8', 0.3); // muzzle
  ell(c, hx + W * 0.095, hy + H * 0.03, W * 0.02, H * 0.016, '#2b1608');
  eye(c, hx + W * 0.02, hy - H * 0.025, W * 0.026, '#3a2410');
  circ(c, hx - W * 0.03, hy + H * 0.04, W * 0.022, 'rgba(255,140,140,.6)');
  // scarf
  rr(c, cx + W * 0.19, cy - H * 0.155, W * 0.13, H * 0.055, H * 0.026, '#e0113c');
  rr(c, cx + W * 0.26, cy - H * 0.11, W * 0.05, H * 0.13, 7, '#e0113c');
}

function drawPanda(c, W, H, lv) {
  const cx = W * 0.5, cy = H * 0.55;
  ell(c, cx - W * 0.19, cy + H * 0.24, W * 0.1, H * 0.06, '#2b2b3a', 0.4);  // feet
  ell(c, cx + W * 0.19, cy + H * 0.24, W * 0.1, H * 0.06, '#2b2b3a', -0.4);
  ell(c, cx, cy + H * 0.08, W * 0.23, H * 0.24, grad(c, cx, cy - H * 0.16, cx, cy + H * 0.32, [[0, '#ffffff'], [1, lv.body[1]]]));
  ell(c, cx, cy + H * 0.13, W * 0.155, H * 0.17, '#ffffff'); // belly
  // arms: one waving, one holding bamboo
  ell(c, cx - W * 0.235, cy - H * 0.1, W * 0.07, H * 0.15, '#2b2b3a', 0.65);
  circ(c, cx - W * 0.31, cy - H * 0.22, W * 0.052, '#2b2b3a');
  ell(c, cx + W * 0.23, cy + H * 0.05, W * 0.07, H * 0.14, '#2b2b3a', -0.55);
  const bx = cx + W * 0.3;
  rr(c, bx - W * 0.016, cy - H * 0.2, W * 0.032, H * 0.42, W * 0.014,
    grad(c, bx - W * 0.016, 0, bx + W * 0.016, 0, [[0, '#57b87a'], [1, '#14684a']]));
  c.strokeStyle = 'rgba(10,60,35,.7)'; c.lineWidth = 3;
  for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(bx - W * 0.016, cy - H * 0.14 + i * H * 0.09); c.lineTo(bx + W * 0.016, cy - H * 0.14 + i * H * 0.09); c.stroke(); }
  for (let i = 0; i < 6; i++) ell(c, bx + (i % 2 ? 1 : -1) * W * 0.055, cy - H * (0.2 - i * 0.035), W * 0.06, H * 0.018, '#2fae72', (i % 2 ? 1 : -1) * 0.55);
  circ(c, cx + W * 0.27, cy + H * 0.12, W * 0.05, '#2b2b3a'); // paw on bamboo
  // head
  const hy = cy - H * 0.24;
  circ(c, cx - W * 0.145, hy - H * 0.1, W * 0.068, '#2b2b3a'); // ears
  circ(c, cx + W * 0.145, hy - H * 0.1, W * 0.068, '#2b2b3a');
  circ(c, cx - W * 0.145, hy - H * 0.1, W * 0.034, '#4a4a5e');
  circ(c, cx + W * 0.145, hy - H * 0.1, W * 0.034, '#4a4a5e');
  ell(c, cx, hy, W * 0.185, H * 0.165, grad(c, cx, hy - H * 0.17, cx, hy + H * 0.17, [[0, '#ffffff'], [1, '#e4e4d8']]));
  [-1, 1].forEach(dir => {
    ell(c, cx + dir * W * 0.078, hy - H * 0.02, W * 0.048, H * 0.068, '#2b2b3a', dir * -0.35); // eye patches
    circ(c, cx + dir * W * 0.072, hy - H * 0.028, W * 0.021, '#ffffff');
    circ(c, cx + dir * W * 0.072, hy - H * 0.028, W * 0.012, '#14081f');
    circ(c, cx + dir * W * 0.066, hy - H * 0.04, W * 0.005, '#ffffff');
    circ(c, cx + dir * W * 0.135, hy + H * 0.055, W * 0.03, 'rgba(255,140,170,.6)');
  });
  ell(c, cx, hy + H * 0.045, W * 0.03, H * 0.021, '#2b2b3a'); // nose
  c.beginPath(); c.arc(cx, hy + H * 0.062, W * 0.038, 0.25, Math.PI - 0.25);
  c.strokeStyle = '#2b2b3a'; c.lineWidth = W * 0.006; c.lineCap = 'round'; c.stroke();
  // flower on ear
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU;
    circ(c, cx + W * 0.17 + Math.cos(a) * W * 0.024, hy - H * 0.135 + Math.sin(a) * H * 0.026, W * 0.02, '#ff9ecb');
  }
  circ(c, cx + W * 0.17, hy - H * 0.135, W * 0.015, '#ffd60a');
}

function drawTiger(c, W, H, lv) {
  const cx = W * 0.48, cy = H * 0.58;
  // striped tail curling up with lantern tip
  c.beginPath(); c.moveTo(cx - W * 0.24, cy + H * 0.05);
  c.bezierCurveTo(cx - W * 0.42, cy, cx - W * 0.44, cy - H * 0.26, cx - W * 0.33, cy - H * 0.34);
  c.strokeStyle = lv.body[0]; c.lineWidth = W * 0.045; c.lineCap = 'round'; c.stroke();
  c.save(); c.strokeStyle = '#2b1608'; c.lineWidth = W * 0.047; c.setLineDash([W * 0.02, W * 0.055]);
  c.beginPath(); c.moveTo(cx - W * 0.24, cy + H * 0.05);
  c.bezierCurveTo(cx - W * 0.42, cy, cx - W * 0.44, cy - H * 0.26, cx - W * 0.33, cy - H * 0.34);
  c.stroke(); c.restore();
  circ(c, cx - W * 0.33, cy - H * 0.37, W * 0.026, '#ff5d3c'); glow(c, cx - W * 0.33, cy - H * 0.37, W * 0.07, '#ff8500', 0.8);
  // legs + body
  [[-0.17], [-0.09], [0.14], [0.21]].forEach(([ox], i) => {
    rr(c, cx + ox * W - W * 0.032, cy + H * 0.08, W * 0.064, H * 0.22, W * 0.028, i % 2 ? lv.body[1] : lv.body[0]);
    ell(c, cx + ox * W + W * 0.012, cy + H * 0.3, W * 0.05, H * 0.032, '#fff3d6');
  });
  ell(c, cx, cy, W * 0.28, H * 0.175, grad(c, cx, cy - H * 0.18, cx, cy + H * 0.18, [[0, '#ffb26b'], [0.5, lv.body[0]], [1, lv.body[1]]]), -0.03);
  ell(c, cx, cy + H * 0.08, W * 0.21, H * 0.105, 'rgba(255,243,214,.92)');
  // body stripes
  c.save(); c.strokeStyle = '#2b1608'; c.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const x = cx - W * 0.22 + i * W * 0.062;
    c.lineWidth = W * (0.014 + (i % 3) * 0.004);
    c.beginPath(); c.moveTo(x, cy - H * 0.155 + Math.abs(i - 3.5) * H * 0.012);
    c.quadraticCurveTo(x + W * 0.018, cy - H * 0.05, x + W * 0.006, cy + H * 0.045); c.stroke();
  }
  c.restore();
  // giant head
  const hx = cx + W * 0.3, hy = cy - H * 0.16, hs = W * 0.14;
  [-1, 1].forEach(dir => {
    circ(c, hx + dir * hs * 0.68, hy - hs * 0.78, hs * 0.34, lv.body[1]);
    circ(c, hx + dir * hs * 0.68, hy - hs * 0.78, hs * 0.18, '#ffb3c8');
  });
  ell(c, hx, hy, hs, hs * 0.92, grad(c, hx, hy - hs, hx, hy + hs, [[0, '#ffb26b'], [0.55, lv.body[0]], [1, lv.body[1]]]));
  ell(c, hx - hs * 0.78, hy + hs * 0.34, hs * 0.42, hs * 0.5, '#fff3d6', 0.4); // cheek ruffs
  ell(c, hx + hs * 0.78, hy + hs * 0.34, hs * 0.42, hs * 0.5, '#fff3d6', -0.4);
  ell(c, hx, hy + hs * 0.42, hs * 0.58, hs * 0.44, '#fff3d6'); // muzzle
  // forehead 王 stripes
  c.save(); c.strokeStyle = '#2b1608'; c.lineCap = 'round'; c.lineWidth = hs * 0.11;
  [[-0.34, 0.3], [0, 0.42], [0.34, 0.3]].forEach(([ox, len]) => {
    c.beginPath(); c.moveTo(hx + ox * hs, hy - hs * 0.88); c.lineTo(hx + ox * hs * 0.8, hy - hs * (0.88 - len)); c.stroke();
  });
  c.beginPath(); c.moveTo(hx - hs * 0.36, hy - hs * 0.52); c.lineTo(hx + hs * 0.36, hy - hs * 0.52); c.stroke();
  [-1, 1].forEach(dir => {
    c.lineWidth = hs * 0.09;
    c.beginPath(); c.moveTo(hx + dir * hs * 0.92, hy - hs * 0.2); c.lineTo(hx + dir * hs * 0.62, hy - hs * 0.08); c.stroke();
    c.beginPath(); c.moveTo(hx + dir * hs * 0.95, hy + hs * 0.12); c.lineTo(hx + dir * hs * 0.66, hy + hs * 0.2); c.stroke();
  });
  c.restore();
  eye(c, hx - hs * 0.38, hy - hs * 0.14, hs * 0.19, '#12a06a');
  eye(c, hx + hs * 0.38, hy - hs * 0.14, hs * 0.19, '#12a06a');
  poly(c, [[hx - hs * 0.17, hy + hs * 0.26], [hx + hs * 0.17, hy + hs * 0.26], [hx, hy + hs * 0.46]], '#e0113c'); // nose
  c.beginPath(); c.arc(hx, hy + hs * 0.48, hs * 0.3, 0.3, Math.PI - 0.3);
  c.strokeStyle = '#2b1608'; c.lineWidth = hs * 0.07; c.lineCap = 'round'; c.stroke();
  poly(c, [[hx - hs * 0.3, hy + hs * 0.58], [hx - hs * 0.2, hy + hs * 0.82], [hx - hs * 0.1, hy + hs * 0.6]], '#ffffff'); // fangs
  poly(c, [[hx + hs * 0.1, hy + hs * 0.6], [hx + hs * 0.2, hy + hs * 0.82], [hx + hs * 0.3, hy + hs * 0.58]], '#ffffff');
  c.save(); c.strokeStyle = 'rgba(255,250,240,.9)'; c.lineWidth = 3; c.lineCap = 'round';
  [-1, 1].forEach(dir => [-0.06, 0.05, 0.16].forEach(oy => {
    c.beginPath(); c.moveTo(hx + dir * hs * 0.42, hy + hs * (0.4 + oy));
    c.lineTo(hx + dir * hs * 1.25, hy + hs * (0.34 + oy * 1.7)); c.stroke();
  }));
  c.restore();
}

const SUBJECTS = {
  dragon: drawDragon, koi: drawKoi, turtle: drawTurtle, phoenix: drawPhoenix,
  whale: drawWhale, owl: drawOwl, fox: drawFox, peacock: drawPeacock,
  octopus: drawOctopus, deer: drawDeer, panda: drawPanda, tiger: drawTiger,
};

/* ============================== DIFFERENCE OBJECTS ============================== */
// Big, integrated festival objects. Variant comes from scenes.js data.

function patternOverlay(c, x, y, r, pat) {
  if (!pat) return;
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
  c.fillStyle = 'rgba(255,255,255,.85)';
  if (pat === 'dots') {
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++)
      circ(c, x + i * r * 0.42 + (j % 2) * r * 0.2, y + j * r * 0.42, r * 0.11, 'rgba(255,255,255,.85)');
  } else {
    for (let i = -3; i <= 3; i++) c.fillRect(x - r, y + i * r * 0.34 - r * 0.08, r * 2, r * 0.16);
  }
  c.restore();
}

function drawDiffObject(c, W, H, d, v) {
  const x = d.x * W, y = d.y * H, r = d.r * W * (v.s || 1);
  if (!v.show) { // empty hook/string where the object hangs in the twin panel
    c.save(); c.strokeStyle = 'rgba(255,240,210,.65)'; c.lineWidth = 2.6; c.setLineDash([5, 6]);
    c.beginPath(); c.moveTo(x, y - r * 1.5); c.lineTo(x, y - r * 0.55); c.stroke();
    c.beginPath(); c.arc(x, y - r * 0.45, r * 0.14, 0, TAU); c.stroke();
    c.restore(); return;
  }
  const col = v.c;
  switch (d.kind) {
    case 'lantern': {
      c.beginPath(); c.moveTo(x, y - r * 1.65); c.lineTo(x, y - r * 0.95);
      c.strokeStyle = 'rgba(30,14,50,.85)'; c.lineWidth = 3; c.stroke();
      glow(c, x, y, r * 2.1, col, 0.75);
      ell(c, x, y, r * 0.84, r, grad(c, x - r, y - r, x + r, y + r, [[0, '#ffffff'], [0.35, col], [1, col]]));
      c.save(); c.strokeStyle = 'rgba(90,20,0,.5)'; c.lineWidth = 2;
      [-0.62, -0.32, 0, 0.32, 0.62].forEach(o => { c.beginPath(); c.ellipse(x, y, Math.max(2, Math.abs(o) * r), r, 0, 0, TAU); c.stroke(); });
      c.restore();
      patternOverlay(c, x, y, r * 0.8, v.pat);
      rr(c, x - r * 0.34, y - r * 1.12, r * 0.68, r * 0.2, 4, '#7a2d00');
      rr(c, x - r * 0.34, y + r * 0.92, r * 0.68, r * 0.2, 4, '#7a2d00');
      c.strokeStyle = '#ffd60a'; c.lineWidth = 3.4; c.lineCap = 'round';
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * r * 0.13, y + r * 1.12); c.lineTo(x + i * r * 0.17, y + r * 1.5); c.stroke(); }
      c.fillStyle = '#fff7e6'; c.font = `900 ${r * 0.78}px "Trebuchet MS",sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.save(); c.shadowColor = 'rgba(0,0,0,.65)'; c.shadowBlur = 5; c.fillText(v.t, x, y + 2); c.restore();
      break;
    }
    case 'sign': {
      rr(c, x - r * 0.09, y + r * 0.3, r * 0.18, r * 1.25, 4, '#4a2c17');
      glow(c, x, y, r * 1.7, '#ffb703', 0.4);
      rr(c, x - r * 1.18, y - r * 0.72, r * 2.36, r * 1.44, r * 0.22,
        grad(c, x, y - r * 0.72, x, y + r * 0.72, [[0, col], [1, '#2b1a6e']]));
      c.save(); c.strokeStyle = '#ffd60a'; c.lineWidth = r * 0.09;
      c.beginPath(); c.roundRect(x - r * 1.05, y - r * 0.6, r * 2.1, r * 1.2, r * 0.16); c.stroke(); c.restore();
      patternOverlay(c, x, y, r * 0.62, v.pat);
      circ(c, x - r * 0.92, y - r * 0.46, r * 0.09, '#ffd60a'); circ(c, x + r * 0.92, y - r * 0.46, r * 0.09, '#ffd60a');
      c.fillStyle = '#ffffff'; c.font = `900 ${Math.min(r * 0.72, (r * 3.6) / Math.max(2, v.t.length))}px "Trebuchet MS",sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.save(); c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 6; c.fillText(v.t, x, y + 2); c.restore();
      break;
    }
    case 'gem': {
      glow(c, x, y, r * 1.9, col, 0.7);
      const pts = [[x, y - r * 1.05], [x + r * 0.78, y - r * 0.3], [x + r * 0.45, y + r * 0.95], [x - r * 0.45, y + r * 0.95], [x - r * 0.78, y - r * 0.3]];
      poly(c, pts, grad(c, x - r, y - r, x + r, y + r, [[0, '#ffffff'], [0.4, col], [1, col]]));
      poly(c, [[x, y - r * 1.05], [x + r * 0.78, y - r * 0.3], [x, y + r * 0.1]], 'rgba(255,255,255,.45)');
      poly(c, [[x - r * 0.78, y - r * 0.3], [x, y + r * 0.1], [x - r * 0.45, y + r * 0.95]], 'rgba(0,0,0,.22)');
      c.save(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2.4;
      c.beginPath(); pts.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py)); c.closePath(); c.stroke();
      c.beginPath(); c.moveTo(x - r * 0.78, y - r * 0.3); c.lineTo(x + r * 0.78, y - r * 0.3); c.stroke(); c.restore();
      patternOverlay(c, x, y, r * 0.55, v.pat);
      starShape(c, x + r * 0.52, y - r * 0.72, r * 0.3, '#ffffff');
      starShape(c, x - r * 0.6, y + r * 0.4, r * 0.2, '#fff6d8');
      break;
    }
    case 'kite': {
      c.save(); c.strokeStyle = 'rgba(255,250,240,.8)'; c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(x, y + r * 0.9);
      c.quadraticCurveTo(x - r * 0.5, y + r * 1.5, x - r * 0.15, y + r * 2.05); c.stroke(); c.restore();
      for (let i = 0; i < 3; i++) { // tail bows
        const bx = x - r * (0.32 - i * 0.09), by = y + r * (1.25 + i * 0.36);
        poly(c, [[bx, by], [bx - r * 0.3, by - r * 0.16], [bx - r * 0.3, by + r * 0.16]], i % 2 ? '#ffd60a' : col);
        poly(c, [[bx, by], [bx + r * 0.3, by - r * 0.16], [bx + r * 0.3, by + r * 0.16]], i % 2 ? col : '#ffd60a');
      }
      poly(c, [[x, y - r * 1.1], [x + r * 0.82, y], [x, y + r * 0.95], [x - r * 0.82, y]],
        grad(c, x, y - r * 1.1, x, y + r, [[0, col], [1, col]]));
      poly(c, [[x, y - r * 1.1], [x + r * 0.82, y], [x, y]], 'rgba(255,255,255,.38)');
      poly(c, [[x, y], [x - r * 0.82, y], [x, y + r * 0.95]], 'rgba(0,0,0,.2)');
      c.save(); c.strokeStyle = '#fff7e6'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(x, y - r * 1.1); c.lineTo(x, y + r * 0.95);
      c.moveTo(x - r * 0.82, y); c.lineTo(x + r * 0.82, y); c.stroke(); c.restore();
      patternOverlay(c, x, y, r * 0.58, v.pat);
      circ(c, x, y - r * 0.1, r * 0.3, '#ffffff');
      c.fillStyle = col; c.font = `900 ${r * 0.44}px "Trebuchet MS",sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(v.t.slice(0, 1), x, y - r * 0.08);
      break;
    }
    case 'drum': {
      glow(c, x, y, r * 1.6, '#ffb703', 0.35);
      rr(c, x - r * 0.92, y - r * 0.62, r * 1.84, r * 1.24, r * 0.24,
        grad(c, x - r, y, x + r, y, [[0, col], [0.5, col], [1, 'rgba(0,0,0,.35)']]));
      ell(c, x, y - r * 0.62, r * 0.92, r * 0.3, '#fff3d6');
      ell(c, x, y - r * 0.62, r * 0.62, r * 0.19, '#ffe3b0');
      patternOverlay(c, x, y, r * 0.66, v.pat);
      c.save(); c.strokeStyle = '#ffd60a'; c.lineWidth = r * 0.08;
      [-0.62, 0.62].forEach(o => { c.beginPath(); c.moveTo(x - r * 0.92, y + o * r); c.lineTo(x + r * 0.92, y + o * r); c.stroke(); });
      c.restore();
      for (let i = -3; i <= 3; i++) circ(c, x + i * r * 0.26, y, r * 0.085, '#ffd60a');
      c.fillStyle = '#ffffff'; c.font = `900 ${r * 0.52}px "Trebuchet MS",sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.save(); c.shadowColor = 'rgba(0,0,0,.65)'; c.shadowBlur = 5; c.fillText(v.t.slice(0, 2), x, y + r * 0.34); c.restore();
      // drumsticks
      c.save(); c.strokeStyle = '#c98f5c'; c.lineWidth = r * 0.11; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - r * 1.15, y - r * 1.25); c.lineTo(x - r * 0.3, y - r * 0.72); c.stroke();
      c.beginPath(); c.moveTo(x + r * 1.15, y - r * 1.25); c.lineTo(x + r * 0.3, y - r * 0.72); c.stroke(); c.restore();
      circ(c, x - r * 1.18, y - r * 1.28, r * 0.15, '#e63946');
      circ(c, x + r * 1.18, y - r * 1.28, r * 0.15, '#e63946');
      break;
    }
    case 'flag': {
      rr(c, x - r * 0.95, y - r * 1.25, r * 0.13, r * 2.5, 4, '#3a2410');
      circ(c, x - r * 0.885, y - r * 1.32, r * 0.14, '#ffd60a');
      glow(c, x + r * 0.2, y - r * 0.55, r * 1.5, col, 0.4);
      c.beginPath();
      c.moveTo(x - r * 0.82, y - r * 1.18);
      c.bezierCurveTo(x - r * 0.1, y - r * 1.42, x + r * 0.45, y - r * 0.92, x + r * 1.12, y - r * 1.1);
      c.bezierCurveTo(x + r * 0.45, y - r * 0.55, x - r * 0.1, y - r * 0.05, x - r * 0.82, y - r * 0.18);
      c.closePath();
      c.fillStyle = grad(c, x - r, y - r * 1.3, x + r * 1.1, y, [[0, col], [1, col]]); c.fill();
      c.save(); c.strokeStyle = '#ffd60a'; c.lineWidth = r * 0.07; c.stroke(); c.restore();
      patternOverlay(c, x + r * 0.15, y - r * 0.66, r * 0.5, v.pat);
      circ(c, x + r * 0.15, y - r * 0.66, r * 0.42, '#ffffff');
      c.fillStyle = col; c.font = `900 ${r * 0.56}px "Trebuchet MS",sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(v.t.slice(0, 1), x + r * 0.15, y - r * 0.63);
      break;
    }
    default: { // orb
      glow(c, x, y, r * 2, col, 0.75);
      circ(c, x, y, r * 0.92, grad(c, x - r * 0.7, y - r * 0.8, x + r * 0.8, y + r * 0.9, [[0, '#ffffff'], [0.4, col], [1, col]]));
      patternOverlay(c, x, y, r * 0.9, v.pat);
      ell(c, x - r * 0.34, y - r * 0.42, r * 0.3, r * 0.18, 'rgba(255,255,255,.85)', -0.6);
      c.save(); c.strokeStyle = '#ffd60a'; c.lineWidth = r * 0.1;
      c.beginPath(); c.ellipse(x, y, r * 1.22, r * 0.42, -0.32, 0, TAU); c.stroke(); c.restore();
      starShape(c, x + r * 0.72, y - r * 0.78, r * 0.26, '#ffffff');
      c.fillStyle = '#ffffff'; c.font = `900 ${r * 0.6}px "Trebuchet MS",sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 5; c.fillText(v.t.slice(0, 1), x, y + r * 0.12); c.restore();
    }
  }
}

/* ============================== SCENE ASSEMBLY ============================== */

export function drawScene(c, W, H, lv, side, opts = {}) {
  const t = opts.t ?? 0;
  const found = opts.found || new Set();
  skyAndLights(c, W, H, lv, t);
  distantLand(c, W, H, lv);
  propRow(c, W, H, lv);
  groundAndWater(c, W, H, lv, t);
  SUBJECTS[lv.subject](c, W, H, lv, t);
  stringLights(c, W, H, lv);
  // foreground corner foliage / coral framing (depth, density)
  const R = rng(lv.seed + 2024);
  [[0, 1], [1, 1]].forEach(([fx]) => {
    for (let i = 0; i < 9; i++) {
      const x = fx * W + (fx ? -1 : 1) * R() * W * 0.09;
      const y = H - R() * H * 0.13;
      ell(c, x, y, W * (0.028 + R() * 0.03), H * 0.02, i % 3 ? '#0c4a34' : '#14684a', R() * 3);
      if (i % 3 === 0) circ(c, x, y - H * 0.02, W * 0.011, ['#ff2e88', '#ffd60a', '#ff9a3c'][i % 3]);
    }
  });
  // the 7 differences
  lv.diffs.forEach(d => drawDiffObject(c, W, H, d, side === 0 ? d.a : d.b));
  // found rings: thick green + white edge + FOUND check badge
  found.forEach(i => {
    const d = lv.diffs[i]; if (!d) return;
    const x = d.x * W, y = d.y * H, r = d.r * W * 1.42;
    c.save();
    c.beginPath(); c.arc(x, y, r, 0, TAU);
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = W * 0.013; c.stroke();
    c.beginPath(); c.arc(x, y, r, 0, TAU);
    c.strokeStyle = '#12e07a'; c.lineWidth = W * 0.0085;
    c.shadowColor = 'rgba(18,224,122,.95)'; c.shadowBlur = 16; c.stroke();
    const bx = x + r * 0.78, by = y - r * 0.78;
    circ(c, bx, by, W * 0.027, '#0a9a52');
    c.beginPath(); c.arc(bx, by, W * 0.027, 0, TAU);
    c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.stroke();
    c.beginPath(); c.moveTo(bx - W * 0.013, by);
    c.lineTo(bx - W * 0.004, by + W * 0.011); c.lineTo(bx + W * 0.015, by - W * 0.013);
    c.strokeStyle = '#ffffff'; c.lineWidth = W * 0.007; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
    c.restore();
  });
  // hint pulse
  if (opts.hint != null && lv.diffs[opts.hint]) {
    const d = lv.diffs[opts.hint], x = d.x * W, y = d.y * H;
    const phase = (t * 1.6) % 1;
    [0, 0.5].forEach(off => {
      const p = (phase + off) % 1;
      c.save(); c.globalAlpha = 1 - p;
      c.beginPath(); c.arc(x, y, d.r * W * (1.1 + p * 1.5), 0, TAU);
      c.strokeStyle = '#ffd60a'; c.lineWidth = W * 0.009; c.stroke(); c.restore();
    });
    starShape(c, x, y - d.r * W * 1.7, W * 0.024, '#ffd60a');
  }
  // mistake marker
  if (opts.miss) {
    const x = opts.miss.x * W, y = opts.miss.y * H, r = W * 0.034;
    c.save(); c.globalAlpha = Math.max(0, 1 - (opts.miss.age || 0));
    c.beginPath(); c.arc(x, y, r, 0, TAU);
    c.strokeStyle = '#ff3355'; c.lineWidth = W * 0.008; c.stroke();
    c.beginPath();
    c.moveTo(x - r * 0.55, y - r * 0.55); c.lineTo(x + r * 0.55, y + r * 0.55);
    c.moveTo(x + r * 0.55, y - r * 0.55); c.lineTo(x - r * 0.55, y + r * 0.55);
    c.lineWidth = W * 0.009; c.lineCap = 'round'; c.stroke(); c.restore();
  }
  // vignette for depth
  const vg = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(8,2,28,.42)');
  c.fillStyle = vg; c.fillRect(0, 0, W, H);
}

export function drawThumb(canvas, lv) {
  const c = canvas.getContext('2d');
  drawScene(c, canvas.width, canvas.height, lv, 0, { t: 0.6, found: new Set() });
}
