// render.js — draws one scene panel on canvas: layered bright background, props,
// then one giant detailed animal. The right panel passes a `mods` map (target -> kind)
// so the same drawing code produces the "changed" picture; nothing is a flat colour
// block and no letter-circles stand in for animals.
import { PANEL_W, PANEL_H } from './scenes.js';

const ALT_COLORS = {
  '#e53935': '#1e88e5', '#ffb300': '#8e24aa', '#fb8c00': '#00897b', '#263238': '#e53935',
  '#5d4037': '#fdd835', '#fdd835': '#6a1b9a', '#90caf9': '#fb8c00', '#00897b': '#e53935',
  '#c62828': '#fdd835', '#ad1457': '#fdd835', '#ec407a': '#fdd835', '#1e88e5': '#e53935', '#26c6da': '#e53935',
  '#ab47bc': '#fdd835',
};
export function altColor(color) { return ALT_COLORS[color] || '#8e24aa'; }

function ellipse(ctx, x, y, rx, ry, fill, rotation = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function circle(ctx, x, y, r, fill) { ellipse(ctx, x, y, r, r, fill); }
function roundRect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function polygon(ctx, points, fill) {
  ctx.beginPath(); ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function thickLine(ctx, points, width, color) {
  ctx.beginPath(); ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i]; const [px, py] = points[i - 1];
    ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
  }
  const last = points[points.length - 1]; ctx.lineTo(last[0], last[1]);
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
}
function outline(ctx, color = 'rgba(38,50,56,.35)', width = 3) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
}

// ---- shared animal features: the difference targets every animal carries ----
function featureColor(base, target, mods) {
  return mods && mods.get(target) === 'color' ? altColor(base) : base;
}
function drawEye(ctx, x, y, mods, scale = 1) {
  if (mods && mods.get('eye') === 'wink') {
    thickLine(ctx, [[x - 11 * scale, y], [x, y + 5 * scale], [x + 11 * scale, y]], 4.5 * scale, '#263238');
    return;
  }
  circle(ctx, x, y, 10 * scale, '#ffffff');
  circle(ctx, x + 2 * scale, y + 1 * scale, 5.5 * scale, '#263238');
  circle(ctx, x + 4 * scale, y - 2 * scale, 2 * scale, '#ffffff');
}
function drawCheek(ctx, x, y, mods) {
  if (mods && mods.get('cheek') === 'hide') return;
  ellipse(ctx, x, y, 17, 11, 'rgba(244,114,182,.75)');
}
function drawSafariHat(ctx, x, y, colors, mods, tilt = -0.08, scale = 1) {
  const band = featureColor(colors.accessory, 'accessory', mods);
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(scale, scale);
  ellipse(ctx, 0, 6, 52, 13, '#d7a86e'); outline(ctx, 'rgba(121,85,42,.6)', 2.5);
  ctx.beginPath(); ctx.ellipse(0, 4, 34, 30, 0, Math.PI, 0); ctx.closePath();
  ctx.fillStyle = '#e8c07d'; ctx.fill(); outline(ctx, 'rgba(121,85,42,.6)', 2.5);
  roundRect(ctx, -34, -8, 68, 13, 5, band);
  circle(ctx, 24, -2, 6, '#fff59d');
  ctx.restore();
}
function drawShadow(ctx, x, y, rx) { ellipse(ctx, x, y, rx, 15, 'rgba(0,0,0,.18)'); }

// ---- background layers ----
function drawSkyAndSun(ctx, scene, mods) {
  const grad = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  grad.addColorStop(0, scene.sky[0]); grad.addColorStop(0.62, scene.sky[1]); grad.addColorStop(1, scene.ground);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  if (!(mods && mods.get('rainbow') === 'hide')) {
    const { x, y, r } = scene.props.rainbow;
    ['#ef5350', '#ffb300', '#ffee58', '#66bb6a', '#42a5f5'].forEach((c, i) => {
      ctx.beginPath(); ctx.arc(x, y, r - i * 9, Math.PI, Math.PI * 1.62);
      ctx.strokeStyle = c; ctx.lineWidth = 8; ctx.globalAlpha = 0.75; ctx.stroke(); ctx.globalAlpha = 1;
    });
  }
  const sun = scene.props.sun;
  const sunR = mods && mods.get('sun') === 'scale' ? sun.r * 1.45 : sun.r;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    thickLine(ctx, [[sun.x + Math.cos(a) * (sunR + 4), sun.y + Math.sin(a) * (sunR + 4)],
      [sun.x + Math.cos(a) * (sunR + 17), sun.y + Math.sin(a) * (sunR + 17)]], 5, '#ffb300');
  }
  circle(ctx, sun.x, sun.y, sunR, '#ffee58'); outline(ctx, '#f9a825', 3);
  circle(ctx, sun.x - sunR * 0.32, sun.y - 3, 3.5, '#8d6e00');
  circle(ctx, sun.x + sunR * 0.32, sun.y - 3, 3.5, '#8d6e00');
  ctx.beginPath(); ctx.arc(sun.x, sun.y + 4, sunR * 0.42, 0.25, Math.PI - 0.25);
  ctx.strokeStyle = '#8d6e00'; ctx.lineWidth = 3.5; ctx.stroke();
}
function drawCloudsAndBirds(ctx, scene, mods) {
  scene.props.clouds.forEach((cloud, i) => {
    if (i === 1 && mods && mods.get('cloud') === 'hide') return;
    ctx.fillStyle = 'rgba(255,255,255,.94)';
    ellipse(ctx, cloud.x, cloud.y, 44 * cloud.s, 17 * cloud.s, 'rgba(255,255,255,.94)');
    circle(ctx, cloud.x - 24 * cloud.s, cloud.y - 8 * cloud.s, 19 * cloud.s, 'rgba(255,255,255,.94)');
    circle(ctx, cloud.x + 8 * cloud.s, cloud.y - 15 * cloud.s, 24 * cloud.s, 'rgba(255,255,255,.94)');
    circle(ctx, cloud.x + 32 * cloud.s, cloud.y - 6 * cloud.s, 17 * cloud.s, 'rgba(255,255,255,.94)');
  });
  scene.props.birds.forEach((bird, i) => {
    if (i === 0 && mods && mods.get('bird') === 'hide') return;
    ctx.strokeStyle = '#37474f'; ctx.lineWidth = 3.4 * bird.s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(bird.x - 11 * bird.s, bird.y, 11 * bird.s, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.beginPath(); ctx.arc(bird.x + 11 * bird.s, bird.y, 11 * bird.s, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    circle(ctx, bird.x, bird.y + 2, 3.4 * bird.s, '#37474f');
  });
}
function drawFarHills(ctx, scene) {
  polygon(ctx, [[0, 300], [0, 215], [95, 150], [175, 222], [265, 140], [355, 228], [450, 158], [535, 225], [620, 175], [620, 300]], scene.far);
  ctx.globalAlpha = 0.55;
  polygon(ctx, [[95, 150], [122, 182], [95, 196], [70, 180]], '#ffffff');
  polygon(ctx, [[265, 140], [295, 176], [265, 190], [238, 174]], '#ffffff');
  polygon(ctx, [[450, 158], [478, 190], [450, 202], [424, 188]], '#ffffff');
  ctx.globalAlpha = 1;
  ellipse(ctx, 120, 322, 240, 62, scene.groundDark);
  ellipse(ctx, 520, 330, 260, 66, scene.groundDark);
}
function drawGround(ctx, scene) {
  ctx.fillStyle = scene.ground; ctx.fillRect(0, 318, PANEL_W, PANEL_H - 318);
  ellipse(ctx, 310, 320, 340, 26, scene.ground);
  if (scene.water) {
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 7; i++) {
        const x = 36 + i * 88 + (row % 2) * 40; const y = 334 + row * 20;
        ctx.beginPath(); ctx.arc(x, y, 17, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      }
    }
    [[120, 352], [500, 360], [330, 376]].forEach(([x, y]) => {
      ellipse(ctx, x, y, 24, 8, '#43a047'); circle(ctx, x + 8, y - 7, 7, '#f48fb1'); circle(ctx, x + 8, y - 7, 3, '#ffee58');
    });
  } else {
    ctx.strokeStyle = scene.groundDark; ctx.lineWidth = 3; ctx.lineCap = 'round';
    scene.props.grass.forEach((g) => {
      ctx.beginPath(); ctx.moveTo(g.x, g.y + 12);
      ctx.quadraticCurveTo(g.x - 4, g.y, g.x - 7, g.y - g.h + 12);
      ctx.moveTo(g.x + 5, g.y + 12);
      ctx.quadraticCurveTo(g.x + 6, g.y, g.x + 11, g.y - g.h + 10); ctx.stroke();
    });
  }
  const petalColors = ['#ef5350', '#ab47bc', '#fdd835', '#ffffff', '#fb8c00'];
  scene.props.flowers.forEach((f) => {
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      circle(ctx, f.x + Math.cos(a) * f.s * 0.75, f.y + Math.sin(a) * f.s * 0.75, f.s * 0.62, petalColors[f.hue]);
    }
    circle(ctx, f.x, f.y, f.s * 0.5, '#fff59d');
  });
  scene.props.rocks.forEach((rock) => {
    ellipse(ctx, rock.x, rock.y, rock.s, rock.s * 0.62, '#90a4ae'); outline(ctx, 'rgba(55,71,79,.5)', 2.5);
    ellipse(ctx, rock.x - rock.s * 0.3, rock.y - rock.s * 0.28, rock.s * 0.4, rock.s * 0.2, '#cfd8dc');
  });
}
function drawTree(ctx, scene, tree, mods, isLeft) {
  const { x, y, s } = tree;
  const fruit = isLeft ? featureColor('#e53935', 'treeFruit', mods) : '#e53935';
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (scene.tree === 'bamboo') {
    [-26, -8, 12, 30].forEach((dx, i) => {
      roundRect(ctx, dx - 6, -205 + (i % 2) * 26, 12, 205, 6, i % 2 ? '#66bb6a' : '#43a047');
      for (let n = 0; n < 4; n++) roundRect(ctx, dx - 7, -180 + n * 46 + (i % 2) * 26, 14, 5, 2, '#2e7d32');
      ellipse(ctx, dx + 16, -188 + (i % 2) * 26, 22, 7, '#81c784', -0.5);
      ellipse(ctx, dx - 16, -150 + (i % 2) * 26, 20, 6, '#a5d6a7', 0.5);
    });
  } else if (scene.tree === 'pine') {
    roundRect(ctx, -8, -70, 16, 72, 6, '#6d4c41');
    [[-58, -58, 58], [-48, -108, 48], [-36, -152, 36]].forEach(([lx, ly, w]) => {
      polygon(ctx, [[lx, ly], [lx + w * 2, ly], [0, ly - 62]], '#2e7d32');
      polygon(ctx, [[-13, ly - 42], [13, ly - 42], [0, ly - 62]], '#ffffff');
    });
  } else if (scene.tree === 'palm') {
    thickLine(ctx, [[0, 0], [6, -80], [18, -150]], 17, '#8d6e63');
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.08 + i * 0.14);
      thickLine(ctx, [[18, -150], [18 + Math.cos(a) * 58, -150 - Math.sin(a) * 44],
        [18 + Math.cos(a) * 92, -150 - Math.sin(a) * 30 + 26]], 9, i % 2 ? '#43a047' : '#66bb6a');
    }
    circle(ctx, 8, -142, 10, '#6d4c41'); circle(ctx, 28, -140, 10, '#795548');
  } else if (scene.tree === 'reed') {
    for (let i = 0; i < 9; i++) {
      const dx = -34 + i * 9; const h = 120 + ((i * 37) % 60);
      thickLine(ctx, [[dx, 0], [dx + (i % 3 - 1) * 9, -h]], 5, i % 2 ? '#43a047' : '#66bb6a');
      if (i % 3 === 0) roundRect(ctx, dx - 5, -h - 26, 10, 30, 5, '#6d4c41');
    }
  } else if (scene.tree === 'jungle') {
    thickLine(ctx, [[0, 0], [-4, -90], [2, -160]], 22, '#5d4037');
    [[-52, -178, 0.7], [48, -186, -0.7], [0, -212, 0], [-70, -140, 1.1], [68, -146, -1.1]].forEach(([lx, ly, rot]) => {
      ellipse(ctx, lx, ly, 58, 20, '#2e7d32', rot);
      ellipse(ctx, lx, ly - 5, 44, 13, '#43a047', rot);
    });
  } else { // acacia / oak
    thickLine(ctx, [[0, 0], [-6, -78], [-34, -128]], 16, '#6d4c41');
    thickLine(ctx, [[0, 0], [8, -84], [38, -132]], 15, '#795548');
    thickLine(ctx, [[0, -40], [0, -120]], 18, '#6d4c41');
    const canopyY = scene.tree === 'acacia' ? -152 : -162;
    ellipse(ctx, 0, canopyY, 86, scene.tree === 'acacia' ? 30 : 52, '#388e3c');
    ellipse(ctx, -42, canopyY - 14, 52, 34, '#43a047');
    ellipse(ctx, 44, canopyY - 16, 54, 36, '#66bb6a');
    ellipse(ctx, 0, canopyY - 30, 50, 30, '#81c784');
  }
  // Fruit / blossom dots — the left tree carries the treeFruit difference.
  [[-38, -150], [6, -176], [42, -148], [-12, -128], [28, -122]].forEach(([fx, fy]) => {
    circle(ctx, fx, fy, 8, fruit); circle(ctx, fx - 2.5, fy - 2.5, 2.6, 'rgba(255,255,255,.8)');
  });
  ctx.restore();
}
function drawProps(ctx, scene, mods) {
  // Kite with a bow tail (top right).
  const kite = scene.props.kite;
  const kiteColor = featureColor(scene.accent, 'kite', mods);
  thickLine(ctx, [[kite.x, kite.y + 34], [kite.x - 26, kite.y + 86], [kite.x - 8, kite.y + 128]], 2.4, 'rgba(55,71,79,.65)');
  polygon(ctx, [[kite.x, kite.y - 36], [kite.x + 30, kite.y], [kite.x, kite.y + 38], [kite.x - 30, kite.y]], kiteColor);
  polygon(ctx, [[kite.x, kite.y - 36], [kite.x + 30, kite.y], [kite.x, kite.y]], '#ffee58');
  polygon(ctx, [[kite.x, kite.y], [kite.x, kite.y + 38], [kite.x - 30, kite.y]], '#42a5f5');
  [[-18, 66], [-24, 96], [-12, 122]].forEach(([dx, dy]) => {
    polygon(ctx, [[kite.x + dx, kite.y + dy], [kite.x + dx - 11, kite.y + dy - 7], [kite.x + dx - 11, kite.y + dy + 7]], '#ef5350');
    polygon(ctx, [[kite.x + dx, kite.y + dy], [kite.x + dx + 11, kite.y + dy - 7], [kite.x + dx + 11, kite.y + dy + 7]], '#ef5350');
  });
  // Big flower patch (bottom right) — the flowers difference.
  const patch = scene.props.flowerPatch;
  const patchColor = featureColor('#ab47bc', 'flowers', mods);
  [[-34, 8, 15], [0, -4, 19], [36, 10, 15], [-14, 22, 12], [20, 24, 12]].forEach(([dx, dy, s]) => {
    thickLine(ctx, [[patch.x + dx, patch.y + 34], [patch.x + dx, patch.y + dy + 6]], 4, '#2e7d32');
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      circle(ctx, patch.x + dx + Math.cos(a) * s * 0.72, patch.y + dy + Math.sin(a) * s * 0.72, s * 0.58, patchColor);
    }
    circle(ctx, patch.x + dx, patch.y + dy, s * 0.46, '#ffee58');
  });
  // Mushrooms (bottom left) — the mushrooms difference.
  const mush = scene.props.mushrooms;
  const capColor = featureColor('#e53935', 'mushrooms', mods);
  [[-24, 8, 17], [8, -2, 23], [34, 12, 14]].forEach(([dx, dy, s]) => {
    roundRect(ctx, mush.x + dx - s * 0.32, mush.y + dy, s * 0.64, s * 1.05, 5, '#fff3e0');
    ctx.beginPath(); ctx.ellipse(mush.x + dx, mush.y + dy + 2, s, s * 0.72, 0, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = capColor; ctx.fill();
    circle(ctx, mush.x + dx - s * 0.4, mush.y + dy - s * 0.34, s * 0.2, '#ffffff');
    circle(ctx, mush.x + dx + s * 0.32, mush.y + dy - s * 0.5, s * 0.16, '#ffffff');
  });
  // Signpost (right) — its arrow flips.
  const sign = scene.props.signpost;
  const flip = mods && mods.get('signpost') === 'flip' ? -1 : 1;
  roundRect(ctx, sign.x - 5, sign.y - 52, 10, 92, 4, '#6d4c41');
  ctx.save(); ctx.translate(sign.x, sign.y - 42); ctx.scale(flip, 1);
  polygon(ctx, [[-34, -14], [22, -14], [40, 0], [22, 14], [-34, 14]], '#ffb300');
  outline(ctx, 'rgba(121,85,42,.7)', 2.5);
  circle(ctx, -20, 0, 5, '#6d4c41');
  ctx.restore();
  roundRect(ctx, sign.x - 30, sign.y - 22, 60, 17, 5, '#26a69a');
  circle(ctx, sign.x, sign.y - 58, 8, '#ef5350');
  // Little companion bird (bottom left) — it turns around.
  const pal = scene.props.companion;
  ctx.save(); ctx.translate(pal.x, pal.y);
  if (mods && mods.get('companion') === 'flip') ctx.scale(-1, 1);
  ellipse(ctx, 0, 0, 30, 24, '#42a5f5');
  ellipse(ctx, 8, 7, 18, 13, '#e3f2fd');
  circle(ctx, 22, -18, 17, '#42a5f5');
  polygon(ctx, [[36, -20], [54, -14], [36, -8]], '#fb8c00');
  circle(ctx, 27, -21, 4.4, '#263238'); circle(ctx, 28.5, -22.5, 1.6, '#ffffff');
  ellipse(ctx, -8, -4, 19, 11, '#1e88e5', -0.5);
  polygon(ctx, [[-26, -6], [-48, -18], [-42, 4]], '#1e88e5');
  thickLine(ctx, [[-4, 22], [-4, 34]], 3.4, '#fb8c00');
  thickLine(ctx, [[10, 22], [10, 34]], 3.4, '#fb8c00');
  circle(ctx, 14, -8, 6, 'rgba(244,114,182,.8)');
  ctx.restore();
}

// ---- the giant animals: one detailed drawing function each, filling the panel ----
function drawElephant(ctx, scene, mods) {
  const c = scene.colors;
  drawShadow(ctx, 300, 362, 200);
  thickLine(ctx, [[132, 205], [112, 265], [118, 322]], 13, c.dark);
  circle(ctx, 118, 306, 15, featureColor('#37474f', 'tail', mods));
  [[185, 300], [268, 308], [368, 308], [438, 296]].forEach(([x, y]) => {
    roundRect(ctx, x - 27, y - 42, 54, 96, 20, c.main); outline(ctx);
    [-16, 0, 16].forEach((dx) => ellipse(ctx, x + dx, y + 48, 8, 6, '#eceff1'));
  });
  ellipse(ctx, 292, 212, 178, 112, c.main); outline(ctx);
  ellipse(ctx, 292, 248, 150, 76, c.light);
  // Patterned saddle blanket — the pattern difference.
  const blanket = featureColor(c.pattern, 'pattern', mods);
  roundRect(ctx, 198, 118, 168, 108, 18, blanket); outline(ctx, 'rgba(0,0,0,.3)', 3);
  for (let i = 0; i < 4; i++) polygon(ctx, [[222 + i * 42, 150], [243 + i * 42, 178], [201 + i * 42, 178]], '#ffee58');
  for (let i = 0; i < 5; i++) circle(ctx, 222 + i * 34, 202, 8, '#ffffff');
  roundRect(ctx, 198, 214, 168, 12, 6, '#ffee58');
  circle(ctx, 452, 152, 82, c.main); outline(ctx);
  ellipse(ctx, 402, 170, 46, 64, c.dark, 0.18); outline(ctx);
  ellipse(ctx, 406, 172, 30, 46, '#f8bbd0', 0.18);
  thickLine(ctx, [[512, 176], [540, 248], [528, 316], [492, 330]], 34, c.main);
  thickLine(ctx, [[512, 176], [540, 248], [528, 316], [492, 330]], 34, 'rgba(0,0,0,0)');
  [212, 252, 290].forEach((y) => thickLine(ctx, [[522, y], [540, y + 8]], 4, c.dark));
  polygon(ctx, [[478, 222], [522, 262], [470, 252]], '#fffde7'); outline(ctx, 'rgba(141,110,0,.5)', 2.5);
  drawEye(ctx, 468, 124, mods, 1.15);
  drawCheek(ctx, 416, 154, mods);
  drawSafariHat(ctx, 448, 76, c, mods);
}
function drawHippo(ctx, scene, mods) {
  const c = scene.colors;
  drawShadow(ctx, 300, 356, 205);
  thickLine(ctx, [[128, 218], [104, 268], [112, 306]], 12, c.dark);
  circle(ctx, 112, 288, 14, featureColor('#4a148c', 'tail', mods));
  ellipse(ctx, 292, 238, 182, 104, c.main); outline(ctx);
  ellipse(ctx, 292, 272, 152, 68, c.light);
  const spots = featureColor(c.pattern, 'pattern', mods);
  [[218, 196, 26], [292, 178, 20], [352, 212, 24], [252, 248, 17], [330, 262, 15]].forEach(([x, y, r]) =>
    ellipse(ctx, x, y, r, r * 0.72, spots));
  ellipse(ctx, 452, 168, 88, 76, c.main); outline(ctx);
  ellipse(ctx, 502, 204, 62, 44, c.light); outline(ctx);
  circle(ctx, 486, 188, 8, c.dark); circle(ctx, 522, 188, 8, c.dark);
  roundRect(ctx, 468, 232, 17, 24, 5, '#ffffff'); roundRect(ctx, 512, 232, 17, 24, 5, '#ffffff');
  ctx.beginPath(); ctx.arc(500, 218, 42, 0.35, Math.PI - 0.6);
  ctx.strokeStyle = c.dark; ctx.lineWidth = 4.5; ctx.stroke();
  circle(ctx, 402, 104, 19, c.main); outline(ctx); circle(ctx, 402, 104, 10, '#f8bbd0');
  circle(ctx, 492, 98, 19, c.main); outline(ctx); circle(ctx, 492, 98, 10, '#f8bbd0');
  drawEye(ctx, 468, 146, mods, 1.15);
  drawCheek(ctx, 416, 176, mods);
  drawSafariHat(ctx, 448, 98, c, mods, 0.06);
  // Waterline foam over the belly.
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(140 + i * 74, 330, 30, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
}
function drawPanda(ctx, scene, mods) {
  const c = scene.colors;
  drawShadow(ctx, 310, 368, 165);
  circle(ctx, 448, 306, 26, c.main); outline(ctx);
  circle(ctx, 448, 306, 13, featureColor('#f48fb1', 'tail', mods));
  ellipse(ctx, 310, 272, 134, 104, c.main); outline(ctx);
  ellipse(ctx, 310, 292, 88, 74, '#ffffff');
  ellipse(ctx, 182, 258, 40, 78, c.dark, 0.5); ellipse(ctx, 438, 258, 40, 78, c.dark, -0.5);
  ellipse(ctx, 222, 362, 52, 24, c.dark); ellipse(ctx, 398, 362, 52, 24, c.dark);
  [-18, 0, 18].forEach((dx) => { circle(ctx, 222 + dx, 356, 7, '#f8bbd0'); circle(ctx, 398 + dx, 356, 7, '#f8bbd0'); });
  // Chest medallion — the pattern difference.
  const badge = featureColor('#fb8c00', 'pattern', mods);
  circle(ctx, 310, 262, 34, badge); outline(ctx, 'rgba(0,0,0,.3)', 3);
  polygon(ctx, [[310, 240], [318, 256], [335, 257], [322, 268], [326, 284], [310, 275], [294, 284], [298, 268], [285, 257], [302, 256]], '#ffee58');
  circle(ctx, 232, 52, 34, c.dark); circle(ctx, 388, 52, 34, c.dark);
  circle(ctx, 232, 52, 17, '#546e7a'); circle(ctx, 388, 52, 17, '#546e7a');
  circle(ctx, 310, 120, 90, c.main); outline(ctx);
  ellipse(ctx, 272, 112, 27, 36, c.dark, 0.42); ellipse(ctx, 348, 112, 27, 36, c.dark, -0.42);
  drawEye(ctx, 326, 114, mods, 0.95);
  circle(ctx, 294, 114, 9, '#ffffff'); circle(ctx, 296, 115, 5, '#263238'); circle(ctx, 298, 112, 1.8, '#ffffff');
  ellipse(ctx, 310, 148, 13, 9, c.dark);
  ctx.beginPath(); ctx.arc(310, 152, 22, 0.3, Math.PI - 0.3);
  ctx.strokeStyle = c.dark; ctx.lineWidth = 4.5; ctx.stroke();
  drawCheek(ctx, 274, 144, mods);
  ellipse(ctx, 346, 144, 17, 11, 'rgba(244,114,182,.75)');
  drawSafariHat(ctx, 306, 66, c, mods, -0.05);
}
function drawTurtle(ctx, scene, mods) {
  const c = scene.colors;
  drawShadow(ctx, 300, 362, 205);
  polygon(ctx, [[118, 238], [72, 262], [122, 282]], c.main); outline(ctx);
  circle(ctx, 86, 262, 13, featureColor('#fb8c00', 'tail', mods));
  ellipse(ctx, 180, 332, 52, 24, c.main, 0.35); ellipse(ctx, 420, 332, 56, 25, c.main, -0.3);
  [-16, 2, 20].forEach((dx) => { circle(ctx, 150 + dx, 348, 6, '#fffde7'); circle(ctx, 452 + dx, 346, 6, '#fffde7'); });
  ellipse(ctx, 288, 232, 186, 112, c.dark); outline(ctx);
  ellipse(ctx, 288, 222, 168, 98, c.main);
  const shell = featureColor(c.pattern, 'pattern', mods);
  [[288, 168, 52], [196, 202, 44], [380, 202, 44], [240, 262, 42], [338, 262, 42], [288, 226, 46]].forEach(([x, y, r], i) => {
    polygon(ctx, [[x - r, y], [x - r * 0.5, y - r * 0.78], [x + r * 0.5, y - r * 0.78], [x + r, y],
      [x + r * 0.5, y + r * 0.78], [x - r * 0.5, y + r * 0.78]], i % 2 ? shell : c.light);
    outline(ctx, 'rgba(27,94,32,.55)', 3.5);
  });
  circle(ctx, 288, 190, 15, '#ffee58');
  thickLine(ctx, [[448, 238], [492, 222]], 40, c.main);
  circle(ctx, 502, 206, 50, c.main); outline(ctx);
  ellipse(ctx, 522, 228, 26, 17, c.light);
  circle(ctx, 540, 218, 4.5, c.dark);
  ctx.beginPath(); ctx.arc(520, 224, 20, 0.3, Math.PI - 0.7);
  ctx.strokeStyle = c.dark; ctx.lineWidth = 4; ctx.stroke();
  drawEye(ctx, 516, 201, mods, 1.1);
  drawCheek(ctx, 464, 231, mods);
  drawSafariHat(ctx, 496, 153, c, mods, 0.1);
}
function drawGoat(ctx, scene, mods) {
  const c = scene.colors;
  drawShadow(ctx, 300, 364, 185);
  thickLine(ctx, [[140, 208], [116, 160], [128, 122]], 20, c.main);
  circle(ctx, 128, 116, 16, featureColor('#8d6e63', 'tail', mods));
  [[196, 318], [262, 326], [368, 326], [428, 316]].forEach(([x, y]) => {
    roundRect(ctx, x - 15, y - 52, 30, 88, 13, c.main); outline(ctx);
    roundRect(ctx, x - 17, y + 28, 34, 15, 5, c.dark);
  });
  ellipse(ctx, 292, 222, 164, 96, c.main); outline(ctx);
  ellipse(ctx, 292, 256, 132, 62, c.light);
  const saddle = featureColor(c.pattern, 'pattern', mods);
  roundRect(ctx, 212, 142, 140, 92, 18, saddle); outline(ctx, 'rgba(0,0,0,.28)', 3);
  for (let i = 0; i < 4; i++) circle(ctx, 240 + i * 34, 188, 11, '#ffffff');
  roundRect(ctx, 212, 222, 140, 11, 5, '#ffee58');
  thickLine(ctx, [[428, 196], [462, 140]], 52, c.main);
  ellipse(ctx, 482, 118, 58, 42, c.main, 0.5); outline(ctx);
  ellipse(ctx, 518, 146, 30, 21, c.light, 0.5);
  circle(ctx, 536, 140, 5, c.dark);
  polygon(ctx, [[500, 176], [516, 214], [482, 190]], c.light); outline(ctx);
  ellipse(ctx, 438, 128, 30, 14, c.dark, 0.9);
  thickLine(ctx, [[452, 84], [420, 40], [382, 34]], 15, '#bcaaa4');
  thickLine(ctx, [[476, 76], [456, 26], [420, 18]], 15, '#d7ccc8');
  drawEye(ctx, 484, 108, mods, 1.05);
  drawCheek(ctx, 432, 138, mods);
  drawSafariHat(ctx, 464, 60, c, mods, 0.12);
}
function drawFlamingo(ctx, scene, mods) {
  const c = scene.colors;
  drawShadow(ctx, 300, 366, 150);
  thickLine(ctx, [[282, 272], [276, 330], [272, 368]], 11, c.dark);
  thickLine(ctx, [[330, 272], [356, 318], [330, 344], [356, 366]], 11, c.dark);
  [-14, 0, 14].forEach((dx) => thickLine(ctx, [[272, 368], [272 + dx, 378]], 5, c.dark));
  polygon(ctx, [[168, 172], [104, 196], [168, 232]], c.dark);
  circle(ctx, 122, 200, 15, featureColor('#880e4f', 'tail', mods));
  ellipse(ctx, 298, 208, 150, 86, c.main, -0.08); outline(ctx);
  const wing = featureColor(c.pattern, 'pattern', mods);
  ellipse(ctx, 285, 200, 104, 58, wing, -0.14); outline(ctx, 'rgba(136,14,79,.5)', 3);
  [0, 1, 2].forEach((i) => {
    ctx.beginPath(); ctx.arc(240 + i * 44, 196 + i * 8, 34, Math.PI * 0.15, Math.PI * 0.85);
    ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 5; ctx.stroke();
  });
  thickLine(ctx, [[420, 176], [452, 122], [444, 76], [464, 58]], 30, c.main);
  ellipse(ctx, 468, 66, 42, 30, c.main, 0.35); outline(ctx);
  polygon(ctx, [[500, 72], [552, 98], [504, 108], [490, 90]], '#ffffff'); outline(ctx);
  polygon(ctx, [[528, 88], [552, 98], [504, 108]], '#263238');
  drawEye(ctx, 474, 68, mods, 0.95);
  drawCheek(ctx, 438, 104, mods);
  drawSafariHat(ctx, 452, 40, c, mods, 0.14, 0.74);
}
function drawHorse(ctx, scene, mods) {
  const c = scene.colors;
  drawShadow(ctx, 300, 364, 195);
  thickLine(ctx, [[142, 186], [104, 262], [116, 340]], 30, c.dark);
  circle(ctx, 116, 300, 17, featureColor('#3e2723', 'tail', mods));
  [[192, 316], [264, 324], [372, 324], [434, 314]].forEach(([x, y]) => {
    roundRect(ctx, x - 17, y - 54, 34, 92, 14, c.main); outline(ctx);
    roundRect(ctx, x - 19, y + 30, 38, 15, 5, '#37474f');
  });
  ellipse(ctx, 294, 218, 168, 98, c.main); outline(ctx);
  ellipse(ctx, 294, 254, 136, 62, c.light);
  const saddle = featureColor('#8e24aa', 'pattern', mods);
  roundRect(ctx, 216, 136, 138, 94, 18, saddle); outline(ctx, 'rgba(0,0,0,.3)', 3);
  polygon(ctx, [[285, 152], [306, 184], [285, 216], [264, 184]], '#ffee58');
  roundRect(ctx, 216, 218, 138, 11, 5, '#ffee58');
  polygon(ctx, [[416, 238], [452, 120], [512, 92], [528, 140], [478, 220]], c.main); outline(ctx);
  thickLine(ctx, [[448, 104], [420, 180], [428, 252]], 34, c.dark);
  ellipse(ctx, 500, 112, 62, 38, c.main, 0.55); outline(ctx);
  ellipse(ctx, 540, 140, 30, 21, c.light, 0.55);
  circle(ctx, 556, 134, 5.5, c.dark);
  polygon(ctx, [[466, 78], [458, 38], [488, 62]], c.main); outline(ctx);
  polygon(ctx, [[466, 72], [462, 48], [480, 62]], '#f8bbd0');
  drawEye(ctx, 494, 101, mods, 1.05);
  drawCheek(ctx, 442, 131, mods);
  drawSafariHat(ctx, 474, 53, c, mods, 0.16);
}
function drawButterfly(ctx, scene, mods) {
  const c = scene.colors;
  drawShadow(ctx, 310, 368, 170);
  const wingSpot = featureColor(c.pattern, 'pattern', mods);
  [[196, 178, -0.55], [424, 178, 0.55]].forEach(([x, y, rot], side) => {
    ellipse(ctx, x, y, 128, 82, c.main, rot); outline(ctx, 'rgba(74,20,140,.55)', 4);
    ellipse(ctx, x + (side ? -14 : 14), y + 118, 96, 64, '#7e57c2', -rot); outline(ctx, 'rgba(74,20,140,.55)', 4);
    const spot = side === 0 ? wingSpot : c.pattern;
    [[-52, -26, 26], [18, -40, 20], [52, 18, 17], [-16, 30, 15]].forEach(([dx, dy, r]) =>
      circle(ctx, x + (side ? -dx : dx), y + dy, r, spot));
    circle(ctx, x + (side ? -30 : 30), y + 116, 18, '#4fc3f7');
    circle(ctx, x + (side ? 26 : -26), y + 138, 13, '#ffee58');
  });
  ellipse(ctx, 310, 252, 34, 104, c.dark); outline(ctx);
  [196, 232, 268, 304].forEach((y) => thickLine(ctx, [[284, y], [336, y]], 5, '#9575cd'));
  circle(ctx, 310, 322, 17, featureColor('#4a148c', 'tail', mods));
  thickLine(ctx, [[292, 300], [252, 348]], 8, c.dark);
  thickLine(ctx, [[328, 300], [368, 348]], 8, c.dark);
  circle(ctx, 310, 150, 46, c.dark); outline(ctx);
  thickLine(ctx, [[292, 112], [252, 58], [218, 52]], 6, c.dark);
  thickLine(ctx, [[328, 112], [368, 58], [402, 52]], 6, c.dark);
  circle(ctx, 214, 52, 11, '#fdd835'); circle(ctx, 406, 52, 11, '#fdd835');
  drawEye(ctx, 326, 146, mods, 1);
  circle(ctx, 294, 146, 10, '#ffffff'); circle(ctx, 292, 147, 5.5, '#263238'); circle(ctx, 290, 144, 2, '#ffffff');
  ctx.beginPath(); ctx.arc(310, 162, 17, 0.3, Math.PI - 0.3);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
  drawCheek(ctx, 274, 176, mods);
  ellipse(ctx, 346, 176, 15, 10, 'rgba(244,114,182,.8)');
  drawSafariHat(ctx, 306, 98, c, mods, -0.06);
}
function drawSwan(ctx, scene, mods) {
  const c = scene.colors;
  drawShadow(ctx, 300, 356, 195);
  polygon(ctx, [[148, 228], [88, 196], [102, 258], [160, 272]], c.main); outline(ctx);
  circle(ctx, 108, 222, 15, featureColor('#90caf9', 'tail', mods));
  ellipse(ctx, 298, 262, 172, 84, c.main); outline(ctx);
  const wing = featureColor(c.pattern, 'pattern', mods);
  ellipse(ctx, 285, 244, 112, 56, wing, -0.1); outline(ctx, 'rgba(2,119,189,.45)', 3);
  [0, 1, 2].forEach((i) => {
    ctx.beginPath(); ctx.arc(232 + i * 48, 238 + i * 6, 36, Math.PI * 0.12, Math.PI * 0.88);
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 6; ctx.stroke();
  });
  thickLine(ctx, [[438, 236], [486, 176], [456, 118], [474, 84]], 34, c.main);
  ellipse(ctx, 482, 78, 42, 30, c.main, 0.3); outline(ctx);
  polygon(ctx, [[514, 82], [568, 104], [516, 116]], '#fb8c00'); outline(ctx, 'rgba(191,54,12,.6)', 2.5);
  circle(ctx, 502, 86, 7, '#263238');
  drawEye(ctx, 484, 88, mods, 0.9);
  drawCheek(ctx, 432, 118, mods);
  drawSafariHat(ctx, 464, 40, c, mods, 0.12, 0.8);
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(140 + i * 74, 338, 30, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
}
function drawCamel(ctx, scene, mods) {
  const c = scene.colors;
  drawShadow(ctx, 300, 366, 190);
  thickLine(ctx, [[132, 200], [108, 252], [116, 290]], 12, c.dark);
  circle(ctx, 116, 296, 15, featureColor('#5d4037', 'tail', mods));
  [[198, 320], [268, 328], [378, 328], [440, 318]].forEach(([x, y]) => {
    roundRect(ctx, x - 16, y - 58, 32, 96, 14, c.main); outline(ctx);
    ellipse(ctx, x, y + 42, 24, 10, c.dark);
  });
  ellipse(ctx, 296, 224, 170, 94, c.main); outline(ctx);
  ellipse(ctx, 296, 258, 138, 58, c.light);
  ellipse(ctx, 238, 142, 58, 48, c.main); outline(ctx);
  ellipse(ctx, 362, 142, 58, 48, c.main); outline(ctx);
  const saddle = featureColor(c.pattern, 'pattern', mods);
  roundRect(ctx, 252, 128, 104, 84, 16, saddle); outline(ctx, 'rgba(0,0,0,.3)', 3);
  polygon(ctx, [[304, 142], [328, 170], [304, 198], [280, 170]], '#ffee58');
  roundRect(ctx, 252, 200, 104, 11, 5, '#ffee58');
  thickLine(ctx, [[438, 220], [472, 140], [486, 104]], 46, c.main);
  ellipse(ctx, 506, 102, 56, 36, c.main, 0.4); outline(ctx);
  ellipse(ctx, 544, 126, 28, 20, c.light, 0.4);
  circle(ctx, 558, 120, 5, c.dark);
  ellipse(ctx, 466, 78, 17, 11, c.dark, -0.6);
  drawEye(ctx, 501, 96, mods, 1.05);
  drawCheek(ctx, 449, 126, mods);
  drawSafariHat(ctx, 481, 48, c, mods, 0.14);
}
function drawToucan(ctx, scene, mods) {
  const c = scene.colors;
  thickLine(ctx, [[70, 356], [300, 322], [560, 344]], 26, '#6d4c41');
  thickLine(ctx, [[180, 338], [140, 300]], 13, '#795548');
  [[120, 318], [470, 330], [540, 338]].forEach(([x, y]) => ellipse(ctx, x, y, 34, 13, '#43a047', -0.4));
  polygon(ctx, [[252, 272], [196, 372], [238, 378], [292, 292]], c.main); outline(ctx);
  polygon(ctx, [[292, 282], [252, 374], [292, 376], [322, 296]], '#37474f');
  circle(ctx, 216, 362, 16, featureColor('#e53935', 'tail', mods));
  ellipse(ctx, 322, 228, 102, 122, c.main, -0.12); outline(ctx);
  ellipse(ctx, 356, 252, 62, 84, c.light, -0.12);
  const wing = featureColor(c.pattern, 'pattern', mods);
  ellipse(ctx, 292, 232, 56, 88, wing, 0.28); outline(ctx, 'rgba(0,0,0,.35)', 3);
  [0, 1, 2].forEach((i) => thickLine(ctx, [[262 + i * 22, 196 + i * 26], [300 + i * 18, 238 + i * 24]], 6, 'rgba(255,255,255,.55)'));
  circle(ctx, 424, 112, 64, c.main); outline(ctx);
  ellipse(ctx, 446, 140, 40, 44, c.light);
  polygon(ctx, [[468, 84], [586, 118], [574, 152], [466, 142]], '#fb8c00'); outline(ctx, 'rgba(191,54,12,.6)', 3);
  polygon(ctx, [[468, 84], [586, 118], [520, 122], [466, 112]], '#fdd835');
  polygon(ctx, [[466, 142], [574, 152], [540, 176], [470, 164]], '#e53935');
  circle(ctx, 492, 104, 5, '#263238');
  drawEye(ctx, 436, 104, mods, 1.1);
  drawCheek(ctx, 384, 134, mods);
  drawSafariHat(ctx, 416, 56, c, mods, 0.1);
  thickLine(ctx, [[306, 340], [300, 356]], 8, '#90a4ae');
  thickLine(ctx, [[356, 338], [356, 354]], 8, '#90a4ae');
}
function drawPenguin(ctx, scene, mods) {
  const c = scene.colors;
  drawShadow(ctx, 310, 370, 150);
  ellipse(ctx, 188, 252, 38, 96, c.main, 0.42); outline(ctx);
  ellipse(ctx, 432, 252, 38, 96, c.main, -0.42); outline(ctx);
  circle(ctx, 452, 322, 17, featureColor('#ffb300', 'tail', mods));
  ellipse(ctx, 310, 232, 132, 142, c.main); outline(ctx);
  ellipse(ctx, 310, 262, 92, 108, c.light);
  const badge = featureColor(c.pattern, 'pattern', mods);
  circle(ctx, 310, 245, 32, badge); outline(ctx, 'rgba(0,0,0,.3)', 3);
  polygon(ctx, [[310, 224], [318, 240], [335, 241], [322, 252], [326, 268], [310, 259], [294, 268], [298, 252], [285, 241], [302, 240]], '#ffffff');
  // Scarf under the chin.
  roundRect(ctx, 238, 156, 144, 30, 15, '#e53935'); outline(ctx, 'rgba(0,0,0,.25)', 2.5);
  roundRect(ctx, 348, 178, 30, 62, 10, '#c62828');
  [-52, -18, 18, 52].forEach((dx) => roundRect(ctx, 310 + dx - 5, 158, 10, 26, 4, '#ffee58'));
  ellipse(ctx, 252, 368, 42, 15, '#fb8c00'); ellipse(ctx, 368, 368, 42, 15, '#fb8c00');
  drawEye(ctx, 326, 101, mods, 1.05);
  circle(ctx, 294, 101, 10.5, '#ffffff'); circle(ctx, 292, 102, 5.8, '#263238'); circle(ctx, 290, 99, 2, '#ffffff');
  polygon(ctx, [[292, 122], [328, 122], [310, 142]], '#fb8c00'); outline(ctx, 'rgba(191,54,12,.6)', 2.5);
  drawCheek(ctx, 274, 131, mods);
  ellipse(ctx, 346, 131, 16, 10, 'rgba(244,114,182,.8)');
  drawSafariHat(ctx, 306, 53, c, mods, -0.05);
}

const ANIMAL_DRAWERS = {
  elephant: drawElephant, hippo: drawHippo, panda: drawPanda, turtle: drawTurtle,
  goat: drawGoat, flamingo: drawFlamingo, horse: drawHorse, butterfly: drawButterfly,
  swan: drawSwan, camel: drawCamel, toucan: drawToucan, penguin: drawPenguin,
};

// Draw a full panel. `mods` is null for the original picture, or a Map of
// target -> kind for the changed picture.
export function drawScene(ctx, scene, mods = null) {
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, PANEL_W, PANEL_H); ctx.clip();
  drawSkyAndSun(ctx, scene, mods);
  drawCloudsAndBirds(ctx, scene, mods);
  drawFarHills(ctx, scene);
  drawTree(ctx, scene, scene.props.treeLeft, mods, true);
  drawTree(ctx, scene, scene.props.treeRight, mods, false);
  drawGround(ctx, scene);
  drawProps(ctx, scene, mods);
  ANIMAL_DRAWERS[scene.animal](ctx, scene, mods);
  ctx.restore();
}
